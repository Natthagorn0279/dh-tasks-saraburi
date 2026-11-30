"use client";
import { useState, useTransition } from "react";
import { Columns3, PanelsTopLeft } from "lucide-react";
import { setDetailLayout } from "@/app/actions";
import { cn } from "@/lib/utils";

const OPTS = [
  { v: "classic", label: "แบบที่คนเท่ ๆ เค้าใช้กัน", Icon: PanelsTopLeft },
  { v: "wide", label: "แบบขัดใจคนทำ", Icon: Columns3 },
] as const;

/** Switches the detail page between the original and the horizontal layout; the choice is saved on the staff account. */
export default function LayoutToggle({ value }: { value: "classic" | "wide" }) {
  const [cur, setCur] = useState(value);
  const [, start] = useTransition();
  return (
    <div role="group" aria-label="รูปแบบหน้าจอ" className="inline-flex rounded-lg border border-border bg-card p-0.5 text-sm">
      {OPTS.map(({ v, label, Icon }) => (
        <button key={v} type="button" aria-pressed={cur === v} onClick={() => { if (cur !== v) { setCur(v); start(() => setDetailLayout(v)); } }}
          className={cn("inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium", cur === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
          <Icon className="size-4" aria-hidden />{label}
        </button>
      ))}
    </div>
  );
}
