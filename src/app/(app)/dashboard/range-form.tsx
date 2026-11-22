"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { DatePicker } from "@/components/ui/date-picker";

/** Start and end day (up to a year). Picking either day reloads the dashboard straight away. */
export default function RangeForm({ from, to, max, user }: { from: string; to: string; max: string; user: number | null }) {
  const router = useRouter();
  const [f, setF] = useState(from);
  const [t, setT] = useState(to);
  const go = (a: string, b: string) => {
    if (a > b) [a, b] = [b, a];
    router.push(`/dashboard?from=${a}&to=${b}${user ? `&user=${user}` : ""}`, { scroll: false });
  };
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="ช่วงวันที่">
      <DatePicker key={`f${from}`} name="from" defaultValue={from} max={max} className="min-w-44 sm:w-44"
        onChange={(v) => { setF(v); go(v, t); }} />
      <span className="text-sm text-muted-foreground" aria-hidden>ถึง</span>
      <DatePicker key={`t${to}`} name="to" defaultValue={to} max={max} className="min-w-44 sm:w-44"
        onChange={(v) => { setT(v); go(f, v); }} />
    </div>
  );
}
