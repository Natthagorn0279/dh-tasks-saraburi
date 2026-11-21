import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { StatusBadge } from "@/components/badge";
import { Select } from "@/components/ui/select";
import { DailyChart, HBar } from "./charts";

type SP = Promise<Record<string, string | undefined>>;

export default async function DashboardPage({ searchParams }: { searchParams: SP }) {
  await requireUser();
  const d = Number((await searchParams).days);
  const days = [7, 30, 90].includes(d) ? d : 30;
  // View: the whole team (default) or one person's work (items they hold or recorded).
  const people = await q<{ id: number; name: string }>("SELECT id, name FROM users WHERE active ORDER BY name");
  const picked = Number((await searchParams).user);
  const who = people.find((p) => p.id === picked);
  const uid = who ? who.id : null;
  const mine = (a = "") => `($2::int IS NULL OR ${a}assignee_id = $2 OR ${a}reporter_id = $2)`;
  // work_date is a Bangkok calendar date; the pool timezone is Asia/Bangkok
  const since = `(now()::date - ($1::int - 1))`;

  const [[kpi], daily, cats, staff, urgent] = await Promise.all([
    q<{ open: number; in_progress: number; resolved: number; avg_hours: number | null }>(
      `SELECT count(*) FILTER (WHERE type='TICKET' AND status='OPEN')::int AS open,
              count(*) FILTER (WHERE type='TICKET' AND status='IN_PROGRESS')::int AS in_progress,
              count(*) FILTER (WHERE type='TICKET' AND resolved_at::date >= ${since})::int AS resolved,
              round((avg(extract(epoch FROM resolved_at - created_at)/3600)
                FILTER (WHERE type='TICKET' AND resolved_at::date >= ${since}))::numeric, 1) AS avg_hours
         FROM work_items WHERE ${mine()}`, [days, uid]),
    q<{ day: string; tickets: number; daily: number }>(
      `SELECT g::date::text AS day,
              count(w.id) FILTER (WHERE w.type='TICKET')::int AS tickets,
              count(w.id) FILTER (WHERE w.type='DAILY')::int AS daily
         FROM generate_series(${since}, now()::date, '1 day') g
         LEFT JOIN work_items w ON w.work_date = g::date AND ${mine("w.")}
        GROUP BY g ORDER BY g`, [days, uid]),
    q<{ name: string; value: number }>(
      `SELECT COALESCE(c.name,'ไม่ระบุ') AS name, count(*)::int AS value
         FROM work_items w LEFT JOIN categories c ON c.id = w.category_id
        WHERE w.type='TICKET' AND w.work_date >= ${since} AND ${mine("w.")} GROUP BY 1 ORDER BY 2 DESC LIMIT 10`, [days, uid]),
    q<{ name: string; tickets: number; hours: number }>(
      `SELECT u.name,
              count(w.id) FILTER (WHERE w.type='TICKET' AND w.status IN ('RESOLVED','CLOSED'))::int AS tickets,
              round(COALESCE(sum(w.minutes_spent),0)/60.0, 1) AS hours
         FROM users u LEFT JOIN work_items w ON COALESCE(w.assignee_id, w.reporter_id) = u.id AND w.work_date >= ${since}
        WHERE u.active AND ($2::int IS NULL OR u.id = $2) GROUP BY u.id, u.name HAVING count(w.id) > 0 ORDER BY 3 DESC`, [days, uid]),
    // Unfinished tickets, most urgent then oldest first: what a manager should look at today.
    q<{ id: number; title: string; status: string; priority: string; requester_unit: string; work_date: string; assignee: string | null }>(
      `SELECT w.id, w.title, w.status, w.priority, w.requester_unit, w.work_date, a.name AS assignee
         FROM work_items w LEFT JOIN users a ON a.id = w.assignee_id
        WHERE w.type='TICKET' AND w.status IN ('OPEN','IN_PROGRESS') AND ($1::int IS NULL OR w.assignee_id = $1 OR w.reporter_id = $1)
        ORDER BY CASE w.priority WHEN 'URGENT' THEN 0 WHEN 'HIGH' THEN 1 WHEN 'NORMAL' THEN 2 ELSE 3 END, w.created_at LIMIT 8`, [uid]),
  ]);

  const tiles = [
    ["รอดำเนินการ", kpi.open, "รายการ"],
    ["กำลังดำเนินการ", kpi.in_progress, "รายการ"],
    [`แก้ไขแล้ว (${days} วัน)`, kpi.resolved, "รายการ"],
    [`เวลาแก้ไขเฉลี่ย (${days} วัน)`, kpi.avg_hours ?? "-", "ชั่วโมง"],
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-bold">Dashboard{who && <span className="font-normal text-ink2"> · {who.name}</span>}</h1>
        <form className="flex items-center gap-2">
          <input type="hidden" name="days" value={days} />
          <Select name="user" defaultValue={uid ?? ""} className="w-52" aria-label="มุมมอง">
            <option value="">ทั้งกลุ่มงาน</option>
            {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
          <button className="btn btn-ghost">แสดง</button>
        </form>
        <div className="flex gap-2 ml-auto">
          {[7, 30, 90].map((n) => (
            <Link key={n} href={`/dashboard?days=${n}${uid ? `&user=${uid}` : ""}`} aria-current={n === days ? "page" : undefined}
              className={`btn ${n === days ? "" : "btn-ghost"} inline-flex items-center`}>{n} วัน</Link>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {tiles.map(([label, v, unit], i) => (
          <div key={String(label)} className={`card ${i === 0 && Number(v) > 0 ? "tile-warn" : ""}`}>
            <div className="text-sm text-ink2">{label}</div>
            <div className="text-3xl font-bold tabular-nums">{v} <span className="text-sm font-normal text-ink2">{unit}</span></div>
          </div>
        ))}
      </div>

      {urgent.length > 0 && (
        <section className="card p-0 overflow-hidden">
          <h2 className="font-semibold px-3 py-2 border-b border-line">คำขอค้างที่ควรดูก่อน</h2>
          <table className="stack w-full">
            <tbody>
              {urgent.map((r) => (
                <tr key={r.id}>
                  <td className="td grow-title"><Link className="text-brand underline" href={`/tasks/${r.id}`}>{r.title}</Link></td>
                  <td className="td" data-label="หน่วยงาน">{r.requester_unit || "-"}</td>
                  <td className="td" data-label="ผู้รับผิดชอบ">{r.assignee ?? <span className="italic text-muted-foreground">ยังไม่มีผู้รับงาน</span>}</td>
                  <td className="td"><StatusBadge status={r.status} priority={r.priority} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <section className="card"><h2 className="font-semibold mb-2">ปริมาณงานรายวัน</h2><DailyChart data={daily} /></section>

      <div className="grid lg:grid-cols-2 gap-4">
        <section className="card"><h2 className="font-semibold mb-2">คำขอแยกตามหมวดหมู่</h2>
          {cats.length ? <HBar data={cats} unit="รายการ" /> : <p className="text-ink2 text-sm">ยังไม่มีข้อมูล</p>}</section>
        {!who && <section className="card"><h2 className="font-semibold mb-2">ชั่วโมงทำงานรวมแยกตามเจ้าหน้าที่</h2>
          {staff.length ? <HBar data={staff.map((s) => ({ name: s.name, value: s.hours }))} unit="ชม." color="var(--series-1)" /> : <p className="text-ink2 text-sm">ยังไม่มีข้อมูล</p>}</section>}
      </div>

      {!who && <section className="card overflow-x-auto p-0">
        <h2 className="font-semibold px-3 py-2">สรุปรายบุคคล (ตารางข้อมูล)</h2>
        <table className="w-full text-sm">
          <thead><tr><th className="th">เจ้าหน้าที่</th><th className="th">คำขอที่แก้ไขแล้ว</th><th className="th">ชั่วโมงรวม</th></tr></thead>
          <tbody>{staff.map((s) => <tr key={s.name}><td className="td">{s.name}</td><td className="td num">{s.tickets}</td><td className="td num">{s.hours}</td></tr>)}</tbody>
        </table>
      </section>}
    </div>
  );
}
