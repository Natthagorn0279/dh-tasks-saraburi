"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

/** Goes back to whichever page the user came from (list, report, dashboard) with its filters; falls back to the task list. */
export default function BackLink() {
  const router = useRouter();
  return (
    <Link href="/tasks" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      onClick={(e) => {
        // Return to the list/report/dashboard (with its filters) the user opened this item from.
        // document.referrer is not reliable for in-app navigation, so the nav bar records the last list page.
        let from: string | null = null;
        try { from = sessionStorage.getItem("navOriginUrl"); } catch { /* storage blocked */ }
        if (from && from.startsWith("/") && !from.startsWith("//")) {
          e.preventDefault();
          try { const sv = sessionStorage.getItem("navScroll"); if (sv && JSON.parse(sv).url === from) sessionStorage.setItem("navRestore", sv); } catch { /* ignore */ }
          router.push(from);
        }
      }}>
      <ArrowLeft className="size-4" aria-hidden />ย้อนกลับ
    </Link>
  );
}
