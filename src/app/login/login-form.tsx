"use client";
import { useActionState } from "react";
import { login } from "../actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";

export default function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="space-y-4">
      <Field label={<>รหัสเจ้าหน้าที่ <span className="font-normal text-muted-foreground">(เฉพาะเจ้าหน้าที่กลุ่มงานสุขภาพดิจิทัล)</span></>} htmlFor="username">
        <Input id="username" name="username" autoComplete="username" required />
      </Field>
      <Field label="รหัสผ่าน" hint="รหัสผ่านเดียวกับ intranet" htmlFor="password">
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </Field>
      {state?.error && <p role="alert" className="text-sm font-medium text-destructive">{state.error}</p>}
      <Button className="w-full" disabled={pending}>{pending ? "กำลังเข้าสู่ระบบ…" : "เข้าสู่ระบบ"}</Button>
    </form>
  );
}
