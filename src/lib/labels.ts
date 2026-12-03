export const TYPE_LABEL = { TICKET: "คำขอ (แจ้งปัญหา)", DAILY: "งานปกติ" } as const;
export const STATUS_LABEL: Record<string, string> = {
  OPEN: "รอดำเนินการ", IN_PROGRESS: "กำลังดำเนินการ", WAITING_REQUESTER: "รอผู้แจ้งติดต่อกลับ", RESOLVED: "ดำเนินการแล้ว", CLOSED: "เสร็จสิ้น", DONE: "เสร็จสิ้น", CANCELLED: "ยกเลิก",
};
export const PRIORITY_LABEL: Record<string, string> = {
  LOW: "ต่ำ", NORMAL: "ปกติ", HIGH: "สูง", URGENT: "ด่วนมาก",
};
export const ROLE_LABEL: Record<string, string> = { STAFF: "เจ้าหน้าที่", MANAGER: "หัวหน้างาน", ADMIN: "ผู้ดูแลระบบ" };
/** Status choices for filters: tickets close as CLOSED and routine work as DONE, both shown as "เสร็จสิ้น", so one entry (CLOSED) matches both. */
export const FILTER_STATUSES = ["OPEN", "IN_PROGRESS", "WAITING_REQUESTER", "RESOLVED", "CLOSED", "CANCELLED"] as const;
export const TICKET_STATUSES = ["OPEN", "IN_PROGRESS", "WAITING_REQUESTER", "RESOLVED", "CLOSED", "CANCELLED"] as const;
// Daily work can stay in progress for days (big projects) before it is done.
export const DAILY_STATUSES = ["IN_PROGRESS", "DONE", "CANCELLED"] as const;

export const fmtDate = (d: string | Date) =>
  new Date(d).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Bangkok" });
export const fmtDateTime = (d: string | Date) =>
  new Date(d).toLocaleString("th-TH", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Bangkok" });
export const todayBkk = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Bangkok" });
/** "14:05:09" -> "14:05" (work_time comes back from Postgres as HH:MM:SS) */
export const fmtTime = (t: string) => t.slice(0, 5);
export const nowTimeBkk = () => new Date().toLocaleTimeString("sv-SE", { timeZone: "Asia/Bangkok", hour: "2-digit", minute: "2-digit" });
