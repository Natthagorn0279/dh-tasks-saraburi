"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function NavLinks({ links }: { links: { href: string; label: string }[] }) {
  const path = usePathname();
  const active = (href: string) =>
    path === href || (href === "/tasks" ? path.startsWith("/tasks/") && path !== "/tasks/new" : path.startsWith(href + "/"));
  return (
    <>
      {links.map((l) => (
        <Link key={l.href} href={l.href} aria-current={active(l.href) ? "page" : undefined}
          className={`inline-flex items-center min-h-11 md:min-h-9 px-3 text-sm whitespace-nowrap border-b-2 ${active(l.href) ? "border-brand text-brand font-semibold" : "border-transparent hover:border-line"}`}>
          {l.label}
        </Link>
      ))}
    </>
  );
}
