"use client";

import { useEffect, useRef } from "react";

const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
type TurnstileApi = { render: (element: HTMLElement, options: object) => string; reset: (id: string) => void; remove: (id: string) => void };
declare global { interface Window { turnstile?: TurnstileApi } }

let loading: Promise<void> | null = null;
function loadScript() {
  // A script added by already-trusted code is allowed under CSP 'strict-dynamic'.
  return loading ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => { loading = null; reject(new Error("Turnstile yüklenemedi")); };
    document.head.appendChild(script);
  });
}

// Adds the hidden cf-turnstile-response field to the surrounding form. resetKey changes after each submit.
export function Turnstile({ resetKey }: { resetKey: number }) {
  const element = useRef<HTMLDivElement>(null);
  const widget = useRef<string | null>(null);
  useEffect(() => {
    if (!siteKey) return;
    let active = true;
    loadScript().then(() => {
      if (active && element.current && window.turnstile)
        widget.current = window.turnstile.render(element.current, { sitekey: siteKey, language: "tr", "response-field-name": "cf-turnstile-response" });
    }).catch(() => {});
    return () => { active = false; if (widget.current) window.turnstile?.remove(widget.current); widget.current = null; };
  }, []);
  useEffect(() => { if (resetKey && widget.current) window.turnstile?.reset(widget.current); }, [resetKey]);
  return siteKey ? <div ref={element} className="min-h-[65px]" /> : null;
}
