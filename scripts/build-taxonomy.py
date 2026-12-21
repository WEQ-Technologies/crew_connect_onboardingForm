"""Builds src/data/taxonomy.json from the CrewConnect India Industry Master workbook (stdlib only).
Usage: python scripts/build-taxonomy.py "<path to .xlsx>"
Sources: V4_Master Taxonomy (vertical > department > designation), 05_Seniority_Ladder, 14_Languages_Localisation,
V4_Skills Equipment Tools + 09_Skills_Software_Systems (skills), V4_* equipment sheets (equipment / software)."""
import json, re, sys, zipfile
import xml.etree.ElementTree as ET

M = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
ns = {"m": M}

def load(path):
    z = zipfile.ZipFile(path)
    ss = ["".join(t.text or "" for t in si.iter(f"{{{M}}}t")) for si in ET.fromstring(z.read("xl/sharedStrings.xml")).findall("m:si", ns)]
    rels = {r.get("Id"): r.get("Target") for r in ET.fromstring(z.read("xl/_rels/workbook.xml.rels"))}
    sheets = {}
    for s in ET.fromstring(z.read("xl/workbook.xml")).find("m:sheets", ns):
        t = rels[s.get(f"{{{R}}}id")].lstrip("/")
        t = t if t.startswith("xl/") else "xl/" + t
        rows = []
        for row in ET.fromstring(z.read(t)).iter(f"{{{M}}}row"):
            d = {}
            for c in row.findall("m:c", ns):
                v = c.find("m:v", ns)
                if c.get("t") == "inlineStr": val = "".join(x.text or "" for x in c.iter(f"{{{M}}}t"))
                elif v is None: continue
                else: val = ss[int(v.text)] if c.get("t") == "s" else v.text
                n = 0
                for ch in re.match(r"[A-Z]+", c.get("r")).group(): n = n * 26 + ord(ch) - 64
                d[n - 1] = val.strip()
            rows.append([d.get(i, "") for i in range(max(d) + 1)] if d else [])
        sheets[s.get("name")] = [r for r in rows[1:] if any(r)]
    return sheets

def slug(s): return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")
def cell(r, i): return r[i] if len(r) > i else ""

def main(path):
    S = load(path)
    verticals, departments, titles, seen = [], [], [], set()
    for r in S["V4_Master Taxonomy"]:
        v, d, code, order, name = cell(r, 0), cell(r, 1), cell(r, 2), cell(r, 3), cell(r, 5) or cell(r, 4)
        if not (v and d and name) or cell(r, 8).lower() == "no": continue
        vid, did = slug(v), f"{slug(v)}.{slug(code or d)}"
        if vid not in {x["id"] for x in verticals}: verticals.append({"id": vid, "name": v})
        if did not in {x["id"] for x in departments}: departments.append({"id": did, "vertical": vid, "name": d})
        tid = f"{did}.{slug(name)}"
        if tid in seen: continue
        seen.add(tid)
        titles.append({"id": tid, "department": did, "name": name})
    seniority = [{"id": r[0], "name": r[1], "hint": cell(r, 2)} for r in S["05_Seniority_Ladder"]]
    languages = [{"id": r[0], "name": r[1], "native": cell(r, 2)} for r in S["14_Languages_Localisation"]]

    # Skills = the normalised skills / systems list (09). Gaming tools are skills for that vertical.
    skills, names = [], set()
    def add_skill(i, name, cat):
        k = name.lower()
        if k in names: return
        names.add(k); skills.append({"id": i, "name": name, "category": cat})
    for r in S["09_Skills_Software_Systems"]: add_skill(r[0].lower(), r[1], "Skills & systems")
    for r in S["V4_Gaming Tools"]: add_skill(f"s-{slug(r[1])}", r[1], "Gaming & Interactive")

    # Equipment & software = V4 equipment catalogues + the V4 tools/software sheet (named equipment, software and workflows).
    equipment, en, eq_ids = [], set(), set()
    def add_eq(group, cat, name):
        name = " ".join(name.split())
        if not name or name.lower() in en: return
        en.add(name.lower())
        eid, n = f"e-{slug(name)}", 2
        while eid in eq_ids: eid, n = f"e-{slug(name)}-{n}", n + 1   # different names can share a slug
        eq_ids.add(eid)
        equipment.append({"id": eid, "name": name, "group": group, "category": cat or group})
    for r in S["V4_Camera Bodies"]:
        if cell(r, 8).lower() != "no": add_eq("Cameras", cell(r, 1), f"{cell(r,2)} {cell(r,3)}")
    for r in S["V4_Cinema Lenses"]: add_eq("Lenses", cell(r, 3), f"{cell(r,1)} {cell(r,2)}")
    for r in S["V4_Lighting Fixtures"]: add_eq("Lighting", cell(r, 1), f"{cell(r,2)} {cell(r,3)}")
    for r in S["V4_Grip Camera Support"]: add_eq("Grip & camera support", cell(r, 0), cell(r, 1))
    for r in S["V4_Broadcast Systems"]: add_eq("Broadcast", cell(r, 0), cell(r, 1))
    for r in S["V4_Live Event Systems"]: add_eq("Live events", cell(r, 0), cell(r, 1))
    for r in S["V4_Lighting Power SFX Accs"]: add_eq("Lighting, power & SFX", cell(r, 0), cell(r, 1))
    for r in S["V4_Skills Equipment Tools"]:
        if r[0] != "Gaming & Interactive": add_eq("Software & workflow tools", r[0], r[1])

    out = {"verticals": verticals, "departments": departments, "titles": titles, "seniority": seniority,
           "languages": languages, "skills": skills, "equipment": equipment}
    with open("src/data/taxonomy.json", "w", encoding="utf-8", newline="\n") as f: json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print({k: len(v) for k, v in out.items()})

main(sys.argv[1])
