import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getUser } from "@/lib/auth";
import { Brand } from "@/components/brand";
import { Card } from "@/components/ui/card";
import LoginForm from "../login-form";

export const metadata = { title: "เข้าสู่ระบบเจ้าหน้าที่สุขภาพดิจิทัล" };

/** Sign-in for the Digital Health team (local username and password). */
export default async function StaffLoginPage() {
  if (await getUser()) redirect("/tasks");
  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full max-w-sm space-y-6">
        <div className="space-y-2 text-center">
          <Brand className="text-xl" />
          <p className="text-sm text-muted-foreground">ระบบรับและติดตามงาน กลุ่มงานสุขภาพดิจิทัล</p>
        </div>
        <Card className="p-6">
          <h1 className="mb-4 text-lg font-semibold">เข้าสู่ระบบสำหรับเจ้าหน้าที่สุขภาพดิจิทัล</h1>
          <LoginForm />
        </Card>
        <p className="text-center">
          <Link href="/login" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" aria-hidden />กลับหน้าเข้าสู่ระบบ</Link>
        </p>
      </div>
    </main>
  );
}
