"use client";
import * as React from "react";
import { Paperclip, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { checkFileList, fmtSize, MAX_FILE_BYTES, MAX_FILES_PER_SUBMIT } from "@/lib/upload-limits";

/** File chooser styled like the other buttons. Submits as the form field `files`; bad picks are rejected before upload. */
export default function FilePicker({ name = "files", label = "เลือกไฟล์", hint }: { name?: string; label?: string; hint?: string }) {
  const input = React.useRef<HTMLInputElement>(null);
  const [picked, setPicked] = React.useState<{ name: string; size: number }[]>([]);
  const [error, setError] = React.useState("");
  React.useEffect(() => {
    const form = input.current?.form;
    const onReset = () => { setPicked([]); setError(""); };
    form?.addEventListener("reset", onReset);
    return () => form?.removeEventListener("reset", onReset);
  }, []);
  const clear = () => { if (input.current) input.current.value = ""; setPicked([]); };
  return (
    <div className="space-y-2">
      <input ref={input} type="file" name={name} multiple className="sr-only" tabIndex={-1} aria-label={label}
        onChange={(e) => {
          const list = Array.from(e.target.files ?? []).map((f) => ({ name: f.name, size: f.size }));
          const err = checkFileList(list);
          if (err) { setError(err); clear(); } else { setError(""); setPicked(list); }
        }} />
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" onClick={() => input.current?.click()}><Paperclip aria-hidden />{label}</Button>
        {picked.length > 0 && <Button type="button" variant="ghost" size="sm" onClick={clear}><X aria-hidden />ล้างไฟล์ที่เลือก</Button>}
      </div>
      {picked.length > 0 && (
        <ul className="space-y-0.5 text-sm">
          {picked.map((p) => <li key={p.name + p.size} className="break-all">{p.name} <span className="text-muted-foreground">({fmtSize(p.size)})</span></li>)}
        </ul>
      )}
      <p className="text-xs text-muted-foreground">{hint ?? `ไฟล์ละไม่เกิน ${fmtSize(MAX_FILE_BYTES)} ครั้งละไม่เกิน ${MAX_FILES_PER_SUBMIT} ไฟล์`}</p>
      {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
    </div>
  );
}
