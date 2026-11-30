"use client";
import { useActionState, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { editNote } from "@/app/attachment-actions";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { Linkified } from "@/components/linkified";

/** A staff message. "แก้ไข" turns the message itself into the editor (no second box below it). */
export default function NoteRow({ itemId, noteId, body, meta, canEdit, onDelete }: {
  itemId: number; noteId: number; body: string; meta: string; canEdit: boolean; onDelete: () => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState(async (p: Awaited<ReturnType<typeof editNote>>, f: FormData) => {
    const r = await editNote(itemId, noteId, p, f);
    if (!r?.error) setEditing(false);
    return r;
  }, undefined);
  return (
    <div className="flex flex-wrap items-start gap-2 rounded-lg bg-muted px-3 py-2">
      {editing ? (
        <form action={action} className="w-full space-y-2">
          <Textarea name="note" defaultValue={body} rows={3} maxLength={2000} autoFocus aria-label="แก้ไขข้อความ" className="bg-card" />
          {state?.error && <p role="alert" className="text-sm font-medium text-destructive">{state.error}</p>}
          <div className="flex gap-2">
            <Button size="sm" disabled={pending}>{pending ? "กำลังบันทึก…" : "บันทึกการแก้ไข"}</Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(false)}>ยกเลิก</Button>
          </div>
        </form>
      ) : (
        <>
          <div className="min-w-0 flex-1 space-y-1">
            <Linkified text={body} />
            <p className="text-xs text-muted-foreground">{meta}</p>
          </div>
          {canEdit && (
            <>
              <Button type="button" size="sm" variant="ghost" className="text-primary" aria-label="แก้ไขข้อความ" onClick={() => setEditing(true)}><Pencil aria-hidden />แก้ไข</Button>
              <form action={onDelete}>
                <Button size="sm" variant="ghost" className="text-destructive hover:bg-red-50" aria-label="ลบข้อความ"><Trash2 aria-hidden />ลบ</Button>
              </form>
            </>
          )}
        </>
      )}
    </div>
  );
}
