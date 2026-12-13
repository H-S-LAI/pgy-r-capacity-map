"use client";
import Link from "next/link";
import { useState } from "react";
import { type Cell, cellText, yearList, yearRange } from "@/lib/util";
import type { PgyYear } from "@/lib/types";
import MoreYears from "./MoreYears";
import Terms from "./Terms";

export type DeptRow = {
  slug: string; name: string;
  years: Record<string, { cell: Cell; shared: string; names: string[]; adjust: string[]; notes: string[]; date: string; zip: string; file: string; docs: string }>;
  offered: number[]; // 該科有公告的年度
};

const ext = { target: "_blank", rel: "noreferrer" } as const;

export default function HospitalTables({ pgy, rows, specYears }: {
  pgy: Record<string, PgyYear>; rows: DeptRow[]; specYears: number[];
}) {
  const [allPgy, setAllPgy] = useState(false);
  const [all, setAll] = useState(false);
  const years = yearList(specYears, all);
  const shown = rows.filter((r) => years.some((y) => r.offered.includes(y)));
  const pgyYears = yearList(Object.keys(pgy), allPgy);

  const remarks: string[] = [];
  for (const r of shown) {
    const byText = new Map<string, number[]>();
    const add = (t: string, y: number) => byText.set(t, [...(byText.get(t) ?? []), y]);
    for (const y of years) {
      const d = r.years[y];
      if (!d) continue;
      for (const n of d.names) add(`公告名稱「${n}」`, y);
      if (d.shared) add(d.shared, y);
      if (d.cell?.tb) add(`結核病計畫容額另列 ${d.cell.tb} 名`, y);
      for (const a of d.adjust) add(`容額調整:${a}`, y);
      for (const n of d.notes) add(n, y);
    }
    for (const [t, ys] of byText) remarks.push(`${r.name}(${yearRange(ys)}):${t}`);
  }

  return (
    <>
      <section>
        <h2>PGY1 歷年名額</h2>
        <table className="compact">
          <thead><tr><th>學年度</th><th className="num">名額</th></tr></thead>
          <tbody>
            {pgyYears.map((y) => {
              const p = pgy[y];
              return (
                <tr key={y}>
                  <th scope="row">{y}</th>
                  <td className="num">
                    <b>{p.n ?? "空白"}</b>
                    {p.original !== null && <div className="small muted">原核定 {p.original}</div>}
                    {p.military !== null && <div className="small muted">軍費生 {p.military}(依備註)</div>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {Object.keys(pgy).some((y) => Number(y) < 111) && <MoreYears all={allPgy} onToggle={() => setAllPgy(!allPgy)} />}
        {pgyYears.some((y) => pgy[y].original !== null) && <Terms keys={["原核定"]} />}
      </section>

      <section>
        <h2>各科專科容額</h2>
        <p className="muted small">0：列於公告但無名額；—：該年度未列於公告；共用：數家醫院合計名額，未分至各院。點數字可下載公告 ZIP，點科名可看全台。</p>
        <MoreYears all={all} onToggle={() => setAll(!all)} />
        <div className="scroll">
          <table className="grid">
            <thead><tr><th>科別</th>{years.map((y) => <th key={y} className="num">{y}</th>)}</tr></thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.slug}>
                  <th scope="row"><Link href={`/specialty/${r.slug}/`}>{r.name}</Link></th>
                  {years.map((y) => {
                    const d = r.years[y];
                    const zip = d?.zip;
                    const text = cellText(d?.cell ?? null);
                    return (
                      <td key={y} className="num">
                        {zip && d.cell ? <a className={text === "0" ? "zero" : "val"} href={zip} {...ext}
                          title={`${d.date} 公告，官方 ZIP 內的 ${d.file}`}>{text}</a> : <span className="muted">—</span>}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {remarks.length > 0 && (
          <details>
            <summary>備註({remarks.length})</summary>
            <ul className="remarks">{remarks.map((t) => <li key={t}>{t}</li>)}</ul>
            {remarks.some((t) => t.includes("偏遠") || t.includes("結核")) &&
              <Terms keys={[...(remarks.some((t) => t.includes("偏遠")) ? ["偏遠地區支援"] : []), ...(remarks.some((t) => t.includes("結核")) ? ["結核病計畫"] : [])]} />}
          </details>
        )}
        <details>
          <summary>PGY1 公告日期與 PDF</summary>
          <ul className="remarks">
            {Object.keys(pgy).map(Number).sort((a, b) => b - a).map((y) => (
              <li key={y}>{y} 學年度：{pgy[y].date} 公告，<a href={pgy[y].url} {...ext} title={pgy[y].file}>PDF</a>
                {(y === 109 || y === 110) && "（取自 PGY2 修正公告）"}</li>
            ))}
          </ul>
        </details>
        <details>
          <summary>專科容額公告文號與檔名</summary>
          {shown.map((r) => (
            <details key={r.slug} className="nested">
              <summary>{r.name}</summary>
              <ul className="remarks">
                {years.filter((y) => r.years[y]).map((y) => {
                  const d = r.years[y];
                  return (
                    <li key={y}>{y} 學年度:{d.date} 公告,<a href={d.zip} {...ext}>官方 ZIP</a>，檔名 {d.file}
                      <div className="muted">{d.docs}</div></li>
                  );
                })}
              </ul>
            </details>
          ))}
        </details>
      </section>
    </>
  );
}
