"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { type Cell, COUNTIES, LEVELS, countyRank, levelColor } from "@/lib/util";
import type { Card } from "./Finder";
import LevelTag from "./LevelTag";

type Pick = "want" | "no";
const seats = (c: Cell) => (c ? (c.own ?? 0) + c.shared.reduce((t, s) => t + s.n, 0) : 0);
const label = (c: Cell) => (!c ? "" : c.own === null && c.shared.length ? `${c.shared[0].n} 共用` : String(seats(c)));

// 參考速食店優惠券網站:點科別按鈕挑「要」或「不要」,列出符合的醫院與組合
export default function Want({ cards, depts, year }: { cards: Card[]; depts: { slug: string; name: string }[]; year: number }) {
  const [picks, setPicks] = useState<Record<string, Pick>>({});
  const [levels, setLevels] = useState<string[]>([]);
  const [county, setCounty] = useState("");
  const [needPgy, setNeedPgy] = useState(false);
  const [sort, setSort] = useState<"sum" | "pgy">("sum");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const p: Record<string, Pick> = {};
    for (const s of (q.get("want") ?? "").split(",").filter(Boolean)) p[s] = "want";
    setPicks(p);
    setLevels((q.get("level") ?? "").split(",").filter(Boolean));
    setCounty(q.get("county") ?? "");
    setNeedPgy(q.get("pgy") === "1");
    if (q.get("sort") === "pgy") setSort("pgy");
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    const q = new URLSearchParams();
    const want = Object.keys(picks).filter((k) => picks[k] === "want"), no = Object.keys(picks).filter((k) => picks[k] === "no");
    if (want.length) q.set("want", want.join(","));
    if (no.length) q.set("no", no.join(","));
    if (levels.length) q.set("level", levels.join(","));
    if (county) q.set("county", county);
    if (needPgy) q.set("pgy", "1");
    if (sort === "pgy") q.set("sort", "pgy");
    history.replaceState(history.state, "", q.size ? `?${q}` : location.pathname);
  }, [ready, picks, levels, county, needPgy, sort]);

  const cycle = (slug: string) => setPicks((p) => {
    const next = { ...p };
    if (p[slug]) delete next[slug]; else next[slug] = "want";
    return next;
  });
  const want = depts.filter((d) => picks[d.slug] === "want");
  const no = depts.filter((d) => picks[d.slug] === "no");
  const levelOpts = [...LEVELS.map((l) => l.name), "其他"];

  const list = useMemo(() => cards
    .filter((c) => want.every((d) => seats(c.dept[d.slug]?.cell ?? null) > 0))
    .filter((c) => no.every((d) => seats(c.dept[d.slug]?.cell ?? null) === 0))
    .filter((c) => !levels.length || levels.includes(c.level ?? "其他"))
    .filter((c) => !county || c.county === county)
    .filter((c) => !needPgy || !!c.pgy?.current)
    .filter((c) => want.length > 0 || Object.values(c.dept).some((d) => seats(d.cell) > 0))
    .map((c) => ({ c, sum: (want.length ? want : depts).reduce((t, d) => t + seats(c.dept[d.slug]?.cell ?? null), 0) }))
    .sort((a, b) => (sort === "pgy" ? (b.c.pgy?.n ?? -1) - (a.c.pgy?.n ?? -1) : b.sum - a.sum) || countyRank(a.c.county) - countyRank(b.c.county)),
  [cards, want, no, levels, county, needPgy, sort, depts]);

  const reset = () => { setPicks({}); setLevels([]); setCounty(""); setNeedPgy(false); setSort("sum"); };

  return (
    <>
      <div className="ask">
        <p className="ask-line">我想要{want.length ? `有 ${want.map((d) => d.name).join("、")} 容額` : "⋯"}的
          {levels.length ? levelOpts.filter((l) => levels.includes(l)).map((l, i) => (
            <span key={l}>{i > 0 && "、"}<span className="lv-word" style={{ "--c": levelColor(l === "其他" ? null : l) } as React.CSSProperties}>{l === "其他" ? "其他醫院" : l}</span></span>
          )) : "醫院"}
          {county && `，在${county}`}
        </p>
        <p className="ask-hint">實驗功能，參考速食店優惠券網站的設計。點選想要的科別，可以複選。名額為 {year} 學年度公告。</p>
      </div>

      <div className="chips" role="group" aria-label="科別">
        {depts.map((d) => (
          <button key={d.slug} type="button" className="chip" data-state={picks[d.slug] ?? "off"} onClick={() => cycle(d.slug)}
            aria-pressed={picks[d.slug] === "want"}>
            {d.name}
          </button>
        ))}
      </div>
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
        <span className="pick"><select aria-label="縣市" value={county} onChange={(e) => setCounty(e.target.value)}>
          <option value="">全台</option>
          {COUNTIES.filter((n) => cards.some((c) => c.county === n)).map((n) => <option key={n}>{n}</option>)}
        </select></span>
        <button type="button" className="chip" data-state={needPgy ? "want" : "off"} onClick={() => setNeedPgy(!needPgy)}>要有 PGY</button>
        <button type="button" className="chip reset" onClick={reset}>重置</button>
      </div>

      <p className="count">{list.length ? `共 ${list.length} 家` : "沒有符合的醫院，少選一科或放寬層級試試。"}</p>
      <ul className="coupons swap" key={JSON.stringify([picks, levels, county, needPgy, sort])}>
        {list.slice(0, 120).map(({ c, sum }) => {
          const combo = (want.length ? want : depts.filter((d) => seats(c.dept[d.slug]?.cell ?? null) > 0).sort((a, b) => seats(c.dept[b.slug]?.cell ?? null) - seats(c.dept[a.slug]?.cell ?? null)).slice(0, 4))
            .map((d) => `${d.name} ${label(c.dept[d.slug]?.cell ?? null)}`).join(" + ");
          const href = c.pgy ? `/hospital/${c.slug}/` : null;
          const name = href ? <Link href={href}>{c.short}</Link> : c.short;
          return (
            <li key={c.slug} className="coupon" style={{ "--c": levelColor(c.level) } as React.CSSProperties}>
              <div className="coupon-head">
                <span className="coupon-name">{name}<LevelTag level={c.level} /></span>
                <span className="coupon-sum">{sum}<small>{want.length ? " 名" : " 名專科"}</small></span>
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
