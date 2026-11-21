"use client";
import { useActionState } from "react";
import { updateNickname } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";

export default function NicknameForm({ nickname }: { nickname: string }) {
  const [state, action, pending] = useActionState(updateNickname, undefined);
  return (
    <form action={action} className="space-y-3 border-t border-border pt-5">
      <Field label="ชื่อเล่น" htmlFor="nickname" hint="แสดงต่อท้ายชื่อของคุณในช่องผู้ดำเนินการ หน้าแจ้งคำขอ">
        <div className="flex gap-2">
          <Input id="nickname" name="nickname" defaultValue={nickname} maxLength={30} autoComplete="nickname" className="max-w-56" />
          <Button variant="outline" disabled={pending}>{pending ? "กำลังบันทึก…" : "บันทึก"}</Button>
        </div>
      </Field>
      {state?.error && <p role="alert" className="text-sm font-medium text-destructive">{state.error}</p>}
      {state?.ok && <p role="status" className="text-sm font-medium text-primary">บันทึกชื่อเล่นแล้ว</p>}
    </form>
  );
}
