"use server";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { q, pool } from "@/lib/db";
import { createSession, destroySession, requireUser, type Role } from "@/lib/auth";
import { readUploads, saveUploads } from "@/lib/attachments";
import { audit, staffActor } from "@/lib/audit";
import { checkLogin } from "@/lib/intranet";
import { clientIp, createRequesterSession, isThrottled, recordFailure } from "@/lib/requester";
import { STATUS_LABEL, ROLE_LABEL } from "@/lib/labels";
import { skipSso } from "@/lib/sso";

export type FormState = { error?: string } | undefined;

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const oneOf = <T extends string>(v: string, list: readonly T[]) => (list as readonly string[]).includes(v);

export async function login(_: FormState, f: FormData): Promise<FormState> {
  // Digital Health staff sign in with their intranet EmpID and password (the username here is the EmpID); the password is checked, never stored.
  const empId = str(f, "username"), password = String(f.get("password") ?? "");
  if (!empId || !password) return { error: "กรุณากรอกรหัสเจ้าหน้าที่และรหัสผ่าน" };
  const ip = await clientIp();
  if (await isThrottled(empId, ip)) return { error: "ลองผิดหลายครั้งเกินไป กรุณารอ 15 นาทีแล้วลองใหม่" };
  const r = await checkLogin(empId, password);
  if (!r.ok) {
    if (r.reason === "down") return { error: "ติดต่อฐานข้อมูล intranet ไม่ได้ในขณะนี้ กรุณาลองใหม่ภายหลัง" };
    await recordFailure(empId, ip);
    await audit({ id: null, label: empId.slice(0, 60) }, "login_failed", "", `IP ${ip}`);
    return { error: "รหัสเจ้าหน้าที่หรือรหัสผ่านไม่ถูกต้อง" };
  }
  const user = (await q<{ id: number }>("SELECT id FROM users WHERE lower(username) = lower($1) AND active", [r.empId]))[0];
  if (!user) {
    await audit({ id: null, label: r.empId }, "login_failed", "", `ไม่ใช่เจ้าหน้าที่กลุ่มงานสุขภาพดิจิทัล, IP ${ip}`);
    return { error: "รหัสนี้ไม่ได้เป็นเจ้าหน้าที่กลุ่มงานสุขภาพดิจิทัล" };
  }
  await createSession(user.id);
  await createRequesterSession(r.empId); // so the request pages are open too
  await audit({ id: user.id, label: r.empId }, "login", "", `IP ${ip}`);
  redirect("/tasks");
}

export async function logout() {
  await destroySession();
  await skipSso(600); // signing out must not sign straight back in through the intranet
  redirect("/login/staff");
}

export async function createItem(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  const type = str(f, "type");
  if (!oneOf(type, ["TICKET", "DAILY"] as const)) return { error: "ประเภทไม่ถูกต้อง" };
  const title = str(f, "title");
  if (!title) return { error: "กรุณาระบุหัวข้อ" };
  const priority = oneOf(str(f, "priority"), ["LOW", "NORMAL", "HIGH", "URGENT"] as const) ? str(f, "priority") : "NORMAL";
  const minutes = Math.max(0, Math.min(1440, parseInt(str(f, "minutes")) || 0));
  const workDate = /^\d{4}-\d{2}-\d{2}$/.test(str(f, "work_date")) ? str(f, "work_date") : null;
  const workTime = /^\d{2}:\d{2}$/.test(str(f, "work_time")) ? str(f, "work_time") : null;
  const daily = type === "DAILY";
  // Daily work may be logged as still in progress (multi-day projects with no fixed end).
  const dailyStatus = str(f, "status") === "IN_PROGRESS" ? "IN_PROGRESS" : "DONE";
  const status = daily ? dailyStatus : "OPEN";
  const up = await readUploads(f);
  if ("error" in up) return up;
  const rows = await q<{ id: number }>(
    `INSERT INTO work_items (type,title,description,category_id,requester_unit,requester_name,priority,status,
        reporter_id,assignee_id,work_date,minutes_spent,resolved_at,work_time)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,COALESCE($11::date, now()::date),$12, CASE WHEN $13::boolean THEN now() END,
        COALESCE($14::time, now()::time(0)))
     RETURNING id`,
    [type, title, str(f, "description"), parseInt(str(f, "category_id")) || null, str(f, "requester_unit"),
     str(f, "requester_name"), daily ? "NORMAL" : priority, status, u.id,
     daily ? u.id : null, workDate, daily ? minutes : 0, daily && status === "DONE", daily ? workTime : null]);
  await q("INSERT INTO work_item_status_log (work_item_id,from_status,to_status,changed_by) VALUES ($1,NULL,$2,$3)",
    [rows[0].id, status, u.id]);
  await saveUploads(rows[0].id, up.files, { userId: u.id, requester: false });
  await audit(staffActor(u), "item_create", `#${rows[0].id}`, `${daily ? "งานปกติ" : "คำขอ"}: ${title}`);
  revalidatePath("/", "layout");
  redirect(`/tasks/${rows[0].id}`);
}

/**
 * Saves ONE field of the update card the moment it changes (status, assignee or minutes); the other two keep their stored values.
 * On a ticket, moving to in-progress / done / closed makes the person who clicked the owner, and waiting / cancelled clears the owner.
 */
export async function updateTicket(id: number, field: "status" | "assignee" | "minutes", value: string) {
  const u = await requireUser();
  const c = await pool.connect();
  const changes: string[] = [];
  try {
    await c.query("BEGIN");
    // Staff may only touch items they reported or are assigned to.
    const cur = await c.query(
      `SELECT status, type, assignee_id, minutes_spent FROM work_items WHERE id=$1
         AND ($2::boolean OR reporter_id=$3 OR assignee_id=$3) FOR UPDATE`, [id, u.role !== "STAFF", u.id]);
    if (!cur.rows[0]) { await c.query("ROLLBACK"); return; }
    const before = cur.rows[0];
    const ticket = before.type === "TICKET";
    let status: string = before.status;
    let assignee: number | null = before.assignee_id;
    let minutes: number = before.minutes_spent;
    if (field === "status") {
      const allowed = ticket ? ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED", "CANCELLED"] : ["IN_PROGRESS", "DONE", "CANCELLED"];
      if (!oneOf(value, allowed as readonly string[])) { await c.query("ROLLBACK"); return; }
      status = value;
      if (ticket) assignee = ["IN_PROGRESS", "RESOLVED", "CLOSED"].includes(status) ? u.id : null;
    } else if (field === "assignee") {
      if (!ticket || u.role === "STAFF") { await c.query("ROLLBACK"); return; } // only managers hand-pick an owner
      assignee = parseInt(value) || null;
    } else if (field === "minutes") {
      if (ticket) { await c.query("ROLLBACK"); return; } // a request's time is worked out from its start and finish
      minutes = Math.max(0, Math.min(100000, parseInt(value) || 0));
    } else { await c.query("ROLLBACK"); return; }
    // A request's time spent = from when work started to when it was first marked done (kept, not shown).
    const DONE = ["RESOLVED", "CLOSED"];
    const recompute = ticket && field === "status" && DONE.includes(status) && !DONE.includes(before.status);
    await c.query(
      `UPDATE work_items SET status=$2, assignee_id=$4, updated_at=now(),
         minutes_spent = CASE WHEN $5::boolean AND started_at IS NOT NULL THEN GREATEST(0, round(extract(epoch FROM now() - started_at) / 60))::int ELSE $3 END,
         started_at  = CASE WHEN $2='IN_PROGRESS' AND started_at IS NULL THEN now() ELSE started_at END,
         resolved_at = CASE WHEN $2 IN ('RESOLVED','CLOSED','DONE') THEN COALESCE(resolved_at, now()) ELSE NULL END
       WHERE id=$1`, [id, status, minutes, assignee, recompute]);
    if (before.status !== status) changes.push(`สถานะ: ${STATUS_LABEL[before.status]} → ${STATUS_LABEL[status]}`);
    if (before.assignee_id !== assignee) {
      const names = new Map((await c.query("SELECT id, name FROM users WHERE id = ANY($1::int[])", [[before.assignee_id, assignee].filter(Boolean)])).rows.map((r) => [r.id, r.name]));
      changes.push(`ผู้รับผิดชอบ: ${names.get(before.assignee_id) ?? "-"} → ${names.get(assignee) ?? "-"}`);
    }
    if (field === "minutes" && before.minutes_spent !== minutes) changes.push(`เวลาที่ใช้: ${before.minutes_spent} → ${minutes} นาที`);
    if (before.status !== status)
      await c.query("INSERT INTO work_item_status_log (work_item_id,from_status,to_status,changed_by) VALUES ($1,$2,$3,$4)",
        [id, before.status, status, u.id]);
    await c.query("COMMIT");
  } catch (e) { await c.query("ROLLBACK"); throw e; } finally { c.release(); }
  if (changes.length) await audit(staffActor(u), "item_update", `#${id}`, changes.join("; "));
  revalidatePath("/", "layout");
}

/** Only routine work can be deleted (requests stay on record). Same permission rule as editing: managers/admins any, staff their own. */
export async function deleteDaily(id: number) {
  const u = await requireUser();
  const r = await q<{ title: string }>(
    `DELETE FROM work_items WHERE id=$1 AND type='DAILY' AND ($2::boolean OR reporter_id=$3 OR assignee_id=$3) RETURNING title`,
    [id, u.role !== "STAFF", u.id]);
  if (r[0]) await audit(staffActor(u), "item_delete", `#${id}`, r[0].title);
  revalidatePath("/", "layout");
  redirect("/tasks");
}

export async function claimTicket(id: number) {
  const u = await requireUser();
  // Anyone may accept a waiting request, also one assigned to a colleague (taking over). The status check makes this
  // atomic: if two people click at once, only one row updates.
  const prev = (await q<{ name: string | null }>("SELECT u.name FROM work_items w LEFT JOIN users u ON u.id = w.assignee_id WHERE w.id=$1 AND w.assignee_id IS DISTINCT FROM $2::int", [id, u.id]))[0]?.name;
  const rows = await q<{ id: number }>(
    `UPDATE work_items SET assignee_id=$2, status='IN_PROGRESS', started_at=COALESCE(started_at, now()), updated_at=now()
      WHERE id=$1 AND type='TICKET' AND status='OPEN' RETURNING id`, [id, u.id]);
  if (rows[0]) {
    await q("INSERT INTO work_item_status_log (work_item_id,from_status,to_status,changed_by) VALUES ($1,'OPEN','IN_PROGRESS',$2)",
      [id, u.id]);
    await audit(staffActor(u), "item_claim", `#${id}`, prev ? `รับงานแทน ${prev}` : "");
  }
  revalidatePath("/", "layout");
  redirect(`/tasks/${id}`);
}

export async function createUser(_: FormState, f: FormData): Promise<FormState> {
  const me = await requireUser("ADMIN");
  const role = str(f, "role");
  if (!oneOf(role, ["STAFF", "MANAGER", "ADMIN"] as const)) return { error: "สิทธิ์ไม่ถูกต้อง" };
  if (!str(f, "username") || !str(f, "name")) return { error: "กรุณากรอกข้อมูลให้ครบ" };
  if ((await q("SELECT 1 FROM users WHERE lower(username) = lower($1)", [str(f, "username")])).length) return { error: "ชื่อผู้ใช้นี้ถูกใช้แล้ว" };
  try {
    await q("INSERT INTO users (username,name,password_hash,role) VALUES ($1,$2,$3,$4)",
      [str(f, "username"), str(f, "name"), await bcrypt.hash(randomBytes(24).toString("hex"), 10), role]); // never used: staff sign in with their intranet password
  } catch { return { error: "ชื่อผู้ใช้นี้ถูกใช้แล้ว" }; }
  await audit(staffActor(me), "user_create", `ผู้ใช้ ${str(f, "username")}`, `สิทธิ์: ${ROLE_LABEL[role]}`);
  revalidatePath("/settings/users");
}

export type ProfileState = { error?: string; ok?: boolean } | undefined;

export async function resetNotifyToken(f: FormData) {
  const u = await requireUser();
  const off = str(f, "mode") === "off";
  await q("UPDATE users SET notify_token = $2 WHERE id = $1", [u.id, off ? null : randomBytes(24).toString("hex")]);
  await audit(staffActor(u), "notify_token", "", off ? "ปิดการแจ้งเตือน Windows" : "สร้างรหัสแจ้งเตือน Windows ใหม่");
  revalidatePath("/settings/profile");
}

export async function updateNickname(_: ProfileState, f: FormData): Promise<ProfileState> {
  const u = await requireUser();
  const nickname = str(f, "nickname");
  if (nickname.length > 30) return { error: "ชื่อเล่นยาวเกิน 30 ตัวอักษร" };
  await q("UPDATE users SET nickname=$2 WHERE id=$1", [u.id, nickname]);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updateUser(id: number, f: FormData) {
  const me = await requireUser("ADMIN");
  const role = str(f, "role") as Role;
  if (!oneOf(role, ["STAFF", "MANAGER", "ADMIN"] as const)) return;
  const active = f.get("active") === "on";
  const back = (msg: string) => redirect(`/settings/users?error=${encodeURIComponent(msg)}`);
  if (id === me.id && (!active || role !== "ADMIN")) back("ไม่สามารถปิดบัญชีหรือลดสิทธิ์ของตัวเองได้"); // never lock yourself out
  // Duties arrive as one tag per line; keep them short and few.
  const duties = [...new Set(String(f.get("duties") ?? "").split("\n").map((d) => d.trim().slice(0, 40)).filter(Boolean))].slice(0, 20);
  const old = (await q<{ username: string; role: string; active: boolean }>("SELECT username, role, active FROM users WHERE id=$1", [id]))[0];
  await q("UPDATE users SET role=$2, active=$3, duties=$4::text[] WHERE id=$1",
    [id, role, active, duties]);
  if (old) {
    const ch: string[] = [];
    if (old.role !== role) ch.push(`สิทธิ์: ${ROLE_LABEL[old.role]} → ${ROLE_LABEL[role]}`);
    if (old.active !== active) ch.push(active ? "เปิดใช้งานบัญชี" : "ปิดบัญชี");
    if (ch.length) await audit(staffActor(me), "user_update", `ผู้ใช้ ${old.username}`, ch.join("; "));
  }
  revalidatePath("/settings/users");
}

export async function createCategory(f: FormData) {
  const me = await requireUser("ADMIN");
  const name = str(f, "name");
  if (name) {
    await q("INSERT INTO categories (name, sort_order) VALUES ($1, COALESCE((SELECT max(sort_order) FROM categories), 0) + 1) ON CONFLICT DO NOTHING", [name]);
    await audit(staffActor(me), "category_create", `หมวดหมู่ ${name}`);
  }
  revalidatePath("/settings/categories");
}

export async function toggleCategory(id: number) {
  const me = await requireUser("ADMIN");
  const r = await q<{ name: string; active: boolean }>("UPDATE categories SET active = NOT active WHERE id=$1 RETURNING name, active", [id]);
  if (r[0]) await audit(staffActor(me), "category_update", `หมวดหมู่ ${r[0].name}`, r[0].active ? "เปิดใช้งาน" : "ปิดการใช้งาน");
  revalidatePath("/settings/categories");
}

/** Swap a category with the neighbour it is moved past (both ids come from the visible list). */
export async function moveCategory(id: number, neighbourId: number) {
  const me = await requireUser("ADMIN");
  // Renumber everything first so equal/zero values cannot make the swap a no-op.
  await q("UPDATE categories c SET sort_order = r.n FROM (SELECT id, row_number() OVER (ORDER BY sort_order, name) AS n FROM categories) r WHERE c.id = r.id");
  const r = await q<{ name: string }>(
    `WITH a AS (SELECT sort_order AS o FROM categories WHERE id = $1), b AS (SELECT sort_order AS o FROM categories WHERE id = $2)
     UPDATE categories SET sort_order = CASE id WHEN $1 THEN (SELECT o FROM b) ELSE (SELECT o FROM a) END
      WHERE id IN ($1, $2) AND EXISTS (SELECT 1 FROM a) AND EXISTS (SELECT 1 FROM b) RETURNING name`, [id, neighbourId]);
  if (r.length === 2) await audit(staffActor(me), "category_update", `หมวดหมู่ ${r.map((x) => x.name).join(", ")}`, "เปลี่ยนลำดับ");
  revalidatePath("/settings/categories");
}

/** Items that used the category keep existing but become uncategorised; shared templates drop it. The page asks for confirmation first when it was used. */
export async function deleteCategory(id: number) {
  const me = await requireUser("ADMIN");
  const c = (await q<{ name: string }>("SELECT name FROM categories WHERE id=$1", [id]))[0];
  if (c) {
    const used = (await q<{ n: number }>("UPDATE work_items SET category_id = NULL WHERE category_id = $1 RETURNING 1", [id])).length;
    await q("UPDATE templates SET data = data - 'category_id' WHERE data->>'category_id' = $1", [String(id)]);
    await q("DELETE FROM categories WHERE id=$1", [id]);
    await audit(staffActor(me), "category_delete", `หมวดหมู่ ${c.name}`, used ? `ลบ (เคยใช้กับ ${used} รายการ)` : "ลบ (ไม่เคยใช้งาน)");
  }
  revalidatePath("/settings/categories");
}

export async function updateCategory(id: number, f: FormData) {
  const me = await requireUser("ADMIN");
  const name = str(f, "name");
  const back = (msg: string) => redirect(`/settings/categories?error=${encodeURIComponent(msg)}`);
  if (!name) back("กรุณาระบุชื่อหมวดหมู่");
  if (name.length > 100) back("ชื่อหมวดหมู่ยาวเกินไป");
  try {
    const old = (await q<{ name: string }>("SELECT name FROM categories WHERE id=$1", [id]))[0];
    await q("UPDATE categories SET name=$2 WHERE id=$1", [id, name]);
    if (old && old.name !== name) await audit(staffActor(me), "category_update", `หมวดหมู่ ${old.name}`, `เปลี่ยนชื่อเป็น ${name}`);
  }
  catch { back("มีหมวดหมู่ชื่อนี้อยู่แล้ว"); }
  revalidatePath("/settings/categories");
}

const AVATAR_MAX = 300 * 1024; // the browser shrinks to ~256px first; this only stops oversized or hand-crafted uploads

export async function uploadAvatar(_: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  const file = f.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "ไม่พบไฟล์รูปภาพ" };
  if (file.size > AVATAR_MAX) return { error: "ไฟล์ใหญ่เกินไป (ไม่เกิน 300 KB)" };
  const buf = Buffer.from(await file.arrayBuffer());
  // Check magic bytes, not the client's claimed type: JPEG, PNG or WebP only.
  const type = buf.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) ? "image/jpeg"
    : buf.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])) ? "image/png"
    : buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP" ? "image/webp" : null;
  if (!type) return { error: "รองรับเฉพาะไฟล์ JPG, PNG หรือ WebP" };
  await q("UPDATE users SET avatar=$2, avatar_type=$3, avatar_at=now() WHERE id=$1", [u.id, buf, type]);
  revalidatePath("/", "layout");
}

export async function removeAvatar() {
  const u = await requireUser();
  await q("UPDATE users SET avatar=NULL, avatar_type=NULL, avatar_at=NULL WHERE id=$1", [u.id]);
  revalidatePath("/", "layout");
}

/** Staff correct a routine-work entry after saving it. Same permission rule as updateTicket: managers/admins any item, staff only their own. */
export async function updateDaily(id: number, _: FormState, f: FormData): Promise<FormState> {
  const u = await requireUser();
  const title = str(f, "title");
  if (!title) return { error: "กรุณาระบุหัวข้อ" };
  if (title.length > 200 || str(f, "description").length > 5000 || str(f, "requester_unit").length > 100 || str(f, "requester_name").length > 100) return { error: "ข้อความยาวเกินไป" };
  const workDate = /^\d{4}-\d{2}-\d{2}$/.test(str(f, "work_date")) ? str(f, "work_date") : null;
  const workTime = /^\d{2}:\d{2}$/.test(str(f, "work_time")) ? str(f, "work_time") : null;
  if (!workDate || !workTime) return { error: "กรุณาระบุวันที่และเวลาที่ทำงาน" };
  const cur = (await q<{ title: string; description: string; category_id: number | null; requester_unit: string; requester_name: string; work_date: string; work_time: string; minutes: number }>(
    `SELECT title, description, category_id, requester_unit, requester_name, work_date::text, left(work_time::text, 5) AS work_time, minutes_spent AS minutes FROM work_items
      WHERE id=$1 AND type='DAILY' AND ($2::boolean OR reporter_id=$3 OR assignee_id=$3)`, [id, u.role !== "STAFF", u.id]))[0];
  if (!cur) return { error: "ไม่มีสิทธิ์แก้ไขรายการนี้" };
  const category = parseInt(str(f, "category_id")) || null;
  const next = { title, description: str(f, "description"), category_id: category, requester_unit: str(f, "requester_unit"), requester_name: str(f, "requester_name"), work_date: workDate, work_time: workTime, minutes: Math.max(0, Math.min(100000, parseInt(str(f, "minutes")) || 0)) };
  const label: Record<string, string> = { title: "หัวข้อ", description: "รายละเอียด", category_id: "หมวดหมู่", requester_unit: "หน่วยงาน", requester_name: "ผู้แจ้ง", work_date: "วันที่", work_time: "เวลา", minutes: "เวลาที่ใช้" };
  const changed = (Object.keys(next) as (keyof typeof next)[]).filter((k) => next[k] !== cur[k]).map((k) => label[k]);
  if (changed.length) {
    await q(`UPDATE work_items SET title=$2, description=$3, category_id=(SELECT id FROM categories WHERE id=$4), requester_unit=$5, requester_name=$6,
               work_date=$7::date, work_time=$8::time, minutes_spent=$9, updated_at=now() WHERE id=$1 AND type='DAILY'`,
      [id, next.title, next.description, category, next.requester_unit, next.requester_name, workDate, workTime, next.minutes]);
    await audit(staffActor(u), "item_edit", `#${id}`, changed.join(", "));
  }
  revalidatePath("/", "layout");
  return {};
}
