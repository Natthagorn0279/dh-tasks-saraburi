import { LogOut } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/labels";
import NavLinks from "@/components/nav-links";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { logout } from "../actions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const u = await requireUser();
  const links = [
    { href: "/tasks", label: "งานของฉัน", show: true },
    { href: "/tasks/new", label: "+ บันทึกงาน", show: true },
    { href: "/report", label: "รายงานกิจกรรม", show: true },
    { href: "/dashboard", label: "Dashboard", show: u.role !== "STAFF" },
    { href: "/admin/users", label: "ผู้ใช้", show: u.role === "ADMIN" },
    { href: "/admin/categories", label: "หมวดหมู่", show: u.role === "ADMIN" },
  ].filter((l) => l.show);
  return (
    <>
      <a href="#main" className="skip">ข้ามไปยังเนื้อหาหลัก</a>
      <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur">
        <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 px-4 md:flex-nowrap" aria-label="เมนูหลัก">
          <div className="mr-2 py-2.5"><Brand /></div>
          {/* On phones the links drop to their own row and scroll sideways instead of wrapping to 3 rows. */}
          <div className="order-last -mx-4 flex w-full gap-1 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:order-none md:mx-0 md:w-auto md:px-0 md:pb-0">
            <NavLinks links={links} />
          </div>
          <form action={logout} className="ml-auto flex items-center gap-3 py-2">
            <span className="hidden text-right text-sm leading-tight sm:block">
              <span className="block font-medium">{u.name}</span>
              <span className="block text-xs text-muted-foreground">{ROLE_LABEL[u.role]}</span>
            </span>
            <Button variant="outline" size="sm"><LogOut aria-hidden />ออกจากระบบ</Button>
          </form>
        </nav>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto max-w-6xl px-4 py-6 md:py-8">{children}</main>
    </>
  );
}
