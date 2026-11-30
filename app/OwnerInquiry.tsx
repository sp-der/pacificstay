"use client";
import { useState, type FormEvent } from "react";
import { trackMarketingEvent } from "./MarketingAnalytics";
import styles from "./owner-inquiry.module.css";

export default function OwnerInquiry() {
  const [busy,setBusy]=useState(false);
  const [sent,setSent]=useState(false);
  const [error,setError]=useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if(busy) return;
    setBusy(true); setError("");
    const body: Record<string, unknown> = Object.fromEntries(new FormData(event.currentTarget));
    const params = new URLSearchParams(window.location.search);
    for (const key of ["utm_source","utm_medium","utm_campaign","utm_content"]) body[key] = params.get(key) || "";
    try {
      const response=await fetch("/api/owner-leads",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
      const result=await response.json();
      if(!response.ok || !result.ok) throw new Error(result.error || "Please contact Jami directly.");
      setSent(true); trackMarketingEvent("generate_lead");
    } catch(e) { setError(e instanceof Error ? e.message : "Unable to submit. Please contact Jami directly."); }
    finally { setBusy(false); }
  }
  return <section id="owner-inquiry" className={styles.section}><div className="shell"><div className={styles.card}>
    <div><p className="eyebrow">For property owners</p><h2>Let's talk about your property.</h2><p>Tell us a little about your rental and your goals. Jami will reach out personally to discuss a management plan.</p></div>
    {sent ? <div role="status" className={styles.success}><strong>Inquiry received.</strong><p>Thank you for reaching out. Jami will be in touch to discuss your property.</p></div> :
    <form onSubmit={submit} className={styles.form}>
      <div className={styles.grid}>
        <label>Full name<input name="name" required minLength={2} maxLength={120} autoComplete="name"/></label>
        <label>Email address<input name="email" type="email" required maxLength={254} autoComplete="email"/></label>
        <label>Phone number<input name="phone" type="tel" required minLength={7} maxLength={40} autoComplete="tel"/></label>
        <label>Property location<input name="location" required minLength={2} maxLength={160} placeholder="Oceanside, CA"/></label>
        <label>Property type<select name="type" required defaultValue=""><option value="" disabled>Select property type</option><option value="house">Single-family home</option><option value="condo">Condo</option><option value="townhouse">Townhouse</option><option value="other">Other</option></select></label>
        <label>Rental status<select name="rental" required defaultValue=""><option value="" disabled>Select rental status</option><option value="active">Currently renting</option><option value="starting">Just getting started</option><option value="switching">Looking to switch management</option></select></label>
      </div>
      <label>Tell us about your property (optional)<textarea name="message" maxLength={2000} rows={4}/></label>
      <div className={styles.trap} aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
      <p className={styles.note}>By submitting, you agree that Pacific Stay Properties may contact you about this inquiry. Your contact details are not used for advertising analytics.</p>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <button type="submit" disabled={busy} className="button button-light">{busy ? "Sending inquiry…" : "Request a consultation"}</button>
    </form>}
  </div></div></section>;
}
