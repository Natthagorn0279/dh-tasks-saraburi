"use client";
import { useActionState } from "react";
import { Save } from "lucide-react";
import { updateRequest } from "./actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/label";
import { Input, Textarea } from "@/components/ui/input";
import FilePicker from "@/components/file-picker";

/** Edit a request after it was sent: text fields and extra files. Existing files are listed (and removed) outside this form. */
export default function EditForm({ id, title, unit, ext, mobile, purpose, body, canAttach }: {
  id: number; title: string; unit: string; ext: string; mobile: string; purpose: string; body: string; canAttach: boolean;
}) {
  const [state, action, pending] = useActionState(updateRequest.bind(null, id), undefined);
  return (
    <form action={action} className="space-y-4 border-t border-border p-4">
      <Field label="หัวข้อ *" htmlFor={`title-${id}`}><Input id={`title-${id}`} name="title" defaultValue={title} required maxLength={200} autoComplete="off" /></Field>
      <Field label="วัตถุประสงค์" htmlFor={`purpose-${id}`}><Textarea id={`purpose-${id}`} name="purpose" defaultValue={purpose} rows={2} maxLength={500} /></Field>
      <Field label="รายละเอียด" htmlFor={`description-${id}`}><Textarea id={`description-${id}`} name="description" defaultValue={body} rows={4} maxLength={5000} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="หน่วยงาน *" htmlFor={`unit-${id}`}><Input id={`unit-${id}`} name="requester_unit" defaultValue={unit} required maxLength={100} autoComplete="off" /></Field>
        <Field label="เบอร์ติดต่อ (ภายใน) *" htmlFor={`ext-${id}`}><Input id={`ext-${id}`} name="phone_ext" type="tel" defaultValue={ext} required maxLength={50} placeholder="1532, 1539" /></Field>
        <Field label="เบอร์โทรศัพท์มือถือ" htmlFor={`mobile-${id}`} hint="ระบุกรณีไม่สามารถติดต่อเบอร์ภายในได้"><Input id={`mobile-${id}`} name="phone_mobile" type="tel" defaultValue={mobile} maxLength={50} placeholder="06XXXXXXXX" /></Field>
      </div>
      {canAttach && <div><span className="mb-1.5 block text-sm font-medium">เพิ่มไฟล์แนบ</span><FilePicker label="เพิ่มไฟล์" hint="ลบไฟล์เดิมได้ที่รายการไฟล์ด้านบน ขนาดไฟล์ไม่เกิน 50MB" /></div>}
      {state?.error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-800">{state.error}</p>}
      <Button disabled={pending}><Save aria-hidden />{pending ? "กำลังบันทึก…" : "บันทึกการแก้ไข"}</Button>
    </form>
  );
}
