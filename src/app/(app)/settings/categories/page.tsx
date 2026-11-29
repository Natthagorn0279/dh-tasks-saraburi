import Link from "next/link";
import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Plus } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { createCategory, deleteCategory, moveCategory, toggleCategory, updateCategory } from "@/app/actions";
import DeleteCategory from "./delete-category";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";

export default async function CategoriesPage({ searchParams }: { searchParams: Promise<{ error?: string; show?: string }> }) {
  await requireUser("ADMIN");
  const { error, show } = await searchParams;
  const showOff = show === "1"; // inactive categories stay hidden until asked for
  const cats = await q<{ id: number; name: string; active: boolean; used: number }>("SELECT c.id, c.name, c.active, (SELECT count(*)::int FROM work_items w WHERE w.category_id = c.id) AS used FROM categories c ORDER BY c.sort_order, c.name");
  const inactive = cats.filter((c) => !c.active).length;
  const shown = showOff ? cats : cats.filter((c) => c.active);
  return (
    <div className="max-w-2xl space-y-4">
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-800">{error}</p>}
      <Card>
        <form action={createCategory} className="flex items-end gap-3 p-4">
          <Field label="ชื่อหมวดหมู่ใหม่" htmlFor="cn" className="grow"><Input id="cn" name="name" required maxLength={100} /></Field>
          <Button><Plus aria-hidden />เพิ่ม</Button>
        </form>
      </Card>
      {inactive > 0 && (
        <div className="flex justify-end">
          <Link href={showOff ? "/settings/categories" : "/settings/categories?show=1"} className={buttonVariants({ variant: "outline", size: "sm" })}>
            {showOff ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
            {showOff ? `ซ่อนหมวดหมู่ที่ปิดการใช้งาน (${inactive})` : `แสดงหมวดหมู่ที่ปิดการใช้งาน (${inactive})`}
          </Link>
        </div>
      )}
      <Card>
        <ul className="divide-y divide-border">
          {shown.map((c, i) => (
            <li key={c.id} className="flex flex-wrap items-center gap-2 px-4 py-3">
              <div className="flex shrink-0 flex-col">
                <form action={moveCategory.bind(null, c.id, shown[i - 1]?.id ?? 0)}>
                  <button disabled={i === 0} aria-label={`เลื่อน ${c.name} ขึ้น`} className="grid size-6 place-items-center rounded text-muted-foreground hover:bg-muted disabled:opacity-30"><ArrowUp className="size-4" aria-hidden /></button>
                </form>
                <form action={moveCategory.bind(null, c.id, shown[i + 1]?.id ?? 0)}>
                  <button disabled={i === shown.length - 1} aria-label={`เลื่อน ${c.name} ลง`} className="grid size-6 place-items-center rounded text-muted-foreground hover:bg-muted disabled:opacity-30"><ArrowDown className="size-4" aria-hidden /></button>
                </form>
              </div>
              {/* Rename and enable/disable are separate forms: one button must not submit the other's field. */}
              <form action={updateCategory.bind(null, c.id)} className="flex min-w-0 grow items-center gap-2">
                <label className="sr-only" htmlFor={`c${c.id}`}>ชื่อหมวดหมู่</label>
                <Input id={`c${c.id}`} name="name" defaultValue={c.name} required maxLength={100}
                  className={c.active ? "" : "text-muted-foreground line-through"} />
                <Button variant="outline" aria-label={`บันทึกชื่อ ${c.name}`}><Pencil aria-hidden />บันทึก</Button>
              </form>
              {!c.active && <Badge>ปิดอยู่</Badge>}
              <form action={toggleCategory.bind(null, c.id)}>
                <Button variant="ghost">{c.active ? "ปิดใช้งาน" : "เปิดใช้งาน"}</Button>
              </form>
              <form action={deleteCategory.bind(null, c.id)}>
                <DeleteCategory name={c.name} used={c.used} />
              </form>
            </li>
          ))}
        </ul>
        {shown.length === 0 && <CardContent className="text-center text-muted-foreground">ยังไม่มีหมวดหมู่</CardContent>}
      </Card>
    </div>
  );
}
