import { NextResponse } from "next/server";

import { API_URL } from "@/lib/api";

const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|pagespeed|facebookexternalhit|curl|wget|python|axios|node-fetch/i;
const MAX_BODY = 32 * 1024;
/** Events per IP per minute. The IP is only held in memory for this, never stored. */
const LIMIT = 300;
const hits = new Map<string, { count: number; reset: number }>();

function device(ua: string): "mobile" | "tablet" | "desktop" {
  if (/iPad|Tablet|Android(?!.*Mobile)/i.test(ua)) return "tablet";
  if (/Mobi|iPhone|iPod|Android/i.test(ua)) return "mobile";
  return "desktop";
}

function allowed(ip: string, events: number): boolean {
  const now = Date.now();
  if (hits.size > 10_000) for (const [key, v] of hits) if (v.reset < now) hits.delete(key);
  const entry = hits.get(ip);
  if (!entry || entry.reset < now) {
    hits.set(ip, { count: events, reset: now + 60_000 });
    return true;
  }
  entry.count += events;
  return entry.count <= LIMIT;
}

/**
 * Receives batched page views and clicks from <Analytics /> and forwards them to the API.
 * Always answers 204: statistics problems are never the visitor's problem.
 */
export async function POST(request: Request) {
  const done = new NextResponse(null, { status: 204 });
  const ua = request.headers.get("user-agent") ?? "";
  if (!ua || BOT.test(ua)) return done;

  const text = await request.text().catch(() => "");
  if (!text || text.length > MAX_BODY) return done;
  let body: { events?: unknown };
  try {
    body = JSON.parse(text);
  } catch {
    return done;
  }
  if (!Array.isArray(body.events) || !body.events.length) return done;

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "local";
  if (!allowed(ip, body.events.length)) return done;

  try {
    await fetch(`${API_URL}/public/analytics/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ device: device(ua), events: body.events.slice(0, 50) }),
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    // API down: drop the batch.
  }
  return done;
}
