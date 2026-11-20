import Link from "next/link";
import { Inbox, Plus, Search } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { listItems, listQueue } from "@/lib/items";
import { claimTicket } from "@/app/actions";
import { STATUS_LABEL, fmtDate, fmtTime } from "@/lib/labels";
import { StatusBadge } from "@/components/badge";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/label";
import { Input, Select } from "@/components/ui/input";

type SP = Promise<Record<string, string | undefined>>;

export default async function TasksPage({ searchParams }: { searchParams: SP }) {
  const u = await requireUser();
  const sp = await searchParams;
  const [rows, queue] = await Promise.all([
    listItems(u, { type: sp.type, status: sp.status, search: sp.search }),
    listQueue(),
  ]);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight">{u.role === "STAFF" ? "งานของฉัน" : "งานทั้งหมด"}</h1>
        <Link href="/tasks/new" className={buttonVariants()}><Plus aria-hidden />บันทึกงาน</Link>
      </div>

      {queue.length > 0 && (
        <Card className="overflow-hidden border-amber-300" aria-labelledby="queue-h">
          <CardHeader className="flex-row items-center gap-2 bg-amber-50">
            <CardTitle id="queue-h">คิว Ticket ที่ยังไม่มีผู้รับ</CardTitle>
            <Badge tone="yellow">{queue.length} รายการ</Badge>
          </CardHeader>
          <table className="stack w-full">
            <tbody>
              {queue.map((r) => (
                <tr key={r.id}>
                  <td className="td grow-title"><Link className="font-medium text-primary underline" href={`/tasks/${r.id}`}>{r.title}</Link></td>
                  <td className="td whitespace-nowrap" data-label="วันที่">
                    <span className="block font-medium">{fmtDate(r.work_date)}</span>
                    <span className="num block text-xs text-muted-foreground">{fmtTime(r.work_time)} น.</span>
                  </td>
                  <td className="td" data-label="หน่วยงาน">{r.requester_unit || "-"}</td>
                  <td className="td"><StatusBadge status={r.status} priority={r.priority} /></td>
                  <td className="td act sm:text-right">
                    <form action={claimTicket.bind(null, r.id)}><Button size="sm">รับงาน</Button></form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Card>
        <form className="flex flex-wrap items-end gap-3 p-4">
          <Field accent label="ค้นหา (หัวข้อ/หน่วยงาน)" htmlFor="search" className="min-w-48 grow">
            <Input id="search" name="search" defaultValue={sp.search} />
          </Field>
          <Field accent label="ประเภท" htmlFor="type">
            <Select id="type" name="type" defaultValue={sp.type ?? ""}>
              <option value="">ทั้งหมด</option>
              <option value="TICKET">Ticket</option>
              <option value="DAILY">งานประจำวัน</option>
            </Select>
          </Field>
          <Field accent label="สถานะ" htmlFor="status">
            <Select id="status" name="status" defaultValue={sp.status ?? ""}>
              <option value="">ทั้งหมด</option>
              {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </Field>
          <Button variant="secondary"><Search aria-hidden />กรอง</Button>
        </form>
      </Card>

      <Card className="overflow-hidden">
        <table className="stack w-full">
          <thead>
            <tr><th className="th">#</th><th className="th">วันที่ / เวลา</th><th className="th">ประเภท</th><th className="th">หัวข้อ</th>
              <th className="th">หน่วยงาน</th><th className="th">สถานะ</th><th className="th">ผู้รับผิดชอบ</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="td id-col num text-muted-foreground">{r.id}</td>
                <td className="td whitespace-nowrap" data-label="วันที่">
                    <span className="block font-medium">{fmtDate(r.work_date)}</span>
                    <span className="num block text-xs text-muted-foreground">{fmtTime(r.work_time)} น.</span>
                  </td>
                <td className="td whitespace-nowrap" data-label="ประเภท">{r.type === "TICKET" ? "Ticket" : "งานประจำวัน"}</td>
                <td className="td grow-title break-words"><Link className="font-medium text-primary underline" href={`/tasks/${r.id}`}>{r.title}</Link></td>
                <td className="td" data-label="หน่วยงาน">{r.requester_unit || "-"}</td>
                <td className="td"><StatusBadge status={r.status} priority={r.priority} /></td>
                <td className="td" data-label="ผู้รับผิดชอบ">{r.assignee ?? "-"}</td>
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
