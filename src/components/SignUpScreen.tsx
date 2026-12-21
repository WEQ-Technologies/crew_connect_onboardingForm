"use client";
import Image from "next/image";
import { useId, useRef, useState } from "react";
import { EMAIL_RE, passwordOk } from "@/lib/schema";

type Props = { email: string; password: string; confirm: string; serverEmailError?: string; onEmail: (v: string) => void; onPassword: (v: string) => void; onConfirm: (v: string) => void; onContinue: () => void };

const Eye = ({ off }: { off: boolean }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    {off ? (<><path d="M3 3l18 18" /><path d="M10.6 5.1A10.8 10.8 0 0 1 12 5c5.5 0 9 5.5 9 7a8.7 8.7 0 0 1-2.3 3.2M6.5 6.6C4.3 8 3 10.3 3 12c0 1.500 3.500 7 9 7 1.600 0 3-.4 4.200-1.100" /><path d="M9.900 9.900a3 3 0 0 0 4.200 4.200" /></>) : (<><path d="M3 12c0-1.500 3.500-7 9-7s9 5.500 9 7-3.500 7-9 7-9-5.500-9-7Z" /><circle cx="12" cy="12" r="3" /></>)}
  </svg>
);
const Tick = ({ ok }: { ok: boolean }) => (
  <span className={`grid size-[18px] shrink-0 place-items-center rounded-full border ${ok ? "border-ok bg-ok text-white" : "border-line bg-white text-transparent"}`} aria-hidden>
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 5 5 9-10" /></svg>
  </span>
);

function strength(p: string) {
  if (!p) return 0;
  let s = 0;
  if (p.length >= 8) s++;
  if (p.length >= 12) s++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++;
  if (/\d/.test(p) && /[^A-Za-z0-9]/.test(p)) s++;
  return Math.min(s, 4);
}
const LEVEL = ["Too weak", "Weak", "Fair", "Good", "Strong"];
const LEVEL_COLOR = ["#d0d5dd", "#d92d20", "#f79009", "#5a9a3f", "#367a22"];

export function SignUpScreen(p: Props) {
  const uid = useId();
  const [touched, setTouched] = useState({ email: false, password: false, confirm: false });
  const [show, setShow] = useState({ password: false, confirm: false });
  const refs = { email: useRef<HTMLInputElement>(null), password: useRef<HTMLInputElement>(null), confirm: useRef<HTMLInputElement>(null) };

  const shown = (k: keyof typeof touched) => touched[k];
  const email = p.email.trim();
  const emailErr = !email ? "Enter your email address." : !EMAIL_RE.test(email) ? "Enter a valid email, e.g. name@studio.com." : p.serverEmailError;
  const rules = [
    { ok: p.password.length >= 8 && p.password.length <= 128, label: "8 to 128 characters" },
    { ok: /[A-Za-z]/.test(p.password), label: "At least one letter" },
    { ok: /\d/.test(p.password), label: "At least one number" },
  ];
  const pwErr = !p.password ? "Create a password." : !passwordOk(p.password) ? "Your password doesn't meet all the requirements." : undefined;
  const confirmErr = !p.confirm ? "Re-enter your password." : p.confirm !== p.password ? "Passwords do not match." : undefined;
  const score = strength(p.password);
  const confirmLive = shown("confirm") || (p.confirm.length > 0 && p.confirm.length >= p.password.length);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ email: true, password: true, confirm: true });
    const first = emailErr ? "email" : pwErr ? "password" : confirmErr ? "confirm" : null;
    if (first) refs[first].current?.focus(); else p.onContinue();
  };
  const toggle = (k: "password" | "confirm") => (
    <button type="button" className="absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-ink3 outline-offset-0 hover:bg-p50 hover:text-p700 focus-visible:outline-2 focus-visible:outline-p600"
      onClick={() => setShow((s) => ({ ...s, [k]: !s[k] }))} aria-label={show[k] ? "Hide password" : "Show password"} aria-pressed={show[k]}><Eye off={show[k]} /></button>
  );
  const cls = (bad: boolean, good: boolean) => `inp !h-12 ${bad ? "!border-err" : good ? "!border-ok" : ""}`;

  return (
    <main className="mx-auto grid min-h-dvh w-full max-w-[1080px] items-center gap-8 px-4 py-6 lg:grid-cols-[1fr_460px] lg:gap-14 lg:py-10">
      <section className="hidden lg:block" aria-label="About CrewConnect">
        <div className="flex items-center gap-3">
          <Image src="/assets/logos/crewconnect-logo-mark.webp" alt="" width={329} height={430} className="h-14 w-auto" priority />
          <span className="text-[28px] font-extrabold tracking-[-.03em]"><span className="text-ink">Crew</span><span className="text-p600">Connect</span></span>
        </div>
        <h2 className="mt-10 max-w-[14ch] text-[48px] font-extrabold leading-[1.05] tracking-[-.035em] text-ink">Your next crew opportunity starts here.</h2>
        <p className="mt-4 max-w-[46ch] text-[17px] leading-relaxed text-ink2">CrewConnect brings together film, media and entertainment professionals, the people hiring them, and the vendors who equip every shoot.</p>
        <ul className="mt-8 space-y-3">
          {["DOPs, editors, crew & technicians", "Post jobs and manage applicants", "Equipment and products to buy or rent"].map((t) => (
            <li key={t} className="flex items-center gap-3 text-[16px] font-medium text-ink"><span className="grid size-7 place-items-center rounded-full bg-p100 text-p700"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m5 12 5 5 9-10" /></svg></span>{t}</li>))}
        </ul>
      </section>

      <div>
        <div className="mb-5 flex items-center justify-center gap-2.5 lg:hidden">
          <Image src="/assets/logos/crewconnect-logo-mark.webp" alt="" width={329} height={430} className="h-11 w-auto" priority />
          <span className="text-[24px] font-extrabold tracking-[-.03em]"><span className="text-ink">Crew</span><span className="text-p600">Connect</span></span>
        </div>
        <form onSubmit={submit} noValidate aria-labelledby="step-title" className="card overflow-hidden !p-0">
          <div className="h-1.5 bg-gradient-to-r from-p600 via-[#9b6cf2] to-ok" aria-hidden />
          <div className="space-y-5 p-6 sm:p-8">
            <header>
              <p className="text-[12px] font-bold uppercase tracking-[.08em] text-p700">Step 1 · Sign up</p>
              <h1 id="step-title" className="mt-1.5 text-[28px] font-extrabold tracking-[-.03em]">Create your account</h1>
              <p className="mt-1.5 text-[15px] leading-relaxed text-ink2">For crew members. Set up your login, then complete your professional profile.</p>
            </header>

            <div className="space-y-1.5">
              <label htmlFor={`${uid}-e`} className="block text-[14px] font-semibold">Email address <span className="text-err" aria-hidden>*</span></label>
              <input ref={refs.email} id={`${uid}-e`} type="email" inputMode="email" autoComplete="email" autoFocus placeholder="name@studio.com" maxLength={120} value={p.email}
                className={cls(shown("email") && !!emailErr, shown("email") && !emailErr)} aria-invalid={shown("email") && !!emailErr} aria-describedby={`${uid}-ee`}
                onChange={(e) => p.onEmail(e.target.value)} onBlur={() => setTouched((t) => ({ ...t, email: true }))} />
              <p id={`${uid}-ee`} role={shown("email") && emailErr ? "alert" : undefined} className="min-h-[18px] text-[13px] font-semibold text-err">{shown("email") ? emailErr : ""}</p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor={`${uid}-p`} className="block text-[14px] font-semibold">Password <span className="text-err" aria-hidden>*</span></label>
              <div className="relative">
                <input ref={refs.password} id={`${uid}-p`} type={show.password ? "text" : "password"} autoComplete="new-password" maxLength={128} placeholder="Create a password" value={p.password}
                  className={`${cls(shown("password") && !!pwErr, shown("password") && !pwErr)} pr-12`} aria-invalid={shown("password") && !!pwErr} aria-describedby={`${uid}-pr`}
                  onChange={(e) => p.onPassword(e.target.value)} onBlur={() => setTouched((t) => ({ ...t, password: true }))} />
                {toggle("password")}
              </div>
              <div className="flex items-center gap-3 pt-1" aria-hidden={!p.password}>
                <div className="flex flex-1 gap-1.5">{[1, 2, 3, 4].map((i) => <span key={i} className="h-1.5 flex-1 rounded-full transition-colors" style={{ background: i <= score ? LEVEL_COLOR[score] : "#e4e7ec" }} />)}</div>
                <span className="w-16 text-right text-[12px] font-bold" style={{ color: LEVEL_COLOR[score] }} role="status">{p.password ? LEVEL[score] : ""}</span>
              </div>
              <ul id={`${uid}-pr`} className="grid gap-1.5 pt-1 sm:grid-cols-2" aria-label="Password requirements">
                {rules.map((r) => (<li key={r.label} className={`flex items-center gap-2 text-[13px] ${r.ok ? "text-ok" : shown("password") && !p.password ? "text-err" : "text-ink3"}`}><Tick ok={r.ok} />{r.label}<span className="sr-only">{r.ok ? " (met)" : " (not met)"}</span></li>))}
              </ul>
            </div>

            <div className="space-y-1.5">
              <label htmlFor={`${uid}-c`} className="block text-[14px] font-semibold">Confirm password <span className="text-err" aria-hidden>*</span></label>
              <div className="relative">
                <input ref={refs.confirm} id={`${uid}-c`} type={show.confirm ? "text" : "password"} autoComplete="new-password" maxLength={128} placeholder="Re-enter your password" value={p.confirm}
                  className={`${cls(confirmLive && !!confirmErr, !confirmErr)} pr-12`} aria-invalid={shown("confirm") && !!confirmErr} aria-describedby={`${uid}-ce`}
                  onChange={(e) => p.onConfirm(e.target.value)} onBlur={() => setTouched((t) => ({ ...t, confirm: true }))} />
                {toggle("confirm")}
              </div>
              <p id={`${uid}-ce`} className={`min-h-[18px] text-[13px] font-semibold ${!confirmErr ? "text-ok" : "text-err"}`} role={confirmLive && confirmErr ? "alert" : undefined}>
                {!confirmErr ? "Passwords match." : confirmLive ? confirmErr : ""}</p>
            </div>

            <button type="submit" className="btn btn-p h-12 w-full text-[16px]">Create account</button>
            <p className="flex items-center justify-center gap-2 text-center text-[13px] leading-relaxed text-ink3">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><rect x="4" y="11" width="16" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
              Your password is stored as a secure hash, never as plain text.</p>
          </div>
        </form>
      </div>
    </main>
  );
}
