import { requireUser } from "@/lib/auth";
import { ROLE_LABEL } from "@/lib/labels";
import { Avatar } from "@/components/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import AvatarForm from "./avatar-form";
import NicknameForm from "./nickname-form";
import NotifyCard from "./notify-card";
import { q } from "@/lib/db";

export default async function ProfilePage() {
  const u = await requireUser();
  const hasToken = !!(await q<{ t: string | null }>("SELECT notify_token AS t FROM users WHERE id = $1", [u.id]))[0]?.t;
  return (
    <Card className="max-w-xl">
      <CardHeader><CardTitle>โปรไฟล์</CardTitle></CardHeader>
      <CardContent className="space-y-5">
        <div className="flex flex-wrap items-center gap-5">
        <Avatar id={u.id} name={u.name} v={u.avatarV} className="size-24 text-3xl" />
        <div className="min-w-0 space-y-3">
          <div>
            <p className="text-lg font-bold leading-tight">{u.name}</p>
            <p className="text-sm text-muted-foreground">{u.username} · {ROLE_LABEL[u.role]}</p>
          </div>
          <AvatarForm hasAvatar={u.avatarV !== null} />
        </div>
        </div>
        <NicknameForm nickname={u.nickname} />
        <NotifyCard hasToken={hasToken} />
      </CardContent>
    </Card>
  );
}
