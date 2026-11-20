import { requireUser } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/labels";
import NavLinks from "@/components/nav-links";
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
      <nav className="bg-surface border-b border-line">
        <div className="mx-auto max-w-6xl px-4 flex flex-wrap items-center md:flex-nowrap md:gap-2">
          <span translate="no" className="font-bold text-brand py-2 mr-2">DH Tasks</span>
          {/* On phones the links drop to their own row and scroll sideways instead of wrapping to 3 rows. */}
          <div className="order-last w-full md:order-none md:w-auto flex overflow-x-auto [scrollbar-width:thin] -mx-4 px-4 md:mx-0 md:px-0">
            <NavLinks links={links} />
          </div>
          <form action={logout} className="ml-auto flex items-center gap-3 text-sm py-1">
            <span className="text-ink2 hidden sm:inline">{u.name} · {ROLE_LABEL[u.role]}</span>
            <button className="btn btn-ghost">ออกจากระบบ</button>
          </form>
        </div>
      </nav>
      <main id="main" tabIndex={-1} className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </>
  );
}
