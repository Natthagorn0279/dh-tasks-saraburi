import { Avatar } from "@/components/avatar";

/** Profile picture + name; "-" or the "no owner yet" note when nobody holds the item. */
export function Assignee({ id, name, v, empty }: { id: number | null; name: string | null; v: number | null; empty?: React.ReactNode }) {
  if (id == null || !name) return <>{empty ?? "-"}</>;
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <Avatar id={id} name={name} v={v} className="size-7 text-xs" />
      <span className="whitespace-nowrap">{name}</span>
    </span>
  );
}
