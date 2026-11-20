import { STATUS_LABEL, PRIORITY_LABEL } from "@/lib/labels";

const MARK: Record<string, string> = { OPEN: "○", IN_PROGRESS: "◐", RESOLVED: "●", CLOSED: "✓", DONE: "✓" };
const FINISHED = ["RESOLVED", "CLOSED", "DONE"];

/** Urgency colour: finished = green; open work by priority: URGENT red, HIGH orange, otherwise yellow. */
export function tone(status: string, priority: string) {
  if (FINISHED.includes(status)) return "green";
  if (priority === "URGENT") return "red";
  if (priority === "HIGH") return "orange";
  return "yellow";
}

/** Colour is never the only signal: the symbol shows status and the urgent/high word is spelled out. */
export function StatusBadge({ status, priority = "NORMAL" }: { status: string; priority?: string }) {
  const word = !FINISHED.includes(status) && (priority === "URGENT" || priority === "HIGH") ? `${PRIORITY_LABEL[priority]} · ` : "";
  return (
    <span className={`badge badge-${tone(status, priority)}`}>
      <span aria-hidden>{MARK[status]}</span>{word}{STATUS_LABEL[status] ?? status}
    </span>
  );
}
