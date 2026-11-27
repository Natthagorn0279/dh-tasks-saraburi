"use client";
import { useActionState, useRef, useState } from "react";
import { createItem } from "@/app/actions";
import { Select } from "@/components/ui/select";
import { TimePicker } from "@/components/ui/time-picker";
import { DatePicker } from "@/components/ui/date-picker";
import FilePicker from "@/components/file-picker";
import TemplateBar from "@/components/template-bar";
import type { Tpl } from "@/lib/templates";

const TPL_FIELDS = ["title", "description", "category_id", "minutes", "requester_unit", "requester_name"] as const;

// Radio choices drawn as selectable cards (real radio inputs underneath, so keyboard and screen readers still work).
function Choice({ name, value, label, checked, defaultChecked, onChange }: {
  name: string; value: string; label: string; checked?: boolean; defaultChecked?: boolean; onChange?: () => void;
}) {
  return (
    <label className="flex min-h-9 cursor-pointer items-center rounded-lg border border-input bg-card px-3 py-1.5 text-sm font-medium transition-colors hover:border-primary/40 has-[:checked]:bg-primary/[0.05] has-[:checked]:text-secondary-foreground has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring">
      <input type="radio" className="sr-only" name={name} value={value} checked={checked} defaultChecked={defaultChecked} onChange={onChange} />
      {label}
    </label>
  );
}

export default function NewForm({ categories, today, nowTime, templates }: { templates: Tpl[]; categories: { id: number; name: string }[]; today: string; nowTime: string }) {
  const [state, action, pending] = useActionState(createItem, undefined);
  const formRef = useRef<HTMLFormElement>(null);
  // Applying a template remounts the templated fields (key) with the saved values as their defaults.
  const [tpl, setTpl] = useState<{ n: number; d: Record<string, string> }>({ n: 0, d: {} });
  const tk = (k: string) => `${k}${tpl.n}`;
  const tv = (k: string, def = "") => tpl.d[k] ?? def;
  return (
    <form ref={formRef} action={action} className="card space-y-4">
      <TemplateBar kind="DAILY" fields={TPL_FIELDS} formRef={formRef} initial={templates} onApply={(d) => setTpl((t) => ({ n: t.n + 1, d }))} />
      <input type="hidden" name="type" value="DAILY" />
      <fieldset>
        <legend className="label label-accent">สถานะงาน</legend>
        <div className="flex flex-wrap gap-2">
          {[["DONE", "เสร็จสิ้นแล้ว"], ["IN_PROGRESS", "ยังไม่เสร็จ"]].map(([v, l]) => (
            <Choice key={v} name="status" value={v} label={l} defaultChecked={v === "DONE"} />
          ))}
        </div>
      </fieldset>
      <div>
        <label className="label label-accent" htmlFor="title">หัวข้อ *</label>
        <input key={tk("title")} id="title" name="title" defaultValue={tv("title")} autoComplete="off" className="input" required maxLength={200} />
      </div>
      <div>
        <label className="label label-accent" htmlFor="description">รายละเอียด</label>
        <textarea key={tk("description")} id="description" name="description" defaultValue={tv("description")} rows={4} className="input" />
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="label label-accent" htmlFor="category_id">หมวดหมู่</label>
          <Select key={tk("category_id")} id="category_id" name="category_id" defaultValue={tv("category_id")}>
            <option value="">-</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </div>
        <div>
          <label className="label label-accent" htmlFor="work_date">วันที่ทำงาน</label>
          <DatePicker id="work_date" name="work_date" defaultValue={today} max={today} />
        </div>
        <div>
          <label className="label label-accent" htmlFor="work_time">เวลาที่ทำงาน</label>
          <TimePicker id="work_time" name="work_time" defaultValue={nowTime} />
        </div>
        <div>
          <label className="label label-accent" htmlFor="minutes">เวลาที่ใช้ (นาที)</label>
          <input key={tk("minutes")} id="minutes" name="minutes" type="number" min={0} max={1440} defaultValue={tv("minutes", "30")} className="input" />
        </div>
        <div>
          <label className="label label-accent" htmlFor="requester_unit">หน่วยงานที่แจ้ง</label>
          <input key={tk("requester_unit")} id="requester_unit" name="requester_unit" defaultValue={tv("requester_unit")} autoComplete="off" className="input" />
        </div>
        <div>
          <label className="label label-accent" htmlFor="requester_name">ผู้แจ้ง</label>
          <input key={tk("requester_name")} id="requester_name" name="requester_name" defaultValue={tv("requester_name")} autoComplete="off" className="input" />
        </div>
      </div>
      <div>
        <span className="label label-accent">ไฟล์แนบ</span>
        <FilePicker />
      </div>
      {state?.error && <p role="alert" className="text-sm text-danger">{state.error}</p>}
      <button className="btn" disabled={pending}>{pending ? "กำลังบันทึก…" : "บันทึก"}</button>
    </form>
  );
}
