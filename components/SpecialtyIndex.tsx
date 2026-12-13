"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export type Row = { slug: string; name: string; points: { year: number; total: number }[] };

export default function SpecialtyIndex({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [sort, setSort] = useState<"order" | "latest" | "diff">("order");
  const years = rows[0]?.points.map((p) => p.year) ?? [];
  const last = (r: Row) => r.points.at(-1)?.total ?? 0;
  const diff = (r: Row) => last(r) - (r.points[0]?.total ?? 0);
  const sorted = [...rows].sort((a, b) => sort === "latest" ? last(b) - last(a) : sort === "diff" ? diff(a) - diff(b) : 0);

  return (
    <>
      <h2>全台各科名額，{years[0]}–{years.at(-1)} 學年度</h2>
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
