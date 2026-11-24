"use client";
import * as React from "react";
import { BookmarkPlus, Trash2 } from "lucide-react";
import { deleteTemplate, saveTemplate } from "@/app/template-actions";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import type { Tpl, TplKind } from "@/lib/templates";

/**
 * Pick a saved template to fill the form, or save what is typed as a new one.
 * `fields` are the form field names kept in a template; `onApply` receives the saved values so the form can reset those fields.
 */
export default function TemplateBar({ kind, fields, formRef, initial, onApply, readOnly = false }: {
  readOnly?: boolean; kind: TplKind; fields: readonly string[]; formRef: React.RefObject<HTMLFormElement | null>;
  initial: Tpl[]; onApply: (data: Record<string, string>) => void;
}) {
  const [list, setList] = React.useState(initial);
  const [sel, setSel] = React.useState("");
  const [selKey, setSelKey] = React.useState(0);
  const [naming, setNaming] = React.useState(false);
  const [name, setName] = React.useState("");
  const [msg, setMsg] = React.useState<{ text: string; bad?: boolean }>();
  const [busy, setBusy] = React.useState(false);

  const choose = (id: string) => {
    setSel(id); setMsg(undefined);
    const t = list.find((x) => String(x.id) === id);
    if (t) onApply(t.data);
  };
  const save = async () => {
    if (!formRef.current || busy) return;
    const fd = new FormData(formRef.current);
    const values: Record<string, string> = {};
    for (const k of fields) values[k] = String(fd.get(k) ?? "").trim();
    setBusy(true);
    const r = await saveTemplate(kind, name, values);
    setBusy(false);
    setList(r.list);
    if (r.error) { setMsg({ text: r.error, bad: true }); return; }
    const saved = r.list.find((x) => x.name === name.trim());
    setSel(saved ? String(saved.id) : ""); setSelKey((n) => n + 1);
    setNaming(false); setName(""); setMsg({ text: "บันทึกเทมเพลตแล้ว" });
  };
  const remove = async () => {
    const t = list.find((x) => String(x.id) === sel);
    if (!t || busy || !window.confirm(`ลบเทมเพลต "${t.name}" ?`)) return;
    setBusy(true);
    const r = await deleteTemplate(kind, t.id);
    setBusy(false);
    setList(r.list); setSel(""); setSelKey((n) => n + 1);
    setMsg(r.error ? { text: r.error, bad: true } : { text: "ลบเทมเพลตแล้ว" });
  };

  if (readOnly && list.length === 0) return null; // request templates are set by staff; nothing to pick yet
  return (
    <div className="space-y-2 rounded-xl border border-dashed border-input bg-muted/40 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold">เทมเพลต</span>
        {list.length > 0 ? (
          <Select key={selKey} defaultValue={sel} onValueChange={choose} aria-label="เลือกเทมเพลต" className="w-full sm:w-64">
            <option value="">เลือกเทมเพลตเพื่อกรอกให้อัตโนมัติ</option>
            {list.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </Select>
        ) : <span className="text-sm text-muted-foreground">ยังไม่มีเทมเพลต กรอกฟอร์มแล้วกดบันทึกไว้ใช้ครั้งต่อไป</span>}
        <div className="ml-auto flex flex-wrap gap-2">
          {!readOnly && sel && <Button type="button" variant="ghost" size="sm" className="text-destructive hover:bg-red-50" disabled={busy} onClick={remove}><Trash2 aria-hidden />ลบเทมเพลตนี้</Button>}
          {!readOnly && !naming && <Button type="button" variant="outline" size="sm" onClick={() => { setNaming(true); setMsg(undefined); }}><BookmarkPlus aria-hidden />บันทึกเป็นเทมเพลต</Button>}
        </div>
      </div>
      {naming && (
        <div className="flex flex-wrap items-center gap-2">
          <Input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoFocus autoComplete="off" aria-label="ชื่อเทมเพลต"
            placeholder="ตั้งชื่อเทมเพลต เช่น ขอเปิดสิทธิ์ระบบ" className="w-full sm:w-72"
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void save(); } }} />
          <Button type="button" size="sm" disabled={busy || !name.trim()} onClick={save}>{busy ? "กำลังบันทึก…" : "บันทึก"}</Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => setNaming(false)}>ยกเลิก</Button>
          <p className="w-full text-xs text-muted-foreground">เก็บเฉพาะข้อความและตัวเลือกในฟอร์ม (ไม่รวมไฟล์แนบ) ใช้ชื่อเดิมเพื่อบันทึกทับ</p>
        </div>
      )}
      {msg && <p role={msg.bad ? "alert" : "status"} className={msg.bad ? "text-sm font-medium text-destructive" : "text-sm font-medium text-primary"}>{msg.text}</p>}
    </div>
  );
}
