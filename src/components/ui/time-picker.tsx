"use client";
import * as React from "react";
import { Clock } from "lucide-react";
import { Select } from "./select";

const two = (n: number) => String(n).padStart(2, "0");
const HOURS = Array.from({ length: 24 }, (_, i) => two(i));
const MINUTES = Array.from({ length: 60 }, (_, i) => two(i));

/** 24-hour time as two dropdowns (the native time input follows the OS and shows AM/PM). Submits "HH:MM". */
export function TimePicker({ name, id, defaultValue }: { name: string; id?: string; defaultValue: string }) {
  const [h0, m0] = defaultValue.split(":");
  const [h, setH] = React.useState(h0 ?? "00");
  const [m, setM] = React.useState(m0 ?? "00");
  return (
    <div className="flex items-center gap-2">
      <input type="hidden" name={name} value={`${h}:${m}`} />
      <Clock className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      <Select id={id} aria-label="ชั่วโมง" defaultValue={h} onValueChange={setH} className="w-20">
        {HOURS.map((v) => <option key={v} value={v}>{v}</option>)}
      </Select>
      <span aria-hidden className="font-bold">:</span>
      <Select aria-label="นาที" defaultValue={m} onValueChange={setM} className="w-20">
        {MINUTES.map((v) => <option key={v} value={v}>{v}</option>)}
      </Select>
      <span className="text-sm text-muted-foreground">น.</span>
    </div>
  );
}
