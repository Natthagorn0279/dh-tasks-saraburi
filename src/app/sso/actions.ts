"use server";
import { redirect } from "next/navigation";
import { q } from "@/lib/db";
import { audit } from "@/lib/audit";
import { createSession } from "@/lib/auth";
import { getRequester } from "@/lib/requester";
import { CHOOSER_EMP } from "@/lib/sso";

/** "งานทั้งหมด" on the choose page: the visitor came in through the intranet as CHOOSER_EMP, so open the staff session of that user. */
export async function openStaffPages() {
  const emp = await getRequester();
  if (emp?.toUpperCase() !== CHOOSER_EMP) redirect("/login");
  const staff = (await q<{ id: number }>("SELECT id FROM users WHERE lower(username) = lower($1) AND active", [emp]))[0];
  if (!staff) redirect("/login");
  await createSession(staff.id);
  await audit({ id: staff.id, label: emp }, "login", "", "intranet SSO (เลือกหน้างานทั้งหมด)");
  redirect("/tasks");
}
