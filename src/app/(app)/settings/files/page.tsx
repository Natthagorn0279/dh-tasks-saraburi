import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { STATUS_LABEL, fmtDate } from "@/lib/labels";
import { fmtSize } from "@/lib/upload-limits";
import { deleteAttachments } from "@/app/attachment-actions";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import FilesForm from "./files-form";

type SP = Promise<{ age?: string; done?: string }>;

/** Housekeeping for attachments: find large or old files and delete them in bulk. Staff see only items they may edit. */
export default async function FilesPage({ searchParams }: { searchParams: SP }) {
  const u = await requireUser();
  const sp = await searchParams;
  const age = [30, 90, 180, 365].includes(Number(sp.age)) ? Number(sp.age) : 0;
  const done = sp.done === "1"; // only files of finished work
  const mine = u.role !== "STAFF";
  const scope = `($1::boolean OR w.reporter_id = $2 OR w.assignee_id = $2)`;
  const [[sum], rows] = await Promise.all([
    q<{ n: number; bytes: number }>(`SELECT count(*)::int AS n, COALESCE(sum(a.size),0)::bigint AS bytes FROM attachments a JOIN work_items w ON w.id = a.work_item_id WHERE ${scope}`, [mine, u.id]),
    q<{ id: number; filename: string; size: number; created_at: string; item_id: number; title: string; status: string; uploader: string | null; by_requester: boolean }>(
      `SELECT a.id, a.filename, a.size, a.created_at, w.id AS item_id, w.title, w.status, up.name AS uploader, a.by_requester
         FROM attachments a JOIN work_items w ON w.id = a.work_item_id LEFT JOIN users up ON up.id = a.uploaded_by
        WHERE ${scope} AND ($3::int = 0 OR a.created_at < now() - make_interval(days => $3::int))
          AND (NOT $4::boolean OR w.status IN ('RESOLVED','CLOSED','DONE','CANCELLED'))
        ORDER BY a.size DESC, a.id DESC LIMIT 300`, [mine, u.id, age, done]),
  ]);
  const [db] = await q<{ bytes: number }>("SELECT pg_database_size(current_database())::bigint AS bytes");
  const link = (a: number, d: boolean) => `/settings/files?${a ? `age=${a}&` : ""}${d ? "done=1" : ""}`.replace(/[?&]$/, "");
  const chip = (on: boolean) => cn(buttonVariants({ variant: on ? "default" : "outline", size: "sm" }));
  return (
    <div className="max-w-4xl space-y-4">
      <Card className="space-y-1 p-4 text-sm">
        <p><strong>{sum.n}</strong> ไฟล์ รวม <strong>{fmtSize(sum.bytes)}</strong>{mine ? "" : " (เฉพาะงานที่คุณมีสิทธิ์แก้ไข)"} · ฐานข้อมูลทั้งหมด {fmtSize(db.bytes)}</p>
        <p className="text-muted-foreground">เรียงจากไฟล์ใหญ่สุดก่อน การลบเป็นการลบถาวรและกู้คืนไม่ได้ (ย้อนได้เฉพาะจากไฟล์สำรองฐานข้อมูล) การลบไฟล์ไม่ลบตัวงานหรือข้อความ</p>
      </Card>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="ตัวกรอง">
        <span className="text-sm text-muted-foreground">อายุไฟล์:</span>
        {[0, 30, 90, 180, 365].map((a) => (
          <Link key={a} href={link(a, done)} className={chip(a === age)} aria-current={a === age ? "true" : undefined}>{a ? `เกิน ${a} วัน` : "ทั้งหมด"}</Link>
        ))}
        <span className="ml-2 text-sm text-muted-foreground">งาน:</span>
        <Link href={link(age, false)} className={chip(!done)}>ทั้งหมด</Link>
        <Link href={link(age, true)} className={chip(done)}>ที่จบแล้ว</Link>
      </div>
      <Card className="overflow-hidden">
        {rows.length === 0 ? <p className="p-6 text-center text-sm text-muted-foreground">ไม่พบไฟล์ตามเงื่อนไขนี้</p> : (
          <FilesForm action={deleteAttachments} base={process.env.NEXT_PUBLIC_BASE_PATH ?? ""}
            rows={rows.map((r) => ({ id: r.id, filename: r.filename, size: r.size, created_at: fmtDate(r.created_at), item_id: r.item_id, title: r.title,
              status: STATUS_LABEL[r.status] ?? r.status, who: r.by_requester ? "ผู้แจ้ง" : (r.uploader ?? "-") }))} />
        )}
      </Card>
      {rows.length === 300 && <p className="text-sm text-muted-foreground">แสดง 300 ไฟล์แรก ลบแล้วโหลดหน้าใหม่เพื่อดูไฟล์ถัดไป</p>}
    </div>
  );
}
