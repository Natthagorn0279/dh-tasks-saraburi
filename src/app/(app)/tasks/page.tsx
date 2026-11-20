import Link from "next/link";
import { Inbox, Plus, Search } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { listItems, listQueue } from "@/lib/items";
import { claimTicket } from "@/app/actions";
import { STATUS_LABEL } from "@/lib/labels";
import { TaskCard } from "@/components/task-card";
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
        <Card className="overflow-hidden border-amber-300 bg-amber-50/40" aria-labelledby="queue-h">
          <CardHeader className="flex-row items-center gap-2 bg-amber-50">
            <CardTitle id="queue-h">คิว Ticket ที่ยังไม่มีผู้รับ</CardTitle>
            <Badge tone="yellow">{queue.length} รายการ</Badge>
          </CardHeader>
          <div className="grid gap-3 p-4 md:grid-cols-2 lg:grid-cols-3">
            {queue.map((r) => (
              <TaskCard key={r.id} r={r} action={<form action={claimTicket.bind(null, r.id)}><Button size="sm" className="w-full">รับงาน</Button></form>} />
            ))}
          </div>
        </Card>
      )}

      <Card>
        <form className="flex flex-wrap items-end gap-3 p-4">
          <Field label="ค้นหา (หัวข้อ/หน่วยงาน)" htmlFor="search" className="min-w-48 grow">
            <Input id="search" name="search" defaultValue={sp.search} />
          </Field>
          <Field label="ประเภท" htmlFor="type">
            <Select id="type" name="type" defaultValue={sp.type ?? ""}>
              <option value="">ทั้งหมด</option>
              <option value="TICKET">Ticket</option>
              <option value="DAILY">งานประจำวัน</option>
            </Select>
          </Field>
          <Field label="สถานะ" htmlFor="status">
            <Select id="status" name="status" defaultValue={sp.status ?? ""}>
              <option value="">ทั้งหมด</option>
              {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </Field>
          <Button variant="secondary"><Search aria-hidden />กรอง</Button>
        </form>
      </Card>

      {rows.length > 0 ? (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {rows.map((r) => <TaskCard key={r.id} r={r} />)}
        </div>
      ) : (
        <Card className="flex flex-col items-center gap-2 px-4 py-12 text-center text-muted-foreground">
          <Inbox className="size-8" aria-hidden />
          <p>ไม่พบรายการ</p>
        </Card>
      )}
      <p className="text-xs text-muted-foreground">แสดงสูงสุด 200 รายการล่าสุด</p>
    </div>
  );
}
