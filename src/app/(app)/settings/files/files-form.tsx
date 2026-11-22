"use client";
import { useMemo, useState } from "react";
import { Trash2 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { fmtSize } from "@/lib/upload-limits";

export type FileRow = { id: number; filename: string; size: number; created_at: string; item_id: number; title: string; status: string; who: string };

/** File list with checkboxes and one "delete selected" button. Asks before deleting; deletion cannot be undone. */
export default function FilesForm({ rows, action, base }: { rows: FileRow[]; action: (f: FormData) => void | Promise<void>; base: string }) {
  const [sel, setSel] = useState<Set<number>>(new Set());
  const total = useMemo(() => rows.filter((r) => sel.has(r.id)).reduce((s, r) => s + r.size, 0), [rows, sel]);
  const all = rows.length > 0 && sel.size === rows.length;
  const toggle = (id: number) => setSel((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  return (
    <form action={action} onSubmit={(e) => { if (!confirm(`ลบไฟล์ที่เลือก ${sel.size} ไฟล์ (${fmtSize(total)}) ถาวร?\nกู้คืนไม่ได้`)) e.preventDefault(); }}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
        <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
          <input type="checkbox" className="size-4 accent-[var(--primary)]" checked={all} onChange={() => setSel(all ? new Set() : new Set(rows.map((r) => r.id)))} />
          เลือกทั้งหมด ({rows.length})
        </label>
        <Button variant="destructive" size="sm" disabled={sel.size === 0}><Trash2 aria-hidden />ลบที่เลือก{sel.size ? ` (${sel.size} ไฟล์ · ${fmtSize(total)})` : ""}</Button>
      </div>
      <ul className="divide-y divide-border">
        {rows.map((r) => (
          <li key={r.id}>
            <label className="flex cursor-pointer items-start gap-3 px-4 py-3 hover:bg-muted/40">
              {sel.has(r.id) && <input type="hidden" name="ids" value={r.id} />}
              <input type="checkbox" className="mt-1 size-4 shrink-0 accent-[var(--primary)]" checked={sel.has(r.id)} onChange={() => toggle(r.id)} aria-label={`เลือก ${r.filename}`} />
              <span className="min-w-0 flex-1">
                <span className="block break-all text-sm font-medium">{r.filename}</span>
                <span className="block text-xs text-muted-foreground">
                  <Link href={`/tasks/${r.item_id}`} className="text-primary underline" onClick={(e) => e.stopPropagation()}>#{r.item_id} {r.title}</Link>
                  {" · "}{r.status} · {r.who} · {r.created_at}
                </span>
              </span>
              <span className="shrink-0 text-sm tabular-nums text-muted-foreground">{fmtSize(r.size)}</span>
              <a href={`${base}/attachments/${r.id}`} onClick={(e) => e.stopPropagation()} className="shrink-0 text-sm text-primary underline">ดาวน์โหลด</a>
            </label>
          </li>
        ))}
      </ul>
    </form>
  );
}
