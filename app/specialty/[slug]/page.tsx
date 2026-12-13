import Link from "next/link";
import SpecialtyView, { type Row } from "@/components/SpecialtyView";
import { data } from "@/lib/data";
import { cellOf, sharedSentence, shortName } from "@/lib/util";

export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(data.specialties).map((slug) => ({ slug }));
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  return { title: `${data.specialties[(await params).slug].name} | PGY/R 容額地圖` };
}

export default async function Page({ params }: Props) {
  const s = data.specialties[(await params).slug];
  const rows = new Map<string, Row>();
  for (const [y, v] of Object.entries(s.years)) {
    for (const [key, entries] of Object.entries(v.hospitals)) {
      let row = rows.get(key);
      if (!row) {
        const info = data.names[key];
        rows.set(key, (row = { key, label: shortName(key, data.names), county: info.county, years: {}, ...(info.slug && { slug: info.slug }) }));
      }
      const cell = cellOf(v, key);
      row.years[y] = {
        cell, shared: sharedSentence(cell, data.names), notes: [...new Set(entries.flatMap((e) => e.notes ?? []))],
        names: entries.filter((e) => e.name !== key || entries.length > 1)
          .map((e) => (entries.length > 1 ? `${e.name}(${e.n ?? "—"} 名)` : e.name)),
      };
    }
  }
  const sources = Object.entries(s.years).map(([y, v]) => ({
    year: Number(y), total: v.total, date: v.date, zip: v.zip, file: v.file, docs: v.docs, check: v.check, r2: v.r2,
  }));
  return (
    <>
      <p><Link href="/specialty/">← 回找科別</Link></p>
      <h1>{s.name}</h1>
      <SpecialtyView name={s.name} rows={[...rows.values()]} sources={sources} />
    </>
  );
}
