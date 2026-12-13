"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { type Cell, COUNTIES, LEVELS, NO_LEVEL_COLOR, cellText, countyRank, hasSeats, levelColor, seatsOf } from "@/lib/util";
import LevelTag from "./LevelTag";

const MapView = dynamic(() => import("./MapView"), { ssr: false, loading: () => <p className="muted">地圖載入中</p> });

export type Card = {
  slug: string; short: string; county: string; level: string | null; trial: boolean; coord: [number, number] | null;
  pgy: { year: number; n: number | null; current: boolean; prev: number | null } | null; // null = 不是 PGY 訓練醫院
  specSum?: number; deptWith?: number;
  dept: Record<string, { year: number; cell: Cell; shared: string }>;
};

export default function Finder({ cards, depts }: { cards: Card[]; depts: { slug: string; name: string; year: number }[] }) {
  const [view, setView] = useState<"list" | "map">("map");
  const [county, setCounty] = useState("");
  const [dept, setDept] = useState("");
  const [sortKey, setSortKey] = useState<"county" | "pgy" | "spec" | "dept">("county");
  const [pgyOn, setShowPgy] = useState(true); // 關掉給已過 PGY、只看住院醫師容額的人用
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    if (q.get("view") === "list") setView("list");
    setCounty(q.get("county") ?? "");
    setDept(q.get("dept") ?? "");
    setShowPgy(q.get("pgy") !== "0");
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    const q = new URLSearchParams();
    if (view === "list") q.set("view", "list");
    if (county) q.set("county", county);
    if (dept) q.set("dept", dept);
    if (!pgyOn) q.set("pgy", "0");
    history.replaceState(history.state, "", q.size ? `?${q}` : location.pathname);
  }, [ready, view, county, dept, pgyOn]);
  // 科別選 PGY(不選專科)時一定顯示 PGY;選了專科才可以把 PGY 關掉
  const showPgy = pgyOn || !dept;

  const deptName = depts.find((d) => d.slug === dept)?.name;
  // 沒選科別:只列 PGY 醫院;選了科別:再加上該科公告有列、但沒有 PGY 的醫院
  // 關掉 PGY:只列該科公告有列的醫院(沒選科別就不列)
  const inScope = (c: Card) => (showPgy ? !!c.pgy || !!(dept && c.dept[dept]) : !!(dept && c.dept[dept]?.cell));
  const list = cards.filter((c) => inScope(c) && (!county || c.county === county))
    .sort((a, b) => countyRank(a.county) - countyRank(b.county)
      || (dept ? seatsOf(b.dept[dept]?.cell ?? null) - seatsOf(a.dept[dept]?.cell ?? null) : 0)
      || Number(!!b.pgy?.current) - Number(!!a.pgy?.current) || (b.pgy?.n ?? 0) - (a.pgy?.n ?? 0));
  const pgyText = (c: Card) => (!c.pgy ? "無 PGY" : c.pgy.current ? `${c.pgy.n} 名` : `未列(最後一次 ${c.pgy.year} 學年度 ${c.pgy.n} 名)`);
  const hrefOf = (c: Card) => (c.pgy ? `/hospital/${c.slug}/` : `/specialty/${dept}/`);
  const pgyYear = Math.max(...cards.flatMap((c) => (c.pgy?.current ? [c.pgy.year] : [])));
  const deptYear = depts.find((d) => d.slug === dept)?.year;
  const pgyCount = list.filter((c) => c.pgy).length;
  const deptText = (c: Card) => {
    const d = c.dept[dept];
    if (!d) return null;
    if (!d.cell) return "未列於公告";
    if (d.cell.shared.length && d.cell.own === null) return `${d.cell.shared.map((s) => s.n).join()} 名，共用`;
    return d.cell.own === null ? "公告空白" : `${cellText(d.cell)} 名`;
  };
  const noCoord = list.filter((c) => !c.coord);

  const rowsTable = (
          <div className="rows-wrap">
            <table className="rows">
              <thead>
                <tr>
                  <th><button type="button" className="sort" aria-pressed={sortKey === "county"} onClick={() => setSortKey("county")}>醫院</button></th>
                  <th className="num">
                    {showPgy && <button type="button" className="sort" aria-pressed={sortKey === "pgy"} onClick={() => setSortKey("pgy")}>{pgyYear} PGY1</button>}
                    {showPgy && dept && " / "}
                    {dept && <button type="button" className="sort" aria-pressed={sortKey === "dept"} onClick={() => setSortKey("dept")}>{deptYear} {deptName}</button>}
                  </th>
                </tr>
              </thead>
              <tbody>
                {[...list].sort((a, b) => sortKey === "pgy" ? (b.pgy?.n ?? -1) - (a.pgy?.n ?? -1)
                  : sortKey === "dept" ? seatsOf(b.dept[dept]?.cell ?? null) - seatsOf(a.dept[dept]?.cell ?? null) : 0).map((c) => {
                  const d = dept ? c.dept[dept] : undefined;
                  return (
                    <tr key={c.slug}>
                      <th scope="row"><Link href={hrefOf(c)}>{c.short}</Link><LevelTag level={c.level} /><div className="small muted">{c.county}</div></th>
                      <td className="num">
                        {showPgy && <div>{c.pgy?.current ? <b>{c.pgy.n}</b> : <span className="small muted">{c.pgy ? "PGY1 未列" : "無 PGY"}</span>}</div>}
                        {d && <div className={hasSeats(d.cell) ? "strong" : "muted small"}>
                          {!d.cell ? "未列" : d.cell.own === null && d.cell.shared.length ? `${d.cell.shared[0].n} 共用` : `${cellText(d.cell)} 名`}
                        </div>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
  );

  return (
    <>
      <div className="ask">
        <p className="ask-line">列出{" "}
          <span className="pick"><select aria-label="縣市" value={county} onChange={(e) => setCounty(e.target.value)}>
            <option value="">全台</option>
            {COUNTIES.filter((n) => cards.some((c) => inScope(c) && c.county === n)).map((n) => <option key={n}>{n}</option>)}
          </select></span>
          {" "}的醫院，看{" "}
          <span className="pick"><select aria-label="科別" value={dept} onChange={(e) => setDept(e.target.value)}>
            <option value="">PGY</option>
            {depts.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}
          </select></span>
          {dept ? " 住院醫師訓練容額" : " 訓練容額"}
        </p>
        <div className="ask-sub">
          {dept && <label className="check">
            <input type="checkbox" checked={pgyOn} onChange={(e) => setShowPgy(e.target.checked)} />同時顯示 PGY
          </label>}
          <div className="seg" role="group" aria-label="顯示方式">
            <button type="button" aria-pressed={view === "map"} onClick={() => setView("map")}>地圖</button>
            <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")}>列表</button>
          </div>
        </div>
      </div>
      <p className="count">{!showPgy
        ? (dept ? `${list.length} 家醫院列在 ${depts.find((d) => d.slug === dept)?.year} 學年度${deptName}公告` : "")
        : dept
          ? `${list.length} 家，PGY 訓練醫院 ${pgyCount} 家，另有 ${list.length - pgyCount} 家只有${deptName}容額`
          : `${list.length} 家 PGY 訓練醫院`}</p>

      <div className="swap" key={view === "map" ? "map" : `list-${county}-${dept}-${showPgy}`}>
      {!showPgy && !dept ? (
        <p className="note">選一個科別來看各院住院醫師容額。</p>
      ) : view === "map" ? (
        <>
          <MapView points={list.filter((c) => c.coord).map((c) => ({
            slug: c.slug, href: hrefOf(c), name: c.short, coord: c.coord!, color: levelColor(c.level),
            n: dept ? seatsOf(c.dept[dept]?.cell ?? null) * 6 : c.pgy?.n ?? 0, hollow: showPgy && !!dept && !hasSeats(c.dept[dept]?.cell ?? null),
            lines: [[c.county, c.level].filter(Boolean).join(" "), ...(showPgy ? [c.pgy ? `PGY1 ${pgyText(c)}` : "無 PGY"] : []),
              ...(dept ? [`${deptName} ${deptText(c)}`] : [])],
          }))} />
          <p className="legend">
            {LEVELS.filter((l) => list.some((c) => c.level === l.name)).map((l) => (
              <span key={l.name}><i style={{ background: l.color }} />{l.name}</span>))}
            {list.some((c) => !c.level) && <span><i style={{ background: NO_LEVEL_COLOR }} />無評鑑層級資料</span>}
          </p>
          <p className="muted">顏色代表評鑑層級,圓點大小代表{dept ? `${deptName}名額` : " PGY1 名額"}{showPgy && dept ? `;空心代表${deptName}為 0 名或公告未列` : ""}。</p>
          {noCoord.length > 0 && (
            <p className="muted">{noCoord.length} 家還沒有座標,沒有畫在地圖上:{noCoord.map((c) => c.short).join("、")}</p>
          )}
          <div style={{ marginTop: 20 }}>{rowsTable}</div>
        </>
      ) : (
        <>
          {rowsTable}
        </>
      )}
      </div>
    </>
  );
}
