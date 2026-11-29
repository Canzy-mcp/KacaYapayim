"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { Button, Input } from "@/components/ui";
import { emailError, passwordError, type FieldErrors } from "@/lib/validation";
import { forgotPasswordAction, loginAction, registerAction, resetPasswordAction } from "@/app/actions/auth";
import { createClient } from "@/lib/supabase/browser";
import { providerSetupPath } from "@/lib/account/home";
import { Turnstile } from "./turnstile";

type Result = { ok: boolean; error?: string; fieldErrors?: FieldErrors; next?: string; message?: string };
type Action = (form: FormData) => Promise<Result>;

function useSubmit(action: Action) {
  const router = useRouter();
  const locked = useRef(false);
  const [pending, setPending] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState("");
  const [success, setSuccess] = useState(false);
  const [attempts, setAttempts] = useState(0);
  async function submit(event: FormEvent<HTMLFormElement>, validate: (data: FormData) => FieldErrors) {
    event.preventDefault();
    if (locked.current) return;
    const form = new FormData(event.currentTarget);
    const errors = validate(form);
    setFieldErrors(errors);
    setMessage("");
    if (Object.keys(errors).length) return;
    locked.current = true;
    setPending(true);
    try {
      const result = await action(form);
      setFieldErrors(result.fieldErrors || {});
      setSuccess(result.ok);
      setMessage(result.error || result.message || "");
      if (result.ok && result.next) { router.replace(result.next); router.refresh(); }
    } catch {
      setMessage("Bir sorun oluştu. Tekrar dene.");
    } finally { locked.current = false; setPending(false); setAttempts(count => count + 1); }
  }
  return { submit, pending, fieldErrors, message, success, attempts };
}

function Field({ id, label, error, ...props }: React.ComponentProps<typeof Input> & { error?: string }) {
  return <div><Input id={id} label={label} aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} {...props} />{error && <p id={`${id}-error`} className="mt-1.5 text-[13px] text-danger">{error}</p>}</div>;
}

function Feedback({ message, success }: { message: string; success: boolean }) {
  return message ? <p role="status" className={`rounded-lg px-4 py-3 text-[14px] leading-5 ${success ? "bg-success-soft text-success-ink" : "bg-danger-soft text-danger-ink"}`}>{message}</p> : null;
}

function SubmitButton({ pending, label, busy }: { pending: boolean; label: string; busy: string }) {
  return <Button type="submit" disabled={pending} className="min-h-12 w-full">{pending ? busy : label}</Button>;
}

function AuthForm({ onSubmit, children, message, success, pending, label, busy, attempts, captcha = true }: { onSubmit: (event: FormEvent<HTMLFormElement>) => void; children: ReactNode; message: string; success: boolean; pending: boolean; label: string; busy: string; attempts: number; captcha?: boolean }) {
  return <form onSubmit={onSubmit} noValidate className="space-y-5">{children}{captcha && <Turnstile resetKey={attempts} />}<Feedback message={message} success={success} /><SubmitButton pending={pending} label={label} busy={busy} /></form>;
}

// Hidden until the Google provider is enabled in the Supabase dashboard.
function GoogleButton({ next, account }: { next?: string; account?: "customer" | "provider" }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  if (process.env.NEXT_PUBLIC_GOOGLE_AUTH_ENABLED !== "true") return null;
  async function start() {
    setPending(true);
    setError("");
    const params = new URLSearchParams();
    if (next) params.set("next", next);
    if (account) params.set("account", account);
    const query = params.toString();
    const { error: failure } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback${query ? `?${query}` : ""}` },
    });
    if (failure) { setError("Google ile giriş başlatılamadı. Tekrar dene."); setPending(false); }
  }
  return <div className="mt-5 space-y-3">
    <p className="text-center text-[13px] text-muted">veya</p>
    <Button type="button" variant="secondary" disabled={pending} onClick={start} className="min-h-12 w-full">{pending ? "Google'a yönlendiriliyor..." : "Google ile devam et"}</Button>
    <Feedback message={error} success={false} />
  </div>;
}

export function LoginForm({ notice, next }: { notice?: string; next?: string }) {
  const state = useSubmit(loginAction);
  return <><AuthForm onSubmit={(event) => state.submit(event, (data) => {
    const errors: FieldErrors = {};
    if (emailError(String(data.get("email") || ""))) errors.email = emailError(String(data.get("email") || ""));
    if (!data.get("password")) errors.password = "Şifreni gir.";
    return errors;
  })} {...state} label="Giriş Yap" busy="Giriş yapılıyor...">{next && <input type="hidden" name="next" value={next} />}{notice && <p role="status" className="rounded-lg bg-primary-soft px-4 py-3 text-[13px] text-primary-hover">{notice}</p>}<Field id="email" name="email" label="E-posta" type="email" autoComplete="email" inputMode="email" error={state.fieldErrors.email} /><Field id="password" name="password" label="Şifre" type="password" autoComplete="current-password" error={state.fieldErrors.password} /><div className="flex items-center justify-between gap-3 text-[13px]"><label className="flex min-h-11 items-center gap-2 text-ink-2"><input type="checkbox" name="remember" defaultChecked className="size-4 accent-primary" />Beni hatırla</label><Link href="/forgot-password" className="font-medium text-primary hover:underline">Şifremi unuttum</Link></div></AuthForm><GoogleButton next={next} /></>;
}

export function RegisterForm({ account, next }: { account: "customer" | "provider"; next?: string }) {
  const state = useSubmit(registerAction);
  const [chosen, setChosen] = useState(account);
  return <><AuthForm onSubmit={(event) => state.submit(event, (data) => {
    const errors: FieldErrors = {};
    if (!String(data.get("firstName") || "").trim()) errors.firstName = "Adını gir.";
    if (!String(data.get("lastName") || "").trim()) errors.lastName = "Soyadını gir.";
    if (emailError(String(data.get("email") || ""))) errors.email = emailError(String(data.get("email") || ""));
    if (passwordError(String(data.get("password") || ""))) errors.password = passwordError(String(data.get("password") || ""));
    if (data.get("password") !== data.get("confirm")) errors.confirm = "Şifreler eşleşmiyor.";
    return errors;
  })} {...state} label="Ücretsiz Hesap Oluştur" busy="Hesap oluşturuluyor...">{next && <input type="hidden" name="next" value={next} />}<fieldset className="grid grid-cols-2 gap-2"><legend className="mb-2 text-sm font-semibold">KaçaYapayım’ı nasıl kullanacaksın?</legend><label className="flex min-h-11 items-center gap-2 rounded-xl border border-line px-3 text-sm"><input type="radio" name="account" value="customer" defaultChecked={account === "customer"} onChange={() => setChosen("customer")} />Usta arıyorum</label><label className="flex min-h-11 items-center gap-2 rounded-xl border border-line px-3 text-sm"><input type="radio" name="account" value="provider" defaultChecked={account === "provider"} onChange={() => setChosen("provider")} />Ustayım</label></fieldset><div className="grid grid-cols-2 gap-3"><Field id="firstName" name="firstName" label="Ad" autoComplete="given-name" error={state.fieldErrors.firstName} /><Field id="lastName" name="lastName" label="Soyad" autoComplete="family-name" error={state.fieldErrors.lastName} /></div><Field id="email" name="email" label="E-posta" type="email" autoComplete="email" inputMode="email" error={state.fieldErrors.email} /><Field id="password" name="password" label="Şifre" type="password" autoComplete="new-password" error={state.fieldErrors.password} /><Field id="confirm" name="confirm" label="Şifre tekrar" type="password" autoComplete="new-password" error={state.fieldErrors.confirm} /><p className="text-[12px] text-muted">Şifren en az 8 karakter olmalı.</p></AuthForm><GoogleButton next={next ?? (chosen === "provider" ? providerSetupPath : "/talepler")} account={chosen} /></>;
}

export function ForgotPasswordForm({ notice }: { notice?: string }) {
  const state = useSubmit(forgotPasswordAction);
  return <AuthForm onSubmit={(event) => state.submit(event, (data) => {
    const error = emailError(String(data.get("email") || ""));
    const errors: FieldErrors = {};
    if (error) errors.email = error;
    return errors;
  })} {...state} label="Sıfırlama Bağlantısı Gönder" busy="Gönderiliyor..."><Field id="email" name="email" label="E-posta" type="email" autoComplete="email" inputMode="email" error={state.fieldErrors.email} />{notice && <p className="text-[13px] text-danger-ink">{notice}</p>}</AuthForm>;
}

export function ResetPasswordForm() {
  const state = useSubmit(resetPasswordAction);
  return <AuthForm onSubmit={(event) => state.submit(event, (data) => {
    const errors: FieldErrors = {};
    if (passwordError(String(data.get("password") || ""))) errors.password = passwordError(String(data.get("password") || ""));
    if (data.get("password") !== data.get("confirm")) errors.confirm = "Şifreler eşleşmiyor.";
    return errors;
  })} {...state} captcha={false} label="Şifreyi Güncelle" busy="Güncelleniyor..."><Field id="password" name="password" label="Yeni şifre" type="password" autoComplete="new-password" error={state.fieldErrors.password} /><Field id="confirm" name="confirm" label="Yeni şifre tekrar" type="password" autoComplete="new-password" error={state.fieldErrors.confirm} /></AuthForm>;
}
