import Link from "next/link";
import { ClipboardPlus, LogIn } from "lucide-react";
import { Brand } from "@/components/brand";
import TrackForm from "./track-form";

export const metadata = { title: "ติดตามงาน – กลุ่มงานสุขภาพดิจิทัล" };

// Public page: deliberately no requireUser().
export default function TrackPage() {
  return (
    <>
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
          <Brand />
          <div className="flex items-center gap-4">
            <Link href="/request" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
              <ClipboardPlus className="size-4" aria-hidden />แจ้งคำขอ
            </Link>
            <Link href="/login" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
              <LogIn className="size-4" aria-hidden />สำหรับเจ้าหน้าที่
            </Link>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-2xl space-y-6 px-4 py-8">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">ติดตามงาน</h1>
          <p className="text-muted-foreground">กรอกเลขที่คำขอที่ได้รับหลังแจ้ง และเบอร์โทรที่ระบุไว้ เพื่อดูสถานะล่าสุด</p>
        </div>
        <TrackForm />
      </main>
    </>
  );
}
