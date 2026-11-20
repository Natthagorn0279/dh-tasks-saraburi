import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getItem } from "@/lib/items";
import { q } from "@/lib/db";
import { STATUS_LABEL, PRIORITY_LABEL, TICKET_STATUSES, fmtDate, fmtDateTime, fmtTime } from "@/lib/labels";
import { StatusBadge } from "@/components/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/label";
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
  const canUpdate = ticket && (u.role !== "STAFF" || item.reporter_id === u.id || item.assignee_id === u.id);

  const facts: [string, React.ReactNode][] = [
    ["วันที่", fmtDate(item.work_date)],
    ["เวลา", `${fmtTime(item.work_time)} น.`],
    ["บันทึกเมื่อ", fmtDateTime(item.created_at)],
    ["ความสำคัญ", ticket ? PRIORITY_LABEL[item.priority] : "-"],
    ["หมวดหมู่", item.category ?? "-"],
    ["เวลาที่ใช้", `${item.minutes_spent} นาที`],
  ];
  const people: [string, React.ReactNode][] = [
    ["หน่วยงานที่แจ้ง", item.requester_unit || "-"],
    ["ผู้แจ้ง", item.requester_name || "-"],
    ["ผู้บันทึก", item.reporter],
    ["ผู้รับผิดชอบ", item.assignee ?? (ticket ? <span className="italic text-muted-foreground">ยังไม่มีผู้รับงาน</span> : "-")],
  ];
  const list = (rows: [string, React.ReactNode][]) => (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
      {rows.map(([k, v]) => (
        <div key={k} className="min-w-0">
          <dt className="text-xs text-muted-foreground">{k}</dt>
          <dd className="break-words text-sm font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  );

  return (
    <div className="space-y-4">
      <Link href="/tasks" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden />กลับไปรายการงาน
      </Link>

      <Card>
        <CardContent className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <p className="text-sm text-muted-foreground"><span className="num">#{item.id}</span> · {ticket ? "คำขอ" : "งานประจำวัน"}</p>
            <h1 className="break-words text-2xl font-bold leading-snug tracking-tight">{item.title}</h1>
          </div>
          <StatusBadge status={item.status} priority={item.priority} />
        </CardContent>
      </Card>

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader><CardTitle>รายละเอียดงาน</CardTitle></CardHeader>
            <CardContent className="space-y-5">
              <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{item.description || <span className="text-muted-foreground">ไม่มีรายละเอียด</span>}</p>
              <div className="border-t border-border pt-5">{list(facts)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>ผู้เกี่ยวข้อง</CardTitle></CardHeader>
            <CardContent>{list(people)}</CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          {canUpdate && (
            <Card>
              <CardHeader><CardTitle>อัปเดตงาน</CardTitle></CardHeader>
              <form key={`${item.status}-${item.assignee_id}-${item.minutes_spent}`} action={updateTicket.bind(null, id)} className="space-y-4 p-5">
                <Field label="สถานะ" htmlFor="status">
                  <Select id="status" name="status" defaultValue={item.status}>
                    {TICKET_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                  </Select>
                </Field>
                {u.role !== "STAFF" && (
                  <Field label="ผู้รับผิดชอบ" htmlFor="assignee_id">
                    <Select id="assignee_id" name="assignee_id" defaultValue={item.assignee_id ?? ""}>
                      <option value="">-</option>
                      {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </Select>
                  </Field>
                )}
                <div>
                  <label className="label" htmlFor="minutes">เวลาที่ใช้รวม (นาที)</label>
                  <input id="minutes" name="minutes" type="number" min={0} defaultValue={item.minutes_spent} className="input" />
                </div>
                <Button className="w-full">บันทึกการอัปเดต</Button>
              </form>
            </Card>
          )}
          <Card>
            <CardHeader><CardTitle>ประวัติสถานะ</CardTitle></CardHeader>
            <CardContent>
              <ol className="space-y-4 border-l-2 border-border pl-4">
                {log.map((l, i) => (
                  <li key={i} className="relative text-sm">
                    <span className="absolute -left-[1.4rem] top-1.5 size-2.5 rounded-full bg-primary ring-4 ring-card" aria-hidden />
                    <p className="font-bold">{l.from_status ? `${STATUS_LABEL[l.from_status]} → ` : "สร้างเป็น "}{STATUS_LABEL[l.to_status]}</p>
                    <p className="text-xs text-muted-foreground">{fmtDateTime(l.changed_at)} · {l.who}</p>
                  </li>
                ))}
              </ol>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
