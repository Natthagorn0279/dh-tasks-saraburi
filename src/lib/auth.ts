import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { q } from "./db";

export type Role = "STAFF" | "MANAGER" | "ADMIN";
export type User = { id: number; username: string; name: string; role: Role; avatarV: number | null; nickname: string };

const COOKIE = "dh_session";
const MAX_AGE = 60 * 60 * 8;
const key = () => {
  const s = process.env.SESSION_SECRET ?? "";
  // Refuse the placeholder from .env.example: anyone who read it could forge an admin cookie.
  if (s.length < 32 || s.startsWith("change-me")) throw new Error("SESSION_SECRET must be set to a random value of 32+ characters");
  return new TextEncoder().encode(s);
};

export async function createSession(userId: number) {
  const token = await new SignJWT({}).setProtectedHeader({ alg: "HS256" })
    .setSubject(String(userId)).setExpirationTime(`${MAX_AGE}s`).sign(key());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true",
    path: process.env.NEXT_PUBLIC_BASE_PATH || "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession() {
  (await cookies()).delete({ name: COOKIE, path: process.env.NEXT_PUBLIC_BASE_PATH || "/" });
}

// Re-checks the DB on every request so a deactivated user loses access immediately.
export const getUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    const rows = await q<User>(
      "SELECT id, username, name, nickname, role, extract(epoch FROM avatar_at)::bigint AS \"avatarV\" FROM users WHERE id = $1 AND active",
      [Number(payload.sub)],
    );
    return rows[0] ?? null;
  } catch {
    return null;
  }
});

const rank: Record<Role, number> = { STAFF: 0, MANAGER: 1, ADMIN: 2 };

/** Call at the top of every page and server action. */
export async function requireUser(min: Role = "STAFF"): Promise<User> {
  const u = await getUser();
  if (!u) redirect("/login/staff");
  if (rank[u.role] < rank[min]) redirect("/tasks");
  return u;
}
