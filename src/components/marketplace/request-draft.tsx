"use client";

import { useEffect } from "react";

// Guest-first request form: an anonymous visitor fills the form, the draft waits in localStorage while they
// register, and the form fills itself back in once they return signed in. Photos are not kept.
const key = "kacayapayim:request-draft";
const maxAge = 24 * 3600 * 1000;
const fields = ["category", "title", "body", "city", "district", "date", "amount", "address"];

export function saveRequestDraft(form: HTMLFormElement, usta: string | undefined) {
  const data = new FormData(form);
  const values = Object.fromEntries(fields.map((name) => [name, String(data.get(name) ?? "")]));
  try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), usta: usta ?? "", values })); } catch { /* storage blocked: the user retypes */ }
}

// Renders nothing; on mount it copies a saved draft into the surrounding form, then deletes it.
export function RestoreRequestDraft({ usta }: { usta?: string }) {
  useEffect(() => {
    let draft: { at?: number; usta?: string; values?: Record<string, string> } | null = null;
    try { draft = JSON.parse(localStorage.getItem(key) ?? "null"); localStorage.removeItem(key); } catch { return; }
    if (!draft?.values || typeof draft.at !== "number" || Date.now() - draft.at > maxAge || (draft.usta ?? "") !== (usta ?? "")) return;
    const form = document.getElementById("request-form-fields")?.closest("form");
    if (!form) return;
    for (const name of fields) {
      const value = draft.values[name];
      const element = form.elements.namedItem(name);
      if (!value || !(element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement) || (element as HTMLInputElement).readOnly) continue;
      const proto = element instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : element instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(proto, "value")?.set?.call(element, value);
      element.dispatchEvent(new Event(element instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
    }
  }, [usta]);
  return <span id="request-form-fields" hidden />;
}
