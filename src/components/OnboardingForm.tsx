"use client";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { taxonomy as T } from "@/lib/taxonomy";
import { EMAIL_RE, PASSWORD_RULE, passwordOk, validateInput, type FieldErrors } from "@/lib/schema";
import { Combobox } from "./Combobox";
import { BrandPanel } from "./BrandPanel";
import { SignUpScreen } from "./SignUpScreen";
import { STEPS } from "./steps";
import { ENGAGEMENT } from "@/lib/options";

type Draft = {
  clientId: string; step: number;
  verticals: string[]; departments: string[]; titles: string[]; customTitles: string[];
  seniority: string; years: string; skills: string[]; customSkills: string[]; equipment: string[]; customEquipment: string[]; languages: string[];
  altDepartment: string; altTitle: string; city: string; state: string; nativeCity: string; otherCities: string; willingToTravel: boolean; travelRadius: string;
  engagement: string[]; openToWork: boolean; bio: string; portfolioUrl: string; imdbUrl: string; vimeoUrl: string; soundcloudUrl: string;
};
type Contact = { fullName: string; email: string; phone: string };
const newDraft = (): Draft => ({ clientId: crypto.randomUUID(), step: 0, verticals: [], departments: [], titles: [], customTitles: [], seniority: "", years: "", skills: [], customSkills: [], equipment: [], customEquipment: [], languages: [], altDepartment: "", altTitle: "", city: "", state: "", nativeCity: "", otherCities: "", willingToTravel: true, travelRadius: "", engagement: [], openToWork: true, bio: "", portfolioUrl: "", imdbUrl: "", vimeoUrl: "", soundcloudUrl: "" });
const KEY = "cc-onboarding-draft-v3";

/** Review row index -> step to edit it on (same order as the rows built in `review`). */
const EDIT_STEP = [0, 0, 1, 2, 2, 2, 3, 4, 5, 6, 7, 8, 9, 9, 10, 10];
const vName = new Map(T.verticals.map((v) => [v.id, v.name]));
const dName = new Map(T.departments.map((d) => [d.id, d.name]));
const titleDept = new Map(T.titles.map((t) => [t.id, t.department]));
const names = <X extends { id: string; name: string }>(list: X[], ids: string[]) => ids.map((i) => list.find((x) => x.id === i)?.name).filter(Boolean) as string[];

export function OnboardingForm() {
  const [d, setD] = useState<Draft | null>(null);
  const [contact, setContact] = useState<Contact>({ fullName: "", email: "", phone: "" });
  const [phonePublic, setPhonePublic] = useState(false);
  const [password, setPassword] = useState(""), [confirm, setConfirm] = useState("");
  const [consent, setConsent] = useState(false), [website, setWebsite] = useState("");
  const [tried, setTried] = useState(false), [busy, setBusy] = useState(false);
  const [serverErr, setServerErr] = useState(""), [serverFields, setServerFields] = useState<FieldErrors>({});
  const [done, setDone] = useState<{ id: string; copy: string } | null>(null);
  const head = useRef<HTMLDivElement>(null);

  useEffect(() => { // Contact details and consent are deliberately NOT kept in the browser draft.
    let s: Draft | null = null;
    try { const raw = localStorage.getItem(KEY); if (raw) s = { ...newDraft(), ...JSON.parse(raw) }; } catch { /* corrupt draft */ }
    setD(s ?? newDraft());
  }, []);
  useEffect(() => { if (d && !done) try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* storage blocked */ } }, [d, done]);

  const set = useCallback((p: Partial<Draft>) => setD((x) => (x ? { ...x, ...p } : x)), []);
  const go = (step: number) => { setTried(false); setServerErr(""); set({ step }); head.current?.scrollIntoView({ block: "start", behavior: "smooth" }); };

  const deptOpts = useMemo(() => (d ? T.departments.filter((x) => d.verticals.includes(x.vertical)).map((x) => ({ id: x.id, name: x.name, group: vName.get(x.vertical) })) : []), [d]);
  const titleOpts = useMemo(() => (d ? T.titles.filter((x) => d.departments.includes(x.department)).map((x) => ({ id: x.id, name: x.name, group: dName.get(x.department) })) : []), [d]);
  const verticalOpts = useMemo(() => T.verticals.map((v) => ({ id: v.id, name: v.name })), []);
  const seniorityOpts = useMemo(() => T.seniority.map((s) => ({ id: s.id, name: s.name, hint: s.hint })), []);
  const skillOpts = useMemo(() => T.skills.map((x) => ({ id: x.id, name: x.name, group: x.category })), []);
  const eqOpts = useMemo(() => T.equipment.map((x) => ({ id: x.id, name: x.name, group: x.group, hint: x.category !== x.group ? x.category : undefined })), []);
  const altDeptOpts = useMemo(() => (d ? T.departments.filter((x) => d.verticals.includes(x.vertical)).map((x) => ({ id: x.id, name: x.name, group: vName.get(x.vertical) })) : []), [d]);
  const altTitleOpts = useMemo(() => (d && d.altDepartment ? T.titles.filter((x) => x.department === d.altDepartment).map((x) => ({ id: x.id, name: x.name })) : []), [d]);
  const engOpts = useMemo(() => ENGAGEMENT.map((e) => ({ id: e.id, name: e.name })), []);
  const langOpts = useMemo(() => T.languages.map((l) => ({ id: l.id, name: l.name, hint: l.native !== l.name ? l.native : undefined })), []);

  const input = useMemo(() => d && ({
    clientId: d.clientId, verticals: d.verticals, departments: d.departments, titles: d.titles, customTitles: d.customTitles,
    seniority: d.seniority, yearsOfExperience: d.years === "" ? null : Number(d.years), skills: d.skills, customSkills: d.customSkills,
    equipment: d.equipment, customEquipment: d.customEquipment, languages: d.languages,
    altDepartment: d.altDepartment, altTitle: d.altTitle, city: d.city, state: d.state, nativeCity: d.nativeCity,
    otherCities: d.otherCities.split(",").map((x) => x.trim()).filter(Boolean), willingToTravel: d.willingToTravel, travelRadiusKm: d.travelRadius === "" ? null : Number(d.travelRadius),
    engagement: d.engagement, openToWork: d.openToWork, bio: d.bio, portfolioUrl: d.portfolioUrl, imdbUrl: d.imdbUrl, vimeoUrl: d.vimeoUrl, soundcloudUrl: d.soundcloudUrl,
    contact, password, phonePublic, consent, website,
  }), [d, contact, password, phonePublic, consent, website]);
  const all = useMemo(() => { const v = validateInput(input); return v.ok ? {} : v.errors; }, [input]);
  const stepFields: Record<string, string[]> = { account: ["contact.email", "password"], vertical: ["verticals"], role: ["departments", "titles", "customTitles", "altTitle"], seniority: ["seniority", "yearsOfExperience"], location: ["city", "state", "nativeCity", "otherCities", "travelRadiusKm"], preferences: ["engagement"], links: ["bio", "portfolioUrl", "imdbUrl", "vimeoUrl", "soundcloudUrl"], skills: ["skills", "customSkills"], equipment: ["equipment", "customEquipment"], languages: ["languages"], about: ["contact.fullName", "contact.phone", "consent"] };
  const errs: FieldErrors = useMemo(() => { const e: FieldErrors = { ...serverFields }; if (d) for (const f of stepFields[STEPS[d.step].key] ?? []) if (all[f]) e[f] = all[f]; return e; }, [all, d, serverFields]); // eslint-disable-line react-hooks/exhaustive-deps
  const mismatch = confirm !== password;
  const err = (f: string) => (tried || serverFields[f] ? errs[f] : undefined);

  if (!d) return <div className="min-h-dvh" aria-busy="true" />;
  const step = STEPS[d.step], last = d.step === STEPS.length - 1;
  const stepHasError = (stepFields[step.key] ?? []).some((f) => all[f]) || (step.key === "account" && mismatch);

  const submit = async () => {
    if (Object.keys(all).length) { setTried(true); const bad = STEPS.findIndex((s) => (stepFields[s.key] ?? []).some((f) => all[f])); if (bad >= 0) go(bad); return; }
    setBusy(true); setServerErr(""); setServerFields({});
    try {
      const res = await fetch("/api/submissions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) });
      const body = await res.json().catch(() => ({}));
      if (res.ok) {
        try { localStorage.removeItem(KEY); } catch { /* ignore */ }
        setDone({ id: body.id, copy: JSON.stringify({ reference: body.id, submittedFrom: "CrewConnect onboarding", ...input, password: undefined, consent: undefined, website: undefined, clientId: undefined }, null, 2) });
        return;
      }
      if ((res.status === 422 || res.status === 409) && body.errors) { setServerFields(body.errors); setTried(true); setServerErr(body.message ?? "Please check your details."); const bad = STEPS.findIndex((s) => (stepFields[s.key] ?? []).some((f) => body.errors[f])); if (bad >= 0) go(bad); }
      else setServerErr(body.message ?? "Something went wrong. Please try again.");
    } catch { setServerErr("Could not reach the server. Check your connection and try again."); }
    finally { setBusy(false); }
  };
  const next = () => { if (stepHasError) return setTried(true); go(d.step + 1); };
  const optional = ["skills", "equipment", "languages", "preferences", "links"].includes(step.key);
  const filled = step.key === "skills" ? d.skills.length + d.customSkills.length : step.key === "equipment" ? d.equipment.length + d.customEquipment.length : step.key === "preferences" ? d.engagement.length : step.key === "links" ? [d.bio, d.portfolioUrl, d.imdbUrl, d.vimeoUrl, d.soundcloudUrl].filter(Boolean).length : d.languages.length;

  const links = [["Portfolio", d.portfolioUrl], ["IMDb", d.imdbUrl], ["Vimeo", d.vimeoUrl], ["SoundCloud", d.soundcloudUrl]].filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`);
  const review = [
    ["Sign-up email", [contact.email]], ["Password", ["•••••••• (stored as a secure hash)"]],
    ["Verticals", names(T.verticals, d.verticals)], ["Departments", names(T.departments, d.departments)],
    ["Work titles", [...names(T.titles, d.titles), ...d.customTitles.map((t) => `${t} (suggested)`)]],
    ["Alternate work title", d.altTitle ? [`${names(T.titles, [d.altTitle])[0]} (${names(T.departments, [d.altDepartment])[0]})`] : []],
    ["Seniority & experience", [names(T.seniority, [d.seniority])[0] ?? "", d.years !== "" ? `${d.years} yrs` : ""].filter(Boolean)],
    ["Location", [d.city && `Based in ${d.city}`, d.state, d.nativeCity && `Native: ${d.nativeCity}`, d.otherCities && `Also: ${d.otherCities}`, d.willingToTravel ? `Will travel${d.travelRadius ? ` up to ${d.travelRadius} km` : ""}` : "Local only"].filter(Boolean) as string[]],
    ["Skills", [...names(T.skills, d.skills), ...d.customSkills]], ["Equipment & software", [...names(T.equipment, d.equipment), ...d.customEquipment]],
    ["Languages", names(T.languages, d.languages)],
    ["Engagement preference", ENGAGEMENT.filter((e) => d.engagement.includes(e.id)).map((e) => e.name)],
    ["Portfolio & links", links], ["Introduction", d.bio ? [d.bio] : []],
    ["Name", [contact.fullName]], ["Phone", contact.phone ? [`${contact.phone} (${phonePublic ? "public" : "private"})`] : []],
  ] as [string, string[]][];

  if (done) return <Success id={done.id} copy={done.copy} onAgain={() => { setDone(null); setD(newDraft()); setContact({ fullName: "", email: "", phone: "" }); setPhonePublic(false); setPassword(""); setConfirm(""); setConsent(false); setTried(false); }} />;

  if (step.key === "account") return <SignUpScreen email={contact.email} password={password} confirm={confirm} serverEmailError={serverFields["contact.email"]}
    onEmail={(v) => { setContact({ ...contact, email: v }); if (serverFields["contact.email"]) setServerFields({}); }} onPassword={setPassword} onConfirm={setConfirm} onContinue={() => go(d.step + 1)} />;

  return (
    <div className="mx-auto grid w-full max-w-[1120px] gap-6 px-4 py-5 sm:py-8 lg:grid-cols-[340px_1fr] lg:gap-10 lg:py-12">
      <BrandPanel step={d.step} onJump={(i) => { if (i < d.step) go(i); }} />
      <div ref={head} className="min-w-0 scroll-mt-4">
        <section className="card p-5 sm:p-8" aria-labelledby="step-title">
          {step.key === "vertical" && (<Block badge="Required" title="Which vertical do you work in?" sub="Choose every part of the industry you work in. Your choice decides which departments you can pick next.">
            <Field label="Verticals" error={err("verticals")} required>{(id, ia) => (
              <Combobox multiple label="Verticals" options={verticalOpts} value={d.verticals} placeholder="Search verticals" describedBy={ia} invalid={!!err("verticals")}
                onChange={(verticals) => { const ds = T.departments.filter((x) => verticals.includes(x.vertical)).map((x) => x.id); const departments = d.departments.filter((x) => ds.includes(x)); const keepAlt = ds.includes(d.altDepartment); set({ verticals, departments, titles: d.titles.filter((t) => departments.includes(titleDept.get(t) ?? "")), altDepartment: keepAlt ? d.altDepartment : "", altTitle: keepAlt ? d.altTitle : "" }); }} />)}</Field>
          </Block>)}

          {step.key === "role" && (<Block badge="Required" title="Your department and work title" sub="Pick your department, then the work titles you are credited under.">
            <Field label="Department" error={err("departments")} required>{(id, ia) => (
              <Combobox multiple label="Departments" options={deptOpts} value={d.departments} placeholder="Search departments" describedBy={ia} invalid={!!err("departments")}
                onChange={(departments) => set({ departments, titles: d.titles.filter((t) => departments.includes(titleDept.get(t) ?? "")) })} />)}</Field>
            <Field label="Work title" error={err("titles") ?? err("customTitles")} required hint={d.departments.length ? "Select one or more" : "Choose a department first"}>{(id, ia) => (
              <Combobox multiple label="Work titles" options={titleOpts} value={d.titles} disabled={!d.departments.length} placeholder="Search work titles" describedBy={ia} invalid={!!(err("titles") || err("customTitles"))}
                emptyHint="No matching titles." allowCustom customLabel="Suggest" custom={d.customTitles} onCustomChange={(customTitles) => set({ customTitles })} onChange={(titles) => set({ titles })} />)}</Field>
            <fieldset className="space-y-4 rounded-2xl border border-line bg-white p-4">
              <legend className="px-1 text-[14px] font-semibold">Alternate work title <span className="ml-1 text-[13px] font-normal text-ink3">Optional</span></legend>
              <p className="text-[13px] leading-relaxed text-ink3">Pick the department first, then another title you also take up (e.g. a Camera Operator who also works as a DIT).</p>
              <Field label="Alternate department">{(id, ia) => (<Combobox label="Alternate department" options={altDeptOpts} value={d.altDepartment} placeholder="Select department" describedBy={ia} onChange={(altDepartment) => set({ altDepartment, altTitle: "" })} />)}</Field>
              <Field label="Alternate title" error={err("altTitle")} hint={d.altDepartment ? undefined : "Pick a department first"}>{(id, ia) => (<Combobox label="Alternate title" options={altTitleOpts} value={d.altTitle} disabled={!d.altDepartment} placeholder="Select work title" describedBy={ia} invalid={!!err("altTitle")} onChange={(altTitle) => set({ altTitle })} />)}</Field>
            </fieldset>
          </Block>)}

          {step.key === "seniority" && (<Block badge="Required" title="Your seniority" sub="Seniority is separate from your title, so one title can be searched from trainee to head of department. Experience is how many years you have worked.">
            <Field label="Seniority" error={err("seniority")} required>{(id, ia) => (
              <Combobox label="Seniority" options={seniorityOpts} value={d.seniority} placeholder="Select your level" describedBy={ia} invalid={!!err("seniority")} onChange={(seniority) => set({ seniority })} />)}</Field>
            <Field label="Experience (years)" error={err("yearsOfExperience")} required>{(id, ia) => (
              <input id={id} aria-describedby={ia} aria-invalid={!!err("yearsOfExperience")} className={`inp max-w-[180px] ${err("yearsOfExperience") ? "!border-err" : ""}`} inputMode="numeric" autoComplete="off" placeholder="0" value={d.years} onChange={(e) => set({ years: e.target.value.replace(/\D/g, "").slice(0, 2) })} />)}</Field>
          </Block>)}

          {step.key === "location" && (<Block badge="Required" title="Where are you based?" sub="Recruiters search by city, so tell us where you live and how far you will travel for work.">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Permanent / registered city" error={err("city")} required>{(id, ia) => (<input id={id} aria-describedby={ia} aria-invalid={!!err("city")} className={`inp ${err("city") ? "!border-err" : ""}`} autoComplete="address-level2" maxLength={60} placeholder="City" value={d.city} onChange={(e) => set({ city: e.target.value })} />)}</Field>
              <Field label="State" error={err("state")} hint="Optional">{(id, ia) => (<input id={id} aria-describedby={ia} aria-invalid={!!err("state")} className={`inp ${err("state") ? "!border-err" : ""}`} autoComplete="address-level1" maxLength={60} placeholder="State" value={d.state} onChange={(e) => set({ state: e.target.value })} />)}</Field>
              <Field label="Native city" error={err("nativeCity")} hint="Optional">{(id, ia) => (<input id={id} aria-describedby={ia} aria-invalid={!!err("nativeCity")} className={`inp ${err("nativeCity") ? "!border-err" : ""}`} maxLength={60} placeholder="e.g. Kochi" value={d.nativeCity} onChange={(e) => set({ nativeCity: e.target.value })} />)}</Field>
              <Field label="Other cities you can work in" error={err("otherCities")} hint="Optional, comma separated">{(id, ia) => (<input id={id} aria-describedby={ia} aria-invalid={!!err("otherCities")} className={`inp ${err("otherCities") ? "!border-err" : ""}`} maxLength={300} placeholder="e.g. Hyderabad, Chennai" value={d.otherCities} onChange={(e) => set({ otherCities: e.target.value })} />)}</Field>
            </div>
            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-white p-4"><input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-[#7c3aed]" checked={d.willingToTravel} onChange={(e) => set({ willingToTravel: e.target.checked })} /><span className="text-[14px] leading-relaxed text-ink2">I am willing to travel for work.</span></label>
            {d.willingToTravel && <Field label="Travel radius (km)" error={err("travelRadiusKm")} hint="Optional, 0 means local only">{(id, ia) => (<input id={id} aria-describedby={ia} aria-invalid={!!err("travelRadiusKm")} className={`inp max-w-[180px] ${err("travelRadiusKm") ? "!border-err" : ""}`} inputMode="numeric" placeholder="e.g. 500" value={d.travelRadius} onChange={(e) => set({ travelRadius: e.target.value.replace(/\D/g, "").slice(0, 4) })} />)}</Field>}
          </Block>)}

          {step.key === "preferences" && (<Block badge="Optional" title="Work preferences" sub="How you like to be engaged. This does not set your availability dates.">
            <Field label="Engagement preference" error={err("engagement")}>{(id, ia) => (<Combobox multiple label="Engagement preference" options={engOpts} value={d.engagement} placeholder="Select engagement types" describedBy={ia} onChange={(engagement) => set({ engagement })} />)}</Field>
            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-white p-4"><input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-[#7c3aed]" checked={d.openToWork} onChange={(e) => set({ openToWork: e.target.checked })} /><span className="text-[14px] leading-relaxed text-ink2"><strong>Open to new opportunities.</strong> Shows an “Open to work” tag on your profile.</span></label>
          </Block>)}

          {step.key === "links" && (<Block badge="Optional" title="Portfolio and links" sub="Shown on your profile. Links open outside CrewConnect.">
            <Field label="Introduction" error={err("bio")} hint={`${d.bio.length} / 500`}>{(id, ia) => (<textarea id={id} aria-describedby={ia} aria-invalid={!!err("bio")} className={`inp min-h-28 resize-y ${err("bio") ? "!border-err" : ""}`} maxLength={500} placeholder="Two or three lines about your work, recent projects and what you are looking for." value={d.bio} onChange={(e) => set({ bio: e.target.value })} />)}</Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Portfolio / showreel" error={err("portfolioUrl")} hint="Website or work samples">{(id, ia) => (<input id={id} aria-describedby={ia} aria-invalid={!!err("portfolioUrl")} className={`inp ${err("portfolioUrl") ? "!border-err" : ""}`} type="url" inputMode="url" autoComplete="url" maxLength={200} placeholder="Paste a link" value={d.portfolioUrl} onChange={(e) => set({ portfolioUrl: e.target.value })} />)}</Field>
              <Field label="IMDb link" error={err("imdbUrl")}>{(id, ia) => (<input id={id} aria-describedby={ia} aria-invalid={!!err("imdbUrl")} className={`inp ${err("imdbUrl") ? "!border-err" : ""}`} type="url" inputMode="url" maxLength={200} placeholder="https://www.imdb.com/name/..." value={d.imdbUrl} onChange={(e) => set({ imdbUrl: e.target.value })} />)}</Field>
              <Field label="Vimeo link" error={err("vimeoUrl")}>{(id, ia) => (<input id={id} aria-describedby={ia} aria-invalid={!!err("vimeoUrl")} className={`inp ${err("vimeoUrl") ? "!border-err" : ""}`} type="url" inputMode="url" maxLength={200} placeholder="https://vimeo.com/..." value={d.vimeoUrl} onChange={(e) => set({ vimeoUrl: e.target.value })} />)}</Field>
              <Field label="SoundCloud link" error={err("soundcloudUrl")}>{(id, ia) => (<input id={id} aria-describedby={ia} aria-invalid={!!err("soundcloudUrl")} className={`inp ${err("soundcloudUrl") ? "!border-err" : ""}`} type="url" inputMode="url" maxLength={200} placeholder="https://soundcloud.com/..." value={d.soundcloudUrl} onChange={(e) => set({ soundcloudUrl: e.target.value })} />)}</Field>
            </div>
          </Block>)}

          {step.key === "skills" && (<Block badge="Optional" title="Your skills" sub="Skills, tools and systems you work with. Not in the list? Type it and add it.">
            <Field label="Skills" error={err("skills") ?? err("customSkills")}>{(id, ia) => (
              <Combobox multiple label="Skills" options={skillOpts} value={d.skills} placeholder="Search skills, e.g. DaVinci Resolve" describedBy={ia} allowCustom custom={d.customSkills} onCustomChange={(customSkills) => set({ customSkills })} onChange={(skills) => set({ skills })} />)}</Field>
          </Block>)}

          {step.key === "equipment" && (<Block badge="Optional" title="Equipment and software" sub="Cameras, lenses, lighting, consoles and software you operate or own. Can’t find a model? Add it.">
            <Field label="Equipment and software" error={err("equipment") ?? err("customEquipment")}>{(id, ia) => (
              <Combobox multiple label="Equipment and software" options={eqOpts} value={d.equipment} placeholder="Search equipment, e.g. ARRI Alexa" describedBy={ia} allowCustom custom={d.customEquipment} onCustomChange={(customEquipment) => set({ customEquipment })} onChange={(equipment) => set({ equipment })} />)}</Field>
          </Block>)}

          {step.key === "languages" && (<Block badge="Optional" title="Languages" sub="Languages you work in. This helps match you with productions.">
            <Field label="Languages" error={err("languages")}>{(id, ia) => (
              <Combobox multiple label="Languages" options={langOpts} value={d.languages} placeholder="Search languages" describedBy={ia} onChange={(languages) => set({ languages })} />)}</Field>
          </Block>)}

          {step.key === "about" && (<Block badge="Required" title="About you" sub="Just the basics, so the CrewConnect team can reach you about your profile.">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Full name" error={err("contact.fullName")} required>{(id, ia) => (<input id={id} aria-describedby={ia} aria-invalid={!!err("contact.fullName")} className={`inp ${err("contact.fullName") ? "!border-err" : ""}`} autoComplete="name" maxLength={80} value={contact.fullName} onChange={(e) => setContact({ ...contact, fullName: e.target.value })} />)}</Field>
              <Field label="Phone" error={err("contact.phone")} hint="Optional">{(id, ia) => (<input id={id} aria-describedby={ia} aria-invalid={!!err("contact.phone")} className={`inp ${err("contact.phone") ? "!border-err" : ""}`} type="tel" inputMode="tel" autoComplete="tel" placeholder="+91 98765 43210" maxLength={20} value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} />)}</Field>
            </div>
            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-white p-4"><input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-[#7c3aed]" checked={phonePublic} onChange={(e) => setPhonePublic(e.target.checked)} /><span className="text-[14px] leading-relaxed text-ink2"><strong>Show my phone number on my profile.</strong> {phonePublic ? "Public: visible to members who can see your contact details." : "Private: your phone number is hidden from everyone."}</span></label>
            <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden"><label>Website<input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} /></label></div>
            <label className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 ${err("consent") ? "border-err bg-[#fdecea]" : "border-line bg-white"}`}>
              <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-[#7c3aed]" checked={consent} onChange={(e) => setConsent(e.target.checked)} aria-invalid={!!err("consent")} />
              <span className="text-[14px] leading-relaxed text-ink2">I agree that CrewConnect may store these details to set up and match my professional profile. My phone and email are not shown publicly.</span>
            </label>
            {err("consent") && <p role="alert" className="-mt-3 text-[13px] font-semibold text-err">{err("consent")}</p>}
          </Block>)}

          {last && (<Block badge="Review" title="Check your details" sub="Make sure everything is right, then submit. You can go back and change anything.">
            <dl className="divide-y divide-line rounded-2xl border border-line bg-white">
              {review.map(([k, v], i) => (<div key={k} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:gap-4"><dt className="w-44 shrink-0 text-[12px] font-bold uppercase tracking-wide text-ink3">{k}</dt>
                <dd className="min-w-0 flex-1 text-[14px] [overflow-wrap:anywhere]">{v.length ? v.join(", ") : <span className="text-ink3">Not provided</span>}</dd>
                <button type="button" className="hidden text-[13px] font-semibold text-p700 hover:underline sm:block" onClick={() => go(EDIT_STEP[i])}>Edit</button></div>))}
            </dl>
          </Block>)}

          {(serverErr || (tried && stepHasError)) && <p role="alert" className="mt-5 rounded-xl bg-[#fdecea] px-4 py-3 text-[14px] font-semibold text-err">{serverErr || "Please fix the highlighted fields to continue."}</p>}
        </section>

        <nav className="sticky bottom-0 z-20 -mx-4 mt-4 flex items-center gap-3 bg-gradient-to-t from-[#efeafb] via-[#efeafb]/95 to-transparent px-4 pb-4 pt-4 lg:static lg:mx-0 lg:bg-none lg:px-0" aria-label="Form navigation">
          {d.step > 0 && <button type="button" className="btn btn-s" onClick={() => go(d.step - 1)} disabled={busy}>Back</button>}
          {!last && <button type="button" className="btn btn-p ml-auto flex-1 sm:ml-auto sm:flex-none sm:min-w-44" onClick={next}>{optional && filled === 0 ? "Skip for now" : "Continue"}</button>}
          {last && <button type="button" className="btn btn-p ml-auto flex-1 sm:flex-none sm:min-w-44" onClick={submit} disabled={busy} aria-busy={busy}>{busy ? <span className="inline-flex items-center gap-2"><span className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />Submitting…</span> : "Submit"}</button>}
        </nav>
      </div>
    </div>
  );
}

function Block({ badge, title, sub, children }: { badge: string; title: string; sub: string; children: React.ReactNode }) {
  return (<div className="space-y-6"><div><span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold tracking-wide ${badge === "Required" ? "bg-p100 text-p700" : badge === "Review" ? "bg-[#e6f2dc] text-ok" : "bg-[#eef0f3] text-ink3"}`}>{badge}</span>
    <h1 id="step-title" className="mt-3 text-[24px] font-extrabold tracking-[-.025em] sm:text-[28px]">{title}</h1><p className="mt-1.5 max-w-[56ch] text-[15px] leading-relaxed text-ink2">{sub}</p></div>{children}</div>);
}

function Field({ label, error, required, hint, children }: { label: string; error?: string; required?: boolean; hint?: string; children: (id: string, describedBy?: string) => React.ReactNode }) {
  const id = `f-${label.replace(/\W+/g, "-").toLowerCase()}`, eid = `${id}-err`;
  return (<div className="space-y-2"><label htmlFor={id} className="block text-[14px] font-semibold">{label}{required && <span className="text-err" aria-hidden> *</span>}{hint && <span className="ml-2 text-[13px] font-normal text-ink3">{hint}</span>}</label>
    {children(id, error ? eid : undefined)}{error && <p id={eid} role="alert" className="text-[13px] font-semibold text-err">{error}</p>}</div>);
}

function Success({ id, copy, onAgain }: { id: string; copy: string; onAgain: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[560px] flex-col justify-center px-4 py-10">
      <div className="card space-y-6 p-8 text-center">
        <Image src="/assets/logos/crewconnect-logo-mark.webp" alt="CrewConnect" width={329} height={430} className="mx-auto h-16 w-auto" priority />
        <div className="mx-auto grid size-16 place-items-center rounded-full bg-gradient-to-b from-[#3f8a28] to-[#367a22] text-white shadow-lg"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m5 12 5 5 9-10" /></svg></div>
        <div role="status"><h1 className="text-[26px] font-extrabold tracking-[-.025em]">You’re on the list</h1><p className="mt-2 text-[15px] leading-relaxed text-ink2">Thanks! We’ve saved your profile details. The CrewConnect team will be in touch.</p></div>
        <div className="rounded-2xl bg-p50 px-4 py-3"><p className="text-[12px] font-bold uppercase tracking-wide text-ink3">Reference</p><p className="mt-1 break-all font-mono text-[13px] font-semibold text-p700">{id}</p></div>
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
          <a className="btn btn-s inline-flex items-center justify-center" href={`data:application/json;charset=utf-8,${encodeURIComponent(copy)}`} download={`crewconnect-onboarding-${id.slice(0, 8)}.json`}>Download my copy</a>
          <button type="button" className="btn btn-p" onClick={onAgain}>Submit another response</button>
        </div>
      </div>
    </main>
  );
}
