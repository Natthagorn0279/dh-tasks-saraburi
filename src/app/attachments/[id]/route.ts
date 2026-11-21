import { q } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { getRequester } from "@/lib/requester";

// Always a download, never rendered in the page, and never sniffed: an uploaded HTML/SVG file cannot run script here.
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const id = Number((await ctx.params).id);
  if (!Number.isInteger(id)) return new Response("Not found", { status: 404 });
  const rows = await q<{ filename: string; data: Buffer; emp: string | null }>(
    `SELECT a.filename, a.data, w.requester_emp_id AS emp FROM attachments a JOIN work_items w ON w.id = a.work_item_id WHERE a.id = $1`, [id]);
  const a = rows[0];
  if (!a) return new Response("Not found", { status: 404 });

  // Staff who are signed in, or the requester who filed this request.
  if (!(await getUser())) {
    const emp = await getRequester();
    if (!emp || !a.emp || emp.toLowerCase() !== a.emp.toLowerCase()) return new Response("Not found", { status: 404 });
  }
  return new Response(new Uint8Array(a.data), {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Length": String(a.data.length),
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(a.filename)}`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
