"use server";
import { q } from "@/lib/db";

export type TrackResult = {
  id: number; title: string; status: string; priority: string; category: string | null;
  assignee: string | null; created_at: string; log: { from_status: string | null; to_status: string; changed_at: string }[];
};
export type TrackState = { error?: string; result?: TrackResult } | undefined;

const NOT_FOUND = "ไม่พบคำขอ กรุณาตรวจสอบเลขที่คำขอและเบอร์โทรที่ใช้แจ้ง";

/** Public: no login. A request is only revealed when its number AND the phone given at submission both match. */
export async function trackRequest(_: TrackState, f: FormData): Promise<TrackState> {
  const id = parseInt(String(f.get("id") ?? "").replace("#", "").trim(), 10);
  const phone = String(f.get("phone") ?? "").trim();
  if (!Number.isInteger(id) || id < 1 || id > 2147483647 || !phone || phone.length > 50) return { error: NOT_FOUND };
  const prefix = `เบอร์ติดต่อ: ${phone}`;
  const rows = await q<Omit<TrackResult, "log">>(
    `SELECT w.id, w.title, w.status, w.priority, c.name AS category, a.name AS assignee, w.created_at
       FROM work_items w
       LEFT JOIN categories c ON c.id = w.category_id
       LEFT JOIN users a ON a.id = w.assignee_id
      WHERE w.id = $1 AND w.type = 'TICKET'
        AND left(w.description, char_length($2)) = $2
        AND (char_length(w.description) = char_length($2) OR substr(w.description, char_length($2) + 1, 1) = E'\n')`,
    [id, prefix]);
  if (!rows[0]) return { error: NOT_FOUND };
  const log = await q<TrackResult["log"][number]>(
    "SELECT from_status, to_status, changed_at FROM work_item_status_log WHERE work_item_id = $1 ORDER BY id", [id]);
  return { result: { ...rows[0], log } };
}
