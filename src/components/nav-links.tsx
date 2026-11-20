"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export default function NavLinks({ links }: { links: { href: string; label: string }[] }) {
  const path = usePathname();
  const active = (href: string) =>
    path === href || (href === "/tasks" ? path.startsWith("/tasks/") && path !== "/tasks/new" : path.startsWith(href + "/"));
  return (
    <>
      {links.map((l) => (
        <Link key={l.href} href={l.href} aria-current={active(l.href) ? "page" : undefined}
          className={cn(
            "inline-flex items-center h-10 md:h-9 px-3 rounded-lg text-sm whitespace-nowrap transition-colors",
            active(l.href) ? "bg-secondary text-secondary-foreground font-bold" : "text-muted-foreground hover:bg-muted hover:text-foreground",
          )}>
          {/* An invisible bold copy sets the width, so bold text on the active item does not resize the button. */}
          <span className="grid">
            <span aria-hidden className="invisible col-start-1 row-start-1 font-bold">{l.label}</span>
            <span className="col-start-1 row-start-1">{l.label}</span>
          </span>
        </Link>
      ))}
    </>
  );
}
