"use server";
import { q } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { getRequester } from "@/lib/requester";
import { listTemplates, MAX_TEMPLATES, TEMPLATE_FIELDS, type Tpl, type TplKind } from "@/lib/templates";

export type TplResult = { list: Tpl[]; error?: string };

/** Requests belong to the signed-in requester, routine work to the signed-in staff member. The owner never comes from the client. */
async function owner(kind: TplKind) {
  if (kind === "TICKET") { const emp = await getRequester(); return emp ? `emp:${emp}` : null; }
  const u = await getUser();
  return u ? `user:${u.id}` : null;
}

export async function saveTemplate(kind: TplKind, name: string, values: Record<string, string>): Promise<TplResult> {
  if (kind !== "TICKET" && kind !== "DAILY") return { list: [], error: "ประเภทไม่ถูกต้อง" };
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
