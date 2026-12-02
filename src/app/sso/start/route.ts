import { NextResponse, type NextRequest } from "next/server";
import { INTRANET_URL } from "@/lib/sso";

export const dynamic = "force-dynamic";

/** Sends the browser to the intranet, which comes straight back to /sso/callback (with a token if it is signed in there). */
export function GET(req: NextRequest) {
  const n = req.nextUrl.searchParams.get("next");
  const next = n === "/request" || n === "/track" ? n : "/login";
  return NextResponse.redirect(`${INTRANET_URL}/SSO.ashx?next=${encodeURIComponent(next)}`);
}
