import { NextResponse, type NextRequest } from "next/server";
import { q } from "@/lib/db";
import { audit, requesterActor } from "@/lib/audit";
import { createSession } from "@/lib/auth";
import { clientIp, createRequesterSession } from "@/lib/requester";
import { CHOOSER_EMP, skipSso, verifySsoToken } from "@/lib/sso";

export const dynamic = "force-dynamic";

const go = (p: string) => new NextResponse(null, { status: 302, headers: { Location: `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${p}`, "Cache-Control": "no-store" } });

/**
 * The intranet sends the browser back here. Valid token: hospital staff go to the request page, Digital Health staff
 * (a user whose username is the EmpID) to the staff pages, CHOOSER_EMP to a page that lets them pick.
 * No or bad token: remember that for a few minutes and show the normal sign-in page.
 */
export async function GET(req: NextRequest) {
  const n = req.nextUrl.searchParams.get("next");
  const next = n === "/request" || n === "/track" ? n : "/login";
  const emp = verifySsoToken(req.nextUrl.searchParams.get("t") ?? "");
  await skipSso(300);
  if (!emp) return go(next === "/login" ? "/login" : `/signin?next=${next}`);

  const ip = await clientIp();
  await createRequesterSession(emp);
  const staff = (await q<{ id: number }>("SELECT id FROM users WHERE lower(username) = lower($1) AND active", [emp]))[0];
  if (staff && emp !== CHOOSER_EMP) {
    await createSession(staff.id);
    await audit({ id: staff.id, label: emp }, "login", "", `intranet SSO, IP ${ip}`);
    return go("/tasks");
  }
  await audit(requesterActor(emp), "requester_login", "", `intranet SSO, IP ${ip}`);
  return go(staff ? "/sso/choose" : next === "/track" ? "/track" : "/request");
}
