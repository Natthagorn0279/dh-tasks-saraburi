"use client";
import { useActionState } from "react";
import { Search } from "lucide-react";
import { trackRequest } from "./actions";
import { STATUS_LABEL, PRIORITY_LABEL, fmtDateTime } from "@/lib/labels";
import { StatusBadge } from "@/components/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

export default function TrackForm() {
  const [state, action, pending] = useActionState(trackRequest, undefined);
  const r = state?.result;
  return (
    <div className="space-y-4">
      <Card>
        <form action={action} className="space-y-4 p-5 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="เลขที่คำขอ *" htmlFor="id"><Input id="id" name="id" inputMode="numeric" required autoComplete="off" placeholder="เช่น 123" /></Field>
            <Field label="เบอร์โทรที่ใช้แจ้ง *" htmlFor="phone"><Input id="phone" name="phone" type="tel" required maxLength={50} autoComplete="tel" /></Field>
          </div>
          {state?.error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-800">{state.error}</p>}
          <Button disabled={pending}><Search aria-hidden />{pending ? "กำลังค้นหา…" : "ติดตามงาน"}</Button>
        </form>
      </Card>
      {r && (
        <Card role="status">
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-2">
            <CardTitle className="break-words"><span className="num">#{r.id}</span> {r.title}</CardTitle>
            <StatusBadge status={r.status} priority={r.priority} />
          </CardHeader>
          <CardContent className="space-y-5">
            <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {([
                ["สถานะ", STATUS_LABEL[r.status]],
                ["ผู้ดำเนินการ", r.assignee ?? "ยังไม่มีผู้รับงาน"],
                ["ความเร่งด่วน", PRIORITY_LABEL[r.priority]],
                ["แจ้งเมื่อ", fmtDateTime(r.created_at)],
              ] as [string, string][]).map(([k, v]) => (
                <div key={k}><dt className="text-xs text-muted-foreground">{k}</dt><dd className="text-sm font-medium">{v}</dd></div>
              ))}
            </dl>
            <ol className="space-y-4 border-l-2 border-border pl-4">
              {r.log.map((l, i) => (
                <li key={i} className="relative text-sm">
                  <span className="absolute -left-[1.4rem] top-1.5 size-2.5 rounded-full bg-primary ring-4 ring-card" aria-hidden />
                  <p className="font-bold">{l.from_status ? `${STATUS_LABEL[l.from_status]} → ` : "รับคำขอ: "}{STATUS_LABEL[l.to_status]}</p>
                  <p className="text-xs text-muted-foreground">{fmtDateTime(l.changed_at)}</p>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
