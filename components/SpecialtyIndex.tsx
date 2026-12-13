"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Trend from "./Trend";

export type Row = { slug: string; name: string; points: { year: number; total: number }[] };

export default function SpecialtyIndex({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [mode, setMode] = useState<"bars" | "table">("table");
  const [sort, setSort] = useState<"order" | "latest" | "diff">("order");
  useEffect(() => { if (new URLSearchParams(location.search).get("mode") === "bars") setMode("bars"); }, []);
  const pick = (m: "bars" | "table") => {
    setMode(m);
    history.replaceState(history.state, "", m === "bars" ? "?mode=bars" : location.pathname);
  };
  const years = rows[0]?.points.map((p) => p.year) ?? [];
  const last = (r: Row) => r.points.at(-1)?.total ?? 0;
  const diff = (r: Row) => last(r) - (r.points[0]?.total ?? 0);
  const sorted = [...rows].sort((a, b) => sort === "latest" ? last(b) - last(a) : sort === "diff" ? diff(a) - diff(b) : 0);

  return (
    <>
      <div className="seg small-seg" role="group" aria-label="顯示方式">
        <button type="button" aria-pressed={mode === "table"} onClick={() => pick("table")}>表格</button>
        <button type="button" aria-pressed={mode === "bars"} onClick={() => pick("bars")}>長條圖</button>
      </div>
      {mode === "table" && <p className="small muted">點任一科看各醫院的名額。</p>}
      {mode === "table" ? (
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
      ) : (
        <ul className="cards">
          {rows.map((r) => (
            <li key={r.slug} className="card">
              <Link href={`/specialty/${r.slug}/`} className="card-name">{r.name}</Link>
              <Trend label={r.name} points={r.points} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
