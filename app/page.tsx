import Finder, { type Card } from "@/components/Finder";
import { data } from "@/lib/data";
import { cellOf, sharedSentence, shortName } from "@/lib/util";

export default function Page() {
  const depts = Object.values(data.specialties)
    .map((s) => ({ slug: s.slug, name: s.name, year: Math.max(...Object.keys(s.years).map(Number)) }))
    .filter((d) => d.year === data.meta.specLatestYear);
  const cards: Card[] = data.hospitals.map((h) => {
    const year = Math.max(...Object.keys(h.pgy).map(Number));
    return {
      slug: h.slug, short: h.short, county: h.county, level: h.level, trial: h.trial, coord: h.coord,
      pgy: { year, n: h.pgy[year].n, current: year === data.meta.pgyLatestYear, prev: h.pgy[year - 1]?.n ?? null } as Card["pgy"],
      dept: Object.fromEntries(depts.map((d) => {
        const cell = cellOf(data.specialties[d.slug].years[d.year], h.key);
        return [d.slug, { year: d.year, cell, shared: sharedSentence(cell, data.names) }];
      })),
    };
  });
  // 沒有 PGY 的醫院:只在選了它有列入公告的科別時出現
  const others = new Map<string, Card>();
  for (const d of depts) {
    for (const key of Object.keys(data.specialties[d.slug].years[d.year].hospitals)) {
      if (data.names[key]?.slug) continue;
      const cell = cellOf(data.specialties[d.slug].years[d.year], key);
      const card = others.get(key) ?? {
        slug: key, short: shortName(key, data.names), county: data.names[key]?.county ?? "",
        level: data.attrOf[key]?.level ?? null, trial: false, coord: data.attrOf[key]?.coord ?? null, pgy: null, dept: {},
      };
      card.dept[d.slug] = { year: d.year, cell, shared: sharedSentence(cell, data.names) };
      others.set(key, card);
    }
  }
  cards.push(...others.values());
  // 列表的「一列一列」模式用:最新學年度該院各科自己的名額合計(共用名額不拆,不算進來)與有名額的科數
  for (const c of cards) {
    const own = Object.values(c.dept).map((d) => d.cell?.own ?? 0);
    c.specSum = own.reduce((t, n) => t + n, 0);
    c.deptWith = Object.values(c.dept).filter((d) => d.cell && ((d.cell.own ?? 0) > 0 || d.cell.shared.some((s) => s.n > 0))).length;
  }
  return (
    <>
      <h1 className="sr-only">找醫院</h1>
      <Finder cards={cards} depts={depts} />
      <p className="updated">資料更新至 {[data.meta.specLatestDate, data.meta.pgyLatestDate].sort().at(-1)}。專科容額目前到 {data.meta.specLatestYear} 學年度，116 學年度尚未公告。</p>
    </>
  );
}
