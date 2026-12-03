import Link from "next/link";
import { HeartPulse } from "lucide-react";

/** With `href` the logo is a link (the signed-in pages use it to open the page chooser). */
export function Brand({ className = "", href }: { className?: string; href?: string }) {
  const body = (
    <span translate="no" className={`inline-flex items-center gap-2 font-bold tracking-tight text-foreground ${className}`}>
      <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground"><HeartPulse className="size-5" aria-hidden /></span>
      Digital Help
    </span>
  );
  return href ? <Link href={href} aria-label="Digital Help: เลือกหน้าที่ต้องการ" className="rounded-lg">{body}</Link> : body;
}
