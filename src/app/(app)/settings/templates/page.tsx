import { Pencil, Plus, Save, Trash2 } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { q } from "@/lib/db";
import { listTemplates, SHARED, type Tpl } from "@/lib/templates";
import { deleteSharedTemplate, saveSharedTemplate } from "@/app/template-actions";
import { PRIORITY_LABEL } from "@/lib/labels";
import TemplateSearch from "./template-search";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/label";
import { Input, Select, Textarea } from "@/components/ui/input";

export const dynamic = "force-dynamic";

type Opt = { id: number; name: string };

/** One form for both "new" and "edit": the same fields the request form fills in from a template. */
function TemplateFields({ k, t, cats, staff }: { k: string; t?: Tpl; cats: Opt[]; staff: Opt[] }) {
  const d = t?.data ?? {};
  return (
    <div className="space-y-4">
      <Field label="ชื่อเทมเพลต *" htmlFor={`n${k}`} hint="ชื่อที่ผู้แจ้งเห็นในรายการเลือก เช่น ขอเปิดสิทธิ์ระบบ"><Input id={`n${k}`} name="name" defaultValue={t?.name} required maxLength={60} autoComplete="off" /></Field>
      <Field label="หัวข้อ *" htmlFor={`t${k}`}><Input id={`t${k}`} name="title" defaultValue={d.title} required maxLength={200} autoComplete="off" /></Field>
      <Field label="วัตถุประสงค์" htmlFor={`p${k}`}><Textarea id={`p${k}`} name="purpose" defaultValue={d.purpose} rows={2} maxLength={500} /></Field>
      <Field label="รายละเอียด" htmlFor={`d${k}`}><Textarea id={`d${k}`} name="description" defaultValue={d.description} rows={4} maxLength={5000} /></Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="หมวดหมู่" htmlFor={`c${k}`}>
          <Select id={`c${k}`} name="category_id" defaultValue={d.category_id ?? ""}>
            <option value="">-</option>
            {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        </Field>
        <Field label="ความเร่งด่วน" htmlFor={`pr${k}`}>
          <Select id={`pr${k}`} name="priority" defaultValue={d.priority ?? "NORMAL"}>
            {["NORMAL", "HIGH", "URGENT"].map((v) => <option key={v} value={v}>{PRIORITY_LABEL[v]}</option>)}
          </Select>
        </Field>
        <Field label="ผู้ดำเนินการ" htmlFor={`a${k}`}>
          <Select id={`a${k}`} name="assignee_id" defaultValue={d.assignee_id ?? ""}>
            <option value="">ไม่ระบุ</option>
            {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
        </Field>
      </div>
    </div>
  );
}

export default async function TemplatesPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await requireUser();
  const { error } = await searchParams;
  const [list, cats, staff] = await Promise.all([
    listTemplates(SHARED, "TICKET"),
    q<Opt>("SELECT id, name FROM categories WHERE active ORDER BY sort_order, name"),
    q<Opt>("SELECT id, name FROM users WHERE active ORDER BY name"),
  ]);
  return (
    <div className="max-w-2xl space-y-4">
      <p className="text-sm text-muted-foreground">เทมเพลตคำขอที่ผู้แจ้งเลือกใช้ในหน้าแจ้งคำขอ ผู้แจ้งตั้งหรือแก้เองไม่ได้ เลือกแล้วฟอร์มจะถูกกรอกให้ และผู้แจ้งยังแก้ข้อความก่อนส่งได้</p>
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-800">{error}</p>}
      <Card>
        <CardHeader><CardTitle>เทมเพลตทั้งหมด ({list.length})</CardTitle></CardHeader>
        {list.length === 0 ? <CardContent className="text-center text-muted-foreground">ยังไม่มีเทมเพลต</CardContent> : (
          <>
          <TemplateSearch total={list.length} />
          <ul id="tpl-list" className="divide-y divide-border">
            {list.map((t) => {
              const cat = cats.find((c) => String(c.id) === t.data.category_id)?.name;
              const who = staff.find((x) => String(x.id) === t.data.assignee_id)?.name;
              return (
                <li key={t.id} data-search={`${t.name} ${t.data.title ?? ""} ${cat ?? ""} ${who ?? ""}`.toLowerCase()}>
                  {/* name="tpl": opening one closes the others, so the page never grows into a long scroll */}
                  <details name="tpl" className="group">
                    <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-3 hover:bg-muted/50 group-open:bg-muted/50 [&::-webkit-details-marker]:hidden">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{t.name}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {[t.data.title, cat, t.data.priority && t.data.priority !== "NORMAL" ? PRIORITY_LABEL[t.data.priority] : "", who && `ผู้ดำเนินการ: ${who}`].filter(Boolean).join(" · ")}
                        </p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-primary"><Pencil className="size-4" aria-hidden />แก้ไข</span>
                    </summary>
                    <div className="space-y-3 border-t border-border p-5">
                      <form action={saveSharedTemplate.bind(null, t.id)} className="space-y-4">
                        <TemplateFields k={String(t.id)} t={t} cats={cats} staff={staff} />
                        <div className="flex flex-wrap items-center gap-2">
                          <Button variant="outline"><Save aria-hidden />บันทึกการแก้ไข</Button>
                          {/* submits the delete form below (a form cannot nest inside this one) */}
                          <Button type="submit" form={`del${t.id}`} variant="ghost" className="text-destructive hover:bg-red-50" aria-label={`ลบเทมเพลต ${t.name}`}><Trash2 aria-hidden />ลบเทมเพลตนี้</Button>
                        </div>
                      </form>
                      <form id={`del${t.id}`} action={deleteSharedTemplate.bind(null, t.id)} />
                    </div>
                  </details>
                </li>
              );
            })}
          </ul>
          </>
        )}
      </Card>
      <Card>
        <details open={list.length === 0 || !!error}>
          <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-4 text-base font-semibold [&::-webkit-details-marker]:hidden"><Plus className="size-4" aria-hidden />เพิ่มเทมเพลตใหม่</summary>
          <form action={saveSharedTemplate.bind(null, 0)} className="space-y-4 border-t border-border p-5">
            <TemplateFields k="new" cats={cats} staff={staff} />
            <Button><Plus aria-hidden />เพิ่มเทมเพลต</Button>
          </form>
        </details>
      </Card>
    </div>
  );
}
