import { Download } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Button } from "@/components/ui/button";
import { resetNotifyToken } from "@/app/actions";

/** Windows desktop notifications for new requests: download a personal helper script. */
export default function NotifyCard({ hasToken }: { hasToken: boolean }) {
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  return (
    <div className="space-y-3 border-t border-border pt-5">
      <div>
        <h2 className="font-semibold">แจ้งเตือนคำขอใหม่บน Windows</h2>
        <p className="text-sm text-muted-foreground">โปรแกรมเล็กที่ทำงานเบื้องหลัง แสดงการแจ้งเตือนของ Windows เมื่อมีคำขอใหม่ที่ยังไม่มีผู้รับงานหรือส่งถึงคุณ กดที่การแจ้งเตือนเพื่อเปิดคำขอนั้น</p>
      </div>
      <ol className="list-decimal space-y-1 pl-5 text-sm">
        <li>ดาวน์โหลดไฟล์ <code>dh-notify.ps1</code> (มีรหัสส่วนตัวของคุณฝังอยู่ อย่าแชร์ให้ผู้อื่น)</li>
        <li>เปิด PowerShell ในโฟลเดอร์ที่ดาวน์โหลด แล้วรัน <code className="break-all">powershell -ExecutionPolicy Bypass -File .\dh-notify.ps1 -Install</code></li>
        <li>โปรแกรมจะเริ่มทำงานทุกครั้งที่เปิดเครื่อง ถอนการติดตั้งโดยเปลี่ยน <code>-Install</code> เป็น <code>-Uninstall</code></li>
      </ol>
      <div className="flex flex-wrap items-center gap-2">
        <a href={`${base}/notify/script`} className={buttonVariants({ variant: "outline", size: "sm" })}><Download aria-hidden />ดาวน์โหลด dh-notify.ps1</a>
        {hasToken && (
          <form action={resetNotifyToken} className="flex gap-2">
            <Button name="mode" value="new" variant="ghost" size="sm">สร้างรหัสใหม่ (ยกเลิกไฟล์เดิม)</Button>
            <Button name="mode" value="off" variant="ghost" size="sm" className="text-destructive hover:bg-red-50">ปิดการแจ้งเตือน</Button>
          </form>
        )}
      </div>
    </div>
  );
}
