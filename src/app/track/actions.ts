"use server";
import { revalidatePath } from "next/cache";
import { q } from "@/lib/db";
import { getRequester } from "@/lib/requester";
import { audit, requesterActor } from "@/lib/audit";
import { readUploads, saveUploads } from "@/lib/attachments";
import { composeRequest, splitRequest } from "@/lib/request-text";

/** The requester rates their own request once staff have resolved or closed it. They may change the score later. */
export async function rateRequest(id: number, f: FormData) {
  const emp = await getRequester();
  if (!emp) return;
  const rating = Number(f.get("rating"));
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return;
  const comment = String(f.get("comment") ?? "").trim().slice(0, 500);
  const done = await q(
    `UPDATE work_items SET rating=$2, rating_comment=$3, rated_at=now()
      WHERE id=$1 AND type='TICKET' AND requester_emp_id=$4 AND status IN ('RESOLVED','CLOSED') RETURNING id`, [id, rating, comment, emp]);
  if (done[0]) await audit(requesterActor(emp), "rating", `#${id}`, `${rating}/5`);
  revalidatePath("/track");
}

export type EditState = { error?: string; ok?: boolean } | undefined;
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
// A request can be changed by its owner until staff finish with it.
const EDITABLE = "status IN ('OPEN','IN_PROGRESS')";

/** The requester edits their own request (text fields and new files). The ID comes from the signed cookie, never the form. */
export async function updateRequest(id: number, _: EditState, f: FormData): Promise<EditState> {
  const emp = await getRequester();
  if (!emp) return { error: "หมดเวลาการเข้าสู่ระบบ กรุณาโหลดหน้านี้ใหม่แล้วเข้าสู่ระบบอีกครั้ง" };
  const title = str(f, "title"), unit = str(f, "requester_unit"), ext = str(f, "phone_ext"), mobile = str(f, "phone_mobile"), purpose = str(f, "purpose"), body = str(f, "description");
  if (!title || !unit) return { error: "กรุณากรอกข้อมูลที่มี * ให้ครบ" };
  if (!ext) return { error: "กรุณากรอกเบอร์ติดต่อ (ภายใน)" };
  if (unit.length > 100 || ext.length > 50 || mobile.length > 50 || title.length > 200 || body.length > 5000 || purpose.length > 500) return { error: "ข้อความยาวเกินไป" };
  const up = await readUploads(f);
  if ("error" in up) return up;

  const cur = (await q<{ title: string; description: string; requester_unit: string }>(
    `SELECT title, description, requester_unit FROM work_items WHERE id=$1 AND type='TICKET' AND requester_emp_id=$2 AND ${EDITABLE}`, [id, emp]))[0];
  if (!cur) return { error: "แก้ไขไม่ได้ เพราะคำขอนี้เสร็จสิ้นหรือถูกยกเลิกแล้ว" };
  const old = splitRequest(cur.description);
  // Each change is logged as "field: before → after" so staff can see exactly what the requester edited (shown on the request page).
  const cut = (v: string) => { const t = v.replace(/\s+/g, " ").trim(); return t ? (t.length > 80 ? `${t.slice(0, 80)}…` : t) : "(ว่าง)"; };
  const diff = (label: string, a: string, b: string) => (a.trim() !== b.trim() ? `${label}: ${cut(a)} → ${cut(b)}` : "");
  const changed = [
    diff("หัวข้อ", cur.title, title), diff("วัตถุประสงค์", old.purpose, purpose.replace(/\s+/g, " ")), diff("รายละเอียด", old.body, body),
    diff("เบอร์ภายใน", old.ext, ext), diff("เบอร์มือถือ", old.mobile, mobile), diff("หน่วยงาน", cur.requester_unit, unit),
  ].filter(Boolean);
  if (changed.length) {
    const done = await q(
      `UPDATE work_items SET title=$3, description=$4, requester_unit=$5, edited_at=now(), updated_at=now()
        WHERE id=$1 AND requester_emp_id=$2 AND ${EDITABLE} RETURNING id`, [id, emp, title, composeRequest(ext, mobile, purpose, body), unit]);
    if (!done[0]) return { error: "แก้ไขไม่ได้ เพราะคำขอนี้เสร็จสิ้นหรือถูกยกเลิกแล้ว" };
  }
  if (up.files.length) {
    const err = await saveUploads(id, up.files, { userId: null, requester: true });
    if (err) return { error: changed.length ? `${err} (บันทึกข้อความที่แก้ไขแล้ว)` : err };
    await q("UPDATE work_items SET edited_at=now(), updated_at=now() WHERE id=$1", [id]);
    changed.push(`เพิ่มไฟล์ ${up.files.map((x) => x.name).join(", ")}`);
  }
  if (changed.length) await audit(requesterActor(emp), "request_edit", `#${id}`, changed.join("\n"));
  revalidatePath("/track");
  revalidatePath("/", "layout");
  return { ok: true };
}

/** The requester adds files to their own open request (the "เพิ่มไฟล์" button on the detail page). */
export async function addRequestFiles(id: number, _: EditState, f: FormData): Promise<EditState> {
  const emp = await getRequester();
  if (!emp) return { error: "หมดเวลาการเข้าสู่ระบบ กรุณาโหลดหน้านี้ใหม่แล้วเข้าสู่ระบบอีกครั้ง" };
  const up = await readUploads(f);
  if ("error" in up) return up;
  if (!up.files.length) return { error: "กรุณาเลือกไฟล์" };
  const own = await q(`SELECT 1 FROM work_items WHERE id=$1 AND type='TICKET' AND requester_emp_id=$2 AND ${EDITABLE}`, [id, emp]);
  if (!own[0]) return { error: "เพิ่มไฟล์ไม่ได้ เพราะคำขอนี้เสร็จสิ้นหรือถูกยกเลิกแล้ว" };
  const err = await saveUploads(id, up.files, { userId: null, requester: true });
  if (err) return { error: err };
  await q("UPDATE work_items SET edited_at=now(), updated_at=now() WHERE id=$1", [id]);
  await audit(requesterActor(emp), "request_edit", `#${id}`, `เพิ่มไฟล์ ${up.files.map((x) => x.name).join(", ")}`);
  revalidatePath("/track");
  revalidatePath("/", "layout");
  return { ok: true };
}

/** The requester removes a file they attached themselves (never staff files). */
export async function deleteRequestFile(id: number, attId: number) {
  const emp = await getRequester();
  if (!emp) return;
  const gone = await q<{ filename: string }>(
    `DELETE FROM attachments a USING work_items w
      WHERE a.id=$1 AND a.work_item_id=$2 AND a.by_requester AND w.id=a.work_item_id AND w.requester_emp_id=$3 AND w.${EDITABLE}
      RETURNING a.filename`, [attId, id, emp]);
  if (gone[0]) {
    await q("UPDATE work_items SET edited_at=now(), updated_at=now() WHERE id=$1", [id]);
    await audit(requesterActor(emp), "request_edit", `#${id}`, `ลบไฟล์ ${gone[0].filename}`);
  }
  revalidatePath("/track");
  revalidatePath("/", "layout");
}
