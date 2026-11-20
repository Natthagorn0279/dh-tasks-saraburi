import { requireUser } from "@/lib/auth";
import { listItems } from "@/lib/items";
import { q } from "@/lib/db";
import { fmtDate, todayBkk } from "@/lib/labels";
import { CalendarDays } from "lucide-react";
import { TaskCard } from "@/components/task-card";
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
  const userId = u.role !== "STAFF" ? Number(sp.user) || undefined : undefined;

  const [rows, staff] = await Promise.all([
    listItems(u, { from, to, type, userId }, 2000),
    u.role === "STAFF" ? [] : q<{ id: number; name: string }>("SELECT id, name FROM users WHERE active ORDER BY name"),
  ]);

  // group by work day, newest first
  const byDay = new Map<string, typeof rows>();
  for (const r of rows) {
    const day = byDay.get(r.work_date);
    if (day) day.push(r); else byDay.set(r.work_date, [r]);
  }
  const qs = new URLSearchParams({ from, to, ...(type && { type }), ...(userId && { user: String(userId) }) }).toString();
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  const minutes = rows.reduce((s, r) => s + r.minutes_spent, 0);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">รายงานกิจกรรม</h1>
      <form className="card flex flex-wrap gap-3 items-end no-print">
        <div><label className="label" htmlFor="from">ตั้งแต่</label><DatePicker id="from" name="from" defaultValue={from} /></div>
        <div><label className="label" htmlFor="to">ถึง</label><DatePicker id="to" name="to" defaultValue={to} /></div>
        <div>
          <label className="label" htmlFor="type">ประเภท</label>
          <Select id="type" name="type" defaultValue={type} className="w-40">
            <option value="">ทั้งหมด</option><option value="TICKET">Ticket</option><option value="DAILY">งานประจำวัน</option>
          </Select>
        </div>
        {u.role !== "STAFF" && (
          <div>
            <label className="label" htmlFor="user">เจ้าหน้าที่</label>
            <Select id="user" name="user" defaultValue={userId ?? ""} className="w-48">
              <option value="">ทั้งหมด</option>
              {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          </div>
        )}
        <button className="btn">แสดงรายงาน</button>
        <a className="btn btn-ghost" href={`${base}/report/csv?${qs}`}>ดาวน์โหลด CSV</a>
      </form>

      <p className="text-sm text-ink2">
        {rows.length} รายการ · รวมเวลา {Math.floor(minutes / 60)} ชม. {minutes % 60} นาที
        {rows.length >= 2000 && " · (แสดงสูงสุด 2,000 รายการ ให้ลดช่วงวันที่)"}
      </p>

      {rows.length === 0 ? (
        <p className="card text-ink2">ไม่มีรายการในช่วงที่เลือก</p>
      ) : (
        // One block per day: a heading, then that day's cards.
        <div className="space-y-6">
          {[...byDay.entries()].map(([day, items]) => (
            <section key={day} aria-label={fmtDate(day)}>
              <h2 className="mb-3 flex items-center gap-2 font-bold">
                <CalendarDays className="size-4 text-muted-foreground" aria-hidden />{fmtDate(day)}
                <span className="text-sm font-normal text-muted-foreground">· {items.length} รายการ</span>
              </h2>
              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {items.map((r) => <TaskCard key={r.id} r={r} showDate={false} />)}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
