"use server";
import { q } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { audit, staffActor } from "@/lib/audit";
import { listTemplates, MAX_SHARED, MAX_TEMPLATES, SHARED, TEMPLATE_FIELDS, type Tpl, type TplKind } from "@/lib/templates";

export type TplResult = { list: Tpl[]; error?: string };

/** Personal templates are for routine work only; request templates are managed in settings (see saveSharedTemplate). The owner never comes from the client. */
async function owner(kind: TplKind) {
  if (kind !== "DAILY") return null;
  const u = await getUser();
  return u ? `user:${u.id}` : null;
}

export async function saveTemplate(kind: TplKind, name: string, values: Record<string, string>): Promise<TplResult> {
  const me = await owner(kind);
  if (!me) return { list: [], error: "หมดเวลาการเข้าสู่ระบบ กรุณาโหลดหน้านี้ใหม่" };
  const list = () => listTemplates(me, kind);
  name = String(name ?? "").trim();
  if (!name || name.length > 60) return { list: await list(), error: "ตั้งชื่อเทมเพลตไม่เกิน 60 ตัวอักษร" };
  const data: Record<string, string> = {};
  for (const k of TEMPLATE_FIELDS[kind]) {
    const v = String(values?.[k] ?? "").slice(0, 5000);
    if (v) data[k] = v;
  }
  if (!Object.keys(data).length) return { list: await list(), error: "กรอกข้อมูลในฟอร์มก่อนบันทึกเป็นเทมเพลต" };
  const [{ n }] = await q<{ n: number }>("SELECT count(*)::int AS n FROM templates WHERE owner=$1 AND kind=$2 AND name<>$3", [me, kind, name]);
  if (n >= MAX_TEMPLATES) return { list: await list(), error: `มีเทมเพลตได้ไม่เกิน ${MAX_TEMPLATES} รายการ ลบอันที่ไม่ใช้ก่อน` };
  await q(`INSERT INTO templates (owner, kind, name, data) VALUES ($1,$2,$3,$4)
           ON CONFLICT (owner, kind, name) DO UPDATE SET data = EXCLUDED.data`, [me, kind, name, JSON.stringify(data)]);
  return { list: await list() };
}

export async function deleteTemplate(kind: TplKind, id: number): Promise<TplResult> {
  const me = await owner(kind);
  if (!me) return { list: [], error: "หมดเวลาการเข้าสู่ระบบ กรุณาโหลดหน้านี้ใหม่" };
  await q("DELETE FROM templates WHERE id=$1 AND owner=$2 AND kind=$3", [id, me, kind]);
  return { list: await listTemplates(me, kind) };
}

const bad = (m: string): never => redirect(`/settings/templates?error=${encodeURIComponent(m)}`);

/** Staff create (id = 0) or update a request template that every requester can pick on the request form. */
export async function saveSharedTemplate(id: number, f: FormData) {
  const u = await requireUser();
  const s = (k: string) => String(f.get(k) ?? "").trim();
  const name = s("name");
  if (!name || name.length > 60) bad("ตั้งชื่อเทมเพลตไม่เกิน 60 ตัวอักษร");
  const data: Record<string, string> = {};
  for (const k of TEMPLATE_FIELDS.TICKET) { const v = s(k).slice(0, 5000); if (v) data[k] = v; }
  if (!data.title) bad("กรุณาระบุหัวข้อของเทมเพลต");
  try {
    if (id) {
      const r = await q("UPDATE templates SET name=$2, data=$3 WHERE id=$1 AND owner=$4 AND kind='TICKET' RETURNING id", [id, name, JSON.stringify(data), SHARED]);
      if (!r[0]) bad("ไม่พบเทมเพลต");
    } else {
      const [{ n }] = await q<{ n: number }>("SELECT count(*)::int AS n FROM templates WHERE owner=$1 AND kind='TICKET'", [SHARED]);
      if (n >= MAX_SHARED) bad(`มีเทมเพลตได้ไม่เกิน ${MAX_SHARED} รายการ`);
      await q("INSERT INTO templates (owner, kind, name, data) VALUES ($1,'TICKET',$2,$3)", [SHARED, name, JSON.stringify(data)]);
    }
  } catch (e) {
    if ((e as { code?: string }).code === "23505") bad("มีเทมเพลตชื่อนี้อยู่แล้ว");
    throw e;
  }
  await audit(staffActor(u), "template_save", `เทมเพลต ${name}`);
  revalidatePath("/settings/templates");
  redirect("/settings/templates");
}

export async function deleteSharedTemplate(id: number) {
  const u = await requireUser();
  const r = await q<{ name: string }>("DELETE FROM templates WHERE id=$1 AND owner=$2 AND kind='TICKET' RETURNING name", [id, SHARED]);
  if (r[0]) await audit(staffActor(u), "template_delete", `เทมเพลต ${r[0].name}`);
  revalidatePath("/settings/templates");
}
