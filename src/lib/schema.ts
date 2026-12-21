import { taxonomy as T } from "./taxonomy";
import { ENGAGEMENT } from "./options";

/** Shared by the browser (step validation) and the API route (authoritative validation). */
export const TAXONOMY_VERSION = "CrewConnect India Industry Master V5.0";
export const CONSENT_VERSION = "2026-12";
export const LIMITS = { custom: 20, customLen: 60, titles: 30, skills: 60, equipment: 60, name: 80, bio: 500, url: 200, cities: 10, radius: 2000 } as const;

export type Contact = { fullName: string; email: string; phone: string };
export type SubmissionInput = {
  clientId: string;
  verticals: string[]; departments: string[]; titles: string[]; customTitles: string[];
  seniority: string; yearsOfExperience: number | null;
  skills: string[]; customSkills: string[]; equipment: string[]; customEquipment: string[]; languages: string[];
  altDepartment: string; altTitle: string;
  city: string; state: string; nativeCity: string; otherCities: string[]; willingToTravel: boolean; travelRadiusKm: number | null;
  engagement: string[]; openToWork: boolean; bio: string;
  portfolioUrl: string; imdbUrl: string; vimeoUrl: string; soundcloudUrl: string;
  contact: Contact; password: string; phonePublic: boolean; consent: boolean; website: string;
};
export type FieldErrors = Record<string, string>;

const ids = (l: { id: string }[]) => new Set(l.map((x) => x.id));
const SETS = { v: ids(T.verticals), d: ids(T.departments), t: ids(T.titles), s: ids(T.seniority), sk: ids(T.skills), e: ids(T.equipment), l: ids(T.languages) };
const deptVertical = new Map(T.departments.map((d) => [d.id, d.vertical]));
const titleDept = new Map(T.titles.map((t) => [t.id, t.department]));
const ENG = new Set<string>(ENGAGEMENT.map((e) => e.id));

export const PASSWORD_RULE = "Use 8-128 characters with at least one letter and one number.";
export const passwordOk = (p: string) => p.length >= 8 && p.length <= 128 && /[A-Za-z]/.test(p) && /\d/.test(p);
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Strips control characters and collapses whitespace. */
export const clean = (s: unknown) => (typeof s === "string" ? s.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim() : "");
const strArr = (v: unknown, max: number) => (Array.isArray(v) && v.length <= max && v.every((x) => typeof x === "string") ? (v as string[]) : null);

/** Per-field messages for the steps shown in the UI. Keys match the form fields. */
export function validateInput(raw: unknown): { ok: true; value: SubmissionInput } | { ok: false; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const list = (k: string, max: number, set: Set<string>, label: string, required = false): string[] => {
    const a = strArr(r[k], max);
    if (!a) { errors[k] = `${label}: invalid selection.`; return []; }
    const u = Array.from(new Set(a));
    if (u.some((x) => !set.has(x))) errors[k] = `${label}: contains an unknown option.`;
    else if (required && u.length === 0) errors[k] = `Choose at least one ${label.toLowerCase()}.`;
    return u;
  };
  const custom = (k: string, label: string): string[] => {
    const a = strArr(r[k], LIMITS.custom);
    if (!a) { errors[k] = `${label}: invalid entries.`; return []; }
    const c = Array.from(new Set(a.map(clean).filter(Boolean)));
    if (c.some((x) => x.length < 2 || x.length > LIMITS.customLen)) errors[k] = `${label}: each entry must be 2-${LIMITS.customLen} characters.`;
    return c;
  };

  const verticals = list("verticals", 12, SETS.v, "Vertical", true);
  const departments = list("departments", 40, SETS.d, "Department", true);
  const titles = list("titles", LIMITS.titles, SETS.t, "Work title");
  const customTitles = custom("customTitles", "Suggested titles");
  if (!errors.verticals && !errors.departments && departments.some((d) => !verticals.includes(deptVertical.get(d) ?? ""))) errors.departments = "A department does not belong to the chosen verticals.";
  if (!errors.titles && titles.some((t) => !departments.includes(titleDept.get(t) ?? ""))) errors.titles = "A work title does not belong to the chosen departments.";
  if (!errors.titles && !errors.customTitles && titles.length + customTitles.length === 0) errors.titles = "Choose at least one work title.";

  const seniority = typeof r.seniority === "string" ? r.seniority : "";
  if (!SETS.s.has(seniority)) errors.seniority = "Choose your seniority.";
  let years: number | null = null;
  if (r.yearsOfExperience === null || r.yearsOfExperience === undefined || r.yearsOfExperience === "") errors.yearsOfExperience = "Enter your years of experience.";
  else {
    const n = Number(r.yearsOfExperience);
    if (!Number.isInteger(n) || n < 0 || n > 60) errors.yearsOfExperience = "Enter years as a whole number between 0 and 60."; else years = n;
  }
  const altDepartment = typeof r.altDepartment === "string" ? r.altDepartment : "", altTitle = typeof r.altTitle === "string" ? r.altTitle : "";
  if (altDepartment || altTitle) {
    if (!SETS.d.has(altDepartment)) errors.altTitle = "Choose the department for your alternate work title.";
    else if (!SETS.t.has(altTitle)) errors.altTitle = "Choose an alternate work title.";
    else if (titleDept.get(altTitle) !== altDepartment) errors.altTitle = "That work title does not belong to the chosen department.";
  }
  const place = (k: string, label: string, required: boolean) => {
    const v = clean(r[k]);
    if (!v && required) errors[k] = `Enter ${label}.`;
    else if (v && (v.length < 2 || v.length > LIMITS.customLen)) errors[k] = `${label[0].toUpperCase()}${label.slice(1)} must be 2-${LIMITS.customLen} characters.`;
    return v;
  };
  const city = place("city", "your permanent / registered city", true), state = place("state", "your state", false), nativeCity = place("nativeCity", "your native city", false);
  const oc = strArr(r.otherCities, LIMITS.cities);
  const otherCities = oc ? Array.from(new Set(oc.map(clean).filter(Boolean))) : [];
  if (!oc || otherCities.some((x) => x.length < 2 || x.length > LIMITS.customLen)) errors.otherCities = `Add up to ${LIMITS.cities} cities, 2-${LIMITS.customLen} characters each.`;
  let travelRadiusKm: number | null = null;
  if (r.travelRadiusKm !== null && r.travelRadiusKm !== undefined && r.travelRadiusKm !== "") {
    const n = Number(r.travelRadiusKm);
    if (!Number.isInteger(n) || n < 0 || n > LIMITS.radius) errors.travelRadiusKm = `Enter a distance between 0 and ${LIMITS.radius} km.`; else travelRadiusKm = n;
  }
  const engagement = list("engagement", 6, ENG, "Engagement preference");
  const bio = clean(r.bio);
  if (bio.length > LIMITS.bio) errors.bio = `Keep your introduction under ${LIMITS.bio} characters.`;
  const link = (k: string, label: string, host: string) => {
    let v = clean(r[k]);
    if (!v) return "";
    if (!/^https?:\/\//i.test(v)) v = `https://${v}`;
    try {
      const u = new URL(v);
      if (v.length > LIMITS.url || !/^https?:$/.test(u.protocol) || !(u.hostname === host || u.hostname.endsWith(`.${host}`))) throw new Error("bad");
      return u.toString();
    } catch { errors[k] = `Enter a valid ${label} link (${host}).`; return ""; }
  };
  const imdbUrl = link("imdbUrl", "IMDb", "imdb.com"), vimeoUrl = link("vimeoUrl", "Vimeo", "vimeo.com"), soundcloudUrl = link("soundcloudUrl", "SoundCloud", "soundcloud.com");
  let portfolioUrl = clean(r.portfolioUrl);
  if (portfolioUrl) {
    if (!/^https?:\/\//i.test(portfolioUrl)) portfolioUrl = `https://${portfolioUrl}`;
    try { const u = new URL(portfolioUrl); if (portfolioUrl.length > LIMITS.url || !/^https?:$/.test(u.protocol) || !u.hostname.includes(".")) throw new Error("bad"); portfolioUrl = u.toString(); }
    catch { errors.portfolioUrl = "Enter a valid link, e.g. https://yourname.com/showreel."; portfolioUrl = ""; }
  }
  const skills = list("skills", LIMITS.skills, SETS.sk, "Skills");
  const customSkills = custom("customSkills", "Custom skills");
  const equipment = list("equipment", LIMITS.equipment, SETS.e, "Equipment");
  const customEquipment = custom("customEquipment", "Custom equipment");
  const languages = list("languages", 20, SETS.l, "Languages");

  const c = (r.contact && typeof r.contact === "object" ? r.contact : {}) as Record<string, unknown>;
  const fullName = clean(c.fullName), email = clean(c.email).toLowerCase();
  const phoneRaw = clean(c.phone), phone = phoneRaw.replace(/[\s()-]/g, "");
  if (fullName.length < 2 || fullName.length > LIMITS.name) errors["contact.fullName"] = "Enter your full name.";
  if (!EMAIL_RE.test(email) || email.length > 120) errors["contact.email"] = "Enter a valid email address.";
  if (phone && !/^\+?\d{7,15}$/.test(phone)) errors["contact.phone"] = "Enter a valid phone number (7-15 digits, optional +).";
  const password = typeof r.password === "string" ? r.password : "";
  if (!passwordOk(password)) errors.password = PASSWORD_RULE;
  if (r.consent !== true) errors.consent = "Please confirm to continue.";
  const clientId = typeof r.clientId === "string" && UUID_RE.test(r.clientId) ? r.clientId.toLowerCase() : "";
  if (!clientId) errors.clientId = "Missing submission id. Reload the page and try again.";

  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: { clientId, verticals, departments, titles, customTitles, seniority, yearsOfExperience: years, skills, customSkills, equipment, customEquipment, languages,
    altDepartment, altTitle, city, state, nativeCity, otherCities, willingToTravel: r.willingToTravel !== false, travelRadiusKm,
    engagement, openToWork: r.openToWork !== false, bio, portfolioUrl, imdbUrl, vimeoUrl, soundcloudUrl,
    contact: { fullName, email, phone }, password, phonePublic: r.phonePublic === true, consent: true, website: clean(r.website) } };
}
