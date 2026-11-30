"use client";
import { useState, useTransition } from "react";
import { updateTicket } from "@/app/actions";
import { Field } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

type Field3 = "status" | "assignee";

/** The "อัปเดตงาน" card: each control saves by itself as soon as it changes, so there is no save button. */
export default function UpdateForm({ id, statuses, status, canAssign, staff, assigneeId, compact = false }: {
  id: number; statuses: { value: string; label: string }[]; status: string;
  canAssign: boolean; staff: { id: number; name: string }[]; assigneeId: number | null; compact?: boolean;
}) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ text: string; bad?: boolean }>();
  const save = (field: Field3, value: string) => {
    setMsg(undefined);
    start(async () => {
      try { await updateTicket(id, field, value); setMsg({ text: "บันทึกแล้ว" }); }
      catch { setMsg({ text: "บันทึกไม่สำเร็จ ลองอีกครั้ง", bad: true }); }
    });
  };
  return (
    <div data-autosave className={compact ? "space-y-3" : "space-y-4 p-5"}>
      <Field label="สถานะ" htmlFor="status">
        <Select id="status" defaultValue={status} disabled={pending} onValueChange={(v) => v !== status && save("status", v)}>
          {statuses.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
        </Select>
      </Field>
      {canAssign && (
        <Field label="ผู้รับผิดชอบ" htmlFor="assignee_id">
          <Select id="assignee_id" defaultValue={assigneeId ?? ""} disabled={pending} onValueChange={(v) => v !== String(assigneeId ?? "") && save("assignee", v)}>
            <option value="">-</option>
            {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
        </Field>
      )}
      {(pending || msg) && (
        <p role={msg?.bad ? "alert" : "status"} className={`text-xs font-medium ${msg?.bad ? "text-destructive" : "text-primary"}`}>
          {pending ? "กำลังบันทึก…" : msg?.text}
        </p>
      )}
    </div>
  );
}
