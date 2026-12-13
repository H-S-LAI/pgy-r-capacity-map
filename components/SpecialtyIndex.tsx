"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export type Row = { slug: string; name: string; points: { year: number; total: number }[] };

export default function SpecialtyIndex({ rows, pgy }: { rows: Row[]; pgy: Row["points"] }) {
  const router = useRouter();
  const [sort, setSort] = useState<"order" | "latest" | "diff">("order");
  const years = rows[0]?.points.map((p) => p.year) ?? [];
  const last = (r: Row) => r.points.at(-1)?.total ?? 0;
  const diff = (r: Row) => last(r) - (r.points[0]?.total ?? 0);
  const sorted = [...rows].sort((a, b) => sort === "latest" ? last(b) - last(a) : sort === "diff" ? diff(a) - diff(b) : 0);

  return (
    <>
      <h2>全台 PGY 及各科名額，{years[0]}–{years.at(-1)} 學年度</h2>
        <div className="scroll">
          <table className="rows">
            <thead>
              <tr>
                <th><button type="button" className="sort" aria-pressed={sort === "order"} onClick={() => setSort("order")}>科別</button></th>
                {years.map((y, i) => (
                  <th key={y} className="num">{i === years.length - 1
                    ? <button type="button" className="sort" aria-pressed={sort === "latest"} onClick={() => setSort("latest")}>{y}</button> : y}</th>
                ))}
                <th className="num"><button type="button" className="sort" aria-pressed={sort === "diff"} onClick={() => setSort("diff")}>{years[0]}→{years.at(-1)}</button></th>
                <th aria-hidden="true" />
              </tr>
            </thead>
            <tbody>
              {(() => {
                // PGY1 固定在第一列,不參與排序;沒有單獨頁面,不可點
                const byYear = new Map(pgy.map((p) => [p.year, p.total]));
                const first = byYear.get(years[0]), lastN = byYear.get(years.at(-1)!);
                const d = first !== undefined && lastN !== undefined ? lastN - first : null;
                return (
                  <tr className="pgy-row">
                    <th scope="row">PGY1</th>
                    {years.map((y) => <td key={y} className="num">{byYear.get(y) ?? "—"}</td>)}
                    <td className={`num ${d === null ? "muted" : d < 0 ? "down" : d > 0 ? "up" : "muted"}`}>{d === null ? "—" : d > 0 ? `+${d}` : d === 0 ? "持平" : d}</td>
                    <td aria-hidden="true" />
                  </tr>
                );
              })()}
              {sorted.map((r) => {
                const d = diff(r);
                return (
                  <tr key={r.slug} className="go" onClick={() => router.push(`/specialty/${r.slug}/`)}>
                    <th scope="row"><Link href={`/specialty/${r.slug}/`}>{r.name}</Link></th>
                    {r.points.map((p) => <td key={p.year} className="num">{p.total}</td>)}
                    <td className={`num ${d < 0 ? "down" : d > 0 ? "up" : "muted"}`}>{d > 0 ? `+${d}` : d === 0 ? "持平" : d}</td>
                    <td className="chev" aria-hidden="true">›</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
    </>
  );
}
