"use client";
import * as React from "react";
import * as Popover from "@radix-ui/react-popover";
import { DayPicker } from "react-day-picker";
import { th } from "react-day-picker/locale";
import { CalendarDays, X } from "lucide-react";
import "react-day-picker/style.css";
import { cn } from "@/lib/utils";

// Dates travel as "YYYY-MM-DD" strings. Build them from local parts so a timezone never shifts the day.
const toStr = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const toDate = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const show = (s: string) => toDate(s).toLocaleDateString("th-TH", { day: "numeric", month: "long", year: "numeric" });

/** `clearable` lets the value be empty (for optional filters); it then submits "" and shows the placeholder. */
export function DatePicker({ name, id, defaultValue, max, min, className, clearable, onChange, placeholder = "เลือกวันที่" }: {
  name: string; id?: string; defaultValue: string; max?: string; min?: string; className?: string; clearable?: boolean; placeholder?: string; onChange?: (v: string) => void;
}) {
  const [value, setValue] = React.useState(defaultValue);
  const [open, setOpen] = React.useState(false);
  const selected = value ? toDate(value) : undefined;
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <div className="relative">
      <input type="hidden" name={name} value={value} />
      <Popover.Trigger id={id} className={cn(
        "flex h-9 w-full min-w-40 items-center justify-between gap-2 rounded-lg border border-input bg-card px-3 text-left text-sm shadow-xs transition-colors max-sm:h-11",
        "cursor-pointer hover:border-primary/50 focus-visible:outline-1 focus-visible:outline-ring focus-visible:ring-[5px] focus-visible:ring-ring/20 data-[state=open]:border-ring data-[state=open]:outline-1 data-[state=open]:outline-ring data-[state=open]:ring-[5px] data-[state=open]:ring-ring/20",
        className,
      )}>
        <span className={value ? "whitespace-nowrap" : "text-muted-foreground"}>{value ? show(value) : placeholder}</span>
        <CalendarDays className={cn("size-4 shrink-0 text-muted-foreground", clearable && value && "invisible")} aria-hidden />
      </Popover.Trigger>
      {clearable && value && (
        <button type="button" onClick={() => setValue("")} aria-label="ล้างวันที่"
          className="absolute right-2 top-1/2 inline-flex size-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground">
          <X className="size-4" aria-hidden />
        </button>
      )}
      </div>
      <Popover.Portal>
        <Popover.Content align="start" sideOffset={6} collisionPadding={8}
          className="z-50 rounded-xl border border-border bg-card p-3 text-card-foreground shadow-lg">
          <DayPicker
            mode="single" locale={th} required={false}
            formatters={{ formatCaption: (d) => d.toLocaleDateString("th-TH", { month: "long", year: "numeric" }) }} selected={selected} defaultMonth={selected} showOutsideDays
            disabled={[...(max ? [{ after: toDate(max) }] : []), ...(min ? [{ before: toDate(min) }] : [])]}
            onSelect={(d) => { if (d) { setValue(toStr(d)); setOpen(false); onChange?.(toStr(d)); } }}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
