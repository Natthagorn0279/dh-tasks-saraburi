"use client";

import { useEffect, useState } from "react";
import { Minus, Plus } from "lucide-react";

const KEY = "dh_zoom";
const STEPS = [80, 90, 100, 110, 125, 150];

/** Page scale: changes the root font size, so every rem-based size (text, spacing, controls) scales together. Saved per browser. */
export default function ZoomControl() {
  const [z, setZ] = useState(100);
  useEffect(() => {
    try { const v = Number(localStorage.getItem(KEY)); if (STEPS.includes(v)) setZ(v); } catch {}
  }, []);
  const set = (v: number) => {
    setZ(v);
    document.documentElement.style.fontSize = v + "%";
    try { localStorage.setItem(KEY, String(v)); } catch {}
  };
  const i = STEPS.indexOf(z);
  const btn = "inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted disabled:opacity-40";
  return (
    <div className="fixed bottom-4 right-4 z-40 flex items-center rounded-lg border border-border bg-card shadow-md print:hidden" role="group" aria-label="ขนาดการแสดงผล">
      <button type="button" className={btn} disabled={i <= 0} onClick={() => set(STEPS[i - 1])} aria-label="ลดขนาด"><Minus className="size-4" aria-hidden /></button>
      <button type="button" className="min-w-11 px-1 text-xs font-medium tabular-nums hover:underline" onClick={() => set(100)} title="กลับเป็น 100%" aria-label={`ขนาด ${z}% กดเพื่อกลับเป็น 100%`}>{z}%</button>
      <button type="button" className={btn} disabled={i >= STEPS.length - 1} onClick={() => set(STEPS[i + 1])} aria-label="เพิ่มขนาด"><Plus className="size-4" aria-hidden /></button>
    </div>
  );
}
