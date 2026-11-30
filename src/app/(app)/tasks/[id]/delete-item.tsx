"use client";
import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteDaily } from "@/app/actions";
import { Button } from "@/components/ui/button";

/** Deletes a routine-work entry after a confirmation; attachments and notes go with it. */
export default function DeleteItem({ id, title }: { id: number; title: string }) {
  const [pending, start] = useTransition();
  return (
    <Button type="button" variant="ghost" size="sm" className="text-destructive hover:bg-red-50" disabled={pending}
      onClick={() => { if (window.confirm(`ลบงาน "${title}" ?\nไฟล์แนบและข้อความของงานนี้จะถูกลบด้วย และกู้คืนไม่ได้`)) start(() => deleteDaily(id)); }}>
      <Trash2 aria-hidden />{pending ? "กำลังลบ…" : "ลบงานนี้"}
    </Button>
  );
}
