// Shared by the browser (friendly early checks) and the server (the real check).
export const MAX_FILE_BYTES = 50 * 1024 * 1024; // per file
export const MAX_FILES_PER_SUBMIT = 5;
export const MAX_TOTAL_BYTES = 100 * 1024 * 1024; // per submit
export const MAX_FILES_PER_ITEM = 20;
export const MAX_NOTES_PER_ITEM = 20;
export const MAX_NOTE_CHARS = 2000;

// Files that run code when opened. Blocked by extension here, and by content (MZ / ELF / #!) on the server.
export const BLOCKED_EXT = [
  "exe", "dll", "msi", "bat", "cmd", "com", "scr", "pif", "cpl", "js", "mjs", "vbs", "vbe", "wsf", "wsh", "ps1", "psm1",
  "sh", "jar", "hta", "lnk", "reg", "html", "htm", "svg", "xhtml",
];

export const extOf = (name: string) => (name.includes(".") ? name.split(".").pop()!.toLowerCase() : "");

export const fmtSize = (n: number) =>
  n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : n >= 1024 ? `${Math.round(n / 1024)} KB` : `${n} B`;

/** Returns a Thai error message for a rejected file list, or null when everything is acceptable. */
export function checkFileList(files: { name: string; size: number }[]): string | null {
  if (files.length > MAX_FILES_PER_SUBMIT) return `แนบได้ครั้งละไม่เกิน ${MAX_FILES_PER_SUBMIT} ไฟล์`;
  let total = 0;
  for (const f of files) {
    total += f.size;
    if (f.size > MAX_FILE_BYTES) return `ไฟล์ "${f.name}" ใหญ่เกิน ${fmtSize(MAX_FILE_BYTES)}`;
    if (BLOCKED_EXT.includes(extOf(f.name))) return `ไม่รองรับไฟล์ชนิด .${extOf(f.name)} ("${f.name}")`;
  }
  if (total > MAX_TOTAL_BYTES) return `ขนาดรวมต่อครั้งต้องไม่เกิน ${fmtSize(MAX_TOTAL_BYTES)}`;
  return null;
}
