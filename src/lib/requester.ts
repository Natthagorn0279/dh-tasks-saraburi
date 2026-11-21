import "server-only";
import { cookies, headers } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { q } from "./db";

// Session for the public pages (/request, /track): a signed cookie holding only the intranet EmpID.
// No maxAge, so the browser drops it when it is closed; the token also expires on its own because
// browsers can restore session cookies. It is separate from the staff cookie (dh_session).
const COOKIE = "dh_req";
const TOKEN_TTL = "4h";
const AUD = "requester";
const path = () => process.env.NEXT_PUBLIC_BASE_PATH || "/";
const key = () => {
  const s = process.env.SESSION_SECRET ?? "";
  if (s.length < 32 || s.startsWith("change-me")) throw new Error("SESSION_SECRET must be set to a random value of 32+ characters");
  return new TextEncoder().encode(s);
};

export async function createRequesterSession(empId: string) {
  const token = await new SignJWT({}).setProtectedHeader({ alg: "HS256" })
    .setSubject(empId).setAudience(AUD).setExpirationTime(TOKEN_TTL).sign(key());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.COOKIE_SECURE === "true", path: path(),
  });
}

export async function destroyRequesterSession() {
  (await cookies()).delete({ name: COOKIE, path: path() });
}

/** The signed-in requester's EmpID, or null. Always take the ID from here, never from a form field. */
export async function getRequester(): Promise<string | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { audience: AUD });
    return payload.sub ?? null;
  } catch {
    return null;
  }
}

// ---- login throttling (kept in Postgres so it survives restarts) ----
const WINDOW = "15 minutes";
const MAX_PER_EMP = 5;
const MAX_PER_IP = 30;

export async function clientIp() {
  // nginx sets X-Real-IP to the connecting address; X-Forwarded-For can be spoofed by the client.
  return (await headers()).get("x-real-ip") ?? "unknown";
}

export async function isThrottled(empId: string, ip: string) {
  const r = await q<{ k: string; n: number }>(
    `SELECT key AS k, count(*)::int AS n FROM login_attempts
      WHERE at > now() - interval '${WINDOW}' AND key IN ($1, $2) GROUP BY key`, [`emp:${empId.toLowerCase()}`, `ip:${ip}`]);
  return r.some((x) => (x.k.startsWith("emp:") ? x.n >= MAX_PER_EMP : x.n >= MAX_PER_IP));
}

export async function recordFailure(empId: string, ip: string) {
  await q("INSERT INTO login_attempts (key) VALUES ($1), ($2)", [`emp:${empId.toLowerCase()}`, `ip:${ip}`]);
  await q("DELETE FROM login_attempts WHERE at < now() - interval '1 day'");
}
