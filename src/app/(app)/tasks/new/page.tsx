import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { todayBkk, nowTimeBkk } from "@/lib/labels";
import NewForm from "./new-form";

export default async function NewPage() {
  await requireUser();
  const cats = await q<{ id: number; name: string }>("SELECT id, name FROM categories WHERE active ORDER BY name");
  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold tracking-tight">บันทึกงาน</h1>
      <NewForm categories={cats} today={todayBkk()} nowTime={nowTimeBkk()} />
    </div>
  );
}
