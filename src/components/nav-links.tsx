"use client";
import Link from "next/link";
import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { cn } from "@/lib/utils";

import { ExternalLink } from "lucide-react";

type NavItem = { href: string; label: string; badge?: number; external?: boolean };

export default function NavLinks({ links }: { links: NavItem[] }) {
  const current = usePathname();
  const search = useSearchParams().toString();
  // A work item's detail page belongs to whichever tab the user came from (list, report, dashboard...), not always "งานทั้งหมด".
  const isDetail = /^\/tasks\/\d+/.test(current);
  const [origin, setOrigin] = React.useState<string | null>(null);
  React.useEffect(() => {
    try {
      if (isDetail) setOrigin(sessionStorage.getItem("navOrigin"));
      else { sessionStorage.setItem("navOrigin", current); sessionStorage.setItem("navOriginUrl", search ? `${current}?${search}` : current); setOrigin(null); }
    } catch { /* storage blocked: fall back to the default tab */ }
  }, [current, search, isDetail]);
  // Remember the scroll position when a link is clicked on a list page, and put it back when "ย้อนกลับ" returns here.
  React.useEffect(() => {
    if (isDetail) return;
    const url = search ? `${current}?${search}` : current;
    try {
      const want = sessionStorage.getItem("navRestore");
      if (want) {
        sessionStorage.removeItem("navRestore");
        const w = JSON.parse(want) as { url: string; y: number };
        if (w.url === url) {
          const go = () => window.scrollTo(0, w.y);
          requestAnimationFrame(go);
          setTimeout(go, 200); // charts and images can change the page height just after render
        }
      }
    } catch { /* ignore */ }
    const save = () => { try { sessionStorage.setItem("navScroll", JSON.stringify({ url, y: window.scrollY })); } catch { /* ignore */ } };
    document.addEventListener("click", save, true);
    return () => document.removeEventListener("click", save, true);
  }, [current, search, isDetail]);
  const path = isDetail ? origin ?? "/tasks" : current;
  const active = (href: string) =>
    path === href || (href === "/tasks" ? path.startsWith("/tasks/") && path !== "/tasks/new" : path.startsWith(href + "/"));
  return (
    <>
      {links.map((l) => {
        const on = active(l.href);
        if (l.external) return (
          <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer"
            className="relative inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg pl-5 pr-3 text-sm text-muted-foreground transition-colors hover:text-foreground md:h-9">
            {l.label}<ExternalLink className="size-3.5" aria-hidden /><span className="sr-only"> (เปิดในแท็บใหม่)</span>
          </a>
        );
        return (
          <Link key={l.href} href={l.href} aria-current={on ? "page" : undefined}
            className={cn(
              // Left padding always leaves room for the dot, so selecting a tab never moves or resizes anything.
              "relative inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg pl-5 pr-3 text-sm transition-colors md:h-9",
              on ? "font-bold text-primary" : "text-muted-foreground hover:text-foreground",
            )}>
            {on && <span aria-hidden className="nav-dot absolute left-1.5 top-1/2 size-1.5 -translate-y-1/2 rounded-full bg-primary" />}
            {/* An invisible bold copy sets the width, so bold text on the active item does not resize the button. */}
            <span className="grid">
              <span aria-hidden className="invisible col-start-1 row-start-1 font-bold">{l.label}</span>
              <span className="col-start-1 row-start-1">{l.label}</span>
            </span>
            {!!l.badge && (
              <span className="inline-flex min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[11px] font-bold leading-4 text-white">
                {l.badge > 99 ? "99+" : l.badge}
                <span className="sr-only"> รายการรอรับงาน</span>
              </span>
            )}
          </Link>
        );
      })}
    </>
  );
}
