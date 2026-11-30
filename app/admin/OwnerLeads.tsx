"use client";
import { useCallback,useEffect,useState } from "react";
import { SUPABASE_URL,supabaseHeaders } from "../../lib/supabaseConfig";
import styles from "./admin.module.css";
const statuses=["new","contacted","consultation","converted","closed"] as const;
type Status=typeof statuses[number];
const label:Record<Status,string>={new:"New",contacted:"Contacted",consultation:"Consultation scheduled",converted:"Converted",closed:"Closed"};
type Lead={id:string;created_at:string;full_name:string;email:string;phone:string;property_location:string;property_type:string;rental_status:string;message:string;status:Status;utm_source:string;utm_medium:string;utm_campaign:string;utm_content:string;owner_email_sent:boolean;confirmation_email_sent:boolean};
const fields="id,created_at,full_name,email,phone,property_location,property_type,rental_status,message,status,utm_source,utm_medium,utm_campaign,utm_content,owner_email_sent,confirmation_email_sent";
export default function OwnerLeads({token}:{token:string}){
  const [leads,setLeads]=useState<Lead[]>([]),[error,setError]=useState(""),[busy,setBusy]=useState(false);
  const load=useCallback(async()=>{
    setBusy(true);setError("");
    try{const r=await fetch(SUPABASE_URL+"/rest/v1/owner_leads?select="+fields+"&order=created_at.desc&limit=200",{headers:supabaseHeaders(token),cache:"no-store"});if(!r.ok)throw Error();setLeads(await r.json());}catch{setError("Unable to load property owner inquiries.");}finally{setBusy(false);}
  },[token]);
  useEffect(()=>{void load();},[load]);
  async function change(id:string,status:Status){
    setBusy(true);setError("");
    try{const r=await fetch(SUPABASE_URL+"/rest/v1/owner_leads?id=eq."+encodeURIComponent(id)+"&select=id,status",{method:"PATCH",headers:{...supabaseHeaders(token),"Content-Type":"application/json",Prefer:"return=representation"},body:JSON.stringify({status})});if(!r.ok)throw Error();const rows=await r.json();if(!rows.length)throw Error();setLeads(current=>current.map(l=>l.id===id?{...l,status}:l));}catch{setError("Unable to save lead status.");}finally{setBusy(false);}
  }
  return <section className={styles.panel} id="leads"><div className={styles.panelTitle}><div><p>Property management</p><h2>Owner leads</h2></div><button type="button" className={styles.secondaryButton} onClick={load} disabled={busy}>Refresh</button></div>
    <p>{leads.filter(l=>l.status==="new").length} new · {leads.filter(l=>l.status==="consultation").length} consultations · {leads.filter(l=>l.status==="converted").length} converted (latest 200)</p>
    {error&&<p role="alert" className={styles.error}>{error}</p>}
    {busy&&leads.length===0?<p>Loading inquiries…</p>:leads.length===0?<div className={styles.empty}>No owner inquiries yet.</div>:<div className={styles.requestList}>{leads.map(l=><article className={styles.requestCard} key={l.id}>
      <div className={styles.requestTop}><div><small>{new Date(l.created_at).toLocaleString()}</small><h3>{l.full_name}</h3></div><strong>{label[l.status]}</strong></div>
      <p>{l.property_location} · {l.property_type} · {l.rental_status}</p>
      <div className={styles.contact}><a href={"mailto:"+l.email}>{l.email}</a><a href={"tel:"+l.phone}>{l.phone}</a></div>
      {l.message&&<p className={styles.message}>{l.message}</p>}
      <p><small>Source: {[l.utm_source,l.utm_medium,l.utm_campaign,l.utm_content].filter(Boolean).join(" / ")||"Direct / unknown"}</small></p>
      <p><small>Owner notification: {l.owner_email_sent?"accepted by email provider":"not confirmed"} · Customer confirmation: {l.confirmation_email_sent?"accepted by email provider":"not confirmed"}</small></p>
      <label>Status<select value={l.status} disabled={busy} onChange={e=>void change(l.id,e.target.value as Status)}>{statuses.map(s=><option key={s} value={s}>{label[s]}</option>)}</select></label>
    </article>)}</div>}
  </section>;
}
