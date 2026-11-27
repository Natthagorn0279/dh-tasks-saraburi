"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Minus, Palette, Plus } from "lucide-react";

const ZOOM_KEY = "dh_zoom";
const ACCENT_KEY = "dh_accent";
const STEPS = [80, 90, 100, 110, 125, 150];
const ACCENTS = [
  { id: "teal", label: "เขียวน้ำทะเล", color: "#0f766e" },
  { id: "blue", label: "น้ำเงิน", color: "#2563eb" },
  { id: "purple", label: "ม่วง", color: "#7c3aed" },
  { id: "rose", label: "ชมพูกุหลาบ", color: "#be185d" },
  { id: "orange", label: "ส้มอิฐ", color: "#c2410c" },
];

/** Floating display settings: page scale (root font size, so rem-based sizes scale together) and accent color (html[data-accent]). Saved per browser. */
export default function ZoomControl() {
  const [z, setZ] = useState(100);
  const [accent, setAccent] = useState("teal");
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    try {
      const v = Number(localStorage.getItem(ZOOM_KEY)); if (STEPS.includes(v)) setZ(v);
      const a = localStorage.getItem(ACCENT_KEY); if (a && ACCENTS.some((x) => x.id === a)) setAccent(a);
    } catch {}
  }, []);
  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", away); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [open]);
  const setZoom = (v: number) => {
    setZ(v);
    document.documentElement.style.fontSize = v + "%";
    try { localStorage.setItem(ZOOM_KEY, String(v)); } catch {}
  };
  const pick = (id: string) => {
    setAccent(id);
    if (id === "teal") delete document.documentElement.dataset.accent; else document.documentElement.dataset.accent = id;
    try { if (id === "teal") localStorage.removeItem(ACCENT_KEY); else localStorage.setItem(ACCENT_KEY, id); } catch {}
  };
  const i = STEPS.indexOf(z);
  const btn = "inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted disabled:opacity-40";
  return (
    <div ref={box} className="fixed bottom-4 right-4 z-40 print:hidden">
      {open && (
        <div role="group" aria-label="สีหลักของระบบ" className="absolute bottom-full right-0 mb-2 w-52 rounded-lg border border-border bg-card p-3 shadow-md">
          <p className="mb-2 text-xs font-bold text-primary">สีหลักของระบบ</p>
          <div className="flex gap-2">
            {ACCENTS.map((a) => (
              <button key={a.id} type="button" onClick={() => pick(a.id)} title={a.label} aria-label={a.label} aria-pressed={accent === a.id}
                className="inline-flex size-8 items-center justify-center rounded-full text-white ring-offset-2 ring-offset-card focus-visible:outline-2 aria-pressed:ring-2 aria-pressed:ring-foreground" style={{ background: a.color }}>
                {accent === a.id && <Check className="size-4" aria-hidden />}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="flex items-center rounded-lg border border-border bg-card shadow-md" role="group" aria-label="การแสดงผล">
        <button type="button" className={btn} onClick={() => setOpen(!open)} aria-expanded={open} aria-label="เลือกสีหลักของระบบ" title="สีหลักของระบบ"><Palette className="size-4" aria-hidden /></button>
        <span className="h-5 w-px bg-border" aria-hidden />
        <button type="button" className={btn} disabled={i <= 0} onClick={() => setZoom(STEPS[i - 1])} aria-label="ลดขนาด"><Minus className="size-4" aria-hidden /></button>
        <button type="button" className="min-w-11 px-1 text-xs font-medium tabular-nums hover:underline" onClick={() => setZoom(100)} title="กลับเป็น 100%" aria-label={`ขนาด ${z}% กดเพื่อกลับเป็น 100%`}>{z}%</button>
        <button type="button" className={btn} disabled={i >= STEPS.length - 1} onClick={() => setZoom(STEPS[i + 1])} aria-label="เพิ่มขนาด"><Plus className="size-4" aria-hidden /></button>
      </div>
    </div>
  );
}
