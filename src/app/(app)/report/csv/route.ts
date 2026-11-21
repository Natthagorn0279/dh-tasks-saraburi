import { getUser } from "@/lib/auth";
import { listItems } from "@/lib/items";
import { STATUS_LABEL } from "@/lib/labels";

const isDate = (s: string | null) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);
// prefix formula characters so Excel does not execute user-entered text
const cell = (v: unknown) => {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return `"${s.replaceAll('"', '""')}"`;
};

export async function GET(req: Request) {
  const u = await getUser();
  if (!u) return new Response("Unauthorized", { status: 401 });
  const p = new URL(req.url).searchParams;
  const rows = await listItems(u, {
    from: isDate(p.get("from")) ? p.get("from")! : undefined,
    to: isDate(p.get("to")) ? p.get("to")! : undefined,
    type: p.get("type") ?? undefined,
    status: p.get("status") ?? undefined,
    search: p.get("search") ?? undefined,
    field: p.get("field") ?? undefined,
    priority: p.get("priority") ?? undefined,
    userId: u.id, // the report is personal: own work only
  }, 20000);
  const head = ["รหัส", "วันที่", "เวลา", "ประเภท", "หัวข้อ", "หมวดหมู่", "หน่วยงาน", "ผู้แจ้ง", "สถานะ", "ผู้บันทึก", "ผู้รับผิดชอบ", "นาที"];
  const lines = rows.map((r) => [r.id, r.work_date, r.work_time.slice(0, 5), r.type, r.title, r.category, r.requester_unit, r.requester_name,
    STATUS_LABEL[r.status], r.reporter ?? r.requester_name, r.assignee, r.minutes_spent].map(cell).join(","));
  return new Response("﻿" + [head.map(cell).join(","), ...lines].join("\r\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="activity-report.csv"' },
  });
}
