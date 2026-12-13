import Link from "next/link";
import SpecialtyIndex from "@/components/SpecialtyIndex";
import SpecialtyPicker from "@/components/SpecialtyPicker";
import { data } from "@/lib/data";
import { DEFAULT_FROM } from "@/lib/util";

export default function Page() {
  const all = Object.values(data.specialties);
  const current = all.filter((s) => s.years[data.meta.specLatestYear]);
  const old = all.filter((s) => !s.years[data.meta.specLatestYear]);
  // PGY1 全台合計:各院該年度名額相加
  const pgyTotals = new Map<number, number>();
  for (const h of Object.values(data.hospitals)) for (const [y, p] of Object.entries(h.pgy)) if (p.n !== null) pgyTotals.set(Number(y), (pgyTotals.get(Number(y)) ?? 0) + p.n);
  return (
    <>
      <h1 className="sr-only">歷年變化</h1>
      <SpecialtyPicker options={current.map((s) => ({ slug: s.slug, name: s.name }))} older={old.map((s) => ({ slug: s.slug, name: s.name }))} />
      <SpecialtyIndex rows={current.map((s) => ({ slug: s.slug, name: s.name,
        points: Object.entries(s.years).map(([y, v]) => ({ year: Number(y), total: v.total }))
          .filter((p) => p.year >= DEFAULT_FROM).sort((a, b) => a.year - b.year) }))}
        pgy={[...pgyTotals].map(([year, total]) => ({ year, total }))} />
      <p className="small muted">116 學年度尚未公告。僅早年有公告:{old.map((s, i) => (
        <span key={s.slug}>{i > 0 && "、"}<Link href={`/specialty/${s.slug}/`}>{s.name}</Link></span>
      ))}</p>
    </>
  );
}
