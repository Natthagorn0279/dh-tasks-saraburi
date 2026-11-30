import "server-only";
import { q } from "./db";
import type { User } from "./auth";
import { empIdsByName, empNames } from "./intranet";

export type Row = {
  id: number; type: "TICKET" | "DAILY"; title: string; description: string; status: string; priority: string;
  category: string | null; requester_unit: string; requester_name: string; work_date: string;
  minutes_spent: number; work_time: string; created_at: string; resolved_at: string | null;
  reporter: string | null; assignee: string | null; reporter_id: number | null; assignee_id: number | null;
  requester_emp_id: string | null; assignee_avatar_v: number | null; requested_assignee: string | null;
};

const SELECT = `
  SELECT w.id, w.type, w.title, w.description, w.status, w.priority, c.name AS category, w.requester_unit,
         w.requester_name, w.work_date, w.work_time::text AS work_time, w.minutes_spent, w.created_at, w.resolved_at,
         r.name AS reporter, a.name AS assignee, w.reporter_id, w.assignee_id, w.requester_emp_id,
         extract(epoch FROM a.avatar_at)::bigint AS assignee_avatar_v, ra.name AS requested_assignee
    FROM work_items w
    LEFT JOIN users r ON r.id = w.reporter_id
    LEFT JOIN users a ON a.id = w.assignee_id
    LEFT JOIN users ra ON ra.id = w.requested_assignee_id
    LEFT JOIN categories c ON c.id = w.category_id`;

/** Requests filed with an intranet EmpID keep no name; fill it in from the intranet (falls back to the EmpID if it is unreachable). */
async function withNames(rows: Row[]): Promise<Row[]> {
  const ids = rows.filter((r) => r.requester_emp_id && !r.requester_name).map((r) => r.requester_emp_id!);
  if (!ids.length) return rows;
  const names = await empNames(ids);
  for (const r of rows) if (r.requester_emp_id && !r.requester_name) r.requester_name = names.get(r.requester_emp_id) ?? r.requester_emp_id;
  return rows;
}

/** Everyone signed in can read every item; editing is limited separately (see updateTicket). */
/** Open tickets waiting to be accepted (unassigned, or assigned to someone who has not accepted yet); visible to everyone so staff can claim them. */
export async function listQueue(limit: number): Promise<{ rows: Row[]; total: number }> {
  const where = "w.type = 'TICKET' AND w.status = 'OPEN'";
  const [rows, [{ n }]] = await Promise.all([
    q<Row>(`${SELECT} WHERE ${where} ORDER BY w.id DESC LIMIT $1`, [limit]), // newest first
    q<{ n: number }>(`SELECT count(*)::int AS n FROM work_items w WHERE ${where}`),
  ]);
  return { rows: await withNames(rows), total: n };
}

export type Filters = { type?: string; status?: string | string[]; search?: string; from?: string; to?: string; userId?: number;
  field?: string; priority?: string; assignee?: string; category?: string };

export async function listItems(u: User, f: Filters, limit = 200): Promise<Row[]> {
  const params: unknown[] = [];
  const where: string[] = ["TRUE"];
  const add = (sql: string, v: unknown) => { params.push(v); where.push(sql.replaceAll("?",`$${params.length}`)); };
  if (f.type === "TICKET" || f.type === "DAILY") add("w.type = ?", f.type);
  // "เสร็จสิ้น" (CLOSED) also covers routine work finished as DONE.
  const sts = [f.status ?? []].flat().filter(Boolean).flatMap((s) => (s === "CLOSED" ? ["CLOSED", "DONE"] : [s]));
  if (sts.length) add("w.status = ANY(?::text[])", sts);
  if (f.search) {
    if (f.field === "id") { const n = parseInt(f.search.replace("#", ""), 10); add("w.id = ?::int", Number.isFinite(n) && n < 2147483647 ? n : 0); }
    else if (f.field === "requester") {
      // New requests store only the EmpID, so also match people whose intranet name contains the text.
      const like = `%${f.search}%`;
      params.push(like); const a = params.length;
      params.push(await empIdsByName(f.search)); const b = params.length;
      where.push(`(w.requester_name ILIKE $${a} OR w.requester_unit ILIKE $${a} OR w.requester_emp_id ILIKE $${a} OR w.requester_emp_id = ANY($${b}::text[]))`);
    }
    else add("w.title ILIKE ?", `%${f.search}%`);
  }
  if (f.priority) add("w.priority = ?", f.priority);
  if (f.category) add("w.category_id = ?::int", parseInt(f.category, 10) || 0);
  if (f.assignee === "none") where.push("w.assignee_id IS NULL");
  else if (f.assignee) add("w.assignee_id = ?::int", parseInt(f.assignee, 10) || 0);
  if (f.from) add("w.work_date >= ?::date", f.from);
  if (f.to) add("w.work_date <= ?::date", f.to);
  if (f.userId) add("(w.reporter_id = ? OR w.assignee_id = ?)", f.userId);
  params.push(limit);
  return withNames(await q<Row>(`${SELECT} WHERE ${where.join(" AND ")} ORDER BY w.work_date DESC, w.work_time DESC, w.id DESC LIMIT $${params.length}`, params));
}

export async function getItem(u: User, id: number): Promise<Row | undefined> {
  const rows = await withNames(await q<Row>(`${SELECT} WHERE w.id = $1`, [id]));
  return rows[0];
}
