import Image from "next/image";
import { STEPS } from "./steps";

/** Brand header + step tracker. Left column on desktop, compact bar with progress on mobile. */
export function BrandPanel({ step, onJump }: { step: number; onJump: (i: number) => void }) {
  const pct = Math.round(((step + 1) / STEPS.length) * 100);
  return (
    <aside className="lg:sticky lg:top-10 lg:self-start" aria-label="CrewConnect onboarding">
      <div className="flex items-center gap-3.5">
        <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-white shadow-[0_10px_24px_-12px_rgba(62,26,134,.55)] ring-1 ring-white lg:size-16"><Image src="/assets/logos/crewconnect-logo-mark.webp" alt="CrewConnect" width={329} height={430} className="h-9 w-auto lg:h-11" priority /></span>
        <div className="min-w-0"><p className="text-[20px] font-extrabold leading-tight tracking-[-.03em] lg:text-[24px]">Crew<span className="text-p600">Connect</span></p>
          <p className="text-[12px] font-medium leading-snug text-ink3 lg:text-[13px]">Crew & vendor network for Indian media & entertainment</p></div>
      </div>

      <p className="mt-5 text-[13px] font-semibold text-ink3 lg:hidden" aria-live="polite">Step {step + 1} of {STEPS.length} · {STEPS[step].label}</p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-p100 lg:hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Progress"><div className="h-full rounded-full bg-gradient-to-r from-p600 to-[#5fa834] transition-[width] duration-500" style={{ width: `${pct}%` }} /></div>

      <div className="mt-8 hidden lg:block">
        <h2 className="text-[26px] font-extrabold leading-[1.15] tracking-[-.03em]">Set up your professional profile</h2>
        <p className="mt-2 text-[14px] leading-relaxed text-ink2">A few quick steps so productions and vendors can find the right crew.</p>
        <ol className="mt-7 space-y-1" aria-label="Steps">
          {STEPS.map((s, i) => { const state = i < step ? "done" : i === step ? "now" : "todo"; return (
            <li key={s.key}><button type="button" onClick={() => onJump(i)} disabled={i >= step} aria-current={state === "now" ? "step" : undefined}
              className={`flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition ${state === "now" ? "bg-white shadow-sm ring-1 ring-p200" : state === "done" ? "hover:bg-white/60" : "opacity-70"}`}>
              <span className={`grid size-8 shrink-0 place-items-center rounded-full text-[13px] font-bold ${state === "done" ? "bg-ok text-white" : state === "now" ? "bg-p600 text-white" : "bg-p100 text-p700"}`}>
                {state === "done" ? <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m5 12 5 5 9-10" /></svg> : i + 1}</span>
              <span className="min-w-0"><span className="block text-[14px] font-semibold">{s.label}</span><span className="block text-[12px] text-ink3">{s.short}</span></span></button></li>); })}
        </ol>
      </div>
    </aside>
  );
}
