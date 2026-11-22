"use client";
import * as React from "react";
import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

// Radix forbids an item whose value is "", but our forms use "" for "none/all". Map it both ways.
const EMPTY = "__empty__";
const enc = (v: string) => (v === "" ? EMPTY : v);
const dec = (v: string) => (v === EMPTY ? "" : v);

type Opt = { value: string; label: React.ReactNode; extra?: React.ReactNode };

/** Like <option>, plus `extra` (e.g. badges) that shows in the open list but not in the closed trigger. */
export function SelectOption(_: { value: string | number; extra?: React.ReactNode; children: React.ReactNode }) { return null; }

/**
 * Drop-in for <select>: pass <option> children, `name` and `defaultValue`.
 * The chosen value is submitted through a hidden input, so FormData and server actions work unchanged.
 */
export function Select({ name, id, defaultValue = "", children, className, "aria-label": ariaLabel, disabled, onValueChange }: {
  name?: string; id?: string; defaultValue?: string | number; children: React.ReactNode;
  className?: string; "aria-label"?: string; disabled?: boolean; onValueChange?: (v: string) => void;
}) {
  const options: Opt[] = [];
  React.Children.forEach(children, function walk(c) {
    if (!React.isValidElement(c)) return;
    const p = c.props as { value?: string | number; children?: React.ReactNode };
    if (c.type === "option") options.push({ value: String(p.value ?? p.children ?? ""), label: p.children });
    else if (c.type === SelectOption) options.push({ value: String(p.value), label: p.children, extra: (c.props as { extra?: React.ReactNode }).extra });
    else React.Children.forEach(p.children, walk);
  });
  const [value, setValue] = React.useState(String(defaultValue ?? ""));

  return (
    <SelectPrimitive.Root value={enc(value)} onValueChange={(v) => { setValue(dec(v)); onValueChange?.(dec(v)); }} disabled={disabled}>
      {name && <input type="hidden" name={name} value={value} />}
      <SelectPrimitive.Trigger id={id} aria-label={ariaLabel} className={cn(
        "flex h-9 w-full items-center justify-between gap-2 rounded-lg border border-input bg-card px-3 text-left text-sm shadow-xs transition-colors max-sm:h-11",
        "cursor-pointer hover:border-primary/50 focus-visible:outline-1 focus-visible:outline-ring focus-visible:ring-[5px] focus-visible:ring-ring/20 data-[state=open]:border-ring data-[state=open]:outline-1 data-[state=open]:outline-ring data-[state=open]:ring-[5px] data-[state=open]:ring-ring/20 disabled:opacity-60",
        className,
      )}>
        <span className="truncate"><SelectPrimitive.Value /></span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform [[data-state=open]_&]:rotate-180" aria-hidden />
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content position="popper" sideOffset={6} className={cn(
          "z-50 max-h-72 min-w-(--radix-select-trigger-width) overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-lg",
        )}>
          <SelectPrimitive.Viewport className="p-1.5">
            {options.map((o) => (
              <SelectPrimitive.Item key={o.value} value={enc(o.value)} className={cn(
                "relative flex min-h-9 cursor-pointer select-none items-center rounded-lg py-1.5 pl-3 pr-9 text-sm outline-none max-sm:min-h-11",
                "data-[highlighted]:bg-secondary data-[highlighted]:text-secondary-foreground data-[state=checked]:font-bold",
              )}>
                <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                  <SelectPrimitive.ItemText>{o.label}</SelectPrimitive.ItemText>
                  {o.extra}
                </span>
                <SelectPrimitive.ItemIndicator className="absolute right-3"><Check className="size-4 text-primary" aria-hidden /></SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
