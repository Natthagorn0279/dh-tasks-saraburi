"use client";
import { useActionState, useState } from "react";
import { createItem } from "@/app/actions";
import { PRIORITY_LABEL } from "@/lib/labels";
import { Select } from "@/components/ui/select";
import { TimePicker } from "@/components/ui/time-picker";
import { DatePicker } from "@/components/ui/date-picker";
import FilePicker from "@/components/file-picker";

export default function NewForm({ categories, today, nowTime }: { categories: { id: number; name: string }[]; today: string; nowTime: string }) {
  const [state, action, pending] = useActionState(createItem, undefined);
  const [type, setType] = useState("TICKET");
  const ticket = type === "TICKET";
  return (
    <form action={action} className="card space-y-4">
      <fieldset className="flex gap-4">
        <legend className="label label-accent">ประเภท</legend>
        {[["TICKET", "คำขอ (ปัญหาที่มีผู้แจ้ง)"], ["DAILY", "งานประจำวัน (งานที่ทำเอง ทั้งเสร็จแล้วและยังไม่เสร็จ)"]].map(([v, l]) => (
          <label key={v} className="flex items-center gap-2">
            <input type="radio" name="type" value={v} checked={type === v} onChange={() => setType(v)} /> {l}
          </label>
        ))}
      </fieldset>
      {!ticket && (
        <fieldset className="flex flex-wrap gap-x-4 gap-y-1">
          <legend className="label label-accent">สถานะงาน</legend>
          {[["DONE", "เสร็จสิ้นแล้ว"], ["IN_PROGRESS", "ยังไม่เสร็จ (กำลังดำเนินการ เช่น โปรเจกต์ที่ใช้เวลาหลายวัน)"]].map(([v, l]) => (
            <label key={v} className="flex items-center gap-2"><input type="radio" name="status" value={v} defaultChecked={v === "DONE"} /> {l}</label>
          ))}
        </fieldset>
      )}
      <div>
        <label className="label label-accent" htmlFor="title">หัวข้อ *</label>
        <input id="title" name="title" autoComplete="off" className="input" required maxLength={200} />
      </div>
      <div>
        <label className="label label-accent" htmlFor="description">รายละเอียด</label>
        <textarea id="description" name="description" rows={4} className="input" />
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="label label-accent" htmlFor="category_id">หมวดหมู่</label>
          <Select id="category_id" name="category_id" defaultValue="">
            <option value="">-</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </div>
        {ticket ? (
          <div>
            <label className="label label-accent" htmlFor="priority">ความสำคัญ</label>
            <Select id="priority" name="priority" defaultValue="NORMAL">
              {Object.entries(PRIORITY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          </div>
        ) : (
          <>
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
              <input id="minutes" name="minutes" type="number" min={0} max={1440} defaultValue={30} className="input" />
            </div>
          </>
        )}
        <div>
          <label className="label label-accent" htmlFor="requester_unit">หน่วยงานที่แจ้ง</label>
          <input id="requester_unit" name="requester_unit" autoComplete="off" className="input" />
        </div>
        <div>
          <label className="label label-accent" htmlFor="requester_name">ผู้แจ้ง</label>
          <input id="requester_name" name="requester_name" autoComplete="off" className="input" />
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
