import { q } from "@/lib/db";
import { empNames, empDivision, listDivisions } from "@/lib/intranet";
import { getRequester } from "@/lib/requester";
import { PublicHeader } from "@/components/public-header";
import RequesterGate from "@/components/requester-gate";
import RequestForm from "./request-form";

export const dynamic = "force-dynamic"; // categories come from the DB; don't prerender at build time
export const metadata = { title: "แจ้งคำขอ – กลุ่มงานสุขภาพดิจิทัล" };

// Public page, but visitors sign in with their intranet EmpID first; the ID comes from the signed cookie.
export default async function RequestPage() {
  const emp = await getRequester();
  if (!emp) {
    return (
      <>
        <PublicHeader current="request" signedIn={false} />
        <main className="mx-auto max-w-2xl space-y-6 px-4 py-8">
          <h1 className="text-2xl font-bold tracking-tight">แจ้งคำขอ</h1>
          <RequesterGate next="/request" title="เข้าสู่ระบบเพื่อแจ้งคำขอ" />
        </main>
      </>
    );
  }
  const [cats, staff, names, sections, unit] = await Promise.all([
    q<{ id: number; name: string }>("SELECT id, name FROM categories WHERE active ORDER BY name"),
    q<{ id: number; name: string; nickname: string; duties: string[] }>(
      "SELECT id, name, nickname, duties FROM users WHERE active ORDER BY name"),
    empNames([emp]),
    listDivisions(),
    empDivision(emp),
  ]);
  return (
    <>
      <PublicHeader current="request" signedIn />
      <main className="mx-auto max-w-2xl space-y-6 px-4 py-8">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">แจ้งคำขอ</h1>
          <p className="text-muted-foreground">แจ้งปัญหาหรือขอรับบริการจากกลุ่มงานสุขภาพดิจิทัล เจ้าหน้าที่จะติดต่อกลับตามเบอร์ที่ระบุ</p>
        </div>
        <RequestForm sections={sections} defaultUnit={unit} categories={cats} staff={staff} requester={{ empId: emp, name: names.get(emp) ?? "" }} />
      </main>
    </>
  );
}
