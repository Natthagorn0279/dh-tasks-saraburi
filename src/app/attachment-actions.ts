"use server";
import { revalidatePath } from "next/cache";
import { q } from "@/lib/db";
import { requireUser, type User } from "@/lib/auth";
import { parseLinks, readUploads, saveLinks, saveUploads } from "@/lib/attachments";

export type AttachState = { error?: string; ok?: boolean } | undefined;

/** Same rule as updating a work item: managers/admins any item, staff only items they recorded or hold. */
async function canEdit(u: User, itemId: number) {
  const r = await q("SELECT 1 FROM work_items WHERE id = $1 AND ($2::boolean OR reporter_id = $3 OR assignee_id = $3)", [itemId, u.role !== "STAFF", u.id]);
  return r.length > 0;
}

export async function addAttachments(itemId: number, _: AttachState, f: FormData): Promise<AttachState> {
  const u = await requireUser();
  if (!(await canEdit(u, itemId))) return { error: "ไม่มีสิทธิ์แก้ไขรายการนี้" };
  const up = await readUploads(f);
  if ("error" in up) return up;
  const ln = parseLinks(String(f.get("links") ?? ""));
  if ("error" in ln) return ln;
  if (!up.files.length && !ln.links.length) return { error: "เลือกไฟล์หรือใส่ลิงก์อย่างน้อยหนึ่งรายการ" };
  const err = (await saveUploads(itemId, up.files, { userId: u.id, requester: false })) ?? (await saveLinks(itemId, ln.links, u.id));
  if (err) return { error: err };
  revalidatePath(`/tasks/${itemId}`);
  return { ok: true };
}

export async function deleteAttachment(itemId: number, attId: number) {
  const u = await requireUser();
  if (!(await canEdit(u, itemId))) return;
  await q("DELETE FROM attachments WHERE id = $1 AND work_item_id = $2", [attId, itemId]);
  revalidatePath(`/tasks/${itemId}`);
}

export async function deleteLink(itemId: number, linkId: number) {
  const u = await requireUser();
  if (!(await canEdit(u, itemId))) return;
  await q("DELETE FROM work_item_links WHERE id = $1 AND work_item_id = $2", [linkId, itemId]);
  revalidatePath(`/tasks/${itemId}`);
}
