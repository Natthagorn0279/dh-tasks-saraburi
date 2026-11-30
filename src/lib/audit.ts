import "server-only";
import { q } from "./db";

export type Actor = { id: number | null; label: string };

export const staffActor = (u: { id: number; name: string; username: string }): Actor => ({ id: u.id, label: `${u.name} (${u.username})` });
export const requesterActor = (emp: string): Actor => ({ id: null, label: `ผู้แจ้ง ${emp}` });

/** Action codes -> Thai labels shown on the audit page. */
export const AUDIT_LABEL: Record<string, string> = {
  login: "เข้าสู่ระบบ", login_failed: "เข้าสู่ระบบไม่สำเร็จ", requester_login: "ผู้แจ้งเข้าสู่ระบบ", requester_login_failed: "ผู้แจ้งเข้าสู่ระบบไม่สำเร็จ",
  item_create: "สร้างงาน", item_update: "อัปเดตงาน", item_edit: "แก้ไขรายละเอียดงาน", item_delete: "ลบงานปกติ", item_claim: "รับงาน", request_submit: "ส่งคำขอ", rating: "ให้คะแนน", request_edit: "ผู้แจ้งแก้ไขคำขอ", template_save: "บันทึกเทมเพลตคำขอ", template_delete: "ลบเทมเพลตคำขอ",
  file_add: "แนบไฟล์", file_delete: "ลบไฟล์", note_add: "แนบข้อความ", note_delete: "ลบข้อความ", note_edit: "แก้ไขข้อความ", file_edit: "แก้ไขไฟล์แนบ",
  user_create: "เพิ่มผู้ใช้", user_update: "แก้ไขผู้ใช้", notify_token: "รหัสแจ้งเตือน Windows", category_create: "เพิ่มหมวดหมู่", category_update: "แก้ไขหมวดหมู่", category_delete: "ลบหมวดหมู่",
};

/** Never throws: a logging problem must not break the action being logged. Do not put passwords or file contents in `detail`. */
export async function audit(actor: Actor, action: string, target = "", detail = "") {
  try {
    await q("INSERT INTO audit_log (actor_id, actor, action, target, detail) VALUES ($1,$2,$3,$4,$5)",
      [actor.id, actor.label.slice(0, 200), action, target.slice(0, 200), detail.slice(0, 1000)]);
  } catch (e) { console.error("audit failed", e); }
}
