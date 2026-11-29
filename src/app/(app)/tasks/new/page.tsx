import { requireUser } from "@/lib/auth";
import { listTemplates } from "@/lib/templates";
import { q } from "@/lib/db";
import { todayBkk, nowTimeBkk } from "@/lib/labels";
import NewForm from "./new-form";

export default async function NewPage() {
  const u = await requireUser();
  const [cats, templates] = await Promise.all([
    q<{ id: number; name: string }>("SELECT id, name FROM categories WHERE active ORDER BY sort_order, name"),
    listTemplates(`user:${u.id}`, "DAILY"),
  ]);
  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-2xl font-bold tracking-tight">บันทึกงาน</h1>
      <NewForm templates={templates} categories={cats} today={todayBkk()} nowTime={nowTimeBkk()} />
    </div>
  );
}
