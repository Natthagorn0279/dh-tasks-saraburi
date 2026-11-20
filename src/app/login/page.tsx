import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import LoginForm from "./login-form";

export default async function LoginPage() {
  if (await getUser()) redirect("/tasks");
  return (
    <main className="min-h-screen grid place-items-center px-4">
      <div className="card w-full max-w-sm space-y-4">
        <div>
          <h1 className="text-xl font-bold">DH Tasks</h1>
          <p className="text-sm text-ink2">ระบบรับและติดตามงาน กลุ่มงานสุขภาพดิจิทัล</p>
        </div>
        <LoginForm />
        <p className="text-sm text-center"><Link className="underline" href="/request">แจ้งคำขอ (ไม่ต้องล็อกอิน)</Link></p>
      </div>
    </main>
  );
}
