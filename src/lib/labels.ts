export const TYPE_LABEL = { TICKET: "Ticket (แจ้งปัญหา)", DAILY: "งานประจำวัน" } as const;
export const STATUS_LABEL: Record<string, string> = {
  OPEN: "รอดำเนินการ", IN_PROGRESS: "กำลังดำเนินการ", RESOLVED: "แก้ไขแล้ว", CLOSED: "ปิดงาน", DONE: "เสร็จสิ้น",
};
export const PRIORITY_LABEL: Record<string, string> = {
  LOW: "ต่ำ", NORMAL: "ปกติ", HIGH: "สูง", URGENT: "ด่วนมาก",
};
export const ROLE_LABEL: Record<string, string> = { STAFF: "เจ้าหน้าที่", MANAGER: "หัวหน้างาน", ADMIN: "ผู้ดูแลระบบ" };
export const TICKET_STATUSES = ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"] as const;

export const fmtDate = (d: string | Date) =>
  new Date(d).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "2-digit", timeZone: "Asia/Bangkok" });
export const fmtDateTime = (d: string | Date) =>
  new Date(d).toLocaleString("th-TH", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Bangkok" });
export const todayBkk = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Bangkok" });
