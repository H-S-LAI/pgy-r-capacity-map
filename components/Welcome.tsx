"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

// 第一次從首頁進站時出現:先看免責說明,再選要去哪一頁。看過一次就記在瀏覽器裡,不再出現
const KEY = "welcome-seen-v1";

export default function Welcome() {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const router = useRouter();
  useEffect(() => {
    try { if (location.pathname === "/" && !localStorage.getItem(KEY)) setOpen(true); } catch {}
  }, []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") go("/"); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  if (!open) return null;
  const go = (href: string) => {
    try { localStorage.setItem(KEY, "1"); } catch {}
    if (href !== "/") router.push(href);
    // 先淡出再移除;使用者設定減少動態時直接關
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { setOpen(false); return; }
    setClosing(true);
    setTimeout(() => setOpen(false), 220);
  };
  return (
    <div className={closing ? "welcome closing" : "welcome"} role="dialog" aria-modal="true" aria-labelledby="welcome-title"
      onClick={(e) => { if (e.target === e.currentTarget) go("/"); }}>
      <div className="welcome-box">
        <img className="welcome-img" src="/welcome-v1.png" alt="" width={1160} height={380} />
        <div className="welcome-head">
          <h2 id="welcome-title" className="sr-only">PGY/R 容額地圖</h2>
          <p>本網站整理了衛福部公告的 PGY 及專科住院醫師訓練容額，可依縣市、科別、評鑑層級查詢。</p>
        </div>
        <div className="welcome-body">
          <p className="welcome-q">我想看</p>
          <div className="welcome-choices">
            <button type="button" onClick={() => go("/")}><b>今年容額地圖</b></button>
            <button type="button" onClick={() => go("/specialty/")}><b>歷年容額變化</b></button>
          </div>
        </div>
        <p className="welcome-note">本站非官方網站，資料僅供參考。實際名額以衛福部及各醫院最新公告為準；公告常有回溯修正，本站可能尚未更新。</p>
      </div>
    </div>
  );
}
