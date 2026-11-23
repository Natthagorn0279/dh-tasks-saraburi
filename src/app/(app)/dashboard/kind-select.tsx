"use client";
import { useRouter } from "next/navigation";
import { Select } from "@/components/ui/select";

/** Filter for one person's list: all work, requests only, or routine work only. Reloads the dashboard straight away. */
export default function KindSelect({ range, user, value }: { range: string; user: number; value: string }) {
  const router = useRouter();
  return (
    <Select name="kind" defaultValue={value} className="w-36" aria-label="ประเภทงาน"
      onValueChange={(v) => router.push(`/dashboard?${range}&user=${user}${v ? `&kind=${v}` : ""}`, { scroll: false })}>
      <option value="">ทั้งหมด</option>
      <option value="TICKET">คำขอ</option>
      <option value="DAILY">งานปกติ</option>
    </Select>
  );
}
