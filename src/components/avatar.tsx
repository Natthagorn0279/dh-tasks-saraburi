import { cn } from "@/lib/utils";

/** Round profile picture, or the first letter of the name when none is set. */
export function Avatar({ id, name, v, className }: { id: number; name: string; v: number | null; className?: string }) {
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? ""; // plain <img> does not get basePath added for us
  return (
    <span className={cn("grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-secondary text-sm font-bold text-secondary-foreground", className)}>
      {v ? (
        // eslint-disable-next-line @next/next/no-img-element -- served from our own route, already resized
        <img src={`${base}/avatar/${id}?v=${v}`} alt="" className="size-full object-cover" />
      ) : (
        <span aria-hidden>{[...name][0] ?? "?"}</span>
      )}
    </span>
  );
}
