import { redirect } from "next/navigation";
import { q } from "@/lib/db";
import { empNames } from "@/lib/intranet";
import { getRequester } from "@/lib/requester";
import { STATUS_LABEL, PRIORITY_LABEL, fmtDate, fmtDateTime, fmtTime } from "@/lib/labels";
import { PublicHeader } from "@/components/public-header";
import { StatusBadge } from "@/components/badge";
import { Card } from "@/components/ui/card";
import { ChevronDown, Paperclip, Pencil, Trash2 } from "lucide-react";
import { listAttachments, listNotes } from "@/lib/attachments";
import { Linkified } from "@/components/linkified";
import { fmtSize } from "@/lib/upload-limits";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { StarRating, Stars } from "@/components/star-rating";
import { rateRequest, deleteRequestFile } from "./actions";
import { splitRequest, contactLine } from "@/lib/request-text";
import { MAX_FILES_PER_ITEM } from "@/lib/upload-limits";
import EditForm from "./edit-form";

export const dynamic = "force-dynamic";
export const metadata = { title: "ติดตามงาน – กลุ่มงานสุขภาพดิจิทัล" };

type Req = { id: number; title: string; status: string; priority: string; category: string | null; assignee: string | null;
  work_date: string; work_time: string; created_at: string; description: string; requester_unit: string; edited_at: string | null; rating: number | null; rating_comment: string };
type Log = { work_item_id: number; from_status: string | null; to_status: string; changed_at: string };

// Public page, signed in with the intranet EmpID: shows every request filed under that ID.
export default async function TrackPage() {
  const emp = await getRequester();
  if (!emp) redirect("/signin?next=/track");
  const [items, names] = await Promise.all([
    q<Req>(`SELECT w.id, w.title, w.status, w.priority, c.name AS category, a.name AS assignee, w.work_date,
                   w.work_time::text AS work_time, w.created_at, w.description, w.requester_unit, w.edited_at, w.rating, w.rating_comment
              FROM work_items w LEFT JOIN categories c ON c.id = w.category_id LEFT JOIN users a ON a.id = w.assignee_id
             WHERE w.type = 'TICKET' AND w.requester_emp_id = $1 ORDER BY w.id DESC LIMIT 100`, [emp]),
    empNames([emp]),
  ]);
  const logs = items.length
    ? await q<Log>("SELECT work_item_id, from_status, to_status, changed_at FROM work_item_status_log WHERE work_item_id = ANY($1::int[]) ORDER BY id", [items.map((i) => i.id)])
    : [];
  const ids = items.map((i) => i.id);
  const [files, notes] = ids.length ? await Promise.all([listAttachments(ids), listNotes(ids)]) : [[], []];
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  return (
    <>
      <PublicHeader />
      <main className="mx-auto max-w-2xl space-y-6 px-4 py-8">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">ติดตามงาน</h1>
          <p className="text-muted-foreground">คำขอทั้งหมดของ <strong className="text-foreground">{names.get(emp) ?? emp}</strong> (รหัส {emp}) กดที่รายการเพื่อดูประวัติ</p>
        </div>
        {items.length === 0 ? (
          <Card className="p-6 text-center text-muted-foreground">ไม่พบคำขอที่แจ้งด้วยรหัสนี้</Card>
        ) : (
          <div className="space-y-3">
            {items.map((r) => (
              <Card key={r.id} className="overflow-hidden">
                <details className="group">
                  <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 p-4 hover:bg-muted/50">
                    <span className="min-w-0">
                      <span className="block break-words font-semibold"><span className="num text-muted-foreground">#{r.id}</span> {r.title}</span>
                      <span className="block text-xs text-muted-foreground">{fmtDate(r.work_date)} {fmtTime(r.work_time)} น.{r.category ? ` · ${r.category}` : ""}</span>
                    </span>
                    <StatusBadge status={r.status} priority={r.priority} />
                  </summary>
                  {(() => {
                    const t = splitRequest(r.description);
                    const all = files.filter((a) => a.work_item_id === r.id);
                    const mine = all.filter((a) => a.by_requester);
                    const staffFiles = all.filter((a) => !a.by_requester);
                    const myNotes = notes.filter((n) => n.work_item_id === r.id);
                    const editable = r.status === "OPEN" || r.status === "IN_PROGRESS";
                    const fileLine = (a: (typeof all)[number], canDelete: boolean) => (
                      <div key={a.id} className="space-y-0.5">
                        <p className="flex items-center gap-2"><Paperclip className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                          <a className="min-w-0 break-all font-medium text-primary underline" href={`${base}/attachments/${a.id}`}>{a.filename}</a>
                          <span className="shrink-0 text-xs text-muted-foreground">{fmtSize(a.size)}</span>
                          {canDelete && editable && (
                            <form action={deleteRequestFile.bind(null, r.id, a.id)} className="ml-auto">
                              <Button size="sm" variant="ghost" className="text-destructive hover:bg-red-50" aria-label={`ลบไฟล์ ${a.filename}`}><Trash2 aria-hidden />ลบ</Button>
                            </form>
                          )}</p>
                        <p className="pl-6 text-xs text-muted-foreground">{canDelete ? "" : `${a.uploader ?? "เจ้าหน้าที่"} · `}{fmtDateTime(a.created_at)}</p>
                      </div>
                    );
                    return (
                      // Left: how the request progressed. Right: where it stands, the request itself (hidden until asked for), and what staff added.
                      <div className="grid gap-5 border-t border-border p-4 sm:grid-cols-[13rem_minmax(0,1fr)]">
                        <ol className="space-y-3 self-start border-l-2 border-border pl-4" aria-label="ประวัติสถานะ">
                          {logs.filter((l) => l.work_item_id === r.id).map((l, i) => (
                            <li key={i} className="relative text-sm">
                              <span className="absolute -left-[1.4rem] top-1.5 size-2.5 rounded-full bg-primary ring-4 ring-card" aria-hidden />
                              <p className="font-bold">{l.from_status ? `${STATUS_LABEL[l.from_status]} → ` : "รับคำขอ: "}{STATUS_LABEL[l.to_status]}</p>
                              <p className="text-xs text-muted-foreground">{fmtDateTime(l.changed_at)}</p>
                            </li>
                          ))}
                        </ol>
                        <div className="min-w-0 space-y-4">
                          <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
                            {([
                              ["สถานะ", STATUS_LABEL[r.status]],
                              ["ผู้ดำเนินการ", r.assignee ?? "ยังไม่มีผู้รับงาน"],
                              ["ความเร่งด่วน", PRIORITY_LABEL[r.priority]],
                              ["แจ้งเมื่อ", fmtDateTime(r.created_at)],
                            ] as [string, string][]).map(([k, v]) => (
                              <div key={k}><dt className="text-xs text-muted-foreground">{k}</dt><dd className="text-sm font-medium">{v}</dd></div>
                            ))}
                          </dl>
                          <details className="group rounded-xl border border-border">
                            <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-2.5 text-sm font-semibold hover:bg-muted/50 [&::-webkit-details-marker]:hidden">
                              <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
                              <span className="group-open:hidden">ดูรายละเอียดคำขอ</span><span className="hidden group-open:inline">ซ่อนรายละเอียดคำขอ</span>
                            </summary>
                            <div className="space-y-4 border-t border-border p-3">
                              <div className="space-y-1 rounded-lg bg-muted px-3 py-2 text-sm">
                                {t.purpose && <p><span className="text-muted-foreground">วัตถุประสงค์: </span>{t.purpose}</p>}
                                {t.body && <p className="whitespace-pre-wrap break-words">{t.body}</p>}
                                <p className="text-xs text-muted-foreground">{r.requester_unit}{contactLine(t) ? ` · ${contactLine(t)}` : ""}{r.edited_at ? ` · แก้ไขล่าสุด ${fmtDateTime(r.edited_at)}` : ""}</p>
                              </div>
                              {editable && (
                                <details className="rounded-xl border border-border">
                                  <summary className="flex cursor-pointer items-center gap-2 px-4 py-2.5 text-sm font-semibold hover:bg-muted/50"><Pencil className="size-4" aria-hidden />แก้ไขรายละเอียดและไฟล์แนบ</summary>
                                  <EditForm key={r.edited_at ?? "0"} id={r.id} title={r.title} unit={r.requester_unit} ext={t.ext} mobile={t.mobile} purpose={t.purpose} body={t.body} canAttach={mine.length < MAX_FILES_PER_ITEM} />
                                </details>
                              )}
                              {mine.length > 0 && (
                                <div className="space-y-1.5 text-sm">
                                  <p className="text-xs text-muted-foreground">ไฟล์ที่คุณแนบ</p>
                                  {mine.map((a) => fileLine(a, true))}
                                </div>
                              )}
                            </div>
                          </details>
                          {(staffFiles.length > 0 || myNotes.length > 0) && (
                            <div className="space-y-2 text-sm">
                              <p className="text-xs text-muted-foreground">ไฟล์แนบและข้อความจากเจ้าหน้าที่</p>
                              {staffFiles.map((a) => fileLine(a, false))}
                              {myNotes.map((n) => (
                                <div key={n.id} className="space-y-1 rounded-lg bg-muted px-3 py-2">
                                  <Linkified text={n.body} />
                                  <p className="text-xs text-muted-foreground">{n.adder ?? "เจ้าหน้าที่"} · {fmtDateTime(n.created_at)}</p>
                                </div>
                              ))}
                            </div>
                          )}
                          {(r.status === "RESOLVED" || r.status === "CLOSED") && (
                            <form action={rateRequest.bind(null, r.id)} className="space-y-3 rounded-xl border border-border bg-muted/40 p-4">
                              <div>
                                <p className="font-semibold">{r.rating ? "ขอบคุณสำหรับคะแนนของคุณ" : "งานนี้เสร็จแล้ว คุณพอใจกับการดำเนินการแค่ไหน"}</p>
                                <p className="text-sm text-muted-foreground">{r.rating ? "ถ้าเปลี่ยนใจ แก้คะแนนแล้วกดส่งอีกครั้งได้" : "คะแนนช่วยให้กลุ่มงานปรับปรุงการให้บริการ"}</p>
                              </div>
                              <StarRating name="rating" defaultValue={r.rating ?? 0} />
                              <Textarea name="comment" rows={2} maxLength={500} defaultValue={r.rating_comment} placeholder="ข้อเสนอแนะเพิ่มเติม (ไม่บังคับ)" aria-label="ข้อเสนอแนะเพิ่มเติม" />
                              <Button size="sm">{r.rating ? "แก้ไขคะแนน" : "ส่งคะแนน"}</Button>
                            </form>
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </details>
              </Card>
            ))}
          </div>
        )}
      </main>
    </>
  );
}
