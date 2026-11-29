"use client";

import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Delete button; for a category that was used, asks first (its items become uncategorised). */
export default function DeleteCategory({ name, used }: { name: string; used: number }) {
  return (
    <Button type="submit" variant="ghost" className="text-destructive hover:bg-red-50" aria-label={`ลบหมวดหมู่ ${name}`}
      onClick={(e) => {
        if (used > 0 && !confirm(`หมวดหมู่ "${name}" เคยใช้กับ ${used} รายการ
ถ้าลบ รายการเหล่านั้นจะกลายเป็นไม่มีหมวดหมู่ และลบแล้วกู้คืนไม่ได้

ต้องการลบหรือไม่`)) e.preventDefault();
      }}>
      <Trash2 aria-hidden />ลบ
    </Button>
  );
}
