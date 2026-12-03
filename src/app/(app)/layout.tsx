import { LogOut } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { ROLE_LABEL } from "@/lib/labels";
import NavLinks from "@/components/nav-links";
import { Brand } from "@/components/brand";
import { Avatar } from "@/components/avatar";
import { Button } from "@/components/ui/button";
import LiveRefresh from "@/components/live-refresh";
import { logout } from "../actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const u = await requireUser();
  // Tickets nobody has picked up yet: the same queue the "งานของฉัน" page lists.
  const [{ n: waiting }] = await q<{ n: number }>("SELECT count(*)::int AS n FROM work_items WHERE type='TICKET' AND status='OPEN'");
  const links = [
    { href: "/tasks", label: "งานทั้งหมด", badge: waiting, show: true },
    { href: "/tasks/new", label: "บันทึกงาน", show: true },
    { href: "/report", label: "ดูงานที่รับผิดชอบ", show: true },
    { href: "/dashboard", label: "สรุปข้อมูล", show: true },
    { href: "/settings", label: "ตั้งค่า", show: true },
  ].filter((l) => l.show);
  return (
    <>
      <a href="#main" className="skip">ข้ามไปยังเนื้อหาหลัก</a>
      <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur">
        <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 px-4 md:flex-nowrap" aria-label="เมนูหลัก">
          <div className="mr-2 py-2.5"><Brand href="/sso/choose" /></div>
          {/* On phones the links drop to their own row and scroll sideways instead of wrapping to 3 rows. */}
          <div className="order-last -mx-4 flex w-full gap-1 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:order-none md:mx-0 md:w-auto md:px-0 md:pb-0">
            <NavLinks links={links} />
          </div>
          <form action={logout} className="ml-auto flex items-center gap-3 py-2">
            <Avatar id={u.id} name={u.name} v={u.avatarV} />
            <span className="hidden text-sm leading-tight sm:block">
              <span className="block font-bold">{u.name}</span>
              <span className="block text-xs text-muted-foreground">{ROLE_LABEL[u.role]}</span>
            </span>
            <Button variant="outline" size="sm" className="hover:border-red-200 hover:bg-red-50 hover:text-red-700"><LogOut aria-hidden />ออกจากระบบ</Button>
          </form>
        </nav>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto max-w-6xl px-4 py-6 md:py-8">{children}</main>
      <LiveRefresh />
    </>
  );
}
