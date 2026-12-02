import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getRequester } from "@/lib/requester";
import { Brand } from "@/components/brand";
import RequesterGate from "@/components/requester-gate";
import SsoProbe from "@/components/sso-probe";
import { landingFor, ssoProbe } from "@/lib/sso";

export const dynamic = "force-dynamic";
export const metadata = { title: "เข้าสู่ระบบ – กลุ่มงานสุขภาพดิจิทัล" };

/** Where hospital staff sign in (intranet EmpID + password) before filing or tracking requests. */
export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string; sso?: string }> }) {
  const sp = await searchParams;
  const next = sp.next === "/track" ? "/track" : "/request";
  const emp = await getRequester();
  if (emp) redirect(await landingFor(emp, next));
  const sso = await ssoProbe(next, sp.sso);
  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full max-w-sm space-y-6">
        <div className="space-y-2 text-center">
          <Brand className="text-xl" />
          <p className="text-sm text-muted-foreground">ระบบรับและติดตามงาน กลุ่มงานสุขภาพดิจิทัล</p>
        </div>
        {sso && <SsoProbe {...sso} />}
        <RequesterGate next={next} title="เข้าสู่ระบบ" />
        <p className="text-center">
          <Link href="/login" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" aria-hidden />กลับหน้าเข้าสู่ระบบ</Link>
        </p>
      </div>
    </main>
  );
}
