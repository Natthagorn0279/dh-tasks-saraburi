"use client";
import { useRouter } from "next/navigation";
import { DatePicker } from "@/components/ui/date-picker";
import { Button } from "@/components/ui/button";

/** Pick any start and end day (up to a year). Presets stay as links next to it. */
export default function RangeForm({ from, to, max, user, active }: { from: string; to: string; max: string; user: number | null; active: boolean }) {
  const router = useRouter();
  return (
    <form className="flex flex-wrap items-center gap-2" aria-label="เลือกช่วงวันที่เอง"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        router.push(`/dashboard?from=${f.get("from")}&to=${f.get("to")}${user ? `&user=${user}` : ""}`, { scroll: false });
      }}>
      <DatePicker key={`f${from}`} name="from" defaultValue={from} max={max} className="min-w-44 sm:w-44" />
      <span className="text-sm text-muted-foreground" aria-hidden>ถึง</span>
      <DatePicker key={`t${to}`} name="to" defaultValue={to} max={max} className="min-w-44 sm:w-44" />
      <Button variant={active ? "default" : "outline"} size="sm">ดูช่วงนี้</Button>
    </form>
  );
}
