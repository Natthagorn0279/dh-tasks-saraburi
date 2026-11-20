import Link from "next/link";
import { q } from "@/lib/db";
import RequestForm from "./request-form";

export const dynamic = "force-dynamic"; // categories come from the DB; don't prerender at build time
export const metadata = { title: "แจ้งคำขอ – กลุ่มงานสุขภาพดิจิทัล" };

// Public page: deliberately no requireUser().
export default async function RequestPage() {
  const cats = await q<{ id: number; name: string }>("SELECT id, name FROM categories WHERE active ORDER BY name");
  return (
    <main className="max-w-2xl mx-auto px-4 py-8 space-y-4">
      <div>
        <h1 className="text-xl font-bold">แจ้งคำขอ</h1>
        <p className="text-sm text-ink2">กลุ่มงานสุขภาพดิจิทัล ไม่ต้องเข้าสู่ระบบ</p>
      </div>
      <RequestForm categories={cats} />
      <p className="text-sm"><Link className="underline" href="/login">สำหรับเจ้าหน้าที่: เข้าสู่ระบบ</Link></p>
    </main>
  );
}
