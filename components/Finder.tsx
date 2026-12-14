"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useState } from "react";
import { type Cell, LEVELS, NO_LEVEL_COLOR, cellText, countyRank, hasSeats, inArea, levelColor, seatsOf, sortSeats } from "@/lib/util";
import AreaSelect from "./AreaSelect";
import LevelTag from "./LevelTag";
import SharePop from "./SharePop";
import Terms from "./Terms";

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
  const [sortKey, setSortKey] = useState<"county" | "seats">("county");
  const [pgyOn, setShowPgy] = useState(true); // 關掉給已過 PGY、只看住院醫師容額的人用
  const [ready, setReady] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null); // 電腦版滑過列表的醫院,地圖上標出來
  const [draft, setDraft] = useState<string | null>(null); // 地圖彈出框按「分享」時要送出的文字
  // 分享一家醫院:PGY 和有名額的各科,連結打開就是這家的頁面
  const shareHospital = (slug: string) => {
    const c = cards.find((x) => x.slug === slug);
    if (!c) return;
    const rows = depts.filter((d) => hasSeats(c.dept[d.slug]?.cell ?? null)).map((d) => `${d.name} ${cellText(c.dept[d.slug].cell)}`);
    const year = Math.max(...depts.map((d) => c.dept[d.slug]?.year ?? 0));
    setDraft([
      `快看！${c.short}（${[c.county, c.level].filter(Boolean).join("，")}）的訓練容額：`,
      ...(c.pgy ? [`PGY1：${pgyText(c)}`] : []),
      ...(rows.length ? [`${year} 學年度住院醫師：${rows.join("、")}`] : []),
      `來查查看哪些醫院有你想申請的科別 👉 ${location.origin}${hrefOf(c)}`,
    ].join("\n"));
  };

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    if (q.get("view") === "list") setView("list");
    setCounty(q.get("county") ?? "");
    setDept(q.get("dept") ?? "");
    setShowPgy(q.get("pgy") !== "0");
    if (q.get("sort") === "seats") setSortKey("seats");
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    const q = new URLSearchParams();
    if (view === "list") q.set("view", "list");
    if (county) q.set("county", county);
    if (dept) q.set("dept", dept);
    if (!pgyOn) q.set("pgy", "0");
    if (sortKey === "seats") q.set("sort", "seats");
    history.replaceState(history.state, "", q.size ? `?${q}` : location.pathname);
  }, [ready, view, county, dept, pgyOn, sortKey]);
  // 科別選 PGY(不選專科)時一定顯示 PGY;選了專科才可以把 PGY 關掉
  const showPgy = pgyOn || !dept;

  const deptName = depts.find((d) => d.slug === dept)?.name;
  // 沒選科別:只列 PGY 醫院;選了科別:再加上該科公告有列、但沒有 PGY 的醫院
  // 關掉 PGY:只列該科公告有列的醫院(沒選科別就不列)
  const inScope = (c: Card) => (showPgy ? !!c.pgy || !!(dept && c.dept[dept]) : !!(dept && c.dept[dept]?.cell));
  const list = cards.filter((c) => inScope(c) && inArea(c.county, county))
    .sort((a, b) => countyRank(a.county) - countyRank(b.county)
      || (dept ? sortSeats(b.dept[dept]?.cell ?? null) - sortSeats(a.dept[dept]?.cell ?? null) : 0)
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
          <>
          <div className="rows-wrap">
            <table className="rows">
              <thead>
                <tr>
                  <th><button type="button" className="sort" aria-pressed={sortKey === "county"} onClick={() => setSortKey("county")}>醫院</button></th>
                  <th className="num"><button type="button" className="sort" aria-pressed={sortKey === "seats"} onClick={() => setSortKey("seats")}
                    title={`依${dept ? deptName : "PGY1 "}名額由多到少排列`}>{dept && deptYear !== pgyYear ? "名額" : `${pgyYear} 學年度名額`}</button></th>
                </tr>
              </thead>
              <tbody>
                {[...list].sort((a, b) => sortKey !== "seats" ? 0
                  : dept ? sortSeats(b.dept[dept]?.cell ?? null) - sortSeats(a.dept[dept]?.cell ?? null) || Number(!!b.dept[dept]?.cell) - Number(!!a.dept[dept]?.cell)
                  : (b.pgy?.current ? b.pgy.n ?? 0 : -1) - (a.pgy?.current ? a.pgy.n ?? 0 : -1)).map((c) => {
                  const d = dept ? c.dept[dept] : undefined;
                  return (
                    <tr key={c.slug} onMouseEnter={(e) => { if (e.nativeEvent instanceof MouseEvent && matchMedia("(hover: hover)").matches) setHovered(c.slug); }}
                      onMouseLeave={() => setHovered(null)}>
                      <th scope="row"><Link href={hrefOf(c)}>{c.short}</Link><LevelTag level={c.level} /><div className="small muted">{c.county}</div></th>
                      <td className="num">
                        {showPgy && <div className="val-line"><span className="val-k">PGY1</span>
                          {c.pgy?.current ? <b>{c.pgy.n}</b> : <span className="small muted">{c.pgy ? "本年未列" : "無"}</span>}</div>}
                        {d && <div className="val-line"><span className="val-k">{deptName}</span>
                          {!d.cell ? <span className="small muted">未列</span>
                            : d.cell.own === null && d.cell.shared.length ? <b>{d.cell.shared[0].n}<small className="muted"> 共用</small></b>
                            : <b className={hasSeats(d.cell) ? "" : "muted"}>{cellText(d.cell)}</b>}</div>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {dept && <Terms keys={["0", "共用"]} />}
          </>
  );

  return (
    <>
      <div className="ask">
        <p className="ask-line">列出{" "}
          <span className="pick"><AreaSelect value={county} onChange={setCounty} counties={cards.filter(inScope).map((c) => c.county)} /></span>
          {" "}的醫院，看{" "}
          <span className="pick"><select aria-label="科別" value={dept} onChange={(e) => setDept(e.target.value)}>
            <option value="">PGY</option>
            {depts.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}
          </select></span>
          {" 住院醫師訓練容額"}
        </p>
        <p className="ask-hint">116 學年度尚未公告，僅列出 {pgyYear} 學年度名額。</p>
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
        ? (dept ? `共 ${list.length} 家，列於 ${depts.find((d) => d.slug === dept)?.year} 學年度${deptName}公告` : "")
        : dept
          ? `共 ${list.length} 家：PGY 訓練醫院 ${pgyCount} 家，僅有${deptName}容額 ${list.length - pgyCount} 家`
          : `共 ${list.length} 家 PGY 訓練醫院`}</p>

      <div className="swap" key={view === "map" ? "map" : `list-${county}-${dept}-${showPgy}-${sortKey}`}>
      {!showPgy && !dept ? (
        <p className="note">選一個科別來看各院住院醫師容額。</p>
      ) : view === "map" ? (
        <div className="map-split">
          <div className="map-side">
          <MapView highlight={hovered} onShare={shareHospital} points={list.filter((c) => c.coord).map((c) => ({
            slug: c.slug, href: hrefOf(c), name: c.short, coord: c.coord!, color: levelColor(c.level),
            n: dept ? seatsOf(c.dept[dept]?.cell ?? null) * 6 : c.pgy?.n ?? 0, hollow: showPgy && !!dept && !hasSeats(c.dept[dept]?.cell ?? null),
            lines: [[c.county, c.level].filter(Boolean).join(" "), ...(showPgy ? [c.pgy ? `PGY1 ${pgyText(c)}` : "無 PGY"] : []),
              ...(dept ? [`${deptName} ${deptText(c)}`] : [])],
          }))} />
          <p className="legend">
            {LEVELS.filter((l) => list.some((c) => c.level === l.name)).map((l) => (
              <span key={l.name}><i style={{ background: l.color }} />{l.name}</span>))}
            {list.some((c) => !c.level) && <span><i style={{ background: NO_LEVEL_COLOR }} />其他</span>}
          </p>
          <p className="muted">顏色：評鑑層級；圓點大小：{dept ? `${deptName}名額` : "PGY1 名額"}{showPgy && dept ? `；空心：${deptName} 0 名或未列於公告` : ""}。</p>
          {noCoord.length > 0 && (
            <p className="muted">{noCoord.length} 家尚無座標，未標示於地圖：{noCoord.map((c) => c.short).join("、")}</p>
          )}
          </div>
          <div className="map-list">{rowsTable}</div>
        </div>
      ) : (
        <>
          {rowsTable}
        </>
      )}
      </div>
      {draft !== null && <SharePop draft={draft} onClose={() => setDraft(null)} />}
    </>
  );
}
