"use client";
import { useEffect } from "react";

/**
 * Asks the intranet's SSO.ashx (CORS "ping") whether it is reachable, and only then sends the browser through it.
 * If the intranet is down or the file is missing, the normal sign-in form simply stays.
 */
export default function SsoProbe({ intranet, start }: { intranet: string; start: string }) {
  useEffect(() => {
    const c = new AbortController();
    const timer = setTimeout(() => c.abort(), 5000);
    fetch(`${intranet}/SSO.ashx?ping=1`, { signal: c.signal, credentials: "omit", cache: "no-store" })
      .then((r) => (r.ok ? r.text() : ""))
      .then((s) => { if (s.trim() === "sso-ok") location.replace(start); })
      .catch(() => {})
      .finally(() => clearTimeout(timer));
    return () => { clearTimeout(timer); c.abort(); };
  }, [intranet, start]);
  return null;
}
