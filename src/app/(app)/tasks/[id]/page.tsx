import { notFound } from "next/navigation";
import BackLink from "@/components/back-link";
import { requireUser } from "@/lib/auth";
import { getItem } from "@/lib/items";
import { q } from "@/lib/db";
import { STATUS_LABEL, PRIORITY_LABEL, TICKET_STATUSES, DAILY_STATUSES, fmtDate, fmtDateTime, fmtTime } from "@/lib/labels";
import { fmtSize } from "@/lib/upload-limits";
import { listAttachments, listNotes } from "@/lib/attachments";
import { Linkified } from "@/components/linkified";
import { deleteAttachment, deleteNote } from "@/app/attachment-actions";
import AttachForm from "./attach-form";
import { EditFile, EditNote } from "./edit-attachment";
import EditDaily from "./edit-daily";
import { splitRequest } from "@/lib/request-text";
import { StatusBadge } from "@/components/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { updateTicket } from "@/app/actions";
import { Paperclip, Trash2 } from "lucide-react";
import { Stars } from "@/components/star-rating";

export default async function DetailPage({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser();
  const id = Number((await params).id);
  const item = Number.isInteger(id) ? await getItem(u, id) : undefined;
  if (!item) notFound();

  const [files, notes] = await Promise.all([listAttachments([id]), listNotes([id])]);
  const [rated] = await q<{ rating: number | null; rating_comment: string; rated_at: string | null; edited_at: string | null; category_id: number | null; d: string; t: string }>("SELECT rating, rating_comment, rated_at, edited_at, category_id, work_date::text AS d, left(work_time::text, 5) AS t FROM work_items WHERE id = $1", [id]);
  const [log, staff] = await Promise.all([
    q<{ from_status: string | null; to_status: string; who: string; changed_at: string }>(
      `SELECT l.from_status, l.to_status, COALESCE(u.name, 'ผู้แจ้ง') AS who, l.changed_at FROM work_item_status_log l
         LEFT JOIN users u ON u.id = l.changed_by WHERE l.work_item_id = $1 ORDER BY l.id`, [id]),
    u.role === "STAFF" ? [] : q<{ id: number; name: string }>("SELECT id, name FROM users WHERE active ORDER BY name"),
  ]);
  const ticket = item.type === "TICKET";
  const canEditDaily = !ticket && (u.role !== "STAFF" || item.reporter_id === u.id || item.assignee_id === u.id);
  const cats = canEditDaily ? await q<{ id: number; name: string }>("SELECT id, name FROM categories WHERE active OR id = $1::int ORDER BY name", [rated?.category_id ?? 0]) : [];
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date());
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? ""; // plain <a> does not get basePath added for us
  const canUpdate = (u.role !== "STAFF" || item.reporter_id === u.id || item.assignee_id === u.id);

  const requesterFiles = files.filter((a) => a.by_requester);
  const staffFiles = files.filter((a) => !a.by_requester);
  const fileRow = (a: (typeof files)[number]) => (
                  <div key={a.id} className="flex flex-wrap items-center gap-2 text-sm">
                    <Paperclip className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                    <a className="min-w-0 break-all font-medium text-primary underline" href={`${base}/attachments/${a.id}`}>{a.filename}</a>
                    <span className="text-xs text-muted-foreground">{fmtSize(a.size)} · {a.by_requester ? "" : `${a.uploader ?? "-"} · `}{fmtDateTime(a.created_at)}</span>
                    {canUpdate && !a.by_requester && <EditFile itemId={id} attId={a.id} filename={a.filename} />}
                    {canUpdate && (
                      <form action={deleteAttachment.bind(null, id, a.id)} className={a.by_requester ? "ml-auto" : undefined}>
                        <Button size="sm" variant="ghost" className="text-destructive hover:bg-red-50" aria-label={`ลบไฟล์ ${a.filename}`}><Trash2 aria-hidden />ลบ</Button>
                      </form>
                    )}
                  </div>
  );
  const req = splitRequest(item.description ?? "");
  const facts: [string, React.ReactNode][] = [
    ["วันที่", fmtDate(item.work_date)],
    ["เวลา", `${fmtTime(item.work_time)} น.`],
    ["บันทึกเมื่อ", fmtDateTime(item.created_at)],
    ...(ticket ? [["เบอร์ติดต่อ", req.phone || "-"] as [string, React.ReactNode]] : []),
    ["ความสำคัญ", ticket ? PRIORITY_LABEL[item.priority] : "-"],
    ["หมวดหมู่", item.category ?? "-"],
    ["เวลาที่ใช้", `${item.minutes_spent} นาที`],
  ];
  const people: [string, React.ReactNode][] = [
    ["หน่วยงานที่แจ้ง", item.requester_unit || "-"],
    ["ผู้บันทึก", item.reporter ?? item.requester_name ?? "-"],
    ...(item.requester_emp_id ? [["รหัสผู้แจ้ง", item.requester_emp_id] as [string, React.ReactNode]] : []),
    ["ผู้แจ้ง", item.requester_name || "-"],
    ...(ticket ? [["ผู้ดำเนินการที่ร้องขอ", item.requested_assignee ?? <span className="text-muted-foreground">ไม่ระบุ</span>] as [string, React.ReactNode]] : []),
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
      <BackLink />

      <Card>
        <CardContent className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <p className="text-sm text-muted-foreground"><span className="num">#{item.id}</span> · {ticket ? "คำขอ" : "งานปกติ"}</p>
            <h1 className="break-words text-2xl font-bold leading-snug tracking-tight">{item.title}</h1>
          </div>
          <StatusBadge status={item.status} priority={item.priority} />
        </CardContent>
      </Card>

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {req.purpose && (
            <Card>
              <CardHeader><CardTitle>วัตถุประสงค์</CardTitle></CardHeader>
              <CardContent><p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{req.purpose}</p></CardContent>
            </Card>
          )}
          <Card>
            <CardHeader><CardTitle>รายละเอียดงาน</CardTitle>{rated?.edited_at && <p className="text-sm font-medium text-amber-700">ผู้แจ้งแก้ไขรายละเอียดหรือไฟล์แนบเมื่อ {fmtDateTime(rated.edited_at)}</p>}</CardHeader>
            <CardContent className="space-y-5">
              <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{req.body || <span className="text-muted-foreground">ไม่มีรายละเอียด</span>}</p>
              <div className="border-t border-border pt-5">{list(facts)}</div>
            </CardContent>
            {canEditDaily && (
              <EditDaily key={`${item.title}|${item.description}|${rated?.d}|${rated?.t}|${item.requester_unit}|${item.requester_name}|${rated?.category_id}`} id={id} categories={cats} today={today}
                v={{ title: item.title, description: item.description ?? "", category_id: String(rated?.category_id ?? ""), work_date: rated?.d ?? today, work_time: rated?.t ?? "00:00", requester_unit: item.requester_unit ?? "", requester_name: item.requester_name ?? "" }} />
            )}
          </Card>
          {requesterFiles.length > 0 && (
            <Card>
              <CardHeader><CardTitle>ไฟล์แนบจากผู้ร้องขอ</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {requesterFiles.map((a) => fileRow(a))}
              </CardContent>
            </Card>
          )}
          {(staffFiles.length > 0 || notes.length > 0) && (
            <Card>
              <CardHeader><CardTitle>ไฟล์แนบและข้อความจากเจ้าหน้าที่</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {staffFiles.map((a) => fileRow(a))}
                {notes.map((n) => (
                  <div key={n.id} className="flex flex-wrap items-start gap-2 rounded-lg bg-muted px-3 py-2">
                    <div className="min-w-0 flex-1 space-y-1">
                      <Linkified text={n.body} />
                      <p className="text-xs text-muted-foreground">{n.adder ?? "-"} · {fmtDateTime(n.created_at)}{n.edited_at ? ` · แก้ไขแล้ว ${fmtDateTime(n.edited_at)}` : ""}</p>
                    </div>
                    {canUpdate && <EditNote itemId={id} noteId={n.id} body={n.body} />}
                    {canUpdate && (
                      <form action={deleteNote.bind(null, id, n.id)}>
                        <Button size="sm" variant="ghost" className="text-destructive hover:bg-red-50" aria-label="ลบข้อความ"><Trash2 aria-hidden />ลบ</Button>
                      </form>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
          {rated?.rating && (
            <Card>
              <CardHeader><CardTitle>ความพึงพอใจของผู้แจ้ง</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                <p className="flex items-center gap-2"><Stars value={rated.rating} className="[&_svg]:size-5" /><span className="font-semibold">{rated.rating}/5</span>
                  {rated.rated_at && <span className="text-xs text-muted-foreground">{fmtDateTime(rated.rated_at)}</span>}</p>
                {rated.rating_comment && <p className="whitespace-pre-wrap break-words rounded-lg bg-muted px-3 py-2 text-sm">{rated.rating_comment}</p>}
              </CardContent>
            </Card>
          )}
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
                    {(ticket ? TICKET_STATUSES : DAILY_STATUSES).map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                  </Select>
                </Field>
                {ticket && u.role !== "STAFF" && (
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
              <div className="px-5 pb-5"><AttachForm itemId={id} /></div>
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
