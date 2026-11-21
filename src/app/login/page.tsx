import Link from "next/link";
import { redirect } from "next/navigation";
import { ClipboardPlus, Search } from "lucide-react";
import { getUser } from "@/lib/auth";
import { Brand } from "@/components/brand";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import LoginForm from "./login-form";

export default async function LoginPage() {
  if (await getUser()) redirect("/tasks");
  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full max-w-sm space-y-6">
        <div className="space-y-2 text-center">
          <Brand className="text-xl" />
          <p className="text-sm text-muted-foreground">ระบบรับและติดตามงาน กลุ่มงานสุขภาพดิจิทัล</p>
        </div>
        <Card className="p-6">
          <h1 className="mb-4 text-lg font-semibold">เข้าสู่ระบบสำหรับเจ้าหน้าที่</h1>
          <LoginForm />
        </Card>
        <div className="rounded-xl border border-dashed border-input p-4 text-center">
          <p className="mb-3 text-sm text-muted-foreground">ต้องการแจ้งปัญหา ขอรับบริการ หรือติดตามคำขอ? ไม่ต้องเข้าสู่ระบบ</p>
          <div className="flex flex-wrap justify-center gap-2">
            <Link href="/request" className={buttonVariants({ variant: "outline" })}><ClipboardPlus aria-hidden />แจ้งคำขอ</Link>
            <Link href="/track" className={buttonVariants({ variant: "outline" })}><Search aria-hidden />ติดตามงาน</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
