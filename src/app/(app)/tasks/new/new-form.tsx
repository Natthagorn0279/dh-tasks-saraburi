"use client";
import { useActionState, useState } from "react";
import { createItem } from "@/app/actions";
import { PRIORITY_LABEL } from "@/lib/labels";
import { RadioCard } from "@/components/ui/choice";
import { Select } from "@/components/ui/select";
import { TimePicker } from "@/components/ui/time-picker";
import { DatePicker } from "@/components/ui/date-picker";

export default function NewForm({ categories, today, nowTime }: { categories: { id: number; name: string }[]; today: string; nowTime: string }) {
  const [state, action, pending] = useActionState(createItem, undefined);
  const [type, setType] = useState("TICKET");
  const ticket = type === "TICKET";
  return (
    <form action={action} className="card space-y-4">
      <fieldset>
        <legend className="label">ประเภท</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          <RadioCard name="type" value="TICKET" checked={type === "TICKET"} onChange={() => setType("TICKET")} label="Ticket" hint="ปัญหาที่มีผู้แจ้ง" />
          <RadioCard name="type" value="DAILY" checked={type === "DAILY"} onChange={() => setType("DAILY")} label="งานประจำวัน" hint="บันทึกงานที่ทำแล้ว" />
        </div>
      </fieldset>
      <div>
        <label className="label" htmlFor="title">หัวข้อ *</label>
        <input id="title" name="title" autoComplete="off" className="input" required maxLength={200} />
      </div>
      <div>
        <label className="label" htmlFor="description">รายละเอียด</label>
        <textarea id="description" name="description" rows={4} className="input" />
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="label" htmlFor="category_id">หมวดหมู่</label>
          <Select id="category_id" name="category_id" defaultValue="">
            <option value="">-</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </div>
        {ticket ? (
          <div>
            <label className="label" htmlFor="priority">ความสำคัญ</label>
            <Select id="priority" name="priority" defaultValue="NORMAL">
              {Object.entries(PRIORITY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </div>
        ) : (
          <>
            <div>
              <label className="label" htmlFor="work_date">วันที่ทำงาน</label>
              <DatePicker id="work_date" name="work_date" defaultValue={today} max={today} />
            </div>
            <div>
              <label className="label" htmlFor="work_time">เวลาที่ทำงาน</label>
              <TimePicker id="work_time" name="work_time" defaultValue={nowTime} />
            </div>
            <div>
              <label className="label" htmlFor="minutes">เวลาที่ใช้ (นาที)</label>
              <input id="minutes" name="minutes" type="number" min={0} max={1440} defaultValue={30} className="input" />
            </div>
          </>
        )}
        <div>
          <label className="label" htmlFor="requester_unit">หน่วยงานที่แจ้ง</label>
          <input id="requester_unit" name="requester_unit" autoComplete="off" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="requester_name">ผู้แจ้ง</label>
          <input id="requester_name" name="requester_name" autoComplete="off" className="input" />
        </div>
      </div>
      {state?.error && <p role="alert" className="text-sm text-danger">{state.error}</p>}
      <button className="btn" disabled={pending}>{pending ? "กำลังบันทึก…" : "บันทึก"}</button>
    </form>
  );
}
