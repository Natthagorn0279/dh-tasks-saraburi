"use client";
import { useActionState } from "react";
import { Pencil } from "lucide-react";
import { editAttachment, editNote } from "@/app/attachment-actions";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";

/** Inline editor for a staff note or file (rename / replace). Opens under the row it belongs to. */
export function EditNote({ itemId, noteId, body }: { itemId: number; noteId: number; body: string }) {
  const [state, action, pending] = useActionState(editNote.bind(null, itemId, noteId), undefined);
  return (
    <details className="w-full">
      <summary className="inline-flex cursor-pointer items-center gap-1 text-sm font-medium text-primary"><Pencil className="size-3.5" aria-hidden />แก้ไข</summary>
      <form action={action} className="mt-2 space-y-2">
        <Textarea name="note" defaultValue={body} rows={3} maxLength={2000} aria-label="แก้ไขข้อความ" />
        {state?.error && <p role="alert" className="text-sm font-medium text-destructive">{state.error}</p>}
        {state?.ok && <p role="status" className="text-sm font-medium text-primary">บันทึกแล้ว</p>}
        <Button size="sm" disabled={pending}>{pending ? "กำลังบันทึก…" : "บันทึกการแก้ไข"}</Button>
      </form>
    </details>
  );
}

export function EditFile({ itemId, attId, filename }: { itemId: number; attId: number; filename: string }) {
  const [state, action, pending] = useActionState(editAttachment.bind(null, itemId, attId), undefined);
  return (
    <details className="w-full">
      <summary className="inline-flex cursor-pointer items-center gap-1 text-sm font-medium text-primary"><Pencil className="size-3.5" aria-hidden />แก้ไข</summary>
      <form action={action} className="mt-2 space-y-2">
        <Input name="filename" defaultValue={filename} maxLength={150} aria-label="ชื่อไฟล์" />
        <label className="block text-xs text-muted-foreground">แทนที่ด้วยไฟล์ใหม่ (ไม่บังคับ)
          <input type="file" name="files" className="mt-1 block w-full text-sm" />
        </label>
        {state?.error && <p role="alert" className="text-sm font-medium text-destructive">{state.error}</p>}
        {state?.ok && <p role="status" className="text-sm font-medium text-primary">บันทึกแล้ว</p>}
        <Button size="sm" disabled={pending}>{pending ? "กำลังบันทึก…" : "บันทึกการแก้ไข"}</Button>
      </form>
    </details>
  );
}
