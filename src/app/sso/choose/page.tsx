import Link from "next/link";
import { redirect } from "next/navigation";
import { ClipboardList, ListChecks, Search } from "lucide-react";
import { getRequester } from "@/lib/requester";
import { q } from "@/lib/db";
import { Brand } from "@/components/brand";
import { buttonVariants, Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { openStaffPages } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "เลือกหน้าที่ต้องการ – กลุ่มงานสุขภาพดิจิทัล" };

/** After an intranet sign-in as Digital Health staff: pick between the request pages and the staff pages. */
export default async function ChoosePage() {
  const emp = await getRequester();
  if (!emp) redirect("/login");
  const staff = await q("SELECT 1 FROM users WHERE lower(username) = lower($1) AND active", [emp]);
  if (!staff.length) redirect("/request");
  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full max-w-sm space-y-6">
        <div className="space-y-2 text-center">
          <Brand className="text-xl" />
          <p className="text-sm text-muted-foreground">ระบบรับและติดตามงาน กลุ่มงานสุขภาพดิจิทัล</p>
        </div>
        <Card className="space-y-3 p-6">
          <h1 className="text-lg font-semibold">เลือกหน้าที่ต้องการ</h1>
          <Link href="/request" className={`${buttonVariants({ variant: "outline" })} w-full justify-start`}><ClipboardList aria-hidden />แจ้งคำขอ</Link>
          <Link href="/track" className={`${buttonVariants({ variant: "outline" })} w-full justify-start`}><Search aria-hidden />ติดตามคำขอ</Link>
          <form action={openStaffPages}>
            <Button className="h-auto min-h-10 w-full justify-start whitespace-normal py-2 text-left"><ListChecks aria-hidden className="shrink-0" />ดูคำขอทั้งหมด (เจ้าหน้าที่กลุ่มงานสุขภาพดิจิทัล)</Button>
          </form>
        </Card>
      </div>
    </main>
  );
}
