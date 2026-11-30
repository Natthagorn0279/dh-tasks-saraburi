"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/** Multi-select for the status filter. Ticked boxes are submitted as repeated `status` fields; none (or all) ticked means every status. */
export default function StatusFilter({ options, selected }: { options: { value: string; label: string }[]; selected: string[] }) {
  const [sel, setSel] = useState(selected);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", away); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  const toggle = (v: string) => setSel((s) => (s.includes(v) ? s.filter((x) => x !== v) : [...s, v]));
  const chosen = options.filter((o) => sel.includes(o.value));
  const summary = chosen.length === 0 || chosen.length === options.length ? "ทั้งหมด"
    : chosen.length === options.length - 1 ? `ทั้งหมด ยกเว้น ${options.find((o) => !sel.includes(o.value))!.label}`
    : chosen.map((o) => o.label).join(", ");
  return (
    <div ref={box} className="relative">
      <button id="status" type="button" aria-haspopup="true" aria-expanded={open} onClick={() => setOpen(!open)}
        className="flex h-9 w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-input bg-card px-3 text-left text-sm shadow-xs hover:border-primary/50 max-sm:h-11">
        <span className="truncate">{summary}</span>
        <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {/* Always rendered (just hidden) so the ticked boxes are submitted with the form even while the list is closed. */}
      <div hidden={!open} role="group" aria-label="เลือกสถานะ" className="absolute left-0 top-full z-20 mt-1.5 min-w-full rounded-xl border border-border bg-card p-1.5 shadow-lg">
        {options.map((o) => (
          <label key={o.value} className="flex min-h-9 cursor-pointer items-center gap-2.5 rounded-lg px-3 py-1.5 text-sm hover:bg-secondary max-sm:min-h-11">
            <input type="checkbox" name="status" value={o.value} checked={sel.includes(o.value)} onChange={() => toggle(o.value)} className="size-4 accent-[var(--color-primary)]" />
            <span className="whitespace-nowrap">{o.label}</span>
          </label>
        ))}
        <button type="button" onClick={() => setSel([])} className="mt-1 w-full rounded-lg px-3 py-1.5 text-left text-xs font-medium text-primary hover:bg-secondary">ล้าง (แสดงทั้งหมด)</button>
      </div>
    </div>
  );
}
