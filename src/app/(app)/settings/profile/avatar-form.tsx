"use client";
import { useActionState, useRef, useState } from "react";
import { Camera, Trash2 } from "lucide-react";
import { uploadAvatar, removeAvatar } from "@/app/actions";
import { Button } from "@/components/ui/button";

const SIZE = 256;

/** Center-crop to a square and shrink to SIZE px JPEG, so uploads stay a few KB. */
async function shrink(file: File): Promise<File> {
  const bmp = await createImageBitmap(file);
  const side = Math.min(bmp.width, bmp.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  canvas.getContext("2d")!.drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, SIZE, SIZE);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.88));
  if (!blob) throw new Error("encode failed");
  return new File([blob], "avatar.jpg", { type: "image/jpeg" });
}

export default function AvatarForm({ hasAvatar }: { hasAvatar: boolean }) {
  const [state, action, pending] = useActionState(uploadAvatar, undefined);
  const form = useRef<HTMLFormElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [localError, setLocalError] = useState("");

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setLocalError("");
    try {
      const small = await shrink(f);
      const dt = new DataTransfer();
      dt.items.add(small);
      e.target.files = dt.files;
      form.current?.requestSubmit();
    } catch {
      e.target.value = "";
      setLocalError("เปิดรูปนี้ไม่ได้ กรุณาเลือกไฟล์ JPG, PNG หรือ WebP");
    }
  }

  const error = localError || state?.error;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <form ref={form} action={action}>
          <input ref={input} id="avatar-file" name="file" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={onPick} />
          <Button type="button" variant="outline" disabled={pending} onClick={() => input.current?.click()}>
            <Camera aria-hidden />{pending ? "กำลังอัปโหลด…" : hasAvatar ? "เปลี่ยนรูป" : "อัปโหลดรูป"}
          </Button>
        </form>
        {hasAvatar && (
          <form action={removeAvatar}>
            <Button variant="ghost" className="text-destructive hover:bg-red-50"><Trash2 aria-hidden />ลบรูป</Button>
          </form>
        )}
      </div>
      <p className="text-xs text-muted-foreground">รองรับ JPG, PNG, WebP ระบบจะตัดเป็นสี่เหลี่ยมจัตุรัสและย่อให้อัตโนมัติ</p>
      {error && <p role="alert" className="text-sm font-medium text-destructive">{error}</p>}
    </div>
  );
}
