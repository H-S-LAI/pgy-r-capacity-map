"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { type Cell, LEVELS, countyRank, inArea, levelColor } from "@/lib/util";
import AreaSelect from "./AreaSelect";
import type { Card } from "./Finder";
import LevelTag from "./LevelTag";

// 有沒有這科:自己有或共用都算;名額與加總:只算自己的,共用不算
const seats = (c: Cell) => (c ? (c.own ?? 0) + c.shared.reduce((t, s) => t + s.n, 0) : 0);
const ownSeats = (c: Cell) => (c ? c.own ?? 0 : 0);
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
    .map((c) => ({ c, hit: nice.filter((d) => has(c, d.slug)).length, sum: depts.reduce((t, d) => t + ownSeats(c.dept[d.slug]?.cell ?? null), 0),
      shareOnly: must.filter((d) => ownSeats(c.dept[d.slug]?.cell ?? null) === 0).length }))
    // 一定要有的科只有共用名額的排後面;「有的話更好」符合越多科越前面;同分再依 PGY 或專科總名額
    .sort((a, b) => a.shareOnly - b.shareOnly || b.hit - a.hit || (sort === "pgy" ? (b.c.pgy?.n ?? -1) - (a.c.pgy?.n ?? -1) : b.sum - a.sum) || countyRank(a.c.county) - countyRank(b.c.county)),
  [cards, must, nice, levels, county, needPgy, sort, depts]);

  // 分享:先跳出預覽視窗給使用者看內容,按「分享」才送出;文字列出全部符合的醫院,連結打開就是同一個畫面
  const [draft, setDraft] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const shareText = () => {
    const names = (ds: typeof depts, sep: string) => ds.map((d) => d.name).join(sep);
    const what = must.length ? `有${names(must, "、")}${nice.length ? `、最好也有${names(nice, "或")}` : ""}` : `有${names(nice, "或")}`;
    const who = levels.length ? levelOpts.filter((l) => levels.includes(l)).map((l) => (l === "其他" ? "其他醫院" : l)).join("、") : "醫院";
    const head = `快看！我發現 ${year} 學年度${county ? `在${county}` : ""}${what}${needPgy ? "、也有 PGY" : ""}的${who}，${county ? "" : "全台"}共 ${list.length} 家：`;
    const rows = list.slice(0, 5).map(({ c }, i) => `${i + 1}. ${c.short}：${want.filter((d) => has(c, d.slug)).map((d) => {
      const t = label(c.dept[d.slug]?.cell ?? null);
      return t.endsWith(" 共用") ? `${d.name} ${t.replace(" 共用", "")}（共用）` : `${d.name} ${t}`;
    }).join("、")}`);
    return [head, ...rows, ...(list.length > 5 ? [`…等共 ${list.length} 家`] : []), `來查查看哪些醫院有你想申請的科別 👉 ${decodeURI(location.href)}`].join("\n");
  };
  const send = async () => {
    if (!draft) return;
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ text: draft }); setDraft(null); } catch { /* 使用者取消 */ }
      return;
    }
    try { await navigator.clipboard.writeText(draft); setCopied(true); setTimeout(() => { setCopied(false); setDraft(null); }, 1200); } catch { /* 無法複製 */ }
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
          <button type="button" className="share" onClick={() => setDraft(shareText())}>分享</button>
        )}
      </p>
      <ul className="coupons swap" key={JSON.stringify([picks, levels, county, needPgy, sort])}>
        {list.slice(0, 120).map(({ c, sum }) => {
          // 「一定要有」列在第一行;「有的話更好」只寫這家有的,放在「另有」那行,沒有的不寫
          const fmt = (d: { slug: string; name: string }) => `${d.name} ${label(c.dept[d.slug]?.cell ?? null)}`;
          const extra = nice.filter((d) => has(c, d.slug));
          const shown = must.length ? must : nice.length ? extra : depts.filter((d) => has(c, d.slug)).sort((a, b) => ownSeats(c.dept[b.slug]?.cell ?? null) - ownSeats(c.dept[a.slug]?.cell ?? null)).slice(0, 4);
          const combo = shown.map((d, i) => <span key={d.slug}>{i > 0 && " + "}{fmt(d)}</span>);
          const href = c.pgy ? `/hospital/${c.slug}/` : null;
          const name = href ? <Link href={href}>{c.short}</Link> : c.short;
          return (
            <li key={c.slug} className="coupon" style={{ "--c": levelColor(c.level) } as React.CSSProperties}>
              <div className="coupon-head">
                <span className="coupon-name">{name}<LevelTag level={c.level} /></span>
                {!want.length && <span className="coupon-sum">{sum}<small> 名專科</small></span>}
              </div>
              <div className="coupon-combo">{combo}{!want.length && " ⋯"}</div>
              {must.length > 0 && extra.length > 0 && <div className="coupon-extra">另有：{extra.map(fmt).join("、")}</div>}
              <div className="coupon-meta">{c.county}{c.pgy?.current ? `，PGY1 ${c.pgy.n}` : "，無 PGY"}</div>
            </li>
          );
        })}
      </ul>
      {draft !== null && (
        <div className="welcome share-pop" role="dialog" aria-modal="true" aria-label="分享內容預覽" onClick={(e) => e.target === e.currentTarget && setDraft(null)}>
          <div className="welcome-box">
            <div className="welcome-head"><h2>分享內容</h2><p>以下文字與連結會一起送出。</p></div>
            <div className="welcome-body"><pre className="share-text">{draft}</pre></div>
            <div className="share-actions">
              <button type="button" onClick={() => setDraft(null)}>取消</button>
              <button type="button" className="go" onClick={send} aria-live="polite">{copied ? "已複製文字與連結" : "分享"}</button>
            </div>
          </div>
        </div>
      )}
      {list.length > 120 && <p className="small muted">僅列出前 120 家，多選幾科可縮小範圍。</p>}
    </>
  );
}
