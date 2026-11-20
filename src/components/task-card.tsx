import Link from "next/link";
import { Building2, CalendarDays, Clock, Timer, Tag, UserRound } from "lucide-react";
import type { Row } from "@/lib/items";
import { fmtDate, fmtTime } from "@/lib/labels";
import { StatusBadge } from "@/components/badge";
import { Card } from "@/components/ui/card";

function Meta({ icon: Icon, children, muted }: { icon: typeof Clock; children: React.ReactNode; muted?: boolean }) {
  return (
    <li className={`flex min-w-0 items-center gap-1.5 ${muted ? "text-muted-foreground italic" : ""}`}>
      <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden /><span className="truncate">{children}</span>
    </li>
  );
}

/** One work item as a card. The whole card is clickable through the title link; `action` sits above that link. */
export function TaskCard({ r, showDate = true, action }: { r: Row; showDate?: boolean; action?: React.ReactNode }) {
  const ticket = r.type === "TICKET";
  return (
    <Card className="relative flex flex-col gap-3 p-4 transition-colors hover:border-primary/40 hover:shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs text-muted-foreground"><span className="num">#{r.id}</span> · {ticket ? "Ticket" : "งานประจำวัน"}</span>
        <StatusBadge status={r.status} priority={r.priority} />
      </div>
      <h3 className="break-words font-bold leading-snug">
        <Link href={`/tasks/${r.id}`} className="after:absolute after:inset-0 after:content-[''] hover:text-primary">{r.title}</Link>
      </h3>
      <ul className="grid gap-x-4 gap-y-1.5 text-sm sm:grid-cols-2">
        {showDate && <Meta icon={CalendarDays}>{fmtDate(r.work_date)}</Meta>}
        <Meta icon={Clock}><span className="num">{fmtTime(r.work_time)} น.</span></Meta>
        {r.requester_unit && <Meta icon={Building2}>{r.requester_unit}</Meta>}
        {r.category && <Meta icon={Tag}>{r.category}</Meta>}
        {ticket && !r.assignee
          ? <Meta icon={UserRound} muted>ยังไม่มีผู้รับงาน</Meta>
          : <Meta icon={UserRound}>{r.assignee ?? r.reporter}</Meta>}
        {r.minutes_spent > 0 && <Meta icon={Timer}>ใช้เวลา <span className="num">{r.minutes_spent}</span> นาที</Meta>}
      </ul>
      {action && <div className="relative z-10 border-t border-border pt-3">{action}</div>}
    </Card>
  );
}
