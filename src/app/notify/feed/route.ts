import { q } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * Polled by the small Windows helper (see /notify/script). Authenticated by the per-user token in `Authorization: Bearer`.
 * Without `since` it only returns the newest request id (so a fresh install does not announce old requests).
 * With `since` it returns open requests newer than that which are unassigned or assigned to this user.
 */
export async function GET(req: Request) {
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (token.length < 32) return new Response("Unauthorized", { status: 401 });
  const me = (await q<{ id: number }>("SELECT id FROM users WHERE notify_token = $1 AND active", [token]))[0];
  if (!me) return new Response("Unauthorized", { status: 401 });

  const raw = new URL(req.url).searchParams.get("since");
  const [{ max }] = await q<{ max: number }>("SELECT COALESCE(max(id), 0)::int AS max FROM work_items");
  const headers = { "Cache-Control": "no-store" };
  if (raw === null || !/^\d+$/.test(raw)) return Response.json({ max, items: [] }, { headers });
  const items = await q<{ id: number; title: string; requester_unit: string; priority: string; mine: boolean }>(
    `SELECT id, title, requester_unit, priority, (assignee_id = $2) AS mine FROM work_items
      WHERE type = 'TICKET' AND status = 'OPEN' AND id > $1::int AND (assignee_id IS NULL OR assignee_id = $2)
      ORDER BY id LIMIT 20`, [raw, me.id]);
  return Response.json({ max, items }, { headers: { ...headers, "Content-Type": "application/json; charset=utf-8" } });
}
