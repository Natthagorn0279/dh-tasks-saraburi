import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { getRequester } from "@/lib/requester";
import { Brand } from "@/components/brand";
import RequesterGate from "@/components/requester-gate";
import SsoProbe from "@/components/sso-probe";
import { landingFor, ssoProbe } from "@/lib/sso";

export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ sso?: string }> }) {
  const sp = await searchParams;
  if (await getUser()) redirect("/tasks");
  const emp = await getRequester();
  if (emp) redirect(await landingFor(emp, "/request"));
  const sso = await ssoProbe("/login", sp.sso);
  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full max-w-sm space-y-6">
        <div className="space-y-2 text-center">
          <Brand className="text-xl" />
          <p className="text-sm text-muted-foreground">ระบบรับและติดตามงาน กลุ่มงานสุขภาพดิจิทัล</p>
        </div>
        {sso && <SsoProbe {...sso} />}
        <RequesterGate next="/request" title="เข้าสู่ระบบ" />
      </div>
    </main>
  );
}
