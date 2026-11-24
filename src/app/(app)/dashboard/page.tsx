import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { AlertTriangle, CircleCheck, Hourglass, Loader, Timer } from "lucide-react";
import { StatusBadge } from "@/components/badge";
import { Assignee } from "@/components/assignee-cell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { fmtDate, todayBkk } from "@/lib/labels";
import { Stars } from "@/components/star-rating";
import PersonSelect from "./person-select";
import RangeForm from "./range-form";
import KindSelect from "./kind-select";
import { DailyChart, HBar } from "./charts";

type SP = Promise<Record<string, string | undefined>>;

export default async function DashboardPage({ searchParams }: { searchParams: SP }) {
  await requireUser();
  const sp = await searchParams;
  // Range: a preset (days=7/30/90) or a custom from/to pair (max one year, never in the future).
  const isDate = (v?: string) => !!v && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
  const addDays = (s: string, n: number) => new Date(Date.parse(`${s}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
  const today = todayBkk();
  const custom = isDate(sp.from) && isDate(sp.to);
  const preset = [7, 30, 90].includes(Number(sp.days)) ? Number(sp.days) : 30;
  let to = custom ? (sp.to! > today ? today : sp.to!) : today;
  let from = custom ? sp.from! : addDays(today, -(preset - 1));
  if (from > to) [from, to] = [to, from];
  if (from < addDays(to, -365)) from = addDays(to, -365);
  const days = Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1;
  const rangeQ = `from=${from}&to=${to}`;
  // View: the whole team (default) or one person's work (items they hold or recorded).
  const people = await q<{ id: number; name: string }>("SELECT id, name FROM users WHERE active ORDER BY name");
  const picked = Number(sp.user);
  const who = people.find((p) => p.id === picked);
  const uid = who ? who.id : null;
  const kind = sp.kind === "TICKET" || sp.kind === "DAILY" ? sp.kind : ""; // list filter: "" = all work
  const mine = (a = "") => `($2::int IS NULL OR ${a}assignee_id = $2 OR ${a}reporter_id = $2)`;
  // work_date is a Bangkok calendar date; the pool timezone is Asia/Bangkok. $1 = first day, $3 = last day.
  const between = (col: string) => `${col} BETWEEN $1::date AND $3::date`;

  const [[kpi], daily, cats, staff, urgent, [rate], comments, list] = await Promise.all([
    q<{ open: number; in_progress: number; resolved: number; avg_hours: number | null }>(
      `SELECT count(*) FILTER (WHERE type='TICKET' AND status='OPEN')::int AS open,
              count(*) FILTER (WHERE type='TICKET' AND status='IN_PROGRESS')::int AS in_progress,
              count(*) FILTER (WHERE type='TICKET' AND ${between('resolved_at::date')})::int AS resolved,
              round((avg(extract(epoch FROM resolved_at - created_at)/3600)
                FILTER (WHERE type='TICKET' AND ${between('resolved_at::date')}))::numeric, 1) AS avg_hours
         FROM work_items WHERE ${mine()}`, [from, uid, to]),
    q<{ day: string; tickets: number; daily: number }>(
      `SELECT g::date::text AS day,
              count(w.id) FILTER (WHERE w.type='TICKET')::int AS tickets,
              count(w.id) FILTER (WHERE w.type='DAILY')::int AS daily
         FROM generate_series($1::date, $3::date, '1 day') g
         LEFT JOIN work_items w ON w.work_date = g::date AND ${mine("w.")}
        GROUP BY g ORDER BY g`, [from, uid, to]),
    q<{ name: string; value: number }>(
      `SELECT COALESCE(c.name,'ไม่ระบุ') AS name, count(*)::int AS value
         FROM work_items w LEFT JOIN categories c ON c.id = w.category_id
        WHERE w.type='TICKET' AND ${between('w.work_date')} AND ${mine("w.")} GROUP BY 1 ORDER BY 2 DESC LIMIT 10`, [from, uid, to]),
    // assigned = tickets in the range held by this person; in_progress = tickets they hold that are IN_PROGRESS right now (like the KPI tile, not tied to the range).
    q<{ name: string; assigned: number; in_progress: number; tickets: number; hours: number; id: number; avatar_v: number | null }>(
      `SELECT u.name,
              count(w.id) FILTER (WHERE w.type='TICKET' AND w.assignee_id = u.id)::int AS assigned,
              ip.n AS in_progress,
              count(w.id) FILTER (WHERE w.type='TICKET' AND w.status IN ('RESOLVED','CLOSED'))::int AS tickets,
              round(COALESCE(sum(w.minutes_spent),0)/60.0, 1) AS hours,
              u.id, extract(epoch FROM u.avatar_at)::bigint AS avatar_v
         FROM users u LEFT JOIN work_items w ON COALESCE(w.assignee_id, w.reporter_id) = u.id AND ${between('w.work_date')}
         CROSS JOIN LATERAL (SELECT count(*)::int AS n FROM work_items i WHERE i.type='TICKET' AND i.status='IN_PROGRESS' AND i.assignee_id = u.id) ip
        WHERE u.active AND ($2::int IS NULL OR u.id = $2) GROUP BY u.id, u.name, u.avatar_at, ip.n
       HAVING count(w.id) > 0 OR ip.n > 0 ORDER BY assigned DESC, hours DESC`, [from, uid, to]),
    // Unfinished tickets, most urgent then oldest first: what a manager should look at today.
    q<{ id: number; title: string; status: string; priority: string; requester_unit: string; work_date: string; assignee: string | null; assignee_id: number | null; avatar_v: number | null }>(
      `SELECT w.id, w.title, w.status, w.priority, w.requester_unit, w.work_date, a.name AS assignee, w.assignee_id, extract(epoch FROM a.avatar_at)::bigint AS avatar_v
         FROM work_items w LEFT JOIN users a ON a.id = w.assignee_id
        WHERE w.type='TICKET' AND w.status IN ('OPEN','IN_PROGRESS') AND ($1::int IS NULL OR w.assignee_id = $1 OR w.reporter_id = $1)
        ORDER BY CASE w.priority WHEN 'URGENT' THEN 0 WHEN 'HIGH' THEN 1 WHEN 'NORMAL' THEN 2 ELSE 3 END, w.created_at LIMIT 8`, [uid]),
    // Requester satisfaction for tickets rated inside the range.
    q<{ n: number; avg: number | null; c1: number; c2: number; c3: number; c4: number; c5: number }>(
      `SELECT count(rating)::int AS n, round(avg(rating)::numeric, 2) AS avg,
              count(*) FILTER (WHERE rating=1)::int AS c1, count(*) FILTER (WHERE rating=2)::int AS c2, count(*) FILTER (WHERE rating=3)::int AS c3,
              count(*) FILTER (WHERE rating=4)::int AS c4, count(*) FILTER (WHERE rating=5)::int AS c5
         FROM work_items WHERE type='TICKET' AND rating IS NOT NULL AND ${between('rated_at::date')} AND ${mine()}`, [from, uid, to]),
    q<{ id: number; rating: number; rating_comment: string; rated_at: string }>(
      `SELECT id, rating, rating_comment, rated_at FROM work_items
        WHERE type='TICKET' AND rating IS NOT NULL AND rating_comment <> '' AND ${between('rated_at::date')} AND ${mine()}
        ORDER BY rated_at DESC LIMIT 5`, [from, uid, to]),
    // One person's view only: their requests and routine work in the range, newest first.
    uid ? q<{ id: number; type: string; title: string; status: string; priority: string; requester_unit: string; work_date: string }>(
      `SELECT id, type, title, status, priority, requester_unit, work_date FROM work_items
        WHERE ($4::text = '' OR type = $4::text) AND ${between('work_date')} AND ${mine()}
        ORDER BY work_date DESC, id DESC LIMIT 50`, [from, uid, to, kind]) : Promise.resolve([]),
  ]);
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, c: rate[`c${n}` as "c1"] }));

  const tiles = [
    { label: "รอดำเนินการ", v: kpi.open, unit: "รายการ", Icon: Hourglass, chip: "bg-orange-100 text-orange-700", hot: Number(kpi.open) > 0 },
    { label: "กำลังดำเนินการ", v: kpi.in_progress, unit: "รายการ", Icon: Loader, chip: "bg-amber-100 text-amber-700", hot: false },
    { label: `ดำเนินการแล้ว (${days} วัน)`, v: kpi.resolved, unit: "รายการ", Icon: CircleCheck, chip: "bg-emerald-100 text-emerald-700", hot: false },
    { label: `เวลาแก้ไขเฉลี่ย (${days} วัน)`, v: kpi.avg_hours ?? "-", unit: "ชั่วโมง", Icon: Timer, chip: "bg-sky-100 text-sky-700", hot: false },
  ];
  const empty = <p className="py-8 text-center text-sm text-muted-foreground">ยังไม่มีข้อมูล</p>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-0.5">
          <h1 className="text-2xl font-bold tracking-tight">สรุปข้อมูล</h1>
          <p className="text-sm text-muted-foreground">{who ? `ภาพรวมงานของ ${who.name}` : "ภาพรวมงานทั้งกลุ่มงาน"} · {custom ? `${fmtDate(from)} – ${fmtDate(to)}` : `ย้อนหลัง ${days} วัน`}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <RangeForm from={from} to={to} max={today} user={uid} />
          <PersonSelect range={rangeQ} value={uid} people={people} />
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

      <div className={cn("grid gap-4", !who && "lg:grid-cols-2")}>
        <Card>
          <CardHeader><CardTitle>คำขอแยกตามหมวดหมู่</CardTitle></CardHeader>
          <CardContent>{cats.length ? <HBar data={cats} unit="รายการ" color="var(--series-3)" /> : empty}</CardContent>
        </Card>
        {!who && (
          <Card>
            <CardHeader><CardTitle>คำขอแยกตามผู้ดำเนินการ</CardTitle></CardHeader>
            <CardContent>{staff.some((s) => s.assigned > 0) ? <HBar data={staff.filter((s) => s.assigned > 0).map((s) => ({ name: s.name, value: s.assigned }))} unit="รายการ" color="var(--series-1)" /> : empty}</CardContent>
          </Card>
        )}
      </div>

      <Card>
        <CardHeader><CardTitle>ความพึงพอใจของผู้แจ้ง</CardTitle><p className="text-sm text-muted-foreground">คะแนนที่ผู้แจ้งให้หลังงานเสร็จ (1-5 ดาว)</p></CardHeader>
        <CardContent>
          {rate.n === 0 ? empty : (
            <div className="grid gap-6 md:grid-cols-[auto_1fr]">
              <div className="space-y-1 md:pr-6">
                <p className="text-4xl font-bold tabular-nums">{rate.avg}<span className="text-base font-normal text-muted-foreground"> / 5</span></p>
                <Stars value={Number(rate.avg)} className="[&_svg]:size-5" />
                <p className="text-sm text-muted-foreground">จาก {rate.n} คำขอที่ให้คะแนน</p>
              </div>
              <div className="space-y-4">
                <ul className="space-y-1.5" aria-label="จำนวนคำขอแยกตามคะแนน">
                  {dist.map(({ n, c }) => (
                    <li key={n} className="flex items-center gap-3 text-sm">
                      <span className="w-12 shrink-0 tabular-nums text-muted-foreground">{n} ดาว</span>
                      <span className="h-2.5 grow overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-amber-400" style={{ width: `${(c / rate.n) * 100}%` }} /></span>
                      <span className="w-8 shrink-0 text-right tabular-nums">{c}</span>
                    </li>
                  ))}
                </ul>
                {comments.length > 0 && (
                  <ul className="space-y-2 border-t border-border pt-3">
                    {comments.map((c) => (
                      <li key={c.id} className="text-sm">
                        <Link href={`/tasks/${c.id}`} className="flex items-center gap-2 font-medium text-primary underline"><Stars value={c.rating} /> #{c.id}</Link>
                        <p className="whitespace-pre-wrap break-words text-muted-foreground">{c.rating_comment}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {who && (
        <Card className="overflow-hidden">
          <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle>งานที่รับผิดชอบของ {who.name}</CardTitle>
              <p className="text-sm text-muted-foreground">คำขอที่รับผิดชอบหรืองานที่บันทึก ในช่วงวันที่ที่เลือก{list.length === 50 ? " (แสดง 50 รายการล่าสุด)" : ""}</p>
            </div>
            <KindSelect range={rangeQ} user={who.id} value={kind} />
          </CardHeader>
          {list.length === 0 ? empty : (
            <table className="stack w-full">
              <tbody>
                {list.map((r) => (
                  <tr key={r.id}>
                    <td className="td grow-title"><Link className="font-medium text-primary underline" href={`/tasks/${r.id}`}>{r.title}</Link></td>
                    <td className="td whitespace-nowrap" data-label="ประเภท">{r.type === "TICKET" ? "คำขอ" : "งานปกติ"}</td>
                    <td className="td" data-label="หน่วยงาน">{r.requester_unit || "-"}</td>
                    <td className="td" data-label="วันที่">{fmtDate(r.work_date)}</td>
                    <td className="td"><StatusBadge status={r.status} priority={r.priority} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      )}

      {!who && staff.length > 0 && (
        <Card className="overflow-hidden">
          <CardHeader><CardTitle>สรุปรายบุคคล</CardTitle></CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr><th className="th">เจ้าหน้าที่</th><th className="th">คำขอที่รับผิดชอบ</th><th className="th">คำขอที่กำลังดำเนินการ</th><th className="th">คำขอที่ดำเนินการแล้ว</th><th className="th">ชั่วโมงรวม</th></tr></thead>
              <tbody>{staff.map((s) => <tr key={s.id}><td className="td font-medium"><Assignee id={s.id} name={s.name} v={s.avatar_v} /></td><td className="td num">{s.assigned}</td><td className="td num">{s.in_progress}</td><td className="td num">{s.tickets}</td><td className="td num">{s.hours}</td></tr>)}</tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
