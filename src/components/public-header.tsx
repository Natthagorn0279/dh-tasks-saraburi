import Link from "next/link";
import { ClipboardPlus, LogIn, LogOut, Search } from "lucide-react";
import { Brand } from "@/components/brand";
import { requesterLogout } from "@/app/requester-actions";

const link = "inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground";

/** Header shared by the public pages. `signedIn` shows the logout button (shared hospital PCs). */
export function PublicHeader({ current, signedIn }: { current: "request" | "track"; signedIn: boolean }) {
  return (
    <header className="border-b border-border bg-card">
      <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
        <Brand />
        <div className="flex flex-wrap items-center gap-4">
          {current !== "request" && <Link href="/request" className={link}><ClipboardPlus className="size-4" aria-hidden />แจ้งคำขอ</Link>}
          {current !== "track" && <Link href="/track" className={link}><Search className="size-4" aria-hidden />ติดตามงาน</Link>}
          <Link href="/login" className={link}><LogIn className="size-4" aria-hidden />สำหรับเจ้าหน้าที่</Link>
          {signedIn && (
            <form action={requesterLogout} className="flex items-center">
              <button className={`${link} cursor-pointer`}><LogOut className="size-4" aria-hidden />ออกจากระบบ</button>
            </form>
          )}
        </div>
      </div>
    </header>
  );
}
