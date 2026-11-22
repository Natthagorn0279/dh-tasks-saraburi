"use server";
import { revalidatePath } from "next/cache";
import { q } from "@/lib/db";
import { requireUser, type User } from "@/lib/auth";
import { parseNote, readUploads, saveNote, saveUploads } from "@/lib/attachments";
import { audit, staffActor } from "@/lib/audit";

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
  const nt = parseNote(String(f.get("note") ?? ""));
  if ("error" in nt) return nt;
  if (!up.files.length && !nt.note) return { error: "เลือกไฟล์หรือพิมพ์ข้อความอย่างน้อยหนึ่งรายการ" };
  const err = (await saveUploads(itemId, up.files, { userId: u.id, requester: false })) ?? (await saveNote(itemId, nt.note, u.id));
  if (err) return { error: err };
  if (up.files.length) await audit(staffActor(u), "file_add", `#${itemId}`, up.files.map((x) => x.name).join(", "));
  if (nt.note) await audit(staffActor(u), "note_add", `#${itemId}`);
  revalidatePath(`/tasks/${itemId}`);
  return { ok: true };
}

export async function deleteAttachment(itemId: number, attId: number) {
  const u = await requireUser();
  if (!(await canEdit(u, itemId))) return;
  const gone = await q<{ filename: string }>("DELETE FROM attachments WHERE id = $1 AND work_item_id = $2 RETURNING filename", [attId, itemId]);
  if (gone[0]) await audit(staffActor(u), "file_delete", `#${itemId}`, gone[0].filename);
  revalidatePath(`/tasks/${itemId}`);
}

export async function deleteNote(itemId: number, noteId: number) {
  const u = await requireUser();
  if (!(await canEdit(u, itemId))) return;
  const gone = await q("DELETE FROM work_item_notes WHERE id = $1 AND work_item_id = $2 RETURNING id", [noteId, itemId]);
  if (gone[0]) await audit(staffActor(u), "note_delete", `#${itemId}`);
  revalidatePath(`/tasks/${itemId}`);
}

/** Bulk delete from the files page. Same permission rule as above, enforced in the SQL itself. */
export async function deleteAttachments(f: FormData) {
  const u = await requireUser();
  const ids = f.getAll("ids").map(Number).filter(Number.isInteger).slice(0, 500);
  if (!ids.length) return;
  const gone = await q<{ filename: string; work_item_id: number }>(
    `DELETE FROM attachments a USING work_items w
      WHERE a.work_item_id = w.id AND a.id = ANY($1::int[]) AND ($2::boolean OR w.reporter_id = $3 OR w.assignee_id = $3)
      RETURNING a.filename, a.work_item_id`, [ids, u.role !== "STAFF", u.id]);
  for (const g of gone) await audit(staffActor(u), "file_delete", `#${g.work_item_id}`, g.filename);
  revalidatePath("/settings/files");
  revalidatePath("/", "layout");
}
