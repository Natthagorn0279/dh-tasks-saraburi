import { CircleDashed, CircleDot, CircleCheck, CheckCheck, Ban, PhoneCall, type LucideIcon } from "lucide-react";
import { STATUS_LABEL, PRIORITY_LABEL } from "@/lib/labels";
import { Badge } from "@/components/ui/badge";

const ICON: Record<string, LucideIcon> = {
  OPEN: CircleDashed, IN_PROGRESS: CircleDot, WAITING_REQUESTER: PhoneCall, RESOLVED: CircleCheck, CLOSED: CheckCheck, DONE: CheckCheck, CANCELLED: Ban,
};
const FINISHED = ["RESOLVED", "CLOSED", "DONE"];

/** Urgency colour: finished = green; open work by priority: URGENT red, HIGH orange, otherwise yellow. */
export function tone(status: string, priority: string) {
  if (status === "CANCELLED") return "neutral" as const; // cancelled work is neither urgent nor done
  if (FINISHED.includes(status)) return "green";
  if (priority === "URGENT") return "red";
  if (priority === "HIGH") return "orange";
  return "yellow";
}

/** Colour is never the only signal: an icon shows status and the urgent/high word is spelled out. */
export function StatusBadge({ status, priority = "NORMAL", priorityWord = true }: { status: string; priority?: string; priorityWord?: boolean }) {
  const word = priorityWord && status !== "CANCELLED" && !FINISHED.includes(status) && (priority === "URGENT" || priority === "HIGH") ? `${PRIORITY_LABEL[priority]} · ` : "";
  const Icon = ICON[status] ?? CircleDashed;
  return (
    <Badge tone={tone(status, priority)}>
      <Icon aria-hidden />{word}{STATUS_LABEL[status] ?? status}
    </Badge>
  );
}
