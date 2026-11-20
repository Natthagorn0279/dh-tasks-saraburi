import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { createCategory, toggleCategory } from "@/app/actions";

export default async function CategoriesPage() {
  await requireUser("ADMIN");
  const cats = await q<{ id: number; name: string; active: boolean }>("SELECT id, name, active FROM categories ORDER BY name");
  return (
    <div className="max-w-xl space-y-4">
      <h1 className="text-xl font-bold">หมวดหมู่ปัญหา</h1>
      <form action={createCategory} className="card flex gap-3 items-end">
        <div className="grow"><label className="label" htmlFor="cn">ชื่อหมวดหมู่ใหม่</label><input id="cn" name="name" className="input" required /></div>
        <button className="btn">เพิ่ม</button>
      </form>
      <ul className="card divide-y divide-line p-0">
        {cats.map((c) => (
          <li key={c.id} className="flex items-center justify-between px-3 py-2">
            <span className={c.active ? "" : "text-ink2 line-through"}>{c.name}</span>
            <form action={toggleCategory.bind(null, c.id)}><button className="btn btn-ghost">{c.active ? "ปิดใช้งาน" : "เปิดใช้งาน"}</button></form>
          </li>
        ))}
      </ul>
    </div>
  );
}
