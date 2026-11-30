"use client";
import { useEffect, useState } from "react";
import Script from "next/script";

const ID=process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || "";
const valid=/^G-[A-Z0-9]+$/.test(ID);
const key="psp-analytics-consent";
type Gtag=(...args: unknown[])=>void;
const w=()=>window as Window & {gtag?:Gtag;dataLayer?:unknown[][]};
export function trackMarketingEvent(name:"generate_lead"|"click_to_call"|"click_to_email") {
  if(typeof window==="undefined" || !valid || localStorage.getItem(key)!=="granted") return;
  w().gtag?.("event",name,{page_location:window.location.origin+window.location.pathname});
}
export default function MarketingAnalytics() {
  const [consent,setConsent]=useState("");
  useEffect(()=>{if(valid)setConsent(localStorage.getItem(key)||"");},[]);
  useEffect(()=>{
    if(!valid || consent!=="granted")return;
    function click(e:MouseEvent){
      const target=e.target instanceof Element?e.target.closest("a"):null;
      const href=target?.getAttribute("href")||"";
      if(href.startsWith("tel:"))trackMarketingEvent("click_to_call");
      if(href.startsWith("mailto:"))trackMarketingEvent("click_to_email");
    }
    document.addEventListener("click",click);
    return ()=>document.removeEventListener("click",click);
  },[consent]);
  if(!valid)return null;
  function choose(value:string) {localStorage.setItem(key,value);setConsent(value);if(value==="denied")w().gtag?.("consent","update",{analytics_storage:"denied",ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"});}
  return <>
    {consent==="granted" && <Script id="psp-ga4" src={"https://www.googletagmanager.com/gtag/js?id="+ID} strategy="afterInteractive" onReady={()=>{
      if(w().gtag){w().gtag?.("consent","update",{analytics_storage:"granted"});return;}
      w().dataLayer=w().dataLayer||[];
      w().gtag=function(){w().dataLayer?.push(arguments as unknown as unknown[]);};
      w().gtag?.("consent","default",{analytics_storage:"granted",ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied"});
      w().gtag?.("js",new Date());
      const params=new URLSearchParams(window.location.search);
      const safe=(k:string)=>{const v=params.get(k)||"";return /^[a-zA-Z0-9_-]{1,100}$/.test(v)?v:undefined;};
      w().gtag?.("config",ID,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:window.location.origin+window.location.pathname});
      w().gtag?.("event","page_view",{page_location:window.location.origin+window.location.pathname,page_referrer:document.referrer?new URL(document.referrer).origin:"",campaign_source:safe("utm_source"),campaign_medium:safe("utm_medium"),campaign_name:safe("utm_campaign"),campaign_content:safe("utm_content")});
    }}/>}
    {!consent ? <aside aria-label="Analytics privacy choices" style={{position:"fixed",bottom:16,left:16,right:16,zIndex:200,maxWidth:420,padding:18,borderRadius:14,background:"#fff",color:"#173632",boxShadow:"0 4px 24px #0003"}}><p>Allow optional website analytics to help us improve Pacific Stay? You can decline and still use the site.</p><div style={{display:"flex",gap:12,marginTop:12}}><button onClick={()=>choose("granted")}>Allow analytics</button><button onClick={()=>choose("denied")}>Decline</button></div></aside> : <button type="button" onClick={()=>choose(consent==="granted"?"denied":"granted")} style={{position:"fixed",bottom:8,left:8,zIndex:100,fontSize:11,padding:6,background:"#fff",color:"#173632",borderRadius:6}}>{consent==="granted"?"Disable analytics":"Enable analytics"}</button>}
  </>;
}
