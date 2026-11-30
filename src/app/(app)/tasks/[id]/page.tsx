import { notFound } from "next/navigation";
import BackLink from "@/components/back-link";
import { requireUser } from "@/lib/auth";
import { getItem } from "@/lib/items";
import { q } from "@/lib/db";
import { STATUS_LABEL, PRIORITY_LABEL, TICKET_STATUSES, DAILY_STATUSES, fmtDate, fmtDateTime, fmtTime } from "@/lib/labels";
import { fmtSize } from "@/lib/upload-limits";
import { listAttachments, listNotes } from "@/lib/attachments";
import { deleteAttachment, deleteNote } from "@/app/attachment-actions";
import AttachForm from "./attach-form";
import { EditFile } from "./edit-attachment";
import NoteRow from "./note-row";
import { Badge } from "@/components/ui/badge";
import EditDaily from "./edit-daily";
import { splitRequest } from "@/lib/request-text";
import { StatusBadge } from "@/components/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import UpdateForm from "./update-form";
import DeleteItem from "./delete-item";
import { Paperclip, Trash2 } from "lucide-react";
import { Stars } from "@/components/star-rating";

export default async function DetailPage({ params }: { params: Promise<{ id: string }> }) {
  const u = await requireUser();
  const id = Number((await params).id);
  const item = Number.isInteger(id) ? await getItem(u, id) : undefined;
  if (!item) notFound();

  const [files, notes] = await Promise.all([listAttachments([id]), listNotes([id])]);
  const [rated] = await q<{ rating: number | null; rating_comment: string; rated_at: string | null; edited_at: string | null; category_id: number | null; d: string; t: string }>("SELECT rating, rating_comment, rated_at, edited_at, category_id, work_date::text AS d, left(work_time::text, 5) AS t FROM work_items WHERE id = $1", [id]);
  const [edits, log, staff] = await Promise.all([
    q<{ at: string; detail: string }>("SELECT at, detail FROM audit_log WHERE action = 'request_edit' AND target = $1 ORDER BY id DESC LIMIT 30", [`#${id}`]),
    q<{ from_status: string | null; to_status: string; who: string; changed_at: string }>(
      `SELECT l.from_status, l.to_status, COALESCE(u.name, 'ผู้แจ้ง') AS who, l.changed_at FROM work_item_status_log l
         LEFT JOIN users u ON u.id = l.changed_by WHERE l.work_item_id = $1 ORDER BY l.id`, [id]),
    u.role === "STAFF" ? [] : q<{ id: number; name: string }>("SELECT id, name FROM users WHERE active ORDER BY name"),
  ]);
  const ticket = item.type === "TICKET";
  const canEditDaily = !ticket && (u.role !== "STAFF" || item.reporter_id === u.id || item.assignee_id === u.id);
  const cats = canEditDaily ? await q<{ id: number; name: string }>("SELECT id, name FROM categories WHERE active OR id = $1::int ORDER BY sort_order, name", [rated?.category_id ?? 0]) : [];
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
  // Routine work shows when it was done and how long it took; a request's time is worked out by the system and not shown.
  const facts: [string, React.ReactNode][] = ticket ? [] : [["วันที่ทำงาน", fmtDate(item.work_date)], ["เวลาที่ทำงาน", `${fmtTime(item.work_time)} น.`], ["เวลาที่ใช้", `${item.minutes_spent} นาที`]];
  const list = (rows: [string, React.ReactNode][]) => (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
      {rows.map(([k, v]) => (
        <div key={k} className="min-w-0">
          <dt className="text-xs font-bold text-primary">{k}</dt>
          <dd className="break-words text-sm font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  );

  const statusOptions = (ticket ? TICKET_STATUSES : DAILY_STATUSES).map((s) => ({ value: s, label: STATUS_LABEL[s] }));
  const updateEl = canUpdate && (
    <UpdateForm key={`${item.status}-${item.assignee_id}`} id={id} statuses={statusOptions} status={item.status}
      canAssign={ticket && u.role !== "STAFF"} staff={staff} assigneeId={item.assignee_id} />
  );
  const editedEl = rated?.edited_at && <p className="text-sm font-medium text-amber-700">ผู้แจ้งแก้ไขรายละเอียดหรือไฟล์แนบเมื่อ {fmtDateTime(rated.edited_at)}</p>;
  const bodyEl = <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{req.body || <span className="text-muted-foreground">ไม่มีรายละเอียด</span>}</p>;
  const purposeEl = req.purpose && <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{req.purpose}</p>;
  const editDailyEl = canEditDaily && (
    <EditDaily key={`${item.title}|${item.description}|${rated?.d}|${rated?.t}|${item.requester_unit}|${item.requester_name}|${rated?.category_id}|${item.minutes_spent}`} id={id} categories={cats} today={today}
      v={{ title: item.title, description: item.description ?? "", category_id: String(rated?.category_id ?? ""), work_date: rated?.d ?? today, work_time: rated?.t ?? "00:00", minutes: String(item.minutes_spent), requester_unit: item.requester_unit ?? "", requester_name: item.requester_name ?? "" }} />
  );
  const noteRow = (n: (typeof notes)[number]) => (
    <NoteRow key={n.id} itemId={id} noteId={n.id} body={n.body} canEdit={canUpdate} onDelete={deleteNote.bind(null, id, n.id)}
      meta={`${n.adder ?? "-"} · ${fmtDateTime(n.created_at)}${n.edited_at ? ` · แก้ไขแล้ว ${fmtDateTime(n.edited_at)}` : ""}`} />
  );
  const ratingEl = rated?.rating && (
    <div className="space-y-2">
      <p className="flex items-center gap-2"><Stars value={rated.rating} className="[&_svg]:size-5" /><span className="font-semibold">{rated.rating}/5</span>
        {rated.rated_at && <span className="text-xs text-muted-foreground">{fmtDateTime(rated.rated_at)}</span>}</p>
      {rated.rating_comment && <p className="whitespace-pre-wrap break-words rounded-lg bg-muted px-3 py-2 text-sm">{rated.rating_comment}</p>}
    </div>
  );
  const historyEl = (
    <ol className="space-y-4 border-l-2 border-border pl-4">
      {log.map((l, i) => (
        <li key={i} className="relative text-sm">
          <span className="absolute -left-[1.4rem] top-1.5 size-2.5 rounded-full bg-primary ring-4 ring-card" aria-hidden />
          <p className="font-bold">{l.from_status ? `${STATUS_LABEL[l.from_status]} → ` : "สร้างเป็น "}{STATUS_LABEL[l.to_status]}</p>
          <p className="text-xs text-muted-foreground">{fmtDateTime(l.changed_at)} · {l.who}</p>
        </li>
      ))}
    </ol>
  );
  const hasStaffStuff = staffFiles.length > 0 || notes.length > 0;
  const hasAnyFiles = requesterFiles.length > 0 || hasStaffStuff;
  // One block for everything attached: what the requester sent, then what staff added, kept apart.
  const filesEl = (
    <div className="space-y-2">
      {!hasAnyFiles && <p className="text-sm text-muted-foreground">ไม่มีไฟล์แนบหรือข้อความ</p>}
      {requesterFiles.length > 0 && <p className="text-xs font-bold text-primary">จากผู้ร้องขอ</p>}
      {requesterFiles.map((a) => fileRow(a))}
      {hasStaffStuff && <p className={`text-xs font-bold text-primary ${requesterFiles.length ? "pt-2" : ""}`}>จากเจ้าหน้าที่</p>}
      {staffFiles.map((a) => fileRow(a))}
      {notes.map((n) => noteRow(n))}
    </div>
  );
  // Who asked and how to reach them: unit, ID, name on the first line, phone numbers on the next.
  const contactEl = ticket && (
    <div className="space-y-3">
      {list([["หน่วยงานที่แจ้ง", item.requester_unit || "-"], ["รหัสผู้แจ้ง", item.requester_emp_id || "-"], ["ผู้แจ้ง", item.requester_name || "-"]])}
      {list([["เบอร์ติดต่อ (ภายใน)", req.ext || "-"], ["เบอร์โทรศัพท์มือถือ", req.mobile || "-"]])}
    </div>
  );
  const prioTone = item.priority === "URGENT" ? "red" : item.priority === "HIGH" ? "orange" : "neutral";
  const titleRow = (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-sm text-muted-foreground"><span className="num">#{item.id}</span> · {ticket ? "คำขอ" : "งานปกติ"}{item.category ? ` · ${item.category}` : ""}</p>
        <h1 className="break-words text-2xl font-bold leading-snug tracking-tight">{item.title}</h1>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {canEditDaily && <DeleteItem id={id} title={item.title} />}
        {ticket && <Badge tone={prioTone}>{PRIORITY_LABEL[item.priority]}</Badge>}
        <StatusBadge status={item.status} priority={item.priority} priorityWord={false} />
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <BackLink />

      <Card>
        <CardContent>{titleRow}</CardContent>
      </Card>

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {contactEl && (
            <Card>
              <CardHeader><CardTitle>ติดต่อผู้ร้องขอ</CardTitle></CardHeader>
              <CardContent>{contactEl}</CardContent>
            </Card>
          )}
          {purposeEl && (
            <Card>
              <CardHeader><CardTitle>วัตถุประสงค์</CardTitle></CardHeader>
              <CardContent>{purposeEl}</CardContent>
            </Card>
          )}
          <Card>
            <CardHeader><CardTitle>รายละเอียดงาน</CardTitle>{editedEl}</CardHeader>
            <CardContent className="space-y-5">
              {bodyEl}
              {facts.length > 0 && <div className="border-t border-border pt-5">{list(facts)}</div>}
            </CardContent>
            {editDailyEl}
          </Card>
          <Card>
            <CardHeader><CardTitle>ไฟล์แนบและข้อความ</CardTitle></CardHeader>
            <CardContent>{filesEl}</CardContent>
          </Card>
          {edits.length > 0 && (
            <Card>
              <CardHeader><CardTitle>ประวัติการแก้ไขโดยผู้แจ้ง</CardTitle></CardHeader>
              <CardContent>
                <ul className="space-y-3">
                  {edits.map((e, i) => (
                    <li key={i} className="space-y-0.5 text-sm">
                      <p className="text-xs font-bold text-primary">{fmtDateTime(e.at)}</p>
                      {e.detail.split("\n").map((d, j) => <p key={j} className="break-words">{d}</p>)}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
          {ratingEl && (
            <Card>
              <CardHeader><CardTitle>ความพึงพอใจของผู้แจ้ง</CardTitle></CardHeader>
              <CardContent>{ratingEl}</CardContent>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          {canUpdate && (
            <Card>
              <CardHeader><CardTitle>อัปเดตงาน</CardTitle></CardHeader>
              {updateEl}
              <div className="px-5 pb-5"><AttachForm itemId={id} /></div>
            </Card>
          )}
          <Card>
            <CardHeader><CardTitle>ประวัติสถานะ</CardTitle></CardHeader>
            <CardContent>{historyEl}</CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
