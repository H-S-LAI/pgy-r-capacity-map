"use client";
import Link from "next/link";
import { useState } from "react";
import LevelTag from "./LevelTag";
import Trend from "./Trend";
import { type Cell, COUNTIES, cellText, countyRank, hasSeats, yearList, yearRange } from "@/lib/util";
import MoreYears from "./MoreYears";

export type Row = {
  key: string; label: string; slug?: string; county: string; level?: string | null;
  years: Record<string, { cell: Cell; shared: string; names: string[]; notes: string[] }>;
};
export type Source = { year: number; total: number; date: string; zip: string; file: string; docs: string; check: string | null; r2?: number };

const ext = { target: "_blank", rel: "noreferrer" } as const;

export default function SpecialtyView({ name, rows, sources }: { name: string; rows: Row[]; sources: Source[] }) {
  const [all, setAll] = useState(false);
  const [county, setCounty] = useState("");
  const latest = Math.max(...sources.map((s) => s.year));
  const historic = latest < 111; // 近年沒有公告的科別直接顯示全部年度
  const years = yearList(sources.map((s) => s.year), all || historic);
  const src = Object.fromEntries(sources.map((s) => [s.year, s]));

  const value = (r: Row) => { const c = r.years[latest]?.cell; return c ? (c.own ?? 0) + c.shared.reduce((t, s) => t + s.n, 0) : -1; };
  const visible = rows.filter((r) => years.some((y) => r.years[y]));
  const list = visible.filter((r) => !county || r.county === county)
    .sort((a, b) => value(b) - value(a) || countyRank(a.county) - countyRank(b.county) || a.label.localeCompare(b.label, "zh-Hant"));

  return (
    <>
      <section>
        <h2>全台每年名額</h2>
        <Trend label={`${name}全台每年名額`} points={[...years].reverse().map((y) => ({ year: y, total: src[y].total }))} />
        <p className="small muted">各院{name}名額合計（名）。</p>
        {years.filter((y) => src[y].check).map((y) => (
          <p key={y} className="small muted">{y} 學年度公告合計與各院加總不符（{src[y].check!.replace("不符:", "")}），本站採各院加總。</p>
        ))}
        {years.filter((y) => src[y].r2).map((y) => (
          <p key={y} className="small muted">{y} 學年度公告分列 R1、R2，合計僅計 R1；R2 另有 {src[y].r2} 名。</p>
        ))}
        {!historic && <MoreYears all={all} onToggle={() => setAll(!all)} />}
      </section>

      <section>
        <h2>各院容額</h2>
        <div className="filters">
          <label>縣市
            <select value={county} onChange={(e) => setCounty(e.target.value)}>
              <option value="">全部</option>
              {COUNTIES.filter((n) => visible.some((r) => r.county === n)).map((n) => <option key={n}>{n}</option>)}
            </select>
          </label>
          <span className="muted small">共 {list.length} 家，依 {latest} 學年度名額排序。0：列於公告但無名額；—：該年度未列於公告。{list.some((r) => Object.values(r.years).some((d) => d?.cell?.shared.length)) && "共用：數家醫院合計名額，未分至各院。"}</span>
        </div>
        <div className="scroll">
          <table className="grid wide">
            <thead><tr><th>醫院</th>{years.map((y) => <th key={y} className="num">{y}</th>)}</tr></thead>
            <tbody>
              {list.map((r) => {
                const names = new Map<string, number[]>(), notes = new Map<string, number[]>(), shared = new Map<string, number[]>();
                const tbs = new Map<string, number[]>();
                for (const y of [...years].reverse()) {
                  const d = r.years[y];
                  if (!d) continue;
                  for (const n of d.names) names.set(n, [...(names.get(n) ?? []), y]);
                  for (const n of d.notes) notes.set(n, [...(notes.get(n) ?? []), y]);
                  if (d.shared) shared.set(d.shared, [...(shared.get(d.shared) ?? []), y]);
                  if (d.cell?.tb) { const t = `結核病計畫另列 ${d.cell.tb} 名`; tbs.set(t, [...(tbs.get(t) ?? []), y]); }
                }
                return (
                  <tr key={r.key}>
                    <th scope="row">
                      {r.slug ? <Link href={`/hospital/${r.slug}/`}>{r.label}</Link> : r.label}
                      <LevelTag level={r.level ?? null} />
                      <div className="sub">
                        {r.county}
                      </div>
                      {shared.size + tbs.size + notes.size > 0 && (
                        <details className="row-note"><summary>備註</summary>
                          {[...shared, ...tbs, ...notes].map(([t, ys]) => <div key={t}>{yearRange(ys)}：{t}</div>)}
                        </details>
                      )}
                    </th>
                    {years.map((y) => {
                      const c = r.years[y]?.cell ?? null;
                      return (
                        <td key={y} className="num">
                          {c ? <a className={hasSeats(c) ? "val" : "zero"} href={src[y].zip} {...ext}
                            title={`${src[y].date} 公告，官方 ZIP 內的 ${src[y].file}`}>{cellText(c)}</a> : <span className="muted">—</span>}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2>公告來源</h2>
        <ul className="remarks">
          {years.map((y) => (
            <li key={y}>{y} 學年度:{src[y].date} 公告,<a href={src[y].zip} {...ext}>官方 ZIP</a>，檔名 {src[y].file}
              <details><summary>公告文號</summary><div className="muted">{src[y].docs}</div></details></li>
          ))}
        </ul>
      </section>
    </>
  );
}
