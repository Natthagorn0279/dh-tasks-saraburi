import * as React from "react";
import { cn } from "@/lib/utils";

const field =
  "w-full rounded-lg border border-input bg-card px-3 text-sm shadow-xs transition-colors placeholder:text-muted-foreground " +
  "focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-ring focus-visible:border-ring disabled:opacity-60";

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return <input className={cn(field, "h-9 max-sm:h-11", className)} {...props} />;
}
export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return <textarea className={cn(field, "py-2 min-h-24", className)} {...props} />;
}
/** Native <select>: works with FormData / server actions and gives phones their own picker. */
export function Select({ className, ...props }: React.ComponentProps<"select">) {
  return <select className={cn(field, "h-9 max-sm:h-11 pr-8", className)} {...props} />;
}
