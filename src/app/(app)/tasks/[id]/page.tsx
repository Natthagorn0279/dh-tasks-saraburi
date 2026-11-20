import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getItem } from "@/lib/items";
import { q } from "@/lib/db";
import { STATUS_LABEL, PRIORITY_LABEL, TICKET_STATUSES, fmtDate, fmtDateTime, fmtTime } from "@/lib/labels";
import { StatusBadge } from "@/components/badge";
import { Select } from "@/components/ui/select";
import { updateTicket } from "@/app/actions";

export default async function DetailPage({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser();
  const id = Number((await params).id);
  const item = Number.isInteger(id) ? await getItem(u, id) : undefined;
  if (!item) notFound();

  const [log, staff] = await Promise.all([
    q<{ from_status: string | null; to_status: string; who: string; changed_at: string }>(
      `SELECT l.from_status, l.to_status, u.name AS who, l.changed_at FROM work_item_status_log l
         JOIN users u ON u.id = l.changed_by WHERE l.work_item_id = $1 ORDER BY l.id`, [id]),
    u.role === "STAFF" ? [] : q<{ id: number; name: string }>("SELECT id, name FROM users WHERE active ORDER BY name"),
  ]);
  const ticket = item.type === "TICKET";

  return (
    <div className="max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-bold break-words min-w-0">#{item.id} {item.title}</h1>
        <StatusBadge status={item.status} priority={item.priority} />
      </div>

      <dl className="card grid sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
        {[
          ["ประเภท", ticket ? "Ticket" : "งานประจำวัน"],
          ["วันที่", fmtDate(item.work_date)],
          ["เวลา", `${fmtTime(item.work_time)} น.`],
          ["บันทึกเมื่อ", fmtDateTime(item.created_at)],
          ["ความสำคัญ", ticket ? PRIORITY_LABEL[item.priority] : "-"],
          ["หมวดหมู่", item.category ?? "-"],
          ["หน่วยงานที่แจ้ง", item.requester_unit || "-"],
          ["ผู้แจ้ง", item.requester_name || "-"],
          ["ผู้บันทึก", item.reporter],
          ["ผู้รับผิดชอบ", item.assignee ?? "-"],
          ["เวลาที่ใช้", `${item.minutes_spent} นาที`],
        ].map(([k, v]) => (
          <div key={k} className="flex gap-2"><dt className="text-ink2 w-32 shrink-0">{k}</dt><dd className="min-w-0 break-words">{v}</dd></div>
        ))}
        <div className="sm:col-span-2 whitespace-pre-wrap break-words border-t border-line pt-2">{item.description || "ไม่มีรายละเอียด"}</div>
      </dl>

      {ticket && (u.role !== "STAFF" || item.reporter_id === u.id || item.assignee_id === u.id) && (
        <form action={updateTicket.bind(null, id)} className="card space-y-3">
          <h2 className="font-semibold">อัปเดตงาน</h2>
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="label" htmlFor="status">สถานะ</label>
              <Select id="status" name="status" defaultValue={item.status}>
                {TICKET_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
              </Select>
            </div>
            {u.role !== "STAFF" && (
              <div>
                <label className="label" htmlFor="assignee_id">ผู้รับผิดชอบ</label>
                <Select id="assignee_id" name="assignee_id" defaultValue={item.assignee_id ?? ""}>
                  <option value="">-</option>
                  {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </Select>
              </div>
            )}
            <div>
              <label className="label" htmlFor="minutes">เวลาที่ใช้รวม (นาที)</label>
              <input id="minutes" name="minutes" type="number" min={0} defaultValue={item.minutes_spent} className="input" />
            </div>
          </div>
          <button className="btn">บันทึกการอัปเดต</button>
        </form>
      )}

      <section className="card">
        <h2 className="font-semibold mb-2">ประวัติสถานะ</h2>
        <ul className="text-sm space-y-1">
          {log.map((l, i) => (
            <li key={i}>{fmtDateTime(l.changed_at)} · {l.who} · {l.from_status ? `${STATUS_LABEL[l.from_status]} → ` : "สร้างเป็น "}{STATUS_LABEL[l.to_status]}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
