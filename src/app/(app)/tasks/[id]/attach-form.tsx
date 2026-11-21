"use client";
import { useActionState, useRef } from "react";
import { Upload } from "lucide-react";
import { addAttachments } from "@/app/attachment-actions";
import FilePicker from "@/components/file-picker";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/label";
import { Textarea } from "@/components/ui/input";

/** Add files and/or a text note (message, link) to a work item. */
export default function AttachForm({ itemId }: { itemId: number }) {
  const [state, action, pending] = useActionState(addAttachments.bind(null, itemId), undefined);
  const form = useRef<HTMLFormElement>(null);
  return (
    <form ref={form} action={action} className="space-y-4 border-t border-border pt-4">
      <FilePicker label="แนบไฟล์" />
      <Field label="แนบข้อความ" htmlFor="note" hint="พิมพ์ข้อความส่งงาน หรือวางลิงก์ เช่น หน้า intranet ลิงก์ที่ขึ้นต้นด้วย http/https จะกดเปิดได้">
        <Textarea id="note" name="note" rows={3} maxLength={2000} />
      </Field>
      {state?.error && <p role="alert" className="text-sm font-medium text-destructive">{state.error}</p>}
      {state?.ok && <p role="status" className="text-sm font-medium text-primary">เพิ่มเรียบร้อยแล้ว</p>}
      <Button variant="secondary" className="w-full" disabled={pending}><Upload aria-hidden />{pending ? "กำลังอัปโหลด…" : "เพิ่มไฟล์/ข้อความ"}</Button>
    </form>
  );
}
