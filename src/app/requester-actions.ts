"use server";
import { redirect } from "next/navigation";
import { checkLogin } from "@/lib/intranet";
import { audit, requesterActor } from "@/lib/audit";
import { destroySession } from "@/lib/auth";
import { landingFor, skipSso } from "@/lib/sso";
import { clientIp, createRequesterSession, destroyRequesterSession, isThrottled, recordFailure } from "@/lib/requester";

export type GateState = { error?: string } | undefined;

const PAGES = ["/request", "/track"];

/** Public pages: sign in with the intranet EmpID and password. The password is checked, never stored. */
export async function requesterLogin(_: GateState, f: FormData): Promise<GateState> {
  const empId = String(f.get("emp_id") ?? "").trim();
  const password = String(f.get("password") ?? "");
  const next = PAGES.includes(String(f.get("next"))) ? String(f.get("next")) : "/request";
  if (!empId || !password) return { error: "กรุณากรอกรหัสเจ้าหน้าที่และรหัสผ่าน" };

  const ip = await clientIp();
  if (await isThrottled(empId, ip)) return { error: "ลองผิดหลายครั้งเกินไป กรุณารอ 15 นาทีแล้วลองใหม่" };

  const r = await checkLogin(empId, password);
  if (!r.ok) {
    if (r.reason === "down") return { error: "ติดต่อฐานข้อมูล intranet ไม่ได้ในขณะนี้ กรุณาลองใหม่ภายหลัง" };
    await recordFailure(empId, ip);
    await audit(requesterActor(empId.slice(0, 20)), "requester_login_failed", "", `IP ${ip}`);
    return { error: "รหัสเจ้าหน้าที่หรือรหัสผ่านไม่ถูกต้อง" };
  }
  await createRequesterSession(r.empId);
  await audit(requesterActor(r.empId), "requester_login", "", `IP ${ip}`);
  redirect(await landingFor(r.empId, next));
}

export async function requesterLogout() {
  await destroyRequesterSession();
  await destroySession(); // staff who came through the chooser hold a staff session too
  await skipSso(600);
  redirect("/login");
}
