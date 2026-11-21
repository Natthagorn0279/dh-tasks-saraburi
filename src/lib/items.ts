import "server-only";
import { q } from "./db";
import type { User } from "./auth";

export type Row = {
  id: number; type: "TICKET" | "DAILY"; title: string; description: string; status: string; priority: string;
  category: string | null; requester_unit: string; requester_name: string; work_date: string;
  minutes_spent: number; work_time: string; created_at: string; resolved_at: string | null;
  reporter: string; assignee: string | null; reporter_id: number; assignee_id: number | null;
};

const SELECT = `
  SELECT w.id, w.type, w.title, w.description, w.status, w.priority, c.name AS category, w.requester_unit,
         w.requester_name, w.work_date, w.work_time::text AS work_time, w.minutes_spent, w.created_at, w.resolved_at,
         r.name AS reporter, a.name AS assignee, w.reporter_id, w.assignee_id
    FROM work_items w
    JOIN users r ON r.id = w.reporter_id
    LEFT JOIN users a ON a.id = w.assignee_id
    LEFT JOIN categories c ON c.id = w.category_id`;

/** Staff see only items they reported or hold; managers/admins see all. */
function scope(u: User, params: unknown[], withQueue = false) {
  if (u.role !== "STAFF") return "TRUE";
  params.push(u.id);
  const queue = withQueue ? " OR (w.type = 'TICKET' AND w.status = 'OPEN')" : "";
  return `(w.reporter_id = $${params.length} OR w.assignee_id = $${params.length}${queue})`;
}

/** Open tickets waiting to be accepted (unassigned, or assigned to someone who has not accepted yet); visible to everyone so staff can claim them. */
export async function listQueue(): Promise<Row[]> {
  return q<Row>(`${SELECT} WHERE w.type = 'TICKET' AND w.status = 'OPEN'
                  ORDER BY w.priority = 'URGENT' DESC, w.priority = 'HIGH' DESC, w.id LIMIT 50`);
}

export type Filters = { type?: string; status?: string; search?: string; from?: string; to?: string; userId?: number;
  field?: string; priority?: string; assignee?: string; category?: string };

export async function listItems(u: User, f: Filters, limit = 200): Promise<Row[]> {
  const params: unknown[] = [];
  const where = [scope(u, params)];
  const add = (sql: string, v: unknown) => { params.push(v); where.push(sql.replaceAll("?",`$${params.length}`)); };
  if (f.type === "TICKET" || f.type === "DAILY") add("w.type = ?", f.type);
  if (f.status) add("w.status = ?", f.status);
  if (f.search) {
    if (f.field === "id") { const n = parseInt(f.search.replace("#", ""), 10); add("w.id = ?::int", Number.isFinite(n) && n < 2147483647 ? n : 0); }
    else if (f.field === "requester") add("(w.requester_name ILIKE ? OR w.requester_unit ILIKE ?)", `%${f.search}%`);
    else add("w.title ILIKE ?", `%${f.search}%`);
  }
  if (f.priority) add("w.priority = ?", f.priority);
  if (f.category) add("w.category_id = ?::int", parseInt(f.category, 10) || 0);
  if (f.assignee === "none") where.push("w.assignee_id IS NULL");
  else if (f.assignee) add("w.assignee_id = ?::int", parseInt(f.assignee, 10) || 0);
  if (f.from) add("w.work_date >= ?::date", f.from);
  if (f.to) add("w.work_date <= ?::date", f.to);
  if (f.userId && u.role !== "STAFF") add("(w.reporter_id = ? OR w.assignee_id = ?)", f.userId);
  params.push(limit);
  return q<Row>(`${SELECT} WHERE ${where.join(" AND ")} ORDER BY w.work_date DESC, w.work_time DESC, w.id DESC LIMIT $${params.length}`, params);
}

export async function getItem(u: User, id: number): Promise<Row | undefined> {
  const params: unknown[] = [id];
  const rows = await q<Row>(`${SELECT} WHERE w.id = $1 AND ${scope(u, params, true)}`, params);
  return rows[0];
}
