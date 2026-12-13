"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

// 第一次從首頁進站時出現:先看免責說明,再選要去哪一頁。看過一次就記在瀏覽器裡,不再出現
const KEY = "welcome-seen-v1";

export default function Welcome() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  useEffect(() => {
    try { if (location.pathname === "/" && !localStorage.getItem(KEY)) setOpen(true); } catch {}
  }, []);
  if (!open) return null;
  const go = (href: string) => {
    try { localStorage.setItem(KEY, "1"); } catch {}
    setOpen(false);
    if (href !== "/") router.push(href);
  };
  return (
    <div className="welcome" role="dialog" aria-modal="true" aria-labelledby="welcome-title">
      <div className="welcome-box">
        <h2 id="welcome-title">PGY/R 容額地圖</h2>
        <p>整理衛福部公告的 PGY 及專科住院醫師訓練容額，可依縣市、科別、評鑑層級查詢。</p>
        <p className="welcome-note">
          本站非官方網站，資料僅供參考。實際名額以衛福部及各醫院最新公告為準；公告常有回溯修正，本站可能尚未更新。
        </p>
        <p className="welcome-q">你想看什麼？</p>
        <div className="welcome-choices">
          <button type="button" onClick={() => go("/")}>
            <b>探索今年容額地圖</b>
            <span>115 學年度，哪些醫院有名額</span>
          </button>
          <button type="button" onClick={() => go("/specialty/")}>
            <b>看歷年變化</b>
            <span>各科名額這幾年的增減</span>
          </button>
        </div>
      </div>
    </div>
  );
}
