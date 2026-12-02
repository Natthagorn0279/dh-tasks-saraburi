import { NextResponse, type NextRequest } from "next/server";
import { q } from "@/lib/db";
import { audit, requesterActor } from "@/lib/audit";
import { clientIp, createRequesterSession } from "@/lib/requester";
import { verifySsoToken } from "@/lib/sso";

export const dynamic = "force-dynamic";

const go = (p: string) => new NextResponse(null, { status: 302, headers: { Location: `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${p}`, "Cache-Control": "no-store" } });

/**
 * The intranet sends the browser back here. Valid token: hospital staff go to the request page, Digital Health staff
 * (a user whose username is the EmpID) to a page that lets them pick between the request pages and the staff pages.
 * No or bad token: show the normal sign-in page (?sso=0 stops it from asking the intranet again right away).
 */
export async function GET(req: NextRequest) {
  const n = req.nextUrl.searchParams.get("next");
  const next = n === "/request" || n === "/track" ? n : "/login";
  const emp = verifySsoToken(req.nextUrl.searchParams.get("t") ?? "");
  if (!emp) return go(next === "/login" ? "/login?sso=0" : `/signin?next=${next}&sso=0`);

  const ip = await clientIp();
  await createRequesterSession(emp);
  const staff = (await q<{ id: number }>("SELECT id FROM users WHERE lower(username) = lower($1) AND active", [emp]))[0];
  await audit(requesterActor(emp), "requester_login", "", `intranet SSO, IP ${ip}`);
  return go(staff ? "/sso/choose" : next === "/track" ? "/track" : "/request");
}
