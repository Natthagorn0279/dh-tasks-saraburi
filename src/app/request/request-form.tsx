"use client";
import { useActionState, useRef, useState } from "react";
import Link from "next/link";
import { CircleCheck, Search, Send } from "lucide-react";
import { submitRequest } from "./actions";
import { PRIORITY_LABEL } from "@/lib/labels";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/label";
import { Input, Select, Textarea } from "@/components/ui/input";
import { SelectOption } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import FilePicker from "@/components/file-picker";
import TemplateBar from "@/components/template-bar";
import type { Tpl } from "@/lib/templates";

const TPL_FIELDS = ["title", "purpose", "description", "category_id", "priority", "assignee_id"] as const;

export default function RequestForm({ categories, staff, requester, sections, defaultUnit, templates }: { templates: Tpl[]; sections: string[]; defaultUnit: string; categories: { id: number; name: string }[]; staff: { id: number; name: string; nickname: string; duties: string[] }[]; requester: { empId: string; name: string } }) {
  const [state, action, pending] = useActionState(submitRequest, undefined);
  const formRef = useRef<HTMLFormElement>(null);
  // Applying a template remounts the templated fields (key) with the saved values as their defaults.
  const [tpl, setTpl] = useState<{ n: number; d: Record<string, string> }>({ n: 0, d: {} });
  const tk = (k: string) => `${k}${tpl.n}`;
  const tv = (k: string, def = "") => tpl.d[k] ?? def;

  if (state?.id) {
    return (
      <Card className="space-y-3 p-6 text-center" role="status">
        <CircleCheck className="mx-auto size-10 text-primary" aria-hidden />
        <h2 className="text-lg font-bold">ส่งคำขอเรียบร้อยแล้ว</h2>
        <p className="text-muted-foreground">เลขที่คำขอ <strong className="text-foreground">#{state.id}</strong> เจ้าหน้าที่จะติดต่อกลับตามเบอร์ที่ระบุ จดเลขที่คำขอไว้เพื่อใช้ติดตามงาน</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Link className={buttonVariants({ variant: "default" })} href="/track"><Search aria-hidden />ติดตามงาน</Link>
          <a className={buttonVariants({ variant: "outline" })} href="">แจ้งคำขอใหม่</a>
        </div>
      </Card>
    );
  }

  return (
    <Card>
      <form ref={formRef} action={action} className="space-y-6 p-5 sm:p-6">
        <TemplateBar kind="TICKET" readOnly fields={TPL_FIELDS} formRef={formRef} initial={templates} onApply={(d) => setTpl((t) => ({ n: t.n + 1, d }))} />
        {/* honeypot: hidden from people, bots fill it */}
        <div aria-hidden="true" style={{ position: "absolute", left: "-9999px" }}>
          <label>เว็บไซต์ <input name="website" tabIndex={-1} autoComplete="off" /></label>
        </div>
        <fieldset className="space-y-4">
          <legend className="mb-1 text-sm font-semibold text-primary">1. เรื่องที่ต้องการแจ้ง</legend>
          <Field label="หมวดหมู่" htmlFor="category_id">
            <Select key={tk("category_id")} id="category_id" name="category_id" defaultValue={tv("category_id")}>
              <option value="">-</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
          <Field label="หัวข้อ *" htmlFor="title"><Input key={tk("title")} id="title" name="title" defaultValue={tv("title")} autoComplete="off" required maxLength={200} /></Field>
          <Field label="วัตถุประสงค์" htmlFor="purpose" hint="ต้องการนำไปใช้ทำอะไร หรือเพื่อเหตุผลใด">
            <Textarea key={tk("purpose")} id="purpose" name="purpose" defaultValue={tv("purpose")} rows={2} maxLength={500} />
          </Field>
          <Field label="รายละเอียด" htmlFor="description" hint="ระบุสิ่งที่ต้องการ หรือขอบเขตงานโดยละเอียด เช่น เงื่อนไขของรายงาน รายละเอียดการเปิดสิทธิ">
            <Textarea key={tk("description")} id="description" name="description" defaultValue={tv("description")} rows={4} maxLength={5000} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="ความเร่งด่วน" htmlFor="priority">
              <Select key={tk("priority")} id="priority" name="priority" defaultValue={tv("priority", "NORMAL")}>
                {["LOW", "NORMAL", "HIGH", "URGENT"].map((k) => <option key={k} value={k}>{PRIORITY_LABEL[k]}</option>)}
              </Select>
            </Field>
            <Field label="ผู้ดำเนินการ" htmlFor="assignee_id">
              <Select key={tk("assignee_id")} id="assignee_id" name="assignee_id" defaultValue={tv("assignee_id")}>
                <option value="">ไม่ระบุ</option>
                {staff.map((s) => (
                  <SelectOption key={s.id} value={s.id}
                    extra={s.duties.map((d) => <Badge key={d} tone="blue" className="px-2 py-0 text-[11px]">{d}</Badge>)}>
                    {s.name}{s.nickname ? ` (${s.nickname})` : ""}
                  </SelectOption>
                ))}
              </Select>
            </Field>
          </div>
          <div>
            <span className="mb-1.5 block text-sm font-medium">ไฟล์แนบ</span>
            <FilePicker label="แนบไฟล์" hint="แนบรูปภาพ เอกสารที่เกี่ยวข้อง ขนาดไฟล์ไม่เกิน 50MB" />
          </div>
        </fieldset>
        <hr className="border-border" />
        <fieldset className="space-y-4">
          <legend className="mb-1 text-sm font-semibold text-primary">2. ข้อมูลผู้แจ้ง</legend>
          <div className="rounded-lg border border-border bg-muted px-3 py-2 text-sm">
            <span className="text-muted-foreground">ผู้แจ้ง </span>
            <strong>{requester.name || "ไม่พบชื่อในระบบ intranet"}</strong>
            <span className="text-muted-foreground"> · รหัส {requester.empId}</span>
            <p className="mt-0.5 text-xs text-muted-foreground">ตรวจสอบรายละเอียดของผู้แจ้งคำขอ และใช้รหัสเจ้าหน้าที่เดียวกันในการติดตามงาน</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="หน่วยงาน *" htmlFor="requester_unit"><Input id="requester_unit" name="requester_unit" list="sections" defaultValue={defaultUnit} autoComplete="off" required maxLength={100} placeholder="เลือกจากรายการ หรือพิมพ์เอง" />
              <datalist id="sections">{sections.map((s) => <option key={s} value={s} />)}</datalist></Field>
            <Field label="เบอร์ติดต่อ (ภายใน) *" htmlFor="phone_ext"><Input id="phone_ext" name="phone_ext" type="tel" required maxLength={50} placeholder="1532, 1539" /></Field>
            <Field label="เบอร์โทรศัพท์มือถือ" htmlFor="phone_mobile" hint="ระบุกรณีไม่สามารถติดต่อเบอร์ภายในได้"><Input id="phone_mobile" name="phone_mobile" type="tel" autoComplete="tel" maxLength={50} placeholder="06XXXXXXXX" /></Field>
          </div>
        </fieldset>
        {state?.error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-800">{state.error}</p>}
        <Button size="lg" className="w-full sm:w-auto" disabled={pending}><Send aria-hidden />{pending ? "กำลังส่ง…" : "ส่งคำขอ"}</Button>
      </form>
    </Card>
  );
}
