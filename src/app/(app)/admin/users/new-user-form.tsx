"use client";
import { useActionState } from "react";
import { createUser } from "@/app/actions";
import { ROLE_LABEL } from "@/lib/labels";

export default function NewUserForm() {
  const [state, action, pending] = useActionState(createUser, undefined);
  return (
    <form action={action} className="card flex flex-wrap gap-3 items-end">
      <div><label className="label" htmlFor="nu">ชื่อผู้ใช้</label><input id="nu" name="username" className="input" required autoComplete="off" /></div>
      <div><label className="label" htmlFor="nn">ชื่อ-สกุล</label><input id="nn" name="name" className="input" required /></div>
      <div><label className="label" htmlFor="np">รหัสผ่าน (8+ ตัว)</label><input id="np" name="password" type="password" className="input" required minLength={8} autoComplete="new-password" /></div>
      <div>
        <label className="label" htmlFor="nr">สิทธิ์</label>
        <select id="nr" name="role" className="input" defaultValue="STAFF">
          {Object.entries(ROLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <button className="btn" disabled={pending}>เพิ่มผู้ใช้</button>
      {state?.error && <p role="alert" className="w-full text-sm text-danger">{state.error}</p>}
    </form>
  );
}
