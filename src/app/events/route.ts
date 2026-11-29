import { getUser } from "@/lib/auth";
import { subscribe } from "@/lib/live";

export const dynamic = "force-dynamic";

/** Server-Sent Events for signed-in staff: one "change" message whenever an item, note or file changes. */
export async function GET(req: Request) {
  if (!(await getUser())) return new Response("Unauthorized", { status: 401 });
  const enc = new TextEncoder();
  let stop = () => {};
  const stream = new ReadableStream({
    start(ctrl) {
      const send = (s: string) => { try { ctrl.enqueue(enc.encode(s)); } catch { stop(); } };
      const off = subscribe((id) => send(`data: ${id}\n\n`));
      const beat = setInterval(() => send(": ping\n\n"), 20000); // keeps proxies from closing an idle stream
      stop = () => { off(); clearInterval(beat); try { ctrl.close(); } catch {} };
      req.signal.addEventListener("abort", stop);
      send("retry: 3000\n\n: open\n\n");
    },
    cancel() { stop(); },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no", // tells nginx not to buffer this stream
    },
  });
}
