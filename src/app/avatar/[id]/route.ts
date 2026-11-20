import { getUser } from "@/lib/auth";
import { q } from "@/lib/db";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!(await getUser())) return new Response("Unauthorized", { status: 401 });
  const id = Number((await params).id);
  const rows = Number.isInteger(id)
    ? await q<{ avatar: Buffer; avatar_type: string }>("SELECT avatar, avatar_type FROM users WHERE id=$1 AND avatar IS NOT NULL", [id])
    : [];
  if (!rows[0]) return new Response("Not found", { status: 404 });
  // The page URL carries ?v=<avatar_at>, so a changed picture gets a new URL and can be cached hard.
  return new Response(new Uint8Array(rows[0].avatar), {
    headers: { "Content-Type": rows[0].avatar_type, "Cache-Control": "private, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" },
  });
}
