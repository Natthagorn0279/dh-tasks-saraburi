// A request's description is stored as: contact lines (internal / mobile), optional purpose line, blank line, body.
// Shared by the submit form, the edit form, the staff detail page and the tracking page.
// Older requests have one "เบอร์ติดต่อ:" line holding whatever the person typed; it is split into internal / mobile when read.
const EXT = "เบอร์ภายใน: ";
const MOBILE = "เบอร์มือถือ: ";
const LEGACY = "เบอร์ติดต่อ: ";
const PURPOSE = "วัตถุประสงค์: ";

export const composeRequest = (ext: string, mobile: string, purpose: string, body: string) =>
  [ext && `${EXT}${ext}`, mobile && `${MOBILE}${mobile}`, purpose && `${PURPOSE}${purpose.replace(/\s*\n\s*/g, " ")}`]
    .filter(Boolean).join("\n").concat(`\n\n${body}`).trim();

/** Old single-field phone text -> internal numbers (short) and mobile numbers (9+ digits). */
function legacySplit(v: string): { ext: string; mobile: string } {
  const ext: string[] = [], mobile: string[] = [];
  for (const piece of v.split(/\s*(?:[,;/]|\sหรือ\s|\sและ\s)\s*/).map((x) => x.trim()).filter(Boolean))
    (piece.replace(/\D/g, "").length >= 9 ? mobile : ext).push(piece);
  return { ext: ext.join(", "), mobile: mobile.join(", ") };
}

export function splitRequest(text: string): { ext: string; mobile: string; purpose: string; body: string } {
  const lines = text.split("\n");
  const heads = [EXT, MOBILE, LEGACY, PURPOSE];
  if (!heads.some((h) => lines[0]?.startsWith(h))) return { ext: "", mobile: "", purpose: "", body: text };
  let ext = "", mobile = "", purpose = "";
  while (lines.length && heads.some((h) => lines[0].startsWith(h))) {
    const l = lines.shift()!;
    if (l.startsWith(EXT)) ext = l.slice(EXT.length);
    else if (l.startsWith(MOBILE)) mobile = l.slice(MOBILE.length);
    else if (l.startsWith(PURPOSE)) purpose = l.slice(PURPOSE.length);
    else { const s = legacySplit(l.slice(LEGACY.length)); ext = s.ext; mobile = s.mobile; }
  }
  return { ext, mobile, purpose, body: lines.join("\n").replace(/^\n/, "") };
}

/** "ภายใน 1234 · มือถือ 081…" for one-line displays. */
export const contactLine = (r: { ext: string; mobile: string }) =>
  [r.ext && `ภายใน ${r.ext}`, r.mobile && `มือถือ ${r.mobile}`].filter(Boolean).join(" · ");
