import Link from "next/link";
import SpecialtyIndex from "@/components/SpecialtyIndex";
import { data } from "@/lib/data";
import { DEFAULT_FROM } from "@/lib/util";

export default function Page() {
  const all = Object.values(data.specialties);
  const current = all.filter((s) => s.years[data.meta.specLatestYear]);
  const old = all.filter((s) => !s.years[data.meta.specLatestYear]);
  return (
    <>
      <h1>找科別</h1>
      <p className="note">全台各科公告容額總數,{DEFAULT_FROM}–{data.meta.specLatestYear} 學年度(116 學年度尚未公告)。點科名看各院。</p>
      <SpecialtyIndex rows={current.map((s) => ({ slug: s.slug, name: s.name,
        points: Object.entries(s.years).map(([y, v]) => ({ year: Number(y), total: v.total }))
          .filter((p) => p.year >= DEFAULT_FROM).sort((a, b) => a.year - b.year) }))} />
      <p className="muted">僅早年有公告:{old.map((s, i) => (
        <span key={s.slug}>{i > 0 && "、"}<Link href={`/specialty/${s.slug}/`}>{s.name}</Link></span>
      ))}</p>
    </>
  );
}
