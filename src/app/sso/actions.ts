"use server";
import { redirect } from "next/navigation";
import { q } from "@/lib/db";
import { audit } from "@/lib/audit";
import { createSession } from "@/lib/auth";
import { getRequester } from "@/lib/requester";

/** "ดูคำขอทั้งหมด" on the choose page: the visitor signed in to the intranet as this EmpID, so open the staff session of the user with that username. */
export async function openStaffPages() {
  const emp = await getRequester();
  if (!emp) redirect("/login");
  const staff = (await q<{ id: number }>("SELECT id FROM users WHERE lower(username) = lower($1) AND active", [emp]))[0];
  if (!staff) redirect("/login");
  await createSession(staff.id);
  await audit({ id: staff.id, label: emp }, "login", "", "intranet SSO (เลือกดูคำขอทั้งหมด)");
  redirect("/tasks");
}
