# CrewConnect onboarding

Stand-alone onboarding form (separate from the admin panel). Next.js 16 + Tailwind 4, CrewConnect brand (logo, Inter, purple/green palette).

```
npm install
npm run dev          # http://localhost:3000
npm run build && npm run start
```

## Flow
Sign up (email) > Vertical > Department + Work title (+ optional alternate work title) > Seniority + Experience > Location > Skills > Equipment & software > Languages > Work preferences (engagement) > Portfolio & links > About you > Review & submit.
Every predefined value is a searchable dropdown (keyboard accessible, ARIA combobox). Skills, equipment and work titles also accept a custom value, stored separately and marked "new" / "suggested".
Required: email, vertical, department, work title, seniority, **experience (years)**, permanent / registered city, name, consent. Everything else is optional. Availability fields are intentionally not included.

### Sign-up and credentials
Sign-up is its own screen: email, password (8-128 chars, a letter and a number) and confirm password. The saved JSON has `account.email`, `emailVerified: false` and `account.password`, a **salted scrypt hash** (`algorithm, N, r, p, salt, hash`), never the plain password. The form cannot send an email code, so the backend must verify the email on activation. One account per email: a second submission with the same email returns 409 (claims are kept in `.emails/`).
Not included: resume upload (no file storage here), profile photo, plan choice.

## Where submissions are stored
`POST /api/submissions` validates the payload against the taxonomy (unknown ids and department/title mismatches are rejected), then writes **one JSON file per submission**:

```
$SUBMISSIONS_DIR/<submission-id>.json      (default: ./data/submissions, gitignored)
```

- Atomic write (temp file + rename), file mode 0600, folder 0700. The browser-generated id makes retries idempotent (same id = same file, no duplicates).
- Each file holds ids **and** display names, the taxonomy version, contact details and the consent version/time. Example shape: see `src/lib/store.ts` (`toRecord`).
- Protections: same-origin check, JSON-only, 64 KB limit, per-IP rate limit (8 / 10 min, in-memory, per process), honeypot field, server-side validation shared with the browser.
- There is no read/list endpoint on purpose: the files contain personal data. Read them from the server or the volume.
- Production: mount `SUBMISSIONS_DIR` on a persistent, backed-up volume. Behind a proxy, forward `Host`/`X-Forwarded-For`. Rate limiting is per instance; add a shared limiter at the proxy if you run several.
- The browser draft (localStorage) never includes contact details or consent.

## Data
`src/data/taxonomy.json` is generated from the *CrewConnect India Industry Master* workbook (do not edit by hand):

```
npm run build-taxonomy -- "C:/path/to/CrewConnect_India_Industry_Master_V5_Excel_Repaired.xlsx"
```

| Field | Source sheet |
|---|---|
| Vertical, Department, Work title | `V4_Master Taxonomy` (9 verticals, 142 departments, 1,249 titles) |
| Seniority | `05_Seniority_Ladder` (12 levels) |
| Skills | `09_Skills_Software_Systems` + `V4_Gaming Tools` |
| Equipment / Software | `V4_Camera Bodies`, `V4_Cinema Lenses`, `V4_Lighting Fixtures`, `V4_Grip Camera Support`, `V4_Broadcast Systems`, `V4_Live Event Systems`, `V4_Lighting Power SFX Accs`, `V4_Skills Equipment Tools` |
| Languages | `14_Languages_Localisation` (18) |

The workbook's V5 department/role sheets (`02_`, `03_`) are generated starter rows (evidence grade C/D), so they are not used.
Ids are stable slugs/IDs, never row numbers. If you regenerate the data after the workbook changes, older stored submissions keep their saved names.

## Brand assets
`public/assets/logos/crewconnect-logo-mark.webp` and the Inter fonts are copied from the admin panel. There is no wordmark file, so "CrewConnect" is set in text beside the mark.
