"use client";
import { useState } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";

/** Filters the template rows (li[data-search] inside #tpl-list) as you type; no reload, nothing is sent to the server. */
export default function TemplateSearch({ total }: { total: number }) {
  const [shown, setShown] = useState(total);
  const filter = (text: string) => {
    const t = text.trim().toLowerCase();
    let n = 0;
    document.querySelectorAll<HTMLElement>("#tpl-list li[data-search]").forEach((li) => {
      const hit = !t || (li.dataset.search ?? "").includes(t);
      li.hidden = !hit;
      if (hit) n++;
    });
    setShown(n);
  };
  return (
    <div className="space-y-1 border-b border-border px-5 py-3">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input type="search" placeholder="ค้นหาชื่อหรือหัวข้อเทมเพลต" aria-label="ค้นหาเทมเพลต" className="pl-9" autoComplete="off" onChange={(e) => filter(e.target.value)} />
      </div>
      {shown === 0 && <p role="status" className="text-sm text-muted-foreground">ไม่พบเทมเพลตที่ค้นหา</p>}
    </div>
  );
}
