import "server-only";
import pg from "pg";

type Listener = (id: string) => void;
const g = globalThis as unknown as { liveSubs?: Set<Listener>; liveStarted?: boolean };
const subs = (g.liveSubs ??= new Set<Listener>());

/** One dedicated connection LISTENs for dh_change (fired by triggers in db/schema.sql) and fans out to every open SSE stream. Reconnects on its own. */
function start() {
  if (g.liveStarted) return;
  g.liveStarted = true;
  const connect = () => {
    const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
    let retried = false;
    const retry = () => { if (retried) return; retried = true; c.end().catch(() => {}); setTimeout(connect, 3000); };
    c.on("error", retry);
    c.on("end", retry);
    c.on("notification", (m) => { for (const f of subs) f(m.payload ?? ""); });
    c.connect().then(() => c.query("LISTEN dh_change")).catch(retry);
  };
  connect();
}

export function subscribe(f: Listener) {
  start();
  subs.add(f);
  return () => { subs.delete(f); };
}
