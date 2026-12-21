import data from "@/data/taxonomy.json";

export type Vertical = { id: string; name: string };
export type Department = { id: string; vertical: string; name: string };
export type Title = { id: string; department: string; name: string };
export type Seniority = { id: string; name: string; hint: string };
export type Language = { id: string; name: string; native: string };
export type Skill = { id: string; name: string; category: string };
export type Equipment = { id: string; name: string; group: string; category: string };

/** Generated from the CrewConnect India Industry Master workbook by scripts/build-taxonomy.py. Do not edit by hand. */
export const taxonomy = data as {
  verticals: Vertical[]; departments: Department[]; titles: Title[]; seniority: Seniority[];
  languages: Language[]; skills: Skill[]; equipment: Equipment[];
};
