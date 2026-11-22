"use client";
import { useState } from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

const WORDS = ["", "ไม่พอใจมาก", "ไม่พอใจ", "พอใช้", "พอใจ", "พอใจมาก"];

/** 1-5 stars as a radio group (keyboard and screen-reader friendly). Submits as `name`. */
export function StarRating({ name, defaultValue = 0 }: { name: string; defaultValue?: number }) {
  const [v, setV] = useState(defaultValue);
  const [hover, setHover] = useState(0);
  const shown = hover || v;
  return (
    <div>
      <div role="radiogroup" aria-label="ระดับความพึงพอใจ" className="flex gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} onMouseEnter={() => setHover(n)}
            className="cursor-pointer rounded p-0.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring">
            <input type="radio" name={name} value={n} required checked={v === n} onChange={() => setV(n)} className="sr-only" aria-label={`${n} จาก 5 ${WORDS[n]}`} />
            <Star className={cn("size-8 transition-colors max-sm:size-9", n <= shown ? "fill-amber-400 text-amber-500" : "text-muted-foreground/50")} aria-hidden />
          </label>
        ))}
      </div>
      <p className="mt-1 h-5 text-sm text-muted-foreground" aria-live="polite">{WORDS[shown]}</p>
    </div>
  );
}

/** Read-only stars. */
export function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("inline-flex gap-0.5", className)} role="img" aria-label={`${value} จาก 5`}>
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} className={cn("size-4", n <= Math.round(value) ? "fill-amber-400 text-amber-500" : "text-muted-foreground/40")} aria-hidden />)}
    </span>
  );
}
