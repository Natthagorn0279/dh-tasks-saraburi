"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

/** Goes back to whichever page the user came from (list, report, dashboard); falls back to the task list. */
export default function BackLink() {
  const router = useRouter();
  return (
    <Link href="/tasks" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      onClick={(e) => {
        if (window.history.length > 1 && document.referrer.startsWith(window.location.origin)) { e.preventDefault(); router.back(); }
      }}>
      <ArrowLeft className="size-4" aria-hidden />ย้อนกลับ
    </Link>
  );
}
