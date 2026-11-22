"use client";
import * as React from "react";
import { X } from "lucide-react";
import { Badge } from "@/components/ui/badge";

/** Short tags: type and press Enter (or comma) to add, X to remove. Submitted as one tag per line. */
export default function DutiesInput({ name, defaultValue, className }: { name: string; defaultValue: string[]; className?: string }) {
  const [items, setItems] = React.useState(defaultValue);
  const [draft, setDraft] = React.useState("");
  const add = () => {
    const v = draft.trim().slice(0, 40);
    if (v && !items.includes(v)) setItems([...items, v]);
    setDraft("");
  };
  // Text typed but not yet confirmed is still saved, so a forgotten Enter never loses it.
  const pending = draft.trim() && !items.includes(draft.trim()) ? [draft.trim()] : [];
  return (
    <div className={className}>
      <input type="hidden" name={name} value={[...items, ...pending].join("\n")} />
      <div className="flex min-h-9 flex-wrap items-center gap-1.5 rounded-lg border border-input bg-card px-2 py-1 focus-within:outline-1 focus-within:outline-ring focus-within:ring-[5px] focus-within:ring-ring/20">
        {items.map((d) => (
          <Badge key={d} tone="blue" className="gap-1 pr-1">
            {d}
            <button type="button" onClick={() => setItems(items.filter((x) => x !== d))} aria-label={`ลบ ${d}`}
              className="inline-flex size-4 cursor-pointer items-center justify-center rounded-full hover:bg-sky-200">
              <X className="size-3" aria-hidden />
            </button>
          </Badge>
        ))}
        <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={40} aria-label="เพิ่มหน้าที่รับผิดชอบ"
          placeholder={items.length ? "เพิ่ม…" : "หน้าที่รับผิดชอบ เช่น ซ่อมคอมพิวเตอร์ (กด Enter เพื่อเพิ่ม)"}
          onKeyDown={(e) => { if (e.key === "Enter" || e.key === ",") { e.preventDefault(); add(); } else if (e.key === "Backspace" && !draft) setItems(items.slice(0, -1)); }}
          onBlur={add}
          className="min-w-32 flex-1 bg-transparent px-1 py-1 text-sm outline-none" />
      </div>
    </div>
  );
}
