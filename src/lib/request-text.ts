// A request's description is stored as: phone line, optional purpose line, blank line, body.
// Shared by the submit form, the edit form and the tracking page.
const PHONE = "เบอร์ติดต่อ: ";
const PURPOSE = "วัตถุประสงค์: ";

export const composeRequest = (phone: string, purpose: string, body: string) =>
  `${PHONE}${phone}${purpose ? `\n${PURPOSE}${purpose.replace(/\s*\n\s*/g, " ")}` : ""}\n\n${body}`.trim();

export function splitRequest(text: string): { phone: string; purpose: string; body: string } {
  const lines = text.split("\n");
  if (!lines[0]?.startsWith(PHONE)) return { phone: "", purpose: "", body: text };
  const phone = lines.shift()!.slice(PHONE.length);
  const purpose = lines[0]?.startsWith(PURPOSE) ? lines.shift()!.slice(PURPOSE.length) : "";
  return { phone, purpose, body: lines.join("\n").replace(/^\n/, "") };
}
