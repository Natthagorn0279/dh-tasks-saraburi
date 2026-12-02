import Link from "next/link";
import { redirect } from "next/navigation";
import { UserCog } from "lucide-react";
import { getUser } from "@/lib/auth";
import { getRequester } from "@/lib/requester";
import { Brand } from "@/components/brand";
import { buttonVariants } from "@/components/ui/button";
import RequesterGate from "@/components/requester-gate";
import SsoProbe from "@/components/sso-probe";
import { ssoProbe } from "@/lib/sso";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (await getUser()) redirect("/tasks");
  if (await getRequester()) redirect("/request");
  const sso = await ssoProbe("/login");
  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full max-w-sm space-y-6">
        <div className="space-y-2 text-center">
          <Brand className="text-xl" />
          <p className="text-sm text-muted-foreground">ระบบรับและติดตามงาน กลุ่มงานสุขภาพดิจิทัล</p>
        </div>
        {sso && <SsoProbe {...sso} />}
        <RequesterGate next="/request" title="เข้าสู่ระบบ" />
        <div className="rounded-xl border border-dashed border-input p-4 text-center">
          <p className="mb-3 text-sm text-muted-foreground">เป็นเจ้าหน้าที่กลุ่มงานสุขภาพดิจิทัล?</p>
          <Link href="/login/staff" className={buttonVariants({ variant: "outline" })}><UserCog aria-hidden />เข้าสู่ระบบสำหรับเจ้าหน้าที่สุขภาพดิจิทัล</Link>
        </div>
      </div>
    </main>
  );
}
