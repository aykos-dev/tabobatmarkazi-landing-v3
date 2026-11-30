"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

/**
 * Anonymous page views and clicks for admin → Statistika.
 * A random visitor id lives in localStorage; a visit ends after 30 idle minutes.
 * No cookies, no IP, nothing typed into forms. Honours Do Not Track / Global Privacy Control.
 */

type TrackEvent = {
  type: "page_view" | "click";
  visitorId: string;
  sessionId: string;
  path: string;
  title?: string;
  label?: string;
  href?: string;
  referrer?: string;
  /** Set at send time: how long ago it happened. */
  ago?: number;
  at: number;
};

const VISITOR_KEY = "tm_vid";
const SESSION_KEY = "tm_sid";
const IDLE_MS = 30 * 60 * 1000;
const FLUSH_MS = 5000;
const TITLE_SUFFIX = / — Tabobat Markazi$/;

const memory: Record<string, string> = {};
function storage(key: string, value?: string): string | null {
  try {
    if (value !== undefined) localStorage.setItem(key, value);
    return localStorage.getItem(key);
  } catch {
    // Private mode or blocked storage: ids last for this page load only.
    if (value !== undefined) memory[key] = value;
    return memory[key] ?? null;
  }
}

function visitorId(): string {
  return storage(VISITOR_KEY) ?? storage(VISITOR_KEY, crypto.randomUUID())!;
}

/** The current visit id, and whether this call started a new visit. */
function session(): { id: string; isNew: boolean } {
  const now = Date.now();
  const saved = storage(SESSION_KEY)?.split(":");
  if (saved?.length === 2 && now - Number(saved[1]) < IDLE_MS) {
    storage(SESSION_KEY, `${saved[0]}:${now}`);
    return { id: saved[0], isNew: false };
  }
  const id = crypto.randomUUID();
  storage(SESSION_KEY, `${id}:${now}`);
  return { id, isNew: true };
}

function optedOut(): boolean {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  return nav.doNotTrack === "1" || nav.globalPrivacyControl === true;
}

const clean = (text: string | null | undefined, max: number) =>
  text ? text.replace(/\s+/g, " ").trim().slice(0, max) || undefined : undefined;

export function Analytics() {
  const pathname = usePathname();
  const queue = useRef<TrackEvent[]>([]);

  function push(event: Omit<TrackEvent, "visitorId" | "sessionId" | "at">, sessionId?: string) {
    queue.current.push({ ...event, visitorId: visitorId(), sessionId: sessionId ?? session().id, at: Date.now() });
  }

  function flush(beacon = false) {
    if (!queue.current.length) return;
    const now = Date.now();
    const events = queue.current.splice(0, 50).map(({ at, ...event }) => ({ ...event, ago: Math.max(0, now - at) }));
    const body = JSON.stringify({ events });
    try {
      if (beacon && navigator.sendBeacon?.("/api/track", new Blob([body], { type: "application/json" }))) return;
      void fetch("/api/track", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(
        () => undefined,
      );
    } catch {
      // Statistics must never break the page.
    }
  }

  // Clicks on links and buttons, and sending on a timer / when the tab is hidden.
  useEffect(() => {
    if (optedOut()) return;
    function onClick(event: MouseEvent) {
      const el = (event.target as Element | null)?.closest?.("a, button, [data-track]");
      if (!el) return;
      const label =
        clean(el.getAttribute("data-track"), 200) ??
        clean(el.getAttribute("aria-label"), 200) ??
        clean(el.textContent, 120) ??
        clean(el.getAttribute("title"), 120);
      const href = el instanceof HTMLAnchorElement ? clean(el.getAttribute("href"), 500) : undefined;
      push({ type: "click", path: location.pathname, title: clean(document.title.replace(TITLE_SUFFIX, ""), 200), label, href });
      // Links that leave the page: send now, the timer may not get another chance.
      if (href && !href.startsWith("#")) flush(true);
    }
    function onHide() {
      if (document.visibilityState === "hidden") flush(true);
    }
    document.addEventListener("click", onClick, { capture: true });
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onHide);
    const timer = window.setInterval(() => flush(), FLUSH_MS);
    return () => {
      document.removeEventListener("click", onClick, { capture: true });
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onHide);
      window.clearInterval(timer);
      flush(true);
    };
    // push/flush only touch refs and browser APIs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A page view per route; the title is read once the new page has set it.
  useEffect(() => {
    if (optedOut()) return;
    const timer = window.setTimeout(() => {
      const { id, isNew } = session();
      let referrer: string | undefined;
      if (isNew && document.referrer) {
        try {
          const host = new URL(document.referrer).host;
          if (host && host !== location.host) referrer = host.slice(0, 200);
        } catch {
          // ignore malformed referrers
        }
      }
      push(
        { type: "page_view", path: pathname, title: clean(document.title.replace(TITLE_SUFFIX, ""), 200), referrer },
        id,
      );
    }, 300);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return null;
}
