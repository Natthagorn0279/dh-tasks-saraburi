import { LogOut } from "lucide-react";
import { Brand } from "@/components/brand";
import NavLinks from "@/components/nav-links";
import ZoomControl from "@/components/zoom-control";
import { Button } from "@/components/ui/button";
import { requesterLogout } from "@/app/requester-actions";

const links = [
  { href: "/request", label: "แจ้งคำขอ" },
  { href: "/track", label: "ติดตามงาน" },
  // Old IT-center request system, still in use for requests filed before this one.
  { href: "http://10.0.255.1/ITCenter/requestform/ManageReq.aspx", label: "ติดตามงาน (เก่า)", external: true },
];

/** Tab menu for signed-in hospital staff: same look and animation as the staff menu. */
export function PublicHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card/95 backdrop-blur">
      <nav className="mx-auto flex max-w-2xl flex-wrap items-center gap-x-3 px-4 md:flex-nowrap" aria-label="เมนูหลัก">
        <div className="mr-2 py-2.5"><Brand /></div>
        <div className="order-last -mx-4 flex w-full gap-1 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:order-none md:mx-0 md:w-auto md:px-0 md:pb-0">
          <NavLinks links={links} />
        </div>
        <form action={requesterLogout} className="ml-auto flex items-center gap-3 py-2">
          <ZoomControl />
          <Button variant="outline" size="sm" className="hover:border-red-200 hover:bg-red-50 hover:text-red-700"><LogOut aria-hidden />ออกจากระบบ</Button>
        </form>
      </nav>
    </header>
  );
}
