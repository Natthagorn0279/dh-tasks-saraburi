import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getRequester } from "@/lib/requester";
import { Brand } from "@/components/brand";
import RequesterGate from "@/components/requester-gate";

export const dynamic = "force-dynamic";
export const metadata = { title: "เข้าสู่ระบบ – กลุ่มงานสุขภาพดิจิทัล" };

/** Where hospital staff sign in (intranet EmpID + password) before filing or tracking requests. */
export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const sp = await searchParams;
  const next = sp.next === "/track" ? "/track" : "/request";
  if (await getRequester()) redirect(next);
  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full max-w-sm space-y-6">
        <div className="space-y-2 text-center">
          <Brand className="text-xl" />
          <p className="text-sm text-muted-foreground">ระบบรับและติดตามงาน กลุ่มงานสุขภาพดิจิทัล</p>
        </div>
        <RequesterGate next={next} title="เข้าสู่ระบบสำหรับเจ้าหน้าที่ รพ.สระบุรี" />
        <p className="text-center">
          <Link href="/login" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" aria-hidden />กลับหน้าเข้าสู่ระบบ</Link>
        </p>
      </div>
    </main>
  );
}
