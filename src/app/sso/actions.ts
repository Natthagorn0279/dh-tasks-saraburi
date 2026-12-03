"use server";
import { redirect } from "next/navigation";
import { q } from "@/lib/db";
import { audit } from "@/lib/audit";
import { createSession, getUser } from "@/lib/auth";
import { createRequesterSession, getRequester } from "@/lib/requester";

/** "ดูคำขอทั้งหมด" on the choose page: the visitor signed in to the intranet as this EmpID, so open the staff session of the user with that username. */
export async function openStaffPages() {
  if (await getUser()) redirect("/tasks"); // already holds a staff session
  const emp = await getRequester();
  if (!emp) redirect("/login");
  const staff = (await q<{ id: number }>("SELECT id FROM users WHERE lower(username) = lower($1) AND active", [emp]))[0];
  if (!staff) redirect("/login");
  await createSession(staff.id);
  await audit({ id: staff.id, label: emp }, "login", "", "intranet SSO (เลือกดูคำขอทั้งหมด)");
  redirect("/tasks");
}

/** "แจ้งคำขอ" / "ติดตามคำขอ" for staff who hold only a staff session: their username is the EmpID they signed in with, so open the request session for it. */
export async function openRequesterPage(next: "/request" | "/track") {
  const u = await getUser();
  if (u) await createRequesterSession(u.username.toUpperCase());
  redirect(u || (await getRequester()) ? next : "/login");
}
