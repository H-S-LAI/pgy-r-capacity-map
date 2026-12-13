import LevelTag from "@/components/LevelTag";
import Link from "next/link";
import HospitalTables, { type DeptRow } from "@/components/HospitalTables";
import { data } from "@/lib/data";
import { cellOf, levelColor, sharedSentence } from "@/lib/util";

export const dynamicParams = false;
export const generateStaticParams = () => data.hospitals.map((h) => ({ slug: h.slug }));
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  return { title: `${data.hospitals.find((h) => h.slug === slug)!.short} | PGY/R 容額地圖` };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const h = data.hospitals.find((x) => x.slug === slug)!;
  const specYears = new Set<number>();
  const rows: DeptRow[] = Object.values(data.specialties).map((s) => {
    const years: DeptRow["years"] = {};
    for (const [y, v] of Object.entries(s.years)) {
      specYears.add(Number(y));
      const cell = cellOf(v, h.key);
      if (!cell) continue;
      const entries = v.hospitals[h.key];
      years[y] = {
        cell, shared: sharedSentence(cell, data.names),
        names: entries.filter((e) => e.name !== h.key || entries.length > 1)
          .map((e) => (entries.length > 1 ? `${e.name}(${e.n ?? "—"} 名)` : e.name)),
        adjust: entries.flatMap((e) => (e.adjust ? [e.adjust] : [])),
        notes: [...new Set(entries.flatMap((e) => e.notes ?? []))],
        date: v.date, zip: v.zip, file: v.file, docs: v.docs,
      };
    }
    return { slug: s.slug, name: s.name, years, offered: Object.keys(s.years).map(Number) };
  });
  return (
    <>
      <p><Link href="/">← 回名額地圖</Link></p>
      <div className="hosp-head" style={{ "--c": levelColor(h.level) } as React.CSSProperties}>
      <h1>{h.short} <LevelTag level={h.level} /></h1>
      <p className="muted">{h.key}</p>
      <p className="meta">
        <span>{h.county}</span>
        {h.address && <span>{h.address}</span>}
        {h.level && h.levelValid && <span>評鑑效期 {h.levelValid}</span>}
        {h.levelSource && <a href={h.levelSource} target="_blank" rel="noreferrer">評鑑合格名單</a>}
      </p>
      </div>
      <HospitalTables pgy={h.pgy} rows={rows} specYears={[...specYears]} />
    </>
  );
}
