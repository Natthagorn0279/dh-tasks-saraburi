import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { AUDIT_LABEL } from "@/lib/audit";
import { fmtDateTime } from "@/lib/labels";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const PAGE = 50;

/** Admin-only history of who did what (sign-ins, edits, deletions). */
export default async function AuditPage({ searchParams }: { searchParams: Promise<{ s?: string; p?: string }> }) {
  await requireUser("ADMIN");
  const sp = await searchParams;
  const s = (sp.s ?? "").trim().slice(0, 100);
  const page = Math.max(1, Math.min(10000, Number(sp.p) || 1));
  const like = `%${s.replace(/[\\%_]/g, "\\$&")}%`;
  const rows = await q<{ id: number; at: string; actor: string; action: string; target: string; detail: string }>(
    `SELECT id, at, actor, action, target, detail FROM audit_log
      WHERE $1 = '' OR actor ILIKE $2 OR target ILIKE $2 OR detail ILIKE $2 OR action = $1
      ORDER BY id DESC LIMIT ${PAGE + 1} OFFSET ${(page - 1) * PAGE}`, [s, like]);
  const more = rows.length > PAGE;
  const shown = rows.slice(0, PAGE);
  const href = (p: number) => `/settings/audit?${s ? `s=${encodeURIComponent(s)}&` : ""}p=${p}`;
  return (
    <div className="space-y-4">
      <form className="flex max-w-xl gap-2" role="search">
        <Input name="s" defaultValue={s} placeholder="ค้นหาชื่อ รหัส งาน # หรือรายละเอียด" aria-label="ค้นหา" maxLength={100} />
        <Button>ค้นหา</Button>
      </form>
      <Card className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr><th className="th">เวลา</th><th className="th">ผู้ทำรายการ</th><th className="th">การกระทำ</th><th className="th">รายการ</th><th className="th">รายละเอียด</th></tr></thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id}>
                <td className="td whitespace-nowrap">{fmtDateTime(r.at)}</td>
                <td className="td">{r.actor}</td>
                <td className="td whitespace-nowrap font-medium">{AUDIT_LABEL[r.action] ?? r.action}</td>
                <td className="td whitespace-nowrap">{/^#\d+$/.test(r.target) ? <Link className="text-primary underline" href={`/tasks/${r.target.slice(1)}`}>{r.target}</Link> : r.target}</td>
                <td className="td break-words">{r.detail}</td>
              </tr>
            ))}
            {shown.length === 0 && <tr><td className="td text-center text-muted-foreground" colSpan={5}>ไม่พบรายการ</td></tr>}
          </tbody>
        </table>
      </Card>
      <div className="flex items-center justify-between">
        {page > 1 ? <Link href={href(page - 1)} className={buttonVariants({ variant: "outline", size: "sm" })}>← ใหม่กว่า</Link> : <span />}
        <span className="text-sm text-muted-foreground">หน้า {page}</span>
        {more ? <Link href={href(page + 1)} className={buttonVariants({ variant: "outline", size: "sm" })}>เก่ากว่า →</Link> : <span />}
      </div>
    </div>
  );
}
