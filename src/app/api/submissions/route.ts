import { NextRequest, NextResponse } from "next/server";
import { rateLimited } from "@/lib/rateLimit";
import { validateInput } from "@/lib/schema";
import { saveSubmission } from "@/lib/store";

export const runtime = "nodejs";
const MAX_BYTES = 64 * 1024;
const json = (body: unknown, status: number, headers?: Record<string, string>) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });

export async function POST(req: NextRequest) {
  // Same-origin only: the form posts from this site; reject cross-site posts.
  const origin = req.headers.get("origin"), host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  let originHost: string | null = null;
  try { originHost = origin ? new URL(origin).host : null; } catch { /* rejected below */ }
  if (!origin || !originHost || originHost !== host) return json({ code: "forbidden", message: "Cross-origin request blocked." }, 403);
  if (!(req.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json")) return json({ code: "unsupported", message: "Send JSON." }, 415);

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "unknown";
  if (rateLimited(ip)) return json({ code: "rate_limited", message: "Too many submissions. Please try again in a few minutes." }, 429, { "Retry-After": "600" });

  const text = await req.text();
  if (text.length > MAX_BYTES) return json({ code: "too_large", message: "Submission is too large." }, 413);
  let body: unknown;
  try { body = JSON.parse(text); } catch { return json({ code: "bad_json", message: "Invalid JSON." }, 400); }

  const v = validateInput(body);
  if (!v.ok) return json({ code: "validation", message: "Please check the highlighted fields.", errors: v.errors }, 422);
  // Honeypot: real people never fill the hidden "website" field. Pretend success, store nothing.
  if (v.value.website) return json({ id: v.value.clientId }, 201);

  try {
    const r = await saveSubmission(v.value);
    if ("emailTaken" in r) return json({ code: "email_taken", message: "An account with this email already exists.", errors: { "contact.email": "An account with this email already exists. Use a different email." } }, 409);
    return json({ id: r.id, duplicate: r.duplicate }, r.duplicate ? 200 : 201);
  } catch (e) {
    console.error("[submissions] could not store submission", (e as Error).message);
    return json({ code: "storage", message: "We could not save your submission. Please try again shortly." }, 500);
  }
}
