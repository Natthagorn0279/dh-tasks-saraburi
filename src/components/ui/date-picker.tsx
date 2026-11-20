"use client";
import * as React from "react";
import * as Popover from "@radix-ui/react-popover";
import { DayPicker } from "react-day-picker";
import { th } from "react-day-picker/locale";
import { CalendarDays } from "lucide-react";
import "react-day-picker/style.css";
import { cn } from "@/lib/utils";

// Dates travel as "YYYY-MM-DD" strings. Build them from local parts so a timezone never shifts the day.
const toStr = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const toDate = (s: string) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const show = (s: string) => toDate(s).toLocaleDateString("th-TH", { day: "numeric", month: "long", year: "numeric" });

export function DatePicker({ name, id, defaultValue, max, min, className }: {
  name: string; id?: string; defaultValue: string; max?: string; min?: string; className?: string;
}) {
  const [value, setValue] = React.useState(defaultValue);
  const [open, setOpen] = React.useState(false);
  const selected = toDate(value);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <input type="hidden" name={name} value={value} />
      <Popover.Trigger id={id} className={cn(
        "flex h-9 w-full min-w-40 items-center justify-between gap-2 rounded-lg border border-input bg-card px-3 text-left text-sm shadow-xs transition-colors max-sm:h-11",
        "cursor-pointer hover:border-primary/50 focus-visible:outline-2 focus-visible:outline-ring data-[state=open]:border-ring data-[state=open]:outline-2 data-[state=open]:outline-ring",
        className,
      )}>
        <span>{show(value)}</span>
        <CalendarDays className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="start" sideOffset={6} collisionPadding={8}
          className="z-50 rounded-xl border border-border bg-card p-3 text-card-foreground shadow-lg">
          <DayPicker
            mode="single" locale={th}
            formatters={{ formatCaption: (d) => d.toLocaleDateString("th-TH", { month: "long", year: "numeric" }) }} selected={selected} defaultMonth={selected} showOutsideDays
            disabled={[...(max ? [{ after: toDate(max) }] : []), ...(min ? [{ before: toDate(min) }] : [])]}
            onSelect={(d) => { if (d) { setValue(toStr(d)); setOpen(false); } }}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
