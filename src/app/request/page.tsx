import Link from "next/link";
import { LogIn, Search } from "lucide-react";
import { q } from "@/lib/db";
import { Brand } from "@/components/brand";
import RequestForm from "./request-form";

export const dynamic = "force-dynamic"; // categories come from the DB; don't prerender at build time
export const metadata = { title: "แจ้งคำขอ – กลุ่มงานสุขภาพดิจิทัล" };

// Public page: deliberately no requireUser().
export default async function RequestPage() {
  const cats = await q<{ id: number; name: string }>("SELECT id, name FROM categories WHERE active ORDER BY name");
  const staff = await q<{ id: number; name: string; nickname: string; duties: string[] }>(
    "SELECT id, name, nickname, duties FROM users WHERE active AND username <> 'public-request' ORDER BY name");
  return (
    <>
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
          <Brand />
          <div className="flex items-center gap-4">
            <Link href="/track" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
              <Search className="size-4" aria-hidden />ติดตามงาน
            </Link>
            <Link href="/login" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
              <LogIn className="size-4" aria-hidden />สำหรับเจ้าหน้าที่
            </Link>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-2xl space-y-6 px-4 py-8">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">แจ้งคำขอ</h1>
          <p className="text-muted-foreground">แจ้งปัญหาหรือขอรับบริการจากกลุ่มงานสุขภาพดิจิทัล ไม่ต้องเข้าสู่ระบบ เจ้าหน้าที่จะติดต่อกลับตามเบอร์ที่ระบุ</p>
        </div>
        <RequestForm categories={cats} staff={staff} />
      </main>
    </>
  );
}
