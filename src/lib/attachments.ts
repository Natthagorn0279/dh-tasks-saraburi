import "server-only";
import { q } from "./db";
import { checkFileList, MAX_FILES_PER_ITEM, MAX_NOTES_PER_ITEM, MAX_NOTE_CHARS } from "./upload-limits";

export type Upload = { name: string; type: string; size: number; buf: Buffer };

export const cleanName = (n: string) => n.replace(/[\\/]/g, "_").replace(/[\u0000-\u001f"]/g, "").trim().slice(-150) || "file";
const cleanType = (t: string) => (/^[\w.+-]+\/[\w.+-]+$/.test(t) ? t.slice(0, 100) : "application/octet-stream");

/** Reads and validates the `files` field of a form. Empty file inputs are ignored. */
export async function readUploads(f: FormData): Promise<{ files: Upload[] } | { error: string }> {
  const picked = f.getAll("files").filter((x): x is File => typeof x !== "string" && x.size > 0);
  const err = checkFileList(picked);
  if (err) return { error: err };
  const files: Upload[] = [];
  for (const x of picked) {
    const buf = Buffer.from(await x.arrayBuffer());
    const head = buf.subarray(0, 4);
    // Programs and scripts are refused whatever the file is called.
    if ((head[0] === 0x4d && head[1] === 0x5a) || (head[0] === 0x7f && head.subarray(1, 4).toString() === "ELF") || (head[0] === 0x23 && head[1] === 0x21))
      return { error: `ไม่รองรับไฟล์โปรแกรมหรือสคริปต์ ("${x.name}")` };
    files.push({ name: cleanName(x.name), type: cleanType(x.type), size: buf.length, buf });
  }
  return { files };
}

export async function saveUploads(itemId: number, files: Upload[], by: { userId: number | null; requester: boolean }): Promise<string | null> {
  if (!files.length) return null;
  const [{ n }] = await q<{ n: number }>("SELECT count(*)::int AS n FROM attachments WHERE work_item_id = $1", [itemId]);
  if (n + files.length > MAX_FILES_PER_ITEM) return `คำขอนี้แนบไฟล์ได้รวมไม่เกิน ${MAX_FILES_PER_ITEM} ไฟล์`;
  for (const x of files)
    await q("INSERT INTO attachments (work_item_id, filename, content_type, size, data, uploaded_by, by_requester) VALUES ($1,$2,$3,$4,$5,$6,$7)",
      [itemId, x.name, x.type, x.size, x.buf, by.userId, by.requester]);
  return null;
}

/** A free-text note (message, intranet link, UNC path...). Kept as typed; links are only made clickable when shown. */
export function parseNote(text: string): { note: string } | { error: string } {
  const note = text.trim();
  if (note.length > MAX_NOTE_CHARS) return { error: `ข้อความยาวเกิน ${MAX_NOTE_CHARS} ตัวอักษร` };
  return { note };
}

export async function saveNote(itemId: number, note: string, userId: number | null): Promise<string | null> {
  if (!note) return null;
  const [{ n }] = await q<{ n: number }>("SELECT count(*)::int AS n FROM work_item_notes WHERE work_item_id = $1", [itemId]);
  if (n + 1 > MAX_NOTES_PER_ITEM) return `แนบข้อความได้รวมไม่เกิน ${MAX_NOTES_PER_ITEM} รายการต่อรายการงาน`;
  await q("INSERT INTO work_item_notes (work_item_id, body, added_by) VALUES ($1,$2,$3)", [itemId, note, userId]);
  return null;
}

export type AttachmentRow = { id: number; filename: string; size: number; by_requester: boolean; uploader: string | null; created_at: string };

export type NoteRow = { id: number; body: string; adder: string | null; created_at: string; edited_at: string | null };

export async function listAttachments(itemIds: number[]): Promise<(AttachmentRow & { work_item_id: number })[]> {
  return q(`SELECT a.id, a.work_item_id, a.filename, a.size, a.by_requester, u.name AS uploader, a.created_at
              FROM attachments a LEFT JOIN users u ON u.id = a.uploaded_by WHERE a.work_item_id = ANY($1::int[]) ORDER BY a.id`, [itemIds]);
}
export async function listNotes(itemIds: number[]): Promise<(NoteRow & { work_item_id: number })[]> {
  return q(`SELECT n.id, n.work_item_id, n.body, u.name AS adder, n.created_at, n.edited_at
              FROM work_item_notes n LEFT JOIN users u ON u.id = n.added_by WHERE n.work_item_id = ANY($1::int[]) ORDER BY n.id`, [itemIds]);
}
