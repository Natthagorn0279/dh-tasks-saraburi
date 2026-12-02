import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { q } from "./db";

// Sign-in hand-over from the hospital intranet (ASP.NET, Session["UserID"]). The intranet's SSO.ashx redirects the browser
// back to /sso/callback with a token "EMPID.UNIXTIME.HMAC-SHA256-hex" signed with INTRANET_SSO_SECRET. No password is involved.

export const INTRANET_URL = (process.env.INTRANET_URL || "http://10.0.255.1").replace(/\/+$/, "");

const COOKIE = "dh_sso";
const path = () => process.env.NEXT_PUBLIC_BASE_PATH || "/";
export const ssoEnabled = () => (process.env.INTRANET_SSO_SECRET ?? "").length >= 32;

const used = new Map<string, number>(); // token signature -> expiry; a token works once (per server process)

/** The EmpID inside a valid, fresh, unused token, else null. */
export function verifySsoToken(t: string): string | null {
  const secret = process.env.INTRANET_SSO_SECRET ?? "";
  if (secret.length < 32) return null;
  const i = t.lastIndexOf("."), j = t.lastIndexOf(".", i - 1);
  if (i < 0 || j <= 0) return null;
  const emp = t.slice(0, j), ts = t.slice(j + 1, i), sig = t.slice(i + 1);
  if (!/^[A-Za-z0-9]{1,20}$/.test(emp) || !/^\d{9,12}$/.test(ts)) return null;
  const age = Date.now() / 1000 - Number(ts);
  if (age < -300 || age > 300) return null; // allows for clock drift between the two servers
  const want = Buffer.from(createHmac("sha256", secret).update(`${emp}.${ts}`).digest("hex"));
  const got = Buffer.from(sig.toLowerCase());
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  const now = Date.now();
  for (const [k, exp] of used) if (exp < now) used.delete(k);
  if (used.has(sig)) return null;
  used.set(sig, now + 5 * 60 * 1000);
  return emp.toUpperCase();
}

/** While this cookie lives the sign-in pages do not bounce through the intranet again (the user just signed out). */
export async function skipSso(seconds: number) {
  (await cookies()).set(COOKIE, "1", { httpOnly: true, sameSite: "lax", secure: process.env.COOKIE_SECURE === "true", path: path(), maxAge: seconds });
}

export async function ssoSkipped() {
  return (await cookies()).has(COOKIE);
}

/** Where a sign-in page should look for the intranet session, or null when the check should not run. */
export async function ssoProbe(next: "/login" | "/request" | "/track", off?: string) {
  if (!ssoEnabled() || off === "0" || (await ssoSkipped())) return null; // ?sso=0: the intranet just said "not signed in"
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  return { intranet: INTRANET_URL, start: `${base}/sso/start?next=${encodeURIComponent(next)}` };
}

/** Where a signed-in requester goes: Digital Health staff (a user whose username is the EmpID) pick a page, everyone else opens `next`. */
export async function landingFor(emp: string, next: string) {
  const staff = await q("SELECT 1 FROM users WHERE lower(username) = lower($1) AND active", [emp]);
  return staff.length ? "/sso/choose" : next;
}
