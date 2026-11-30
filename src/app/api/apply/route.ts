import { NextResponse } from "next/server";

import { isCourseHours } from "@/data/courses";
import { API_URL } from "@/lib/api";
import { isLocale } from "@/lib/i18n";

/** Digits only, so "+998 (90) 123-45-67" and "998901234567" compare equal. */
const digits = (value: string) => value.replace(/\D/g, "");

type Field = "name" | "phone" | "course" | "direction" | "plan";
const FIELDS: Field[] = ["name", "phone", "course", "direction", "plan"];

/** Field names out of an API 400: `{ fields }` from the service, or class-validator messages ("phone must …"). */
function apiFields(body: unknown): Field[] {
  const data = (body ?? {}) as { fields?: unknown; message?: unknown };
  const raw = Array.isArray(data.fields)
    ? data.fields
    : (Array.isArray(data.message) ? data.message : [data.message]).map((m) => String(m ?? "").split(" ")[0]);
  const fields = FIELDS.filter((field) => raw.includes(field));
  return fields.length ? fields : ["course"];
}

/**
 * Receives a course application from the form and stores it through the content API
 * (POST /public/applications), where the admin reads it.
 * The API checks the course, direction and plan against the database and takes the price from there.
 * Applicant details are passed through, never logged.
 */
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  }

  // Honeypot: people never see this field, bots fill it.
  if (typeof body.website === "string" && body.website.trim()) {
    return NextResponse.json({ ok: true });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  const course = typeof body.course === "string" ? body.course : "";
  const direction = body.direction === undefined || body.direction === "" ? undefined : Number(body.direction);
  const plan = Number(body.plan);
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 1000) : "";
  const lang = typeof body.lang === "string" && isLocale(body.lang) ? body.lang : "uz";

  const invalid: Field[] = [];
  if (name.length < 2 || name.length > 80) invalid.push("name");
  if (digits(phone).length < 9 || digits(phone).length > 15 || !/^\+?[\d\s()-]+$/.test(phone)) invalid.push("phone");
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(course)) invalid.push("course");
  if (direction !== undefined && (!Number.isInteger(direction) || direction < 0)) invalid.push("direction");
  if (!isCourseHours(plan)) invalid.push("plan");
  if (invalid.length) {
    return NextResponse.json({ error: "invalid", fields: invalid }, { status: 422 });
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}/public/applications`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, phone, course, direction, plan, note: note || undefined, lang }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    return NextResponse.json({ error: "upstream" }, { status: 502 });
  }

  if (response.status === 400) {
    const fields = apiFields(await response.json().catch(() => null));
    return NextResponse.json({ error: "invalid", fields }, { status: 422 });
  }
  if (!response.ok) {
    return NextResponse.json({ error: "upstream" }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
