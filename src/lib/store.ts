import "server-only";
import { createHash, randomBytes, randomUUID, scryptSync } from "node:crypto";
import { mkdir, readFile, rename, writeFile, rm } from "node:fs/promises";
import path from "node:path";
import { CONSENT_VERSION, TAXONOMY_VERSION, type SubmissionInput } from "./schema";
import { taxonomy as T } from "./taxonomy";
import { ENGAGEMENT } from "./options";

/** One JSON file per submission, named by its id. Set SUBMISSIONS_DIR to a persistent volume in production. */
export const submissionsDir = () => path.resolve(process.env.SUBMISSIONS_DIR || path.join(process.cwd(), "data", "submissions"));

const nm = <X extends { id: string; name: string }>(l: X[], ids: string[]) => ids.map((i) => ({ id: i, name: l.find((x) => x.id === i)?.name ?? i }));

/** Salted scrypt hash. The plain password is never written anywhere. Verify with scryptSync(password, salt, 64, { N, r, p }) and timingSafeEqual. */
function hashPassword(password: string) {
  const N = 16384, r = 8, p = 1, salt = randomBytes(16);
  return { algorithm: "scrypt" as const, N, r, p, salt: salt.toString("base64"), hash: scryptSync(password, salt, 64, { N, r, p }).toString("base64") };
}

export type StoredSubmission = ReturnType<typeof toRecord>;

export function toRecord(i: SubmissionInput, id: string, submittedAt: string) {
  return {
    schemaVersion: 2, id, submittedAt, taxonomyVersion: TAXONOMY_VERSION,
    // Login credentials: email + password hash (never the plain password). The email is NOT verified yet: this form cannot send or check a code.
    account: { role: "crew" as const, email: i.contact.email, emailVerified: false as const, password: hashPassword(i.password) },
    profile: {
      bio: i.bio || null,
      verticals: nm(T.verticals, i.verticals), departments: nm(T.departments, i.departments),
      workTitles: nm(T.titles, i.titles), suggestedWorkTitles: i.customTitles,
      alternateWorkTitle: i.altTitle ? { department: nm(T.departments, [i.altDepartment])[0], workTitle: nm(T.titles, [i.altTitle])[0] } : null,
      seniority: nm(T.seniority, [i.seniority])[0], yearsOfExperience: i.yearsOfExperience,
      location: { permanentCity: i.city, state: i.state || null, nativeCity: i.nativeCity || null, otherCities: i.otherCities, willingToTravel: i.willingToTravel, travelRadiusKm: i.travelRadiusKm },
      engagementPreference: ENGAGEMENT.filter((e) => i.engagement.includes(e.id)).map((e) => ({ id: e.id, name: e.name })),
      openToNewOpportunities: i.openToWork,
      links: { portfolioShowreel: i.portfolioUrl || null, imdb: i.imdbUrl || null, vimeo: i.vimeoUrl || null, soundcloud: i.soundcloudUrl || null },
      skills: nm(T.skills, i.skills), customSkills: i.customSkills,
      equipmentSoftware: nm(T.equipment, i.equipment), customEquipmentSoftware: i.customEquipment,
      languages: nm(T.languages, i.languages),
    },
    contact: { fullName: i.contact.fullName, email: i.contact.email, phone: i.contact.phone || null, phoneVisibleOnProfile: i.phonePublic },
    consent: { accepted: true, version: CONSENT_VERSION, acceptedAt: submittedAt },
    review: { status: "new" as const },
  };
}

/** Writes atomically (temp file + rename). Re-sending the same clientId returns the existing record instead of duplicating it. */
export async function saveSubmission(i: SubmissionInput): Promise<{ id: string; duplicate: boolean } | { emailTaken: true }> {
  const dir = submissionsDir();
  await mkdir(dir, { recursive: true, mode: 0o700 });
  const id = i.clientId;
  const file = path.join(dir, `${id}.json`);
  try { await readFile(file); return { id, duplicate: true }; } catch (e) { if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e; }
  // One account per email: claim the email atomically ("wx"). The claim stores the submission id, so a retry of the same submission still works.
  const claimDir = path.join(dir, ".emails");
  await mkdir(claimDir, { recursive: true, mode: 0o700 });
  const claim = path.join(claimDir, createHash("sha256").update(i.contact.email).digest("hex"));
  try { await writeFile(claim, id, { mode: 0o600, flag: "wx" }); }
  catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "EEXIST") throw e;
    if ((await readFile(claim, "utf8")).trim() !== id) return { emailTaken: true };
  }
  const tmp = path.join(dir, `.${id}.${randomUUID()}.tmp`);
  try {
    await writeFile(tmp, JSON.stringify(toRecord(i, id, new Date().toISOString()), null, 2) + "\n", { mode: 0o600, flag: "wx" });
    await rename(tmp, file);
  } catch (e) { await rm(tmp, { force: true }); await rm(claim, { force: true }); throw e; }
  return { id, duplicate: false };
}
