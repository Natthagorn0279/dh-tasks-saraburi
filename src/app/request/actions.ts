"use server";
import { q } from "@/lib/db";

export type RequestState = { error?: string; id?: number } | undefined;

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const PRIORITIES = ["NORMAL", "HIGH", "URGENT"];
const PUBLIC_USER = "public-request";
const MAX_PER_10_MIN = 30; // global cap; the form has no login, so this is the brake on floods

// work_items.reporter_id is NOT NULL, so anonymous requests are filed under one disabled system user.
// active=false and an invalid hash mean nobody can log in as it.
async function publicUserId() {
  await q(
    `INSERT INTO users (username,name,password_hash,role,active)
     VALUES ($1,'ผู้แจ้งภายนอก (ไม่ล็อกอิน)','!','STAFF',false) ON CONFLICT (username) DO NOTHING`, [PUBLIC_USER]);
  return (await q<{ id: number }>("SELECT id FROM users WHERE username=$1", [PUBLIC_USER]))[0].id;
}

/** Public: no requireUser() on purpose. Everything here is untrusted input. */
export async function submitRequest(_: RequestState, f: FormData): Promise<RequestState> {
  if (str(f, "website")) return { error: "ส่งคำขอไม่สำเร็จ" }; // honeypot: real users never see this field

  const name = str(f, "requester_name");
  const unit = str(f, "requester_unit");
  const phone = str(f, "phone");
  const title = str(f, "title");
  if (!name || !unit || !phone || !title) return { error: "กรุณากรอกข้อมูลที่มี * ให้ครบ" };
  if (name.length > 100 || unit.length > 100 || phone.length > 50 || title.length > 200 || str(f, "description").length > 5000)
    return { error: "ข้อความยาวเกินไป" };

  const priority = PRIORITIES.includes(str(f, "priority")) ? str(f, "priority") : "NORMAL";
  const uid = await publicUserId();

  const recent = await q<{ n: number }>(
    "SELECT count(*)::int AS n FROM work_items WHERE reporter_id=$1 AND created_at > now() - interval '10 minutes'", [uid]);
  if (recent[0].n >= MAX_PER_10_MIN) return { error: "มีคำขอเข้ามามากผิดปกติ กรุณาลองใหม่ภายหลัง หรือโทรแจ้งเจ้าหน้าที่โดยตรง" };

  const catId = parseInt(str(f, "category_id")) || null;
  const assigneeId = parseInt(str(f, "assignee_id")) || null;
  const description = `เบอร์ติดต่อ: ${phone}\n\n${str(f, "description")}`.trim();
  const rows = await q<{ id: number }>(
    `INSERT INTO work_items (type,title,description,category_id,requester_unit,requester_name,priority,status,reporter_id,assignee_id)
     VALUES ('TICKET',$1,$2,(SELECT id FROM categories WHERE id=$3 AND active),$4,$5,$6,'OPEN',$7,
             (SELECT id FROM users WHERE id=$8 AND active)) RETURNING id`,
    [title, description, catId, unit, name, priority, uid, assigneeId]);
  await q("INSERT INTO work_item_status_log (work_item_id,from_status,to_status,changed_by) VALUES ($1,NULL,'OPEN',$2)",
    [rows[0].id, uid]);
  return { id: rows[0].id };
}
