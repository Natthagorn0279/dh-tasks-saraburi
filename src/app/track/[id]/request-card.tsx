"use client";
import { useActionState, useState } from "react";
import { Pencil } from "lucide-react";
import { updateRequest } from "../actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/label";
import { Input, Textarea } from "@/components/ui/input";

type V = { title: string; unit: string; ext: string; mobile: string; purpose: string; body: string };

/** The request text. "แก้ไข" turns this same card into the form (no extra box); saving or cancelling returns to the text. */
export default function RequestCard({ id, v, editable, editedAt }: { id: number; v: V; editable: boolean; editedAt: string }) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState(async (p: Awaited<ReturnType<typeof updateRequest>>, f: FormData) => {
    const r = await updateRequest(id, p, f);
    if (r?.ok) setEditing(false);
    return r;
  }, undefined);
  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle>รายละเอียดคำขอ</CardTitle>
        <div className="flex flex-wrap items-center gap-3">
          {editedAt && <span className="text-xs text-muted-foreground">แก้ไขล่าสุด {editedAt}</span>}
          {!editing && (
            <Button type="button" size="sm" variant="outline" disabled={!editable} aria-expanded={editing} onClick={() => setEditing(true)}><Pencil aria-hidden />แก้ไข</Button>
          )}
        </div>
      </CardHeader>
      {editing ? (
        <form action={action} className="space-y-4 px-5 pb-5">
          <Field label="หัวข้อ *" htmlFor="rc-title"><Input id="rc-title" name="title" defaultValue={v.title} required maxLength={200} autoComplete="off" /></Field>
          <Field label="วัตถุประสงค์" htmlFor="rc-purpose"><Textarea id="rc-purpose" name="purpose" defaultValue={v.purpose} rows={2} maxLength={500} /></Field>
          <Field label="รายละเอียด" htmlFor="rc-desc"><Textarea id="rc-desc" name="description" defaultValue={v.body} rows={5} maxLength={5000} /></Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="หน่วยงาน *" htmlFor="rc-unit"><Input id="rc-unit" name="requester_unit" defaultValue={v.unit} required maxLength={100} autoComplete="off" /></Field>
            <Field label="เบอร์ติดต่อ (ภายใน) *" htmlFor="rc-ext"><Input id="rc-ext" name="phone_ext" type="tel" defaultValue={v.ext} required maxLength={50} placeholder="1532, 1539" /></Field>
            <Field label="เบอร์โทรศัพท์มือถือ" htmlFor="rc-mobile" hint="ระบุกรณีไม่สามารถติดต่อเบอร์ภายในได้"><Input id="rc-mobile" name="phone_mobile" type="tel" defaultValue={v.mobile} maxLength={50} placeholder="06XXXXXXXX" /></Field>
          </div>
          {state?.error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-800">{state.error}</p>}
          <div className="flex gap-2">
            <Button disabled={pending}>{pending ? "กำลังบันทึก…" : "บันทึกการแก้ไข"}</Button>
            <Button type="button" variant="ghost" disabled={pending} onClick={() => setEditing(false)}>ยกเลิก</Button>
          </div>
        </form>
      ) : (
        <CardContent className="space-y-4">
          {v.purpose && (
            <div><p className="text-xs font-bold text-primary">วัตถุประสงค์</p><p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{v.purpose}</p></div>
          )}
          <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{v.body || <span className="text-muted-foreground">ไม่มีรายละเอียด</span>}</p>
          {!editable && <p className="text-xs text-muted-foreground">สามารถแก้ไขคำขอที่อยู่ในสถานะรอดำเนินการหรือกำลังดำเนินการเท่านั้น</p>}
        </CardContent>
      )}
    </Card>
  );
}
