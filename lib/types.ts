export type PgyYear = { n: number | null; original: number | null; military: number | null; date: string; url: string; page: string; file: string };
export type Hospital = {
  slug: string; key: string; short: string; county: string; pgy: Record<string, PgyYear>; trial: boolean;
  level: string | null; levelValid: string | null; levelSource: string | null; address: string | null; coord: [number, number] | null;
};
export type Entry = { name: string; n: number | null; tb?: number; shared?: string; adjust?: string; notes?: string[] };
export type SpecYear = {
  date: string; zip: string; file: string; docs: string; check: string | null; total: number; r2?: number;
  hospitals: Record<string, Entry[]>; shared: Record<string, { n: number; members: string[] }>;
};
export type Specialty = { slug: string; name: string; years: Record<string, SpecYear> };
export type NameInfo = { county: string; slug?: string; short?: string };
export type Data = {
  meta: { specLatestDate: string; pgyLatestDate: string; specLatestYear: number; pgyLatestYear: number };
  hospitals: Hospital[]; specialties: Record<string, Specialty>; names: Record<string, NameInfo>;
  attrOf: Record<string, { level: string | null; coord: [number, number] | null }>;
};
