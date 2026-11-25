"use client";
import { useActionState, useState } from "react";
import { Pencil } from "lucide-react";
import { editAttachment, editNote } from "@/app/attachment-actions";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";

// Both editors render an "แก้ไข" button (placed beside the delete button by the parent's flex row)
// and, when open, a full-width panel on its own line below (order-last in a flex-wrap parent).
function Panel({ open, toggle, label, children }: { open: boolean; toggle: () => void; label: string; children: React.ReactNode }) {
  return (
    <>
      <Button type="button" size="sm" variant="ghost" className={open ? "ml-auto bg-muted text-primary" : "ml-auto text-primary"} aria-expanded={open} aria-label={label} onClick={toggle}>
        <Pencil aria-hidden />แก้ไข
      </Button>
      {open && <div className="order-last w-full basis-full">{children}</div>}
    </>
  );
}

export function EditNote({ itemId, noteId, body }: { itemId: number; noteId: number; body: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(editNote.bind(null, itemId, noteId), undefined);
  return (
    <Panel open={open} toggle={() => setOpen(!open)} label="แก้ไขข้อความ">
      <form action={action} className="space-y-2">
        <Textarea name="note" defaultValue={body} rows={3} maxLength={2000} aria-label="แก้ไขข้อความ" />
        {state?.error && <p role="alert" className="text-sm font-medium text-destructive">{state.error}</p>}
        {state?.ok && <p role="status" className="text-sm font-medium text-primary">บันทึกแล้ว</p>}
        <Button size="sm" disabled={pending}>{pending ? "กำลังบันทึก…" : "บันทึกการแก้ไข"}</Button>
      </form>
    </Panel>
  );
}

export function EditFile({ itemId, attId, filename }: { itemId: number; attId: number; filename: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(editAttachment.bind(null, itemId, attId), undefined);
  return (
    <Panel open={open} toggle={() => setOpen(!open)} label={`แก้ไขไฟล์ ${filename}`}>
      <form action={action} className="space-y-2">
        <Input name="filename" defaultValue={filename} maxLength={150} aria-label="ชื่อไฟล์" />
        <label className="block text-xs text-muted-foreground">แทนที่ด้วยไฟล์ใหม่ (ไม่บังคับ)
          <input type="file" name="files" className="mt-1 block w-full text-sm" />
        </label>
        {state?.error && <p role="alert" className="text-sm font-medium text-destructive">{state.error}</p>}
        {state?.ok && <p role="status" className="text-sm font-medium text-primary">บันทึกแล้ว</p>}
        <Button size="sm" disabled={pending}>{pending ? "กำลังบันทึก…" : "บันทึกการแก้ไข"}</Button>
      </form>
    </Panel>
  );
}
