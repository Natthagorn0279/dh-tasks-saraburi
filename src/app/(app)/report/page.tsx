import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listItems } from "@/lib/items";
import { STATUS_LABEL, FILTER_STATUSES, PRIORITY_LABEL, fmtDate, fmtTime, todayBkk } from "@/lib/labels";
import { StatusBadge } from "@/components/badge";
import { Select } from "@/components/ui/select";
import { DatePicker } from "@/components/ui/date-picker";

type SP = Promise<Record<string, string | undefined>>;
const isDate = (s?: string) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);

export default async function ReportPage({ searchParams }: { searchParams: SP }) {
  const u = await requireUser();
  const sp = await searchParams;
  const today = todayBkk();
  const from = isDate(sp.from) ? sp.from! : today.slice(0, 8) + "01";
  const to = isDate(sp.to) ? sp.to! : today;
  const type = sp.type === "TICKET" || sp.type === "DAILY" ? sp.type : "";
  const field = ["title", "id", "requester"].includes(sp.field ?? "") ? sp.field! : "title";
  const search = (sp.search ?? "").trim().slice(0, 100);
  const status = sp.status && sp.status in STATUS_LABEL ? sp.status : "";
  const priority = sp.priority && sp.priority in PRIORITY_LABEL ? sp.priority : "";

  // This page is about the signed-in person's own work (reported or assigned to them), for every role.
  const rows = await listItems(u, { from, to, type, status, priority, search, field, userId: u.id }, 2000);

  // group by work day, newest first
  const byDay = new Map<string, typeof rows>();
  for (const r of rows) {
    const day = byDay.get(r.work_date);
    if (day) day.push(r); else byDay.set(r.work_date, [r]);
  }
  const qs = new URLSearchParams({ from, to, ...(type && { type }), ...(status && { status }), ...(priority && { priority }), ...(search && { search, field }) }).toString();
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  const minutes = rows.reduce((s, r) => s + r.minutes_spent, 0);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight">ดูงานที่รับผิดชอบ</h1>
      <form className="card grid grid-cols-2 gap-3 no-print sm:grid-cols-3 lg:grid-cols-[minmax(0,2.3fr)_repeat(2,minmax(0,1.3fr))_repeat(3,minmax(0,0.9fr))]">
        <div className="col-span-full lg:col-span-1">
          <label className="label label-accent" htmlFor="search">ค้นหา</label>
          <div className="flex gap-2">
            <Select id="field" name="field" defaultValue={field} className="w-28 shrink-0" aria-label="ค้นหาด้วย">
              <option value="title">หัวข้อ</option>
              <option value="id">เลขคำขอ</option>
              <option value="requester">ผู้แจ้ง</option>
            </Select>
            <input id="search" name="search" defaultValue={search} className="input min-w-0 grow" />
          </div>
        </div>
        <div><label className="label label-accent" htmlFor="from">ตั้งแต่</label><DatePicker id="from" name="from" defaultValue={from} className="min-w-0" /></div>
        <div><label className="label label-accent" htmlFor="to">ถึง</label><DatePicker id="to" name="to" defaultValue={to} className="min-w-0" /></div>
        <div>
          <label className="label label-accent" htmlFor="type">ประเภท</label>
          <Select id="type" name="type" defaultValue={type} className="w-full">
            <option value="">ทั้งหมด</option><option value="TICKET">คำขอ</option><option value="DAILY">งานปกติ</option>
          </Select>
        </div>
        <div>
          <label className="label label-accent" htmlFor="status">สถานะ</label>
          <Select id="status" name="status" defaultValue={status} className="w-full">
            <option value="">ทั้งหมด</option>
            {FILTER_STATUSES.map((k) => <option key={k} value={k}>{STATUS_LABEL[k]}</option>)}
          </Select>
        </div>
        <div>
          <label className="label label-accent" htmlFor="priority">ความเร่งด่วน</label>
          <Select id="priority" name="priority" defaultValue={priority} className="w-full">
            <option value="">ทั้งหมด</option>
            {Object.entries(PRIORITY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
        </div>
        <div className="col-span-full flex flex-wrap gap-3">
          <button className="btn">แสดงรายการ</button>
          <a className="btn btn-ghost" href={`${base}/report/csv?${qs}`}>ดาวน์โหลด CSV</a>
        </div>
      </form>

      <p className="text-sm text-ink2">
        {rows.length} รายการ · รวมเวลา {Math.floor(minutes / 60)} ชม. {minutes % 60} นาที
        {rows.length >= 2000 && " · (แสดงสูงสุด 2,000 รายการ ให้ลดช่วงวันที่)"}
      </p>

      {rows.length === 0 ? (
        <p className="card text-ink2">ไม่มีรายการในช่วงที่เลือก</p>
      ) : (
        // One table for all days so every column lines up; a day row separates the groups.
        <div className="card p-0 overflow-hidden">
          <table className="stack w-full table-fixed">
            <colgroup>
              <col className="w-28" /><col className="w-24" /><col /><col className="w-48" /><col className="w-24" /><col className="w-44" />
            </colgroup>
            <thead>
              <tr><th className="th">ประเภท</th><th className="th">เวลา</th><th className="th">หัวข้อ</th><th className="th">ผู้ร้องขอ</th><th className="th">ใช้เวลา</th><th className="th">สถานะ</th></tr>
            </thead>
            {[...byDay.entries()].map(([day, items]) => (
              <tbody key={day}>
                <tr className="day bg-bg">
                  <td colSpan={6} className="td font-bold">
                    {fmtDate(day)} <span className="font-normal text-ink2">· {items.length} รายการ</span>
                  </td>
                </tr>
                {items.map((r) => (
                  <tr key={r.id}>
                    <td className="td" data-label="ประเภท">{r.type === "TICKET" ? "คำขอ" : "งานปกติ"}</td>
                    <td className="td num whitespace-nowrap" data-label="เวลา">{fmtTime(r.work_time)} น.</td>
                    <td className="td grow-title break-words"><Link className="text-brand underline" href={`/tasks/${r.id}`}>{r.title}</Link>
                      {r.category && <span className="text-ink2 font-normal"> · {r.category}</span>}</td>
                    <td className="td" data-label="ผู้ร้องขอ">
                      <span className="block font-medium">{r.requester_name || "-"}</span>
                      <span className="block text-xs text-muted-foreground">{r.requester_unit || "-"}</span>
                    </td>
                    <td className="td num whitespace-nowrap" data-label="ใช้เวลา">{r.minutes_spent ? `${r.minutes_spent} นาที` : "-"}</td>
                    <td className="td"><StatusBadge status={r.status} priority={r.priority} /></td>
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
      )}
    </div>
  );
}
