import * as React from "react";
import { cn } from "@/lib/utils";

export function Label({ className, accent, ...props }: React.ComponentProps<"label"> & { accent?: boolean }) {
  return <label className={cn("mb-1.5 block text-sm text-foreground", accent ? "font-bold text-primary" : "font-medium", className)} {...props} />;
}
/** Label + control + optional hint, so every field is built the same way. */
export function Field({ label, htmlFor, hint, children, className, accent }:
  { label: React.ReactNode; htmlFor: string; hint?: string; children: React.ReactNode; className?: string; accent?: boolean }) {
  return (
    <div className={className}>
      <Label htmlFor={htmlFor} accent={accent}>{label}</Label>
      {children}
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
