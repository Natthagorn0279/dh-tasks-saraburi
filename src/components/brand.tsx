import { HeartPulse } from "lucide-react";

export function Brand({ className = "" }: { className?: string }) {
  return (
    <span translate="no" className={`inline-flex items-center gap-2 font-bold tracking-tight text-foreground ${className}`}>
      <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground"><HeartPulse className="size-5" aria-hidden /></span>
      Digital Health
    </span>
  );
}
