"use client";
import { useActionState, useState } from "react";
import { Pencil } from "lucide-react";
import { updateDaily } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/label";
import { Input, Textarea } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { DatePicker } from "@/components/ui/date-picker";
import { TimePicker } from "@/components/ui/time-picker";

type V = { title: string; description: string; category_id: string; work_date: string; work_time: string; minutes: string; requester_unit: string; requester_name: string };

/** Edit a routine-work entry: the same fields as the "บันทึกงาน" form (time spent and status stay in the update card). */
export default function EditDaily({ id, v, categories, today }: { id: number; v: V; categories: { id: number; name: string }[]; today: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState(async (p: Awaited<ReturnType<typeof updateDaily>>, f: FormData) => {
    const r = await updateDaily(id, p, f);
    if (!r?.error) setOpen(false);
    return r;
  }, undefined);
  return (
    <div className="border-t border-border">
      <div className="px-5 py-3">
        <Button type="button" variant="outline" size="sm" aria-expanded={open} onClick={() => setOpen(!open)}><Pencil aria-hidden />{open ? "ปิดการแก้ไข" : "แก้ไขรายละเอียดงาน"}</Button>
      </div>
      {open && (
        <form action={action} className="space-y-4 border-t border-border p-5">
          <Field label="หัวข้อ *" htmlFor="e-title"><Input id="e-title" name="title" defaultValue={v.title} required maxLength={200} autoComplete="off" /></Field>
          <Field label="รายละเอียด" htmlFor="e-desc"><Textarea id="e-desc" name="description" defaultValue={v.description} rows={4} maxLength={5000} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="หมวดหมู่" htmlFor="e-cat">
              <Select id="e-cat" name="category_id" defaultValue={v.category_id}>
                <option value="">-</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </Field>
            <Field label="วันที่ทำงาน" htmlFor="e-date"><DatePicker id="e-date" name="work_date" defaultValue={v.work_date} max={today} /></Field>
            <Field label="เวลาที่ทำงาน" htmlFor="e-time"><TimePicker id="e-time" name="work_time" defaultValue={v.work_time} /></Field>
            <Field label="เวลาที่ใช้รวม (นาที)" htmlFor="e-min"><Input id="e-min" name="minutes" type="number" min={0} max={100000} defaultValue={v.minutes} /></Field>
            <Field label="หน่วยงานที่แจ้ง" htmlFor="e-unit"><Input id="e-unit" name="requester_unit" defaultValue={v.requester_unit} maxLength={100} autoComplete="off" /></Field>
            <Field label="ผู้แจ้ง" htmlFor="e-name"><Input id="e-name" name="requester_name" defaultValue={v.requester_name} maxLength={100} autoComplete="off" /></Field>
          </div>
          {state?.error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-800">{state.error}</p>}
          <Button disabled={pending}>{pending ? "กำลังบันทึก…" : "บันทึกการแก้ไข"}</Button>
        </form>
      )}
    </div>
  );
}
