import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { ROLE_LABEL } from "@/lib/labels";
import { updateUser } from "@/app/actions";
import { Select } from "@/components/ui/select";
import NewUserForm from "./new-user-form";
import DutiesInput from "./duties-input";

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireUser("ADMIN");
  const { error } = await searchParams;
  const users = await q<{ id: number; username: string; name: string; role: string; active: boolean; duties: string[] }>(
    "SELECT id, username, name, role, active, duties FROM users ORDER BY id");
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight">จัดการผู้ใช้</h1>
      {error && <p role="alert" className="card text-danger">{error}</p>}
      <NewUserForm />
      <div className="card p-0 overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr><th className="th">ผู้ใช้</th><th className="th">ชื่อ</th><th className="th">สิทธิ์ / สถานะ / รหัสผ่านใหม่ / หน้าที่รับผิดชอบ</th></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td className="td">{u.username}</td>
                <td className="td">{u.name}</td>
                <td className="td">
                  <form action={updateUser.bind(null, u.id)} className="flex flex-wrap gap-2 items-center">
                    <Select name="role" defaultValue={u.role} className="w-40" aria-label="สิทธิ์">
                      {Object.entries(ROLE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </Select>
                    <label className="flex items-center gap-1"><input type="checkbox" name="active" defaultChecked={u.active} /> ใช้งาน</label>
                    <input name="password" type="password" placeholder="รหัสผ่านใหม่ (ถ้าต้องการ)…" className="input w-52" autoComplete="new-password" aria-label="รหัสผ่านใหม่" />
                    <DutiesInput name="duties" defaultValue={u.duties} className="basis-full" />
                    <button className="btn btn-ghost">บันทึกผู้ใช้</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
