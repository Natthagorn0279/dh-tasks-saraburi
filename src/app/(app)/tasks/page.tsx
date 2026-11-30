import Link from "next/link";
import { CalendarCheck, ChevronDown, Inbox, Search } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { listItems, listQueue } from "@/lib/items";
import { q } from "@/lib/db";
import { claimTicket } from "@/app/actions";
import { STATUS_LABEL, FILTER_STATUSES, PRIORITY_LABEL, fmtDate, fmtTime } from "@/lib/labels";
import { StatusBadge } from "@/components/badge";
import { Badge } from "@/components/ui/badge";
import { Assignee } from "@/components/assignee-cell";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/label";
import { Input, Select } from "@/components/ui/input";
import { DatePicker } from "@/components/ui/date-picker";
import StatusFilter from "@/components/status-filter";

const QUEUE_LIMIT = 10; // rows shown in the waiting list before "show all"

type SP = Promise<Record<string, string | undefined>>;

export default async function TasksPage({ searchParams }: { searchParams: SP }) {
  const u = await requireUser();
  const sp = await searchParams;
  const type = sp.type ?? "TICKET"; // no filter chosen yet: show requests; "ทั้งหมด" sends type= (empty)
  // Several statuses arrive as repeated ?status= params; "DONE" (old links) is the same choice as "เสร็จสิ้น".
  const statuses = [...new Set(([sp.status ?? []].flat() as string[]).map((x) => (x === "DONE" ? "CLOSED" : x)).filter((x) => (FILTER_STATUSES as readonly string[]).includes(x)))];
  const dateOk = (s?: string) => (s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : "");
  const [rows, { rows: queue, total: queueTotal }, people, cats] = await Promise.all([
    listItems(u, { type, status: statuses, search: sp.search, field: sp.field, from: dateOk(sp.from), to: dateOk(sp.to),
      priority: sp.priority, assignee: sp.assignee, category: sp.category }),
    listQueue(sp.queue === "all" ? 100 : QUEUE_LIMIT),
    q<{ id: number; name: string }>("SELECT id, name FROM users WHERE active ORDER BY name"),
    q<{ id: number; name: string }>("SELECT id, name FROM categories WHERE active OR id = $1::int ORDER BY sort_order, name", [parseInt(sp.category ?? "", 10) || 0]), // inactive categories are hidden unless one is already selected
  ]);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok" }).format(new Date()); // YYYY-MM-DD
  const isToday = dateOk(sp.from) === today && dateOk(sp.to) === today;
  const todayQs = new URLSearchParams();
  for (const [k, v] of Object.entries(sp)) if (k !== "from" && k !== "to") for (const x of [v ?? []].flat() as string[]) if (x) todayQs.append(k, x);
  todayQs.set("from", today); todayQs.set("to", today);
  const todayHref = `/tasks?${todayQs}`;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">งานทั้งหมด</h1>
      </div>

      {queueTotal > 0 && (
        <Card className="overflow-hidden border-amber-300" aria-labelledby="queue-h">
          {/* Collapsible so a long waiting list never pushes the filters off screen; open by default. */}
          <details open>
          <summary className="flex cursor-pointer list-none items-center [&::-webkit-details-marker]:hidden gap-2 bg-amber-50 px-5 py-4">
            <h2 id="queue-h" className="text-base font-semibold">คำขอที่รอดำเนินการ</h2>
            <Badge tone="yellow">{queueTotal} รายการ</Badge>
            <span className="ml-auto inline-flex items-center gap-1 text-sm font-medium text-primary">แสดง/ซ่อน<ChevronDown className="size-4" aria-hidden /></span>
          </summary>
          <table className="stack w-full">
            <tbody>
              {queue.map((r) => (
                <tr key={r.id}>
                  <td className="td grow-title"><Link className="font-medium text-primary underline" href={`/tasks/${r.id}`}>{r.title}</Link></td>
                  <td className="td whitespace-nowrap" data-label="วันที่">
                    <span className="block font-medium">{fmtDate(r.work_date)}</span>
                    <span className="num block text-xs text-muted-foreground">{fmtTime(r.work_time)} น.</span>
                  </td>
                  <td className="td" data-label="ผู้ร้องขอ">
                    <span className="block whitespace-nowrap font-medium">{r.requester_name || "-"}</span>
                    <span className="block text-xs text-muted-foreground">{r.requester_unit || "-"}</span>
                  </td>
                  <td className="td"><StatusBadge status={r.status} priority={r.priority} /></td>
                  <td className="td whitespace-nowrap" data-label="ผู้ดำเนินการ"><Assignee id={r.assignee_id} name={r.assignee} v={r.assignee_avatar_v} empty={<span className="italic text-muted-foreground">ยังไม่มีผู้รับงาน</span>} /></td>
                  {/* Every row here is waiting, so no status text; anyone can accept it, also in place of the named assignee. */}
                  <td className="td act sm:text-right">
                    <form action={claimTicket.bind(null, r.id)}><Button size="sm" variant="outline">รับงาน</Button></form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {queueTotal > queue.length && (
            <p className="border-t border-border px-5 py-3 text-sm text-muted-foreground">
              แสดง {queue.length} จาก {queueTotal} รายการ (ใหม่สุดก่อน) <Link href="/tasks?queue=all" className="font-medium text-primary underline">แสดงทั้งหมด</Link>
            </p>
          )}
          {queue.length > QUEUE_LIMIT && (
            <p className="border-t border-border px-5 py-3 text-sm"><Link href="/tasks" className="font-medium text-primary underline">แสดงน้อยลง</Link></p>
          )}
          </details>
        </Card>
      )}

      <Card>
        <form className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <Field accent label="ค้นหา" htmlFor="search">
              <div className="flex gap-2">
                <Select id="field" name="field" defaultValue={sp.field ?? "title"} className="w-36 shrink-0" aria-label="ค้นหาด้วย">
                  <option value="title">หัวข้อ</option>
                  <option value="id">เลขคำขอ</option>
                  <option value="requester">ผู้แจ้ง</option>
                </Select>
                <Input id="search" name="search" defaultValue={sp.search} className="min-w-0 grow" />
              </div>
            </Field>
          </div>
          <Field accent label="ตั้งแต่" htmlFor="from"><DatePicker key={`f${dateOk(sp.from)}`} id="from" name="from" defaultValue={dateOk(sp.from)} max={dateOk(sp.to) || undefined} clearable /></Field>
          <Field accent label="ถึง" htmlFor="to"><DatePicker key={`t${dateOk(sp.to)}`} id="to" name="to" defaultValue={dateOk(sp.to)} min={dateOk(sp.from) || undefined} clearable /></Field>
          <Field accent label="ประเภท" htmlFor="type">
            <Select id="type" name="type" defaultValue={type}>
              <option value="">ทั้งหมด</option>
              <option value="TICKET">คำขอ</option>
              <option value="DAILY">งานปกติ</option>
            </Select>
          </Field>
          <Field accent label="สถานะ" htmlFor="status">
            <StatusFilter key={statuses.join()} selected={statuses} options={FILTER_STATUSES.map((k) => ({ value: k, label: STATUS_LABEL[k] }))} />
          </Field>
          <Field accent label="ความเร่งด่วน" htmlFor="priority">
            <Select id="priority" name="priority" defaultValue={sp.priority ?? ""}>
              <option value="">ทั้งหมด</option>
              {Object.entries(PRIORITY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </Field>
          <Field accent label="ผู้รับผิดชอบ" htmlFor="assignee">
            <Select id="assignee" name="assignee" defaultValue={sp.assignee ?? ""}>
              <option value="">ทั้งหมด</option>
              <option value="none">ยังไม่มีผู้รับงาน</option>
              {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          </Field>
          <Field accent label="หมวดหมู่" htmlFor="category">
            <Select id="category" name="category" defaultValue={sp.category ?? ""}>
              <option value="">ทั้งหมด</option>
              {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
          <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-4">
            <Button variant="secondary"><Search aria-hidden />กรอง</Button>
            <Link href={todayHref} aria-current={isToday ? "true" : undefined} className={cn(buttonVariants({ variant: "outline" }), isToday && "bg-primary/5 text-primary hover:bg-primary/10 hover:text-primary")}><CalendarCheck aria-hidden />วันนี้</Link>
            <Link href="/tasks" className={buttonVariants({ variant: "ghost" })}>ล้างตัวกรอง</Link>
          </div>
        </form>
      </Card>

      <Card className="overflow-hidden">
        <table className="stack w-full">
          <thead>
            <tr><th className="th">#</th><th className="th">วันที่ / เวลา</th><th className="th">ประเภท</th><th className="th">หัวข้อ</th>
              <th className="th">ผู้ร้องขอ</th><th className="th">สถานะ</th><th className="th">ผู้รับผิดชอบ</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="td id-col num text-muted-foreground">{r.id}</td>
                <td className="td whitespace-nowrap" data-label="วันที่">
                    <span className="block font-medium">{fmtDate(r.work_date)}</span>
                    <span className="num block text-xs text-muted-foreground">{fmtTime(r.work_time)} น.</span>
                  </td>
                <td className="td whitespace-nowrap" data-label="ประเภท">{r.type === "TICKET" ? "คำขอ" : "งานปกติ"}</td>
                <td className="td grow-title break-words"><Link className="font-medium text-primary underline" href={`/tasks/${r.id}`}>{r.title}</Link></td>
                <td className="td" data-label="ผู้ร้องขอ">
                    <span className="block whitespace-nowrap font-medium">{r.requester_name || "-"}</span>
                    <span className="block text-xs text-muted-foreground">{r.requester_unit || "-"}</span>
                  </td>
                <td className="td"><StatusBadge status={r.status} priority={r.priority} /></td>
                <td className="td whitespace-nowrap" data-label="ผู้รับผิดชอบ"><Assignee id={r.assignee_id} name={r.assignee} v={r.assignee_avatar_v} empty={r.type === "TICKET" ? <span className="italic text-muted-foreground">ยังไม่มีผู้รับงาน</span> : "-"} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <div className="flex flex-col items-center gap-2 px-4 py-12 text-center text-muted-foreground">
            <Inbox className="size-8" aria-hidden />
            <p>ไม่พบรายการ</p>
          </div>
        )}
      </Card>
      <p className="text-xs text-muted-foreground">แสดงสูงสุด 200 รายการล่าสุด</p>
    </div>
  );
}
