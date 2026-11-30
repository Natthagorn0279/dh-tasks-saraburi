import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Paperclip, Pencil, Trash2 } from "lucide-react";
import { q } from "@/lib/db";
import { getRequester } from "@/lib/requester";
import { STATUS_LABEL, PRIORITY_LABEL, fmtDate, fmtDateTime, fmtTime } from "@/lib/labels";
import { PublicHeader } from "@/components/public-header";
import { StatusBadge } from "@/components/badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/input";
import { StarRating } from "@/components/star-rating";
import { Linkified } from "@/components/linkified";
import { listAttachments, listNotes } from "@/lib/attachments";
import { fmtSize, MAX_FILES_PER_ITEM } from "@/lib/upload-limits";
import { splitRequest } from "@/lib/request-text";
import { rateRequest, deleteRequestFile } from "../actions";
import EditForm from "../edit-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "รายละเอียดคำขอ – กลุ่มงานสุขภาพดิจิทัล" };

type Req = { id: number; title: string; status: string; priority: string; category: string | null; assignee: string | null;
  work_date: string; work_time: string; created_at: string; description: string; requester_unit: string; edited_at: string | null;
  rating: number | null; rating_comment: string };

/** One request, laid out like the staff detail page but read-only (the requester may edit it while it is still open). */
export default async function TrackDetail({ params }: { params: Promise<{ id: string }> }) {
  const emp = await getRequester();
  if (!emp) redirect("/signin?next=/track");
  const id = Number((await params).id);
  const r = Number.isInteger(id) && id > 0 && id < 2147483647
    ? (await q<Req>(`SELECT w.id, w.title, w.status, w.priority, c.name AS category, a.name AS assignee, w.work_date::text AS work_date, w.work_time::text AS work_time,
                            w.created_at, w.description, w.requester_unit, w.edited_at, w.rating, w.rating_comment
                       FROM work_items w LEFT JOIN categories c ON c.id = w.category_id LEFT JOIN users a ON a.id = w.assignee_id
                      WHERE w.id = $1 AND w.type = 'TICKET' AND w.requester_emp_id = $2`, [id, emp]))[0]
    : undefined;
  if (!r) notFound();

  // Opening the request counts as reading the staff updates (clears the "มีการอัปเดต" note on the list).
  await q("UPDATE work_items SET requester_seen_at = now() WHERE id = $1 AND requester_emp_id = $2", [id, emp]);

  const [log, files, notes] = await Promise.all([
    q<{ from_status: string | null; to_status: string; changed_at: string }>("SELECT from_status, to_status, changed_at FROM work_item_status_log WHERE work_item_id = $1 ORDER BY id", [id]),
    listAttachments([id]), listNotes([id]),
  ]);
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  const t = splitRequest(r.description);
  const mine = files.filter((a) => a.by_requester);
  const staffFiles = files.filter((a) => !a.by_requester);
  const editable = r.status === "OPEN" || r.status === "IN_PROGRESS";
  const prioTone = r.priority === "URGENT" ? "red" : r.priority === "HIGH" ? "orange" : "neutral";
  const list = (rows: [string, React.ReactNode][]) => (
    <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
      {rows.map(([k, v]) => (
        <div key={k} className="min-w-0"><dt className="text-xs font-bold text-primary">{k}</dt><dd className="break-words text-sm font-medium">{v}</dd></div>
      ))}
    </dl>
  );
  const fileLine = (a: (typeof files)[number]) => (
    <div key={a.id} className="space-y-0.5 text-sm">
      <p className="flex flex-wrap items-center gap-2"><Paperclip className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        <a className="min-w-0 break-all font-medium text-primary underline" href={`${base}/attachments/${a.id}`}>{a.filename}</a>
        <span className="shrink-0 text-xs text-muted-foreground">{fmtSize(a.size)}</span>
        {a.by_requester && editable && (
          <form action={deleteRequestFile.bind(null, r.id, a.id)} className="ml-auto">
            <Button size="sm" variant="ghost" className="text-destructive hover:bg-red-50" aria-label={`ลบไฟล์ ${a.filename}`}><Trash2 aria-hidden />ลบ</Button>
          </form>
        )}</p>
      <p className="pl-6 text-xs text-muted-foreground">{a.by_requester ? "" : `${a.uploader ?? "เจ้าหน้าที่"} · `}{fmtDateTime(a.created_at)}</p>
    </div>
  );

  return (
    <>
      <PublicHeader />
      <main className="mx-auto max-w-5xl space-y-4 px-4 py-8">
        <Link href="/track" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" aria-hidden />ย้อนกลับ</Link>

        <Card>
          <CardContent>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-sm text-muted-foreground"><span className="num">#{r.id}</span> · คำขอ{r.category ? ` · ${r.category}` : ""}</p>
                <h1 className="break-words text-2xl font-bold leading-snug tracking-tight">{r.title}</h1>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Badge tone={prioTone}>{PRIORITY_LABEL[r.priority]}</Badge>
                <StatusBadge status={r.status} priority={r.priority} priorityWord={false} />
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid items-start gap-4 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <Card>
              <CardHeader><CardTitle>ติดต่อผู้ร้องขอ</CardTitle></CardHeader>
              <CardContent>{list([["หน่วยงานที่แจ้ง", r.requester_unit || "-"], ["เบอร์ติดต่อ (ภายใน)", t.ext || "-"], ["เบอร์โทรศัพท์มือถือ", t.mobile || "-"]])}</CardContent>
            </Card>
            {t.purpose && (
              <Card>
                <CardHeader><CardTitle>วัตถุประสงค์</CardTitle></CardHeader>
                <CardContent><p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{t.purpose}</p></CardContent>
              </Card>
            )}
            <Card>
              <CardHeader><CardTitle>รายละเอียดคำขอ</CardTitle></CardHeader>
              <CardContent><p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{t.body || <span className="text-muted-foreground">ไม่มีรายละเอียด</span>}</p></CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>ไฟล์แนบและข้อความ</CardTitle></CardHeader>
              <CardContent className="space-y-2">
                {mine.length + staffFiles.length + notes.length === 0 && <p className="text-sm text-muted-foreground">ไม่มีไฟล์แนบหรือข้อความ</p>}
                {mine.length > 0 && <p className="text-xs font-bold text-primary">ไฟล์ที่คุณแนบ</p>}
                {mine.map((a) => fileLine(a))}
                {(staffFiles.length > 0 || notes.length > 0) && <p className={`text-xs font-bold text-primary ${mine.length ? "pt-2" : ""}`}>ไฟล์แนบและข้อความจากเจ้าหน้าที่</p>}
                {staffFiles.map((a) => fileLine(a))}
                {notes.map((n) => (
                  <div key={n.id} className="space-y-1 rounded-lg bg-muted px-3 py-2">
                    <Linkified text={n.body} />
                    <p className="text-xs text-muted-foreground">{n.adder ?? "เจ้าหน้าที่"} · {fmtDateTime(n.created_at)}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
            {(r.status === "RESOLVED" || r.status === "CLOSED") && (
              <Card>
                <CardHeader><CardTitle>ความพึงพอใจ</CardTitle></CardHeader>
                <form action={rateRequest.bind(null, r.id)} className="space-y-3 p-5 pt-0">
                  <div>
                    <p className="font-semibold">{r.rating ? "ขอบคุณสำหรับคะแนนของคุณ" : "งานนี้เสร็จแล้ว คุณพอใจกับการดำเนินการแค่ไหน"}</p>
                    <p className="text-sm text-muted-foreground">{r.rating ? "ถ้าเปลี่ยนใจ แก้คะแนนแล้วกดส่งอีกครั้งได้" : "คะแนนช่วยให้กลุ่มงานปรับปรุงการให้บริการ"}</p>
                  </div>
                  <StarRating name="rating" defaultValue={r.rating ?? 0} />
                  <Textarea name="comment" rows={2} maxLength={500} defaultValue={r.rating_comment} placeholder="ข้อเสนอแนะเพิ่มเติม (ไม่บังคับ)" aria-label="ข้อเสนอแนะเพิ่มเติม" />
                  <Button size="sm">{r.rating ? "แก้ไขคะแนน" : "ส่งคะแนน"}</Button>
                </form>
              </Card>
            )}
          </div>

          <div className="space-y-4">
            <Card>
              <CardHeader><CardTitle>สถานะคำขอ</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
                  {([["สถานะ", STATUS_LABEL[r.status]], ["ผู้ดำเนินการ", r.assignee ?? "ยังไม่มีผู้รับงาน"], ["ความเร่งด่วน", PRIORITY_LABEL[r.priority]], ["แจ้งเมื่อ", `${fmtDate(r.work_date)} ${fmtTime(r.work_time)} น.`]] as [string, string][]).map(([k, v]) => (
                    <div key={k}><dt className="text-xs text-primary">{k}</dt><dd className={k === "แจ้งเมื่อ" ? "text-sm" : "text-sm font-medium"}>{v}</dd></div>
                  ))}
                </dl>
                <div className="space-y-1.5">
                  {editable ? (
                    <details className="rounded-xl border border-border">
                      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 hover:bg-muted/50 [&::-webkit-details-marker]:hidden">
                        <span className="inline-flex items-center gap-2 text-sm font-semibold"><Pencil className="size-4" aria-hidden />แก้ไขคำขอ</span>
                        {r.edited_at && <span className="text-xs text-muted-foreground">แก้ไขล่าสุด {fmtDateTime(r.edited_at)}</span>}
                      </summary>
                      <EditForm key={r.edited_at ?? "0"} id={r.id} title={r.title} unit={r.requester_unit} ext={t.ext} mobile={t.mobile} purpose={t.purpose} body={t.body} canAttach={mine.length < MAX_FILES_PER_ITEM} />
                    </details>
                  ) : (
                    <div aria-disabled="true" className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-border bg-muted/40 px-4 py-2.5">
                      <span className="inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground"><Pencil className="size-4" aria-hidden />แก้ไขคำขอ</span>
                      {r.edited_at && <span className="text-xs text-muted-foreground">แก้ไขล่าสุด {fmtDateTime(r.edited_at)}</span>}
                    </div>
                  )}
                  <p className="text-xs text-muted-foreground">สามารถแก้ไขคำขอที่อยู่ในสถานะรอดำเนินการหรือกำลังดำเนินการเท่านั้น</p>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle>ประวัติสถานะ</CardTitle></CardHeader>
              <CardContent>
                <ol className="space-y-4 border-l-2 border-border pl-4">
                  {log.map((l, i) => (
                    <li key={i} className="relative text-sm">
                      <span className="absolute -left-[1.4rem] top-1.5 size-2.5 rounded-full bg-primary ring-4 ring-card" aria-hidden />
                      <p className="font-bold">{l.from_status ? `${STATUS_LABEL[l.from_status]} → ` : "รับคำขอ: "}{STATUS_LABEL[l.to_status]}</p>
                      <p className="text-xs text-muted-foreground">{fmtDateTime(l.changed_at)}</p>
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </>
  );
}
