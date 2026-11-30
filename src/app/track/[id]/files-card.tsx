"use client";
import { useActionState, useState } from "react";
import { Plus } from "lucide-react";
import { addRequestFiles } from "../actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import FilePicker from "@/components/file-picker";

/** Files and messages card; "เพิ่มไฟล์" in the corner opens a small picker right under the header. */
export default function FilesCard({ id, editable, canAttach, children }: { id: number; editable: boolean; canAttach: boolean; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(async (p: Awaited<ReturnType<typeof addRequestFiles>>, f: FormData) => {
    const r = await addRequestFiles(id, p, f);
    if (r?.ok) setOpen(false);
    return r;
  }, undefined);
  const can = editable && canAttach;
  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle>ไฟล์แนบและข้อความ</CardTitle>
        <Button type="button" size="sm" variant="outline" disabled={!can} aria-expanded={open} onClick={() => setOpen(!open)}><Plus aria-hidden />เพิ่มไฟล์</Button>
      </CardHeader>
      {open && (
        <form action={action} className="space-y-3 border-b border-border px-5 pb-5">
          <FilePicker label="เลือกไฟล์" hint="ขนาดไฟล์ไม่เกิน 50MB" />
          {state?.error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-800">{state.error}</p>}
          <div className="flex gap-2">
            <Button size="sm" disabled={pending}>{pending ? "กำลังอัปโหลด…" : "อัปโหลด"}</Button>
            <Button type="button" size="sm" variant="ghost" disabled={pending} onClick={() => setOpen(false)}>ยกเลิก</Button>
          </div>
        </form>
      )}
      <CardContent className="space-y-2">
        {children}
        {!editable && <p className="pt-1 text-xs text-muted-foreground">เพิ่มไฟล์ได้เฉพาะคำขอที่อยู่ในสถานะรอดำเนินการหรือกำลังดำเนินการ</p>}
        {editable && !canAttach && <p className="pt-1 text-xs text-muted-foreground">แนบไฟล์ครบจำนวนสูงสุดแล้ว ลบไฟล์เดิมก่อนจึงจะเพิ่มได้</p>}
      </CardContent>
    </Card>
  );
}
