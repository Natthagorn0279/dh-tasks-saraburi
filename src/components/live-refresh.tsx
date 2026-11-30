"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
// Pages that follow changes live: task list, a task's detail, dashboard. Forms (/tasks/new) and settings are left alone.
const LIVE = /^\/(tasks|dashboard|tasks\/\d+)$/;
const DETAIL = /^\/tasks\/\d+$/;

/** Refreshes the page's server data when something changes. On a detail page with unsent input it only offers a banner, so typing is never wiped. */
export default function LiveRefresh() {
  const path = usePathname();
  const router = useRouter();
  const [stale, setStale] = useState(false);
  const dirty = useRef(false);
  const live = LIVE.test(path);
  const detail = DETAIL.test(path);

  useEffect(() => { dirty.current = false; setStale(false); }, [path]);

  useEffect(() => {
    if (!live) return;
    // The update card saves by itself, so typing in it is not "unsent input".
    const onInput = (e: Event) => { if (!(e.target as Element | null)?.closest?.("[data-autosave]")) dirty.current = true; };
    document.addEventListener("input", onInput, true);
    document.addEventListener("change", onInput, true);
    let timer: ReturnType<typeof setTimeout> | undefined;
    let pending = false;
    const refresh = () => {
      if (document.hidden) { pending = true; return; }
      if (detail && dirty.current) { setStale(true); return; }
      clearTimeout(timer);
      timer = setTimeout(() => { pending = false; router.refresh(); }, 400);
    };
    const es = new EventSource(`${BASE}/events`);
    let wasDown = false;
    es.onmessage = refresh;
    es.onopen = () => { if (wasDown) refresh(); wasDown = false; };
    es.onerror = () => { wasDown = true; };
    const poll = setInterval(() => { if (es.readyState !== EventSource.OPEN) refresh(); }, 30000); // fallback if the stream is blocked
    const vis = () => { if (!document.hidden && pending) refresh(); };
    document.addEventListener("visibilitychange", vis);
    return () => {
      es.close(); clearInterval(poll); clearTimeout(timer);
      document.removeEventListener("visibilitychange", vis);
      document.removeEventListener("input", onInput, true);
      document.removeEventListener("change", onInput, true);
    };
  }, [live, detail, router, path]);

  if (!stale) return null;
  return (
    <div role="status" className="fixed bottom-4 left-4 z-40 flex items-center gap-3 rounded-lg border border-primary bg-card px-4 py-2.5 text-sm shadow-md print:hidden">
      <span>มีการอัปเดตใหม่ในงานนี้</span>
      <button type="button" onClick={() => { dirty.current = false; setStale(false); router.refresh(); }} className="inline-flex items-center gap-1.5 font-bold text-primary underline">
        <RefreshCw className="size-4" aria-hidden />โหลดข้อมูลล่าสุด
      </button>
    </div>
  );
}
