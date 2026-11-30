"use server";
import { q } from "@/lib/db";
import { getRequester } from "@/lib/requester";
import { readUploads, saveUploads } from "@/lib/attachments";
import { audit, requesterActor } from "@/lib/audit";
import { composeRequest } from "@/lib/request-text";

export type RequestState = { error?: string; id?: number } | undefined;

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const PRIORITIES = ["NORMAL", "HIGH", "URGENT"];
const MAX_PER_10_MIN = 10; // per signed-in person

/** The requester is whoever the signed cookie says; the form never supplies an ID. */
export async function submitRequest(_: RequestState, f: FormData): Promise<RequestState> {
  const emp = await getRequester();
  if (!emp) return { error: "หมดเวลาการเข้าสู่ระบบ กรุณาโหลดหน้านี้ใหม่แล้วเข้าสู่ระบบอีกครั้ง" };
  if (str(f, "website")) return { error: "ส่งคำขอไม่สำเร็จ" }; // honeypot

  const unit = str(f, "requester_unit");
  const ext = str(f, "phone_ext"), mobile = str(f, "phone_mobile");
  const title = str(f, "title");
  if (!unit || !title) return { error: "กรุณากรอกข้อมูลที่มี * ให้ครบ" };
  if (!ext && !mobile) return { error: "กรุณากรอกเบอร์ภายในหรือเบอร์มือถืออย่างน้อยหนึ่งเบอร์" };
  if (unit.length > 100 || ext.length > 50 || mobile.length > 50 || title.length > 200 || str(f, "description").length > 5000 || str(f, "purpose").length > 500)
    return { error: "ข้อความยาวเกินไป" };

  const up = await readUploads(f);
  if ("error" in up) return up;
  const priority = PRIORITIES.includes(str(f, "priority")) ? str(f, "priority") : "NORMAL";
  const recent = await q<{ n: number }>(
    "SELECT count(*)::int AS n FROM work_items WHERE requester_emp_id=$1 AND created_at > now() - interval '10 minutes'", [emp]);
  if (recent[0].n >= MAX_PER_10_MIN) return { error: "ส่งคำขอถี่เกินไป กรุณาลองใหม่ภายหลัง หรือโทรแจ้งเจ้าหน้าที่โดยตรง" };

  const catId = parseInt(str(f, "category_id")) || null;
  const assigneeId = parseInt(str(f, "assignee_id")) || null;
  const purpose = str(f, "purpose");
  const description = composeRequest(ext, mobile, purpose, str(f, "description"));
  const rows = await q<{ id: number }>(
    `INSERT INTO work_items (type,title,description,category_id,requester_unit,requester_name,requester_emp_id,priority,status,reporter_id,assignee_id,requested_assignee_id)
     VALUES ('TICKET',$1,$2,(SELECT id FROM categories WHERE id=$3 AND active),$4,'',$5,$6,'OPEN',NULL,
             (SELECT id FROM users WHERE id=$7 AND active), (SELECT id FROM users WHERE id=$7 AND active)) RETURNING id`,
    [title, description, catId, unit, emp, priority, assigneeId]);
  await q("INSERT INTO work_item_status_log (work_item_id,from_status,to_status,changed_by) VALUES ($1,NULL,'OPEN',NULL)", [rows[0].id]);
  const err = await saveUploads(rows[0].id, up.files, { userId: null, requester: true });
  await audit(requesterActor(emp), "request_submit", `#${rows[0].id}`, title);
  void err; // a new request cannot exceed the per-item file limit (5 per submit)
  return { id: rows[0].id };
}
