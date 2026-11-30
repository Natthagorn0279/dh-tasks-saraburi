import Link from "next/link";
import { redirect } from "next/navigation";
import { BellDot } from "lucide-react";
import { q } from "@/lib/db";
import { empNames } from "@/lib/intranet";
import { getRequester } from "@/lib/requester";
import { STATUS_LABEL, FILTER_STATUSES, fmtDate, fmtDateTime, fmtTime } from "@/lib/labels";
import { PublicHeader } from "@/components/public-header";
import { StatusBadge } from "@/components/badge";
import { Select } from "@/components/ui/select";
import { DatePicker } from "@/components/ui/date-picker";

export const dynamic = "force-dynamic";
export const metadata = { title: "ติดตามงาน – กลุ่มงานสุขภาพดิจิทัล" };

type Req = { id: number; title: string; status: string; priority: string; category: string | null; assignee: string | null;
  work_date: string; work_time: string; staff_update_at: string | null };
type SP = Promise<Record<string, string | undefined>>;
const isDate = (s?: string) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);

// Public page, signed in with the intranet EmpID: lists every request filed under that ID, grouped by day like the staff "งานที่รับผิดชอบ" page.
export default async function TrackPage({ searchParams }: { searchParams: SP }) {
  const emp = await getRequester();
  if (!emp) redirect("/signin?next=/track");
  const sp = await searchParams;
  const from = isDate(sp.from) ? sp.from! : "";
  const to = isDate(sp.to) ? sp.to! : "";
  const status = sp.status && (FILTER_STATUSES as readonly string[]).includes(sp.status) ? sp.status : "";
  const [items, names] = await Promise.all([
    // staff_update_at is set only when staff did something (status change, message, file) the requester has not opened yet.
    q<Req>(`SELECT * FROM (
              SELECT w.id, w.title, w.status, w.priority, c.name AS category, a.name AS assignee, w.work_date::text AS work_date,
                     w.work_time::text AS work_time,
                     CASE WHEN s.su IS NOT NULL AND (w.requester_seen_at IS NULL OR s.su > w.requester_seen_at) THEN s.su END AS staff_update_at
                FROM work_items w
                LEFT JOIN categories c ON c.id = w.category_id
                LEFT JOIN users a ON a.id = w.assignee_id
                CROSS JOIN LATERAL (SELECT GREATEST(
                  (SELECT max(l.changed_at) FROM work_item_status_log l WHERE l.work_item_id = w.id AND l.changed_by IS NOT NULL),
                  (SELECT max(n.created_at) FROM work_item_notes n WHERE n.work_item_id = w.id),
                  (SELECT max(f.created_at) FROM attachments f WHERE f.work_item_id = w.id AND NOT f.by_requester)) AS su) s
               WHERE w.type = 'TICKET' AND w.requester_emp_id = $1
                 AND ($2 = '' OR w.work_date >= $2::date) AND ($3 = '' OR w.work_date <= $3::date) AND ($4 = '' OR w.status = $4)
            ) x ORDER BY work_date DESC, work_time DESC, id DESC LIMIT 300`, [emp, from, to, status]),
    empNames([emp]),
  ]);
  const byDay = new Map<string, Req[]>();
  for (const r of items) {
    const day = byDay.get(r.work_date);
    if (day) day.push(r); else byDay.set(r.work_date, [r]);
  }
  const updated = items.filter((r) => r.staff_update_at).length;
  return (
    <>
      <PublicHeader />
      <main className="mx-auto max-w-4xl space-y-4 px-4 py-8">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">ติดตามงาน</h1>
          <p className="text-muted-foreground">คำขอทั้งหมดของ <strong className="text-foreground">{names.get(emp) ?? emp}</strong> (รหัส {emp}) กดที่หัวข้อเพื่อดูรายละเอียด</p>
        </div>
        <form className="card grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div><label className="label label-accent" htmlFor="from">ตั้งแต่</label><DatePicker key={`f${from}`} id="from" name="from" defaultValue={from} max={to || undefined} clearable className="min-w-0" /></div>
          <div><label className="label label-accent" htmlFor="to">ถึง</label><DatePicker key={`t${to}`} id="to" name="to" defaultValue={to} min={from || undefined} clearable className="min-w-0" /></div>
          <div className="col-span-2 sm:col-span-1">
            <label className="label label-accent" htmlFor="status">สถานะ</label>
            <Select id="status" name="status" defaultValue={status} className="w-full">
              <option value="">ทั้งหมด</option>
              {FILTER_STATUSES.map((k) => <option key={k} value={k}>{STATUS_LABEL[k]}</option>)}
            </Select>
          </div>
          <div className="col-span-full flex flex-wrap gap-3">
            <button className="btn">แสดงรายการ</button>
            <Link className="btn btn-ghost" href="/track">ล้างตัวกรอง</Link>
          </div>
        </form>

        <p className="text-sm text-ink2">
          {items.length} รายการ
          {updated > 0 && <span className="font-medium text-primary"> · มีการอัปเดตจากเจ้าหน้าที่ {updated} รายการ</span>}
        </p>

        {items.length === 0 ? (
          <p className="card text-ink2">ไม่พบคำขอตามที่เลือก</p>
        ) : (
          <div className="card overflow-hidden p-0">
            <table className="stack w-full table-fixed">
              <colgroup><col className="w-24" /><col /><col className="w-40" /><col className="w-44" /></colgroup>
              <thead><tr><th className="th">เวลา</th><th className="th">หัวข้อ</th><th className="th">ผู้ดำเนินการ</th><th className="th">สถานะ</th></tr></thead>
              {[...byDay.entries()].map(([day, rows]) => (
                <tbody key={day}>
                  <tr className="day bg-bg">
                    <td colSpan={4} className="td font-bold">{fmtDate(day)} <span className="font-normal text-ink2">· {rows.length} รายการ</span></td>
                  </tr>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td className="td num whitespace-nowrap" data-label="เวลา">{fmtTime(r.work_time)} น.</td>
                      <td className="td grow-title break-words">
                        <Link className="font-medium text-primary underline" href={`/track/${r.id}`}><span className="num">#{r.id}</span> {r.title}</Link>
                        {r.category && <span className="font-normal text-ink2"> · {r.category}</span>}
                        {r.staff_update_at && (
                          <span className="mt-1 flex items-center gap-1.5 text-xs font-medium text-primary">
                            <BellDot className="size-3.5 shrink-0" aria-hidden />มีการอัปเดตจากเจ้าหน้าที่ · {fmtDateTime(r.staff_update_at)}
                          </span>
                        )}
                      </td>
                      <td className="td" data-label="ผู้ดำเนินการ">{r.assignee ?? <span className="italic text-muted-foreground">ยังไม่มีผู้รับงาน</span>}</td>
                      <td className="td"><StatusBadge status={r.status} priority={r.priority} /></td>
                    </tr>
                  ))}
                </tbody>
              ))}
            </table>
          </div>
        )}
        {items.length >= 300 && <p className="text-xs text-muted-foreground">แสดงสูงสุด 300 รายการล่าสุด ให้ลดช่วงวันที่</p>}
      </main>
    </>
  );
}
