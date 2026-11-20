import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listItems, listQueue } from "@/lib/items";
import { claimTicket } from "@/app/actions";
import { STATUS_LABEL, fmtDate } from "@/lib/labels";
import { StatusBadge } from "@/components/badge";

type SP = Promise<Record<string, string | undefined>>;

export default async function TasksPage({ searchParams }: { searchParams: SP }) {
  const u = await requireUser();
  const sp = await searchParams;
  const [rows, queue] = await Promise.all([
    listItems(u, { type: sp.type, status: sp.status, search: sp.search }),
    listQueue(),
  ]);
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">{u.role === "STAFF" ? "งานของฉัน" : "งานทั้งหมด"}</h1>
      {queue.length > 0 && (
        <section className="card p-0 overflow-hidden" aria-labelledby="queue-h">
          <h2 id="queue-h" className="px-3 py-2 font-semibold border-b border-line">
            คิว Ticket ที่ยังไม่มีผู้รับ <span className="text-sm font-normal text-ink2">· {queue.length} รายการ</span>
          </h2>
          <table className="stack w-full">
            <tbody>
              {queue.map((r) => (
                <tr key={r.id}>
                  <td className="td grow-title"><Link className="text-brand underline" href={`/tasks/${r.id}`}>{r.title}</Link></td>
                  <td className="td" data-label="วันที่">{fmtDate(r.work_date)}</td>
                  <td className="td" data-label="หน่วยงาน">{r.requester_unit || "-"}</td>
                  <td className="td"><StatusBadge status={r.status} priority={r.priority} /></td>
                  <td className="td act sm:text-right">
                    <form action={claimTicket.bind(null, r.id)}><button className="btn">รับงาน</button></form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <form className="card flex flex-wrap gap-3 items-end">
        <div className="grow min-w-48">
          <label className="label" htmlFor="search">ค้นหา (หัวข้อ/หน่วยงาน)</label>
          <input id="search" name="search" defaultValue={sp.search} className="input" />
        </div>
        <div>
          <label className="label" htmlFor="type">ประเภท</label>
          <select id="type" name="type" defaultValue={sp.type ?? ""} className="input">
            <option value="">ทั้งหมด</option>
            <option value="TICKET">Ticket</option>
            <option value="DAILY">งานประจำวัน</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="status">สถานะ</label>
          <select id="status" name="status" defaultValue={sp.status ?? ""} className="input">
            <option value="">ทั้งหมด</option>
            {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
        <button className="btn">กรอง</button>
      </form>

      <div className="card p-0 overflow-hidden">
        <table className="stack w-full">
          <thead>
            <tr><th className="th">#</th><th className="th">วันที่</th><th className="th">ประเภท</th><th className="th">หัวข้อ</th>
              <th className="th">หน่วยงาน</th><th className="th">สถานะ</th><th className="th">ผู้รับผิดชอบ</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="td id-col">{r.id}</td>
                <td className="td whitespace-nowrap" data-label="วันที่">{fmtDate(r.work_date)}</td>
                <td className="td whitespace-nowrap" data-label="ประเภท">{r.type === "TICKET" ? "Ticket" : "งานประจำวัน"}</td>
                <td className="td grow-title break-words"><Link className="text-brand underline" href={`/tasks/${r.id}`}>{r.title}</Link></td>
                <td className="td" data-label="หน่วยงาน">{r.requester_unit || "-"}</td>
                <td className="td"><StatusBadge status={r.status} priority={r.priority} /></td>
                <td className="td" data-label="ผู้รับผิดชอบ">{r.assignee ?? "-"}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td className="td text-ink2" colSpan={7}>ไม่พบรายการ</td></tr>}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-ink2">แสดงสูงสุด 200 รายการล่าสุด</p>
    </div>
  );
}
