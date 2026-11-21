import "server-only";
import { q } from "./db";
import { checkFileList, MAX_FILES_PER_ITEM, MAX_LINKS_PER_ITEM } from "./upload-limits";

export type Upload = { name: string; type: string; size: number; buf: Buffer };

const cleanName = (n: string) => n.replace(/[\\/]/g, "_").replace(/[\u0000-\u001f"]/g, "").trim().slice(-150) || "file";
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

/** One link per line; only http(s) is kept. */
export function parseLinks(text: string): { links: string[] } | { error: string } {
  const links: string[] = [];
  for (const line of text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)) {
    let u: URL;
    try { u = new URL(line); } catch { return { error: `ลิงก์ไม่ถูกต้อง: ${line.slice(0, 60)}` }; }
    if (u.protocol !== "http:" && u.protocol !== "https:") return { error: `รองรับเฉพาะลิงก์ http/https: ${line.slice(0, 60)}` };
    if (line.length > 500) return { error: "ลิงก์ยาวเกิน 500 ตัวอักษร" };
    links.push(u.toString());
  }
  return { links };
}

export async function saveLinks(itemId: number, links: string[], userId: number | null): Promise<string | null> {
  if (!links.length) return null;
  const [{ n }] = await q<{ n: number }>("SELECT count(*)::int AS n FROM work_item_links WHERE work_item_id = $1", [itemId]);
  if (n + links.length > MAX_LINKS_PER_ITEM) return `แนบลิงก์ได้รวมไม่เกิน ${MAX_LINKS_PER_ITEM} ลิงก์ต่อรายการ`;
  for (const l of links) await q("INSERT INTO work_item_links (work_item_id, url, added_by) VALUES ($1,$2,$3)", [itemId, l, userId]);
  return null;
}

export type AttachmentRow = { id: number; filename: string; size: number; by_requester: boolean; uploader: string | null; created_at: string };
export type LinkRow = { id: number; url: string; adder: string | null; created_at: string };

export async function listAttachments(itemIds: number[]): Promise<(AttachmentRow & { work_item_id: number })[]> {
  return q(`SELECT a.id, a.work_item_id, a.filename, a.size, a.by_requester, u.name AS uploader, a.created_at
              FROM attachments a LEFT JOIN users u ON u.id = a.uploaded_by WHERE a.work_item_id = ANY($1::int[]) ORDER BY a.id`, [itemIds]);
}
export async function listLinks(itemIds: number[]): Promise<(LinkRow & { work_item_id: number })[]> {
  return q(`SELECT l.id, l.work_item_id, l.url, u.name AS adder, l.created_at
              FROM work_item_links l LEFT JOIN users u ON u.id = l.added_by WHERE l.work_item_id = ANY($1::int[]) ORDER BY l.id`, [itemIds]);
}
