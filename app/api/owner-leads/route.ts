import { createHmac } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { SUPABASE_URL } from "../../../lib/supabaseConfig";

export const runtime = "nodejs";
const reply = (body: object, status: number) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const ownerEmail = "info@pacificstayproperties.com";
const clean = (v: unknown) => typeof v === "string" ? v.trim() : "";
const attribution = (v: unknown) => clean(v).slice(0, 120);
async function sendEmail(to: string, subject: string, text: string, replyTo?: string) {
  if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM_EMAIL) return false;
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST", headers: { Authorization: "Bearer " + process.env.RESEND_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.RESEND_FROM_EMAIL, to, subject, text, ...(replyTo ? { reply_to: replyTo } : {}) }),
      signal: AbortSignal.timeout(8000),
    });
    return r.ok;
  } catch { return false; }
}
export async function POST(request: NextRequest) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return reply({ error: "Consultations are temporarily unavailable. Please contact Jami directly." }, 503);
  const origin = request.headers.get("origin");
  const allowed = new Set(["https://www.pacificstayproperties.com", "https://pacificstayproperties.com", process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "")]);
  if (!origin || !allowed.has(origin)) return reply({ error: "Invalid request origin." }, 403);
  if (!request.headers.get("content-type")?.startsWith("application/json")) return reply({ error: "Invalid request format." }, 415);
  try {
    if (Number(request.headers.get("content-length") || "0") > 16000) return reply({ error: "Request too large." }, 413);
    const raw = await request.text();
    if (raw.length > 16000) return reply({ error: "Request too large." }, 413);
    let parsed: unknown;
    try { parsed = JSON.parse(raw); } catch { return reply({ error: "Invalid request." }, 400); }
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return reply({ error: "Invalid request." }, 400);
    const b = parsed as Record<string, unknown>;
    if (clean(b.website)) return reply({ error: "Unable to submit. Please contact Jami directly." }, 400);
    const name = clean(b.name), email = clean(b.email).toLowerCase(), phone = clean(b.phone), location = clean(b.location), type = clean(b.type), rental = clean(b.rental), message = clean(b.message);
    if (name.length < 2 || name.length > 120 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || phone.length > 40 || phone.replace(/\D/g, "").length < 7 || location.length < 2 || location.length > 160 || !["house","condo","townhouse","other"].includes(type) || !["active","starting","switching"].includes(rental) || message.length > 2000) return reply({ error: "Please check your contact and property details." }, 400);
    const ip = request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const hash = createHmac("sha256", key).update(ip).digest("hex");
    const headers = { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" };
    const saved = await fetch(SUPABASE_URL + "/rest/v1/rpc/submit_owner_lead", {
      method: "POST", headers, body: JSON.stringify({ p_name: name, p_email: email, p_phone: phone, p_location: location, p_type: type, p_rental_status: rental, p_message: message, p_source: attribution(b.utm_source), p_medium: attribution(b.utm_medium), p_campaign: attribution(b.utm_campaign), p_content: attribution(b.utm_content), p_ip_hash: hash }), signal: AbortSignal.timeout(10000),
    });
    if (!saved.ok) {
      const error = await saved.json().catch(() => null);
      if (error?.message === "lead_rate_limit") return reply({ error: "An inquiry may already have been received. Please contact Jami directly if needed." }, 429);
      return reply({ error: "Your inquiry could not be saved. Please try again or contact Jami." }, 503);
    }
    const id: string = await saved.json();
    const [ownerSent, customerSent] = await Promise.all([
      sendEmail(ownerEmail, "New property management inquiry", "A new owner inquiry is available in your private dashboard.\n\nName: " + name + "\nProperty location: " + location + "\n\nOpen https://www.pacificstayproperties.com/admin to view the full inquiry.", email),
      sendEmail(email, "We received your Pacific Stay inquiry", "Thank you for contacting Pacific Stay Properties about vacation rental management. Your inquiry has been received, and Jami will be in touch to discuss your property. If you did not submit this inquiry, you can ignore this email.", ownerEmail),
    ]);
    try {
      const updated = await fetch(SUPABASE_URL + "/rest/v1/owner_leads?id=eq." + encodeURIComponent(id), { method: "PATCH", headers, body: JSON.stringify({ owner_email_sent: ownerSent, confirmation_email_sent: customerSent }), signal: AbortSignal.timeout(5000) });
      if (!updated.ok) console.error("Lead notification status update failed");
    } catch { console.error("Lead notification status update failed"); }
    return reply({ ok: true }, 201);
  } catch { return reply({ error: "Your inquiry could not be processed. Please contact Jami directly." }, 503); }
}
