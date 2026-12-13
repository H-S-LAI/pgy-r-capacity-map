"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { type Cell, LEVELS, countyRank, inArea, levelColor } from "@/lib/util";
import AreaSelect from "./AreaSelect";
import type { Card } from "./Finder";
import LevelTag from "./LevelTag";

const seats = (c: Cell) => (c ? (c.own ?? 0) + c.shared.reduce((t, s) => t + s.n, 0) : 0);
const label = (c: Cell) => (!c ? "" : c.own === null && c.shared.length ? `${c.shared[0].n} 共用` : String(seats(c)));

// 參考速食店優惠券網站:點科別複選,再選「全部都要有」(和)或「有其中一科就好」(或)
export default function Want({ cards, depts, year }: { cards: Card[]; depts: { slug: string; name: string }[]; year: number }) {
  const [picks, setPicks] = useState<string[]>([]);
  const [any, setAny] = useState(false);
  const [levels, setLevels] = useState<string[]>([]);
  const [county, setCounty] = useState("");
  const [needPgy, setNeedPgy] = useState(false);
  const [sort, setSort] = useState<"sum" | "pgy">("sum");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    setPicks((q.get("want") ?? "").split(",").filter(Boolean));
    setAny(q.get("any") === "1");
    setLevels((q.get("level") ?? "").split(",").filter(Boolean));
    setCounty(q.get("county") ?? "");
    setNeedPgy(q.get("pgy") === "1");
    if (q.get("sort") === "pgy") setSort("pgy");
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    const q = new URLSearchParams();
    if (picks.length) q.set("want", picks.join(","));
    if (any && picks.length > 1) q.set("any", "1");
    if (levels.length) q.set("level", levels.join(","));
    if (county) q.set("county", county);
    if (needPgy) q.set("pgy", "1");
    if (sort === "pgy") q.set("sort", "pgy");
    history.replaceState(history.state, "", q.size ? `?${q}` : location.pathname);
  }, [ready, picks, any, levels, county, needPgy, sort]);

  const toggle = (slug: string) => setPicks((p) => (p.includes(slug) ? p.filter((x) => x !== slug) : [...p, slug]));
  const want = depts.filter((d) => picks.includes(d.slug));
  const or = any && want.length > 1;
  const has = (c: Card, slug: string) => seats(c.dept[slug]?.cell ?? null) > 0;
  const levelOpts = [...LEVELS.map((l) => l.name), "其他"];

  const list = useMemo(() => cards
    .filter((c) => (or ? want.some((d) => has(c, d.slug)) : want.every((d) => has(c, d.slug))))
    .filter((c) => !levels.length || levels.includes(c.level ?? "其他"))
    .filter((c) => inArea(c.county, county))
    .filter((c) => !needPgy || !!c.pgy?.current)
    .filter((c) => want.length > 0 || Object.values(c.dept).some((d) => seats(d.cell) > 0))
    .map((c) => ({ c, hit: or ? want.filter((d) => has(c, d.slug)).length : 0, sum: depts.reduce((t, d) => t + seats(c.dept[d.slug]?.cell ?? null), 0) }))
    // 「或」的時候符合越多科越前面;同分再依 PGY 或專科總名額
    .sort((a, b) => b.hit - a.hit || (sort === "pgy" ? (b.c.pgy?.n ?? -1) - (a.c.pgy?.n ?? -1) : b.sum - a.sum) || countyRank(a.c.county) - countyRank(b.c.county)),
  [cards, want, or, levels, county, needPgy, sort, depts]);

  const reset = () => { setPicks([]); setAny(false); setLevels([]); setCounty(""); setNeedPgy(false); setSort("sum"); };

  return (
    <>
      <div className="ask">
        <p className="ask-line">我想要{want.length ? <>有 {want.map((d, i) => (
            <span key={d.slug}>{i > 0 && (i === want.length - 1 ? (or ? " 或 " : " 和 ") : "、")}{d.name}</span>))} 容額</> : "⋯"}的
          {levels.length ? levelOpts.filter((l) => levels.includes(l)).map((l, i) => (
            <span key={l}>{i > 0 && "、"}<span className="lv-word" style={{ "--c": levelColor(l === "其他" ? null : l) } as React.CSSProperties}>{l === "其他" ? "其他醫院" : l}</span></span>
          )) : "醫院"}
          {county && `，在${county}`}
        </p>
        <p className="ask-hint">點選想要的科別，可複選。名額為 {year} 學年度公告。</p>
      </div>

      <div className="chips" role="group" aria-label="科別">
        {depts.map((d) => (
          <button key={d.slug} type="button" className="chip" data-state={picks.includes(d.slug) ? "want" : "off"} onClick={() => toggle(d.slug)}
            aria-pressed={picks.includes(d.slug)}>
            {d.name}
          </button>
        ))}
      </div>
      {want.length > 1 && (
        <div className="seg small-seg andor" role="group" aria-label="選了多科時">
          <button type="button" aria-pressed={!any} onClick={() => setAny(false)}>{want.length} 科全部都要有</button>
          <button type="button" aria-pressed={any} onClick={() => setAny(true)}>有其中一科就好</button>
        </div>
      )}
      <div className="chips" role="group" aria-label="評鑑層級">
        {levelOpts.map((l) => (
          <button key={l} type="button" className="chip lv-chip" data-state={levels.includes(l) ? "want" : "off"} aria-pressed={levels.includes(l)}
            onClick={() => setLevels((v) => (v.includes(l) ? v.filter((x) => x !== l) : [...v, l]))}
            style={{ "--c": levelColor(l === "其他" ? null : l) } as React.CSSProperties} data-level="">
            <i className="dot" />{l}
          </button>
        ))}
      </div>
      <div className="chips">
        <span className="pick"><AreaSelect value={county} onChange={setCounty} counties={cards.map((c) => c.county)} /></span>
        <button type="button" className="chip" data-state={needPgy ? "want" : "off"} onClick={() => setNeedPgy(!needPgy)}>要有 PGY</button>
        <button type="button" className="chip reset" onClick={reset}>重置</button>
      </div>

      <p className="count">{list.length ? `共 ${list.length} 家` : "沒有符合的醫院，少選一科或放寬層級試試。"}</p>
      <ul className="coupons swap" key={JSON.stringify([picks, or, levels, county, needPgy, sort])}>
        {list.slice(0, 120).map(({ c, hit, sum }) => {
          const shown = want.length ? want : depts.filter((d) => has(c, d.slug)).sort((a, b) => seats(c.dept[b.slug]?.cell ?? null) - seats(c.dept[a.slug]?.cell ?? null)).slice(0, 4);
          const combo = shown.map((d, i) => (
            <span key={d.slug} className={has(c, d.slug) ? "" : "miss"}>{i > 0 && " + "}{d.name} {has(c, d.slug) ? label(c.dept[d.slug]?.cell ?? null) : "無"}</span>));
          const href = c.pgy ? `/hospital/${c.slug}/` : null;
          const name = href ? <Link href={href}>{c.short}</Link> : c.short;
          return (
            <li key={c.slug} className="coupon" style={{ "--c": levelColor(c.level) } as React.CSSProperties}>
              <div className="coupon-head">
                <span className="coupon-name">{name}<LevelTag level={c.level} /></span>
                {or ? <span className="coupon-sum">{hit}<small> / {want.length} 科</small></span>
                  : !want.length && <span className="coupon-sum">{sum}<small> 名專科</small></span>}
              </div>
              <div className="coupon-combo">{combo}{!want.length && " ⋯"}</div>
              <div className="coupon-meta">{c.county}{c.pgy?.current ? `，PGY1 ${c.pgy.n}` : "，無 PGY"}</div>
            </li>
          );
        })}
      </ul>
      {list.length > 120 && <p className="small muted">僅列出前 120 家，多選幾科可縮小範圍。</p>}
    </>
  );
}
