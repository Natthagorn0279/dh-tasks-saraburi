"use client";
import { useActionState } from "react";
import { submitRequest } from "./actions";
import { PRIORITY_LABEL } from "@/lib/labels";

export default function RequestForm({ categories }: { categories: { id: number; name: string }[] }) {
  const [state, action, pending] = useActionState(submitRequest, undefined);

  if (state?.id) {
    return (
      <div className="card space-y-3" role="status">
        <h2 className="text-lg font-bold">ส่งคำขอเรียบร้อยแล้ว</h2>
        <p>เลขที่คำขอ <strong>#{state.id}</strong> เจ้าหน้าที่จะติดต่อกลับตามเบอร์ที่ระบุ</p>
        <a className="btn btn-ghost" href="">แจ้งคำขอใหม่</a>
      </div>
    );
  }

  return (
    <form action={action} className="card space-y-4">
      {/* honeypot: hidden from people, bots fill it */}
      <div aria-hidden="true" style={{ position: "absolute", left: "-9999px" }}>
        <label>เว็บไซต์ <input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <div>
        <label className="label" htmlFor="title">เรื่องที่ต้องการแจ้ง *</label>
        <input id="title" name="title" autoComplete="off" className="input" required maxLength={200} />
      </div>
      <div>
        <label className="label" htmlFor="description">รายละเอียด</label>
        <textarea id="description" name="description" rows={4} className="input" maxLength={5000} />
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="label" htmlFor="category_id">หมวดหมู่</label>
          <select id="category_id" name="category_id" className="input" defaultValue="">
            <option value="">-</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="priority">ความเร่งด่วน</label>
          <select id="priority" name="priority" className="input" defaultValue="NORMAL">
            {["NORMAL", "HIGH", "URGENT"].map((k) => <option key={k} value={k}>{PRIORITY_LABEL[k]}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="requester_name">ชื่อผู้แจ้ง *</label>
          <input id="requester_name" name="requester_name" autoComplete="name" className="input" required maxLength={100} />
        </div>
        <div>
          <label className="label" htmlFor="requester_unit">หน่วยงาน *</label>
          <input id="requester_unit" name="requester_unit" autoComplete="organization" className="input" required maxLength={100} />
        </div>
        <div>
          <label className="label" htmlFor="phone">เบอร์โทรติดต่อกลับ *</label>
          <input id="phone" name="phone" type="tel" autoComplete="tel" className="input" required maxLength={50} />
        </div>
      </div>
      {state?.error && <p role="alert" className="text-sm text-danger">{state.error}</p>}
      <button className="btn" disabled={pending}>{pending ? "กำลังส่ง…" : "ส่งคำขอ"}</button>
    </form>
  );
}
