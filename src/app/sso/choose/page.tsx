import Link from "next/link";
import { redirect } from "next/navigation";
import { ClipboardList, ListChecks, Search } from "lucide-react";
import { getRequester } from "@/lib/requester";
import { CHOOSER_EMP } from "@/lib/sso";
import { Brand } from "@/components/brand";
import { buttonVariants, Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { openStaffPages } from "../actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "เลือกหน้าที่ต้องการ – กลุ่มงานสุขภาพดิจิทัล" };

/** After an intranet sign-in as CHOOSER_EMP: pick between the request pages and the staff pages. */
export default async function ChoosePage() {
  const emp = await getRequester();
  if (emp?.toUpperCase() !== CHOOSER_EMP) redirect("/login");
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
          <Link href="/track" className={`${buttonVariants({ variant: "outline" })} w-full justify-start`}><Search aria-hidden />ติดตามงาน</Link>
          <form action={openStaffPages}>
            <Button className="w-full justify-start"><ListChecks aria-hidden />งานทั้งหมด</Button>
          </form>
        </Card>
      </div>
    </main>
  );
}
