import { requireUser } from "@/lib/auth";
import NavLinks from "@/components/nav-links";

export default async function SettingsLayout({ children }: { children: React.ReactNode }) {
  const u = await requireUser();
  const tabs = [
    { href: "/settings/profile", label: "โปรไฟล์" },
    { href: "/settings/files", label: "จัดการไฟล์แนบ" },
    { href: "/settings/templates", label: "เทมเพลตคำขอ" },
    ...(u.role === "ADMIN" ? [{ href: "/settings/users", label: "จัดการผู้ใช้" }, { href: "/settings/categories", label: "จัดการหมวดหมู่" }, { href: "/settings/audit", label: "ประวัติการใช้งาน" }] : []),
  ];
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">ตั้งค่า</h1>
      <nav aria-label="หมวดการตั้งค่า" className="flex gap-1 overflow-x-auto border-b border-border pb-3 [scrollbar-width:none]">
        <NavLinks links={tabs} />
      </nav>
      {children}
    </div>
  );
}
