"use client";
import {useEffect,useState} from 'react';
export function AnalyticsConsent(){
 const [open,setOpen]=useState(false);
 useEffect(()=>{
  setOpen(!document.cookie.split('; ').some(c=>c.startsWith('ky_analytics_consent=')));
  const openSettings=()=>setOpen(true);
  window.addEventListener('ky:open-analytics-consent',openSettings);
  return()=>window.removeEventListener('ky:open-analytics-consent',openSettings);
 },[]);
 function choose(value:'accepted'|'declined'){
  document.cookie=`ky_analytics_consent=${value}; Path=/; Max-Age=15552000; SameSite=Lax${location.protocol==='https:'?'; Secure':''}`;
  if(value==='declined')document.cookie=`ky_attribution=; Path=/; Max-Age=0; SameSite=Lax${location.protocol==='https:'?'; Secure':''}`;
  setOpen(false);window.dispatchEvent(new Event('ky:analytics-consent'));
 }
 if(!open)return null;
 const button="min-h-10 rounded-lg border border-line-strong bg-surface px-3 text-sm font-semibold text-ink shadow-xs transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:min-h-11 sm:px-4";
 return <aside aria-label="Çerez tercihleri" className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-surface px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 text-ink shadow-float sm:inset-x-auto sm:bottom-5 sm:left-5 sm:w-[380px] sm:max-w-[calc(100vw-2.5rem)] sm:rounded-xl sm:border sm:p-5"><h2 className="hidden text-base font-semibold sm:block">Çerez tercihleri</h2><p className="text-[13px] leading-5 text-ink-2 sm:mt-2 sm:text-sm sm:leading-6"><span className="sm:hidden">Ölçüm çerezleri için iznini soruyoruz. </span><span className="hidden sm:inline">Zorunlu çerezler her zaman etkindir. Google Analytics ölçümü yalnızca izin verdiğinde başlar; tercihini çerez ayarlarından değiştirebilirsin. Ayrıntılar </span><a href="/cerez-politikasi" className="font-medium text-primary underline underline-offset-4">çerez politikası<span className="hidden sm:inline">nda</span></a>.</p><div className="mt-2 grid grid-cols-2 gap-2 sm:mt-4 sm:gap-3"><button type="button" onClick={()=>choose('declined')} className={button}>Reddet</button><button type="button" onClick={()=>choose('accepted')} className={button}>Kabul et</button></div></aside>;
}
