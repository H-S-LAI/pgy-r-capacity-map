"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { type Cell, LEVELS, countyRank, inArea, levelColor } from "@/lib/util";
import AreaSelect from "./AreaSelect";
import type { Card } from "./Finder";
import LevelTag from "./LevelTag";

const seats = (c: Cell) => (c ? (c.own ?? 0) + c.shared.reduce((t, s) => t + s.n, 0) : 0);
const label = (c: Cell) => (!c ? "" : c.own === null && c.shared.length ? `${c.shared[0].n} 共用` : String(seats(c)));

// 參考速食店優惠券網站:先選「一定要有」或「有的話更好」,再點科別。一定要有:沒有就不列;有的話更好:有越多排越前面
export default function Want({ cards, depts, year }: { cards: Card[]; depts: { slug: string; name: string }[]; year: number }) {
  const [picks, setPicks] = useState<Record<string, "must" | "nice">>({});
  const [mode, setMode] = useState<"must" | "nice">("must");
  const [levels, setLevels] = useState<string[]>([]);
  const [county, setCounty] = useState("");
  const [needPgy, setNeedPgy] = useState(false);
  const [sort, setSort] = useState<"sum" | "pgy">("sum");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const p: Record<string, "must" | "nice"> = {};
    for (const s of (q.get("want") ?? "").split(",").filter(Boolean)) p[s] = "must";
    for (const s of (q.get("plus") ?? "").split(",").filter(Boolean)) p[s] = "nice";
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
    const ks = (m: string) => Object.keys(picks).filter((k) => picks[k] === m);
    if (ks("must").length) q.set("want", ks("must").join(","));
    if (ks("nice").length) q.set("plus", ks("nice").join(","));
    if (levels.length) q.set("level", levels.join(","));
    if (county) q.set("county", county);
    if (needPgy) q.set("pgy", "1");
    if (sort === "pgy") q.set("sort", "pgy");
    history.replaceState(history.state, "", q.size ? `?${q.toString().replace(/%2C/g, ",")}` : location.pathname);
  }, [ready, picks, levels, county, needPgy, sort]);

  // 點已在目前這組的科別=取消;點另一組的科別=移到目前這組
  const toggle = (slug: string) => setPicks((p) => {
    const next = { ...p };
    if (p[slug] === mode) delete next[slug]; else next[slug] = mode;
    return next;
  });
  const must = depts.filter((d) => picks[d.slug] === "must");
  const nice = depts.filter((d) => picks[d.slug] === "nice");
  const want = [...must, ...nice];
  const has = (c: Card, slug: string) => seats(c.dept[slug]?.cell ?? null) > 0;
  const levelOpts = [...LEVELS.map((l) => l.name), "其他"];

  const list = useMemo(() => cards
    .filter((c) => must.every((d) => has(c, d.slug)))
    .filter((c) => must.length > 0 || !nice.length || nice.some((d) => has(c, d.slug)))
    .filter((c) => !levels.length || levels.includes(c.level ?? "其他"))
    .filter((c) => inArea(c.county, county))
    .filter((c) => !needPgy || !!c.pgy?.current)
    .filter((c) => want.length > 0 || Object.values(c.dept).some((d) => seats(d.cell) > 0))
    .map((c) => ({ c, hit: nice.filter((d) => has(c, d.slug)).length, sum: depts.reduce((t, d) => t + seats(c.dept[d.slug]?.cell ?? null), 0) }))
    // 「有的話更好」符合越多科越前面;同分再依 PGY 或專科總名額
    .sort((a, b) => b.hit - a.hit || (sort === "pgy" ? (b.c.pgy?.n ?? -1) - (a.c.pgy?.n ?? -1) : b.sum - a.sum) || countyRank(a.c.county) - countyRank(b.c.county)),
  [cards, must, nice, levels, county, needPgy, sort, depts]);

  // 分享:預設一句「我發現某醫院有某科幾名」,連結帶目前的選項,打開就是同一個畫面
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const top = list[0]?.c;
    if (!top) return;
    const parts = want.filter((d) => has(top, d.slug)).map((d) => `${d.name} ${label(top.dept[d.slug]?.cell ?? null)} 名`.replace(" 共用 名", " 名（共用）"));
    const text = `嘿，我發現${top.short}有${parts.join("、")}住院醫師訓練容額（${year} 學年度）` +
      (list.length > 1 ? `，符合條件的醫院全台共 ${list.length} 家。` : "。");
    const url = location.href;
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ title: "PGY/R 容額地圖", text, url }); } catch { /* 使用者取消 */ }
      return;
    }
    try { await navigator.clipboard.writeText(`${text}\n${url}`); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* 無法複製 */ }
  };

  const reset = () => { setPicks({}); setMode("must"); setLevels([]); setCounty(""); setNeedPgy(false); setSort("sum"); };

  return (
    <>
      <div className="ask">
        <p className="ask-line">我想要{must.length ? `有 ${must.map((d) => d.name).join("、")} 容額` : nice.length ? "" : "⋯"}的
          {levels.length ? levelOpts.filter((l) => levels.includes(l)).map((l, i) => (
            <span key={l}>{i > 0 && "、"}<span className="lv-word" style={{ "--c": levelColor(l === "其他" ? null : l) } as React.CSSProperties}>{l === "其他" ? "其他醫院" : l}</span></span>
          )) : "醫院"}
          {county && `，在${county}`}
          {nice.length > 0 && `，最好也有 ${nice.map((d) => d.name).join("、")}`}
        </p>
        <p className="ask-hint">先選「一定要有」或「有的話更好」，再點科別，可複選。名額為 {year} 學年度公告。</p>
      </div>

      <div className="seg small-seg andor" role="group" aria-label="點科別時加入">
        <button type="button" aria-pressed={mode === "must"} onClick={() => setMode("must")}>一定要有<small className="bool">（AND）</small></button>
        <button type="button" aria-pressed={mode === "nice"} onClick={() => setMode("nice")}>＋有的話更好<small className="bool">（OR）</small></button>
      </div>
      <div className="chips" role="group" aria-label="科別">
        {depts.map((d) => (
          <button key={d.slug} type="button" className="chip" data-state={picks[d.slug] ?? "off"} onClick={() => toggle(d.slug)}
            aria-pressed={!!picks[d.slug]} title={picks[d.slug] === "must" ? "一定要有" : picks[d.slug] === "nice" ? "有的話更好" : undefined}>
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
        <span className="pick"><AreaSelect value={county} onChange={setCounty} counties={cards.map((c) => c.county)} /></span>
        <button type="button" className="chip" data-state={needPgy ? "want" : "off"} onClick={() => setNeedPgy(!needPgy)}>要有 PGY</button>
        <button type="button" className="chip reset" onClick={reset}>重置</button>
      </div>

      <p className="count">{list.length ? `共 ${list.length} 家` : "沒有符合的醫院，少選一科或放寬層級試試。"}
        {list.length > 0 && want.length > 0 && (
          <button type="button" className="share" onClick={share} aria-live="polite">{copied ? "已複製文字與連結" : "分享"}</button>
        )}
      </p>
      <ul className="coupons swap" key={JSON.stringify([picks, levels, county, needPgy, sort])}>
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
                {nice.length ? <span className="coupon-sum">{hit}<small> / {nice.length} 科符合</small></span>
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
