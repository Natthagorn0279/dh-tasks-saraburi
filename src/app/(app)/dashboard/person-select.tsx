"use client";
import { useRouter } from "next/navigation";
import { Select } from "@/components/ui/select";

/** Team / person view picker: changing it reloads the dashboard straight away. */
export default function PersonSelect({ days, value, people }: { days: number; value: number | null; people: { id: number; name: string }[] }) {
  const router = useRouter();
  return (
    <Select name="user" defaultValue={value ?? ""} className="w-52" aria-label="มุมมอง"
      onValueChange={(v) => router.push(`/dashboard?days=${days}${v ? `&user=${v}` : ""}`, { scroll: false })}>
      <option value="">ทั้งกลุ่มงาน</option>
      {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
    </Select>
  );
}
