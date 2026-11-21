"use client";
import { useActionState } from "react";
import { KeyRound } from "lucide-react";
import { requesterLogin } from "@/app/requester-actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

/** Shown instead of a public page until the visitor signs in with their intranet EmpID and password. */
export default function RequesterGate({ next, title }: { next: "/request" | "/track"; title: string }) {
  const [state, action, pending] = useActionState(requesterLogin, undefined);
  return (
    <Card className="mx-auto max-w-sm">
      <form action={action} className="space-y-4 p-5 sm:p-6">
        <input type="hidden" name="next" value={next} />
        <div className="space-y-1">
          <h2 className="text-lg font-semibold">{title}</h2>
          <p className="text-sm text-muted-foreground">เข้าสู่ระบบด้วยรหัสเจ้าหน้าที่และรหัสผ่านเดียวกับ intranet ระบบไม่เก็บรหัสผ่านของคุณ</p>
        </div>
        <Field label="รหัสเจ้าหน้าที่" htmlFor="emp_id"><Input id="emp_id" name="emp_id" autoComplete="username" autoCapitalize="characters" required maxLength={20} /></Field>
        <Field label="รหัสผ่าน" htmlFor="password"><Input id="password" name="password" type="password" autoComplete="current-password" required maxLength={100} /></Field>
        {state?.error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-800">{state.error}</p>}
        <Button className="w-full" disabled={pending}><KeyRound aria-hidden />{pending ? "กำลังตรวจสอบ…" : "เข้าสู่ระบบ"}</Button>
      </form>
    </Card>
  );
}
