"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

type NavItem = { href: string; label: string; badge?: number };

export default function NavLinks({ links }: { links: NavItem[] }) {
  const path = usePathname();
  const active = (href: string) =>
    path === href || (href === "/tasks" ? path.startsWith("/tasks/") && path !== "/tasks/new" : path.startsWith(href + "/"));
  return (
    <>
      {links.map((l) => {
        const on = active(l.href);
        return (
          <Link key={l.href} href={l.href} aria-current={on ? "page" : undefined}
            className={cn(
              // Left padding always leaves room for the dot, so selecting a tab never moves or resizes anything.
              "relative inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-lg pl-5 pr-3 text-sm transition-colors md:h-9",
              on ? "bg-secondary font-bold text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )}>
            {on && <span aria-hidden className="nav-dot absolute left-2.5 top-1/2 size-2 -translate-y-1/2 rounded-full bg-primary" />}
            {/* An invisible bold copy sets the width, so bold text on the active item does not resize the button. */}
            <span className="grid">
              <span aria-hidden className="invisible col-start-1 row-start-1 font-bold">{l.label}</span>
              <span className="col-start-1 row-start-1">{l.label}</span>
            </span>
            {!!l.badge && (
              <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-destructive px-1.5 text-xs font-bold leading-5 text-white">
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
