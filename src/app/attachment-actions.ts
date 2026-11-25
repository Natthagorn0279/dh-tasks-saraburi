"use server";
import { revalidatePath } from "next/cache";
import { q } from "@/lib/db";
import { requireUser, type User } from "@/lib/auth";
import { cleanName, parseNote, readUploads, saveNote, saveUploads } from "@/lib/attachments";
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

/** Staff edit a message they (or a colleague) attached. Same permission rule as deleting it. */
export async function editNote(itemId: number, noteId: number, _: AttachState, f: FormData): Promise<AttachState> {
  const u = await requireUser();
  if (!(await canEdit(u, itemId))) return { error: "ไม่มีสิทธิ์แก้ไขรายการนี้" };
  const nt = parseNote(String(f.get("note") ?? ""));
  if ("error" in nt) return nt;
  if (!nt.note) return { error: "กรุณาพิมพ์ข้อความ (หากไม่ต้องการแล้วให้กดลบ)" };
  const done = await q("UPDATE work_item_notes SET body=$3, edited_at=now() WHERE id=$1 AND work_item_id=$2 AND body <> $3 RETURNING id", [noteId, itemId, nt.note]);
  if (done[0]) await audit(staffActor(u), "note_edit", `#${itemId}`);
  revalidatePath(`/tasks/${itemId}`);
  return { ok: true };
}

/** Staff rename a file they attached and/or replace its content. Files sent by the requester are not editable here. */
export async function editAttachment(itemId: number, attId: number, _: AttachState, f: FormData): Promise<AttachState> {
  const u = await requireUser();
  if (!(await canEdit(u, itemId))) return { error: "ไม่มีสิทธิ์แก้ไขรายการนี้" };
  const up = await readUploads(f);
  if ("error" in up) return up;
  if (up.files.length > 1) return { error: "แทนที่ได้ครั้งละ 1 ไฟล์" };
  const typed = String(f.get("filename") ?? "").trim();
  const cur = (await q<{ filename: string }>("SELECT filename FROM attachments WHERE id=$1 AND work_item_id=$2 AND NOT by_requester", [attId, itemId]))[0];
  if (!cur) return { error: "ไม่พบไฟล์ หรือเป็นไฟล์ของผู้แจ้ง" };
  const file = up.files[0];
  // A changed name wins; otherwise a replacement file brings its own name; otherwise nothing changes.
  const name = typed && typed !== cur.filename ? cleanName(typed) : file ? file.name : cur.filename;
  if (file) await q("UPDATE attachments SET filename=$3, content_type=$4, size=$5, data=$6 WHERE id=$1 AND work_item_id=$2", [attId, itemId, name, file.type, file.size, file.buf]);
  else if (name !== cur.filename) await q("UPDATE attachments SET filename=$3 WHERE id=$1 AND work_item_id=$2", [attId, itemId, name]);
  else return { ok: true };
  await audit(staffActor(u), "file_edit", `#${itemId}`, `${cur.filename} → ${name}${file ? " (แทนที่ไฟล์)" : ""}`);
  revalidatePath(`/tasks/${itemId}`);
  return { ok: true };
}
