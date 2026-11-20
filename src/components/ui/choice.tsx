import * as React from "react";
import { cn } from "@/lib/utils";

/** Checkbox with the app's look; still a real <input>, so FormData and keyboard behave as usual. */
export function Checkbox({ className, ...props }: Omit<React.ComponentProps<"input">, "type">) {
  return <input type="checkbox" className={cn("ui-check", className)} {...props} />;
}

/** A whole-row radio option: the border and tint follow the checked state. */
export function RadioCard({ label, hint, className, ...props }: Omit<React.ComponentProps<"input">, "type"> & { label: string; hint?: string }) {
  return (
    <label className={cn(
      "flex cursor-pointer items-start gap-3 rounded-lg border border-input bg-card p-3 transition-colors hover:border-primary/50",
      "has-[:checked]:border-primary has-[:checked]:bg-secondary has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring", className)}>
      <input type="radio" className="ui-radio mt-0.5" {...props} />
      <span><span className="block text-sm font-bold">{label}</span>{hint && <span className="block text-xs text-muted-foreground">{hint}</span>}</span>
    </label>
  );
}
