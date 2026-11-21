import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { AlertTriangle, CircleCheck, Hourglass, Loader, Timer } from "lucide-react";
import { StatusBadge } from "@/components/badge";
import { Assignee } from "@/components/assignee-cell";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import PersonSelect from "./person-select";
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
    q<{ name: string; tickets: number; hours: number; id: number; avatar_v: number | null }>(
      `SELECT u.name,
              count(w.id) FILTER (WHERE w.type='TICKET' AND w.status IN ('RESOLVED','CLOSED'))::int AS tickets,
              round(COALESCE(sum(w.minutes_spent),0)/60.0, 1) AS hours,
              u.id, extract(epoch FROM u.avatar_at)::bigint AS avatar_v
         FROM users u LEFT JOIN work_items w ON COALESCE(w.assignee_id, w.reporter_id) = u.id AND w.work_date >= ${since}
        WHERE u.active AND ($2::int IS NULL OR u.id = $2) GROUP BY u.id, u.name, u.avatar_at HAVING count(w.id) > 0 ORDER BY 3 DESC`, [days, uid]),
    // Unfinished tickets, most urgent then oldest first: what a manager should look at today.
    q<{ id: number; title: string; status: string; priority: string; requester_unit: string; work_date: string; assignee: string | null; assignee_id: number | null; avatar_v: number | null }>(
      `SELECT w.id, w.title, w.status, w.priority, w.requester_unit, w.work_date, a.name AS assignee, w.assignee_id, extract(epoch FROM a.avatar_at)::bigint AS avatar_v
         FROM work_items w LEFT JOIN users a ON a.id = w.assignee_id
        WHERE w.type='TICKET' AND w.status IN ('OPEN','IN_PROGRESS') AND ($1::int IS NULL OR w.assignee_id = $1 OR w.reporter_id = $1)
        ORDER BY CASE w.priority WHEN 'URGENT' THEN 0 WHEN 'HIGH' THEN 1 WHEN 'NORMAL' THEN 2 ELSE 3 END, w.created_at LIMIT 8`, [uid]),
  ]);

  const tiles = [
    { label: "รอดำเนินการ", v: kpi.open, unit: "รายการ", Icon: Hourglass, chip: "bg-orange-100 text-orange-700", hot: Number(kpi.open) > 0 },
    { label: "กำลังดำเนินการ", v: kpi.in_progress, unit: "รายการ", Icon: Loader, chip: "bg-amber-100 text-amber-700", hot: false },
    { label: `แก้ไขแล้ว (${days} วัน)`, v: kpi.resolved, unit: "รายการ", Icon: CircleCheck, chip: "bg-emerald-100 text-emerald-700", hot: false },
    { label: `เวลาแก้ไขเฉลี่ย (${days} วัน)`, v: kpi.avg_hours ?? "-", unit: "ชั่วโมง", Icon: Timer, chip: "bg-sky-100 text-sky-700", hot: false },
  ];
  const empty = <p className="py-8 text-center text-sm text-muted-foreground">ยังไม่มีข้อมูล</p>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-0.5">
          <h1 className="text-2xl font-bold tracking-tight">สรุปข้อมูล</h1>
          <p className="text-sm text-muted-foreground">{who ? `ภาพรวมงานของ ${who.name}` : "ภาพรวมงานทั้งกลุ่มงาน"} · ย้อนหลัง {days} วัน</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1 rounded-lg border border-border bg-card p-1 shadow-xs" role="group" aria-label="ช่วงเวลา">
            {[7, 30, 90].map((n) => (
              <Link key={n} href={`/dashboard?days=${n}${uid ? `&user=${uid}` : ""}`} aria-current={n === days ? "page" : undefined}
                className={cn(buttonVariants({ variant: n === days ? "default" : "ghost", size: "sm" }), "h-7 px-3 max-sm:h-9")}>{n} วัน</Link>
            ))}
          </div>
          <PersonSelect days={days} value={uid} people={people} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map(({ label, v, unit, Icon, chip, hot }) => (
          <Card key={label} className={cn("flex items-center gap-3 p-4", hot && "border-orange-300 bg-orange-50/60")}>
            <span className={cn("grid size-11 shrink-0 place-items-center rounded-xl", chip)}><Icon className="size-5" aria-hidden /></span>
            <div className="min-w-0">
              <p className="text-sm text-muted-foreground">{label}</p>
              <p className="text-3xl font-bold leading-tight tabular-nums">{v} <span className="text-sm font-normal text-muted-foreground">{unit}</span></p>
            </div>
          </Card>
        ))}
      </div>

      {urgent.length > 0 && (
        <Card className="overflow-hidden">
          <CardHeader className="flex-row items-center gap-2">
            <AlertTriangle className="size-4 text-orange-600" aria-hidden />
            <CardTitle>คำขอค้างที่ควรดูก่อน</CardTitle>
          </CardHeader>
          <table className="stack w-full">
            <tbody>
              {urgent.map((r) => (
                <tr key={r.id}>
                  <td className="td grow-title"><Link className="font-medium text-primary underline" href={`/tasks/${r.id}`}>{r.title}</Link></td>
                  <td className="td" data-label="หน่วยงาน">{r.requester_unit || "-"}</td>
                  <td className="td" data-label="ผู้รับผิดชอบ"><Assignee id={r.assignee_id} name={r.assignee} v={r.avatar_v} empty={<span className="italic text-muted-foreground">ยังไม่มีผู้รับงาน</span>} /></td>
                  <td className="td"><StatusBadge status={r.status} priority={r.priority} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Card>
        <CardHeader><CardTitle>ปริมาณงานรายวัน</CardTitle><p className="text-sm text-muted-foreground">คำขอใหม่เทียบกับงานปกติที่บันทึก</p></CardHeader>
        <CardContent><DailyChart data={daily} /></CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>คำขอแยกตามหมวดหมู่</CardTitle></CardHeader>
          <CardContent>{cats.length ? <HBar data={cats} unit="รายการ" color="var(--series-3)" /> : empty}</CardContent>
        </Card>
        {!who && (
          <Card>
            <CardHeader><CardTitle>ชั่วโมงทำงานรวมแยกตามเจ้าหน้าที่</CardTitle></CardHeader>
            <CardContent>{staff.length ? <HBar data={staff.map((s) => ({ name: s.name, value: s.hours }))} unit="ชม." color="var(--series-1)" /> : empty}</CardContent>
          </Card>
        )}
      </div>

      {!who && (
        <Card className="overflow-hidden">
          <CardHeader><CardTitle>สรุปรายบุคคล</CardTitle></CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr><th className="th">เจ้าหน้าที่</th><th className="th">คำขอที่แก้ไขแล้ว</th><th className="th">ชั่วโมงรวม</th></tr></thead>
              <tbody>{staff.map((s) => <tr key={s.id}><td className="td font-medium"><Assignee id={s.id} name={s.name} v={s.avatar_v} /></td><td className="td num">{s.tickets}</td><td className="td num">{s.hours}</td></tr>)}</tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
