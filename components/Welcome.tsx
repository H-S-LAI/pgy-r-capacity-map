"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { LEVELS } from "@/lib/util";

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
        <div className="welcome-dots" aria-hidden="true">{LEVELS.map((l) => <i key={l.name} style={{ background: l.color }} />)}</div>
        <h2 id="welcome-title">PGY/R 容額地圖</h2>
        <p>本網站整理了衛福部公告的 PGY 及專科住院醫師訓練容額，可依縣市、科別、評鑑層級查詢。</p>
        <p className="welcome-q">我想看</p>
        <div className="welcome-choices">
          <button type="button" onClick={() => go("/")}><b>今年容額地圖</b></button>
          <button type="button" onClick={() => go("/specialty/")}><b>歷年容額變化</b></button>
        </div>
        <p className="welcome-note">
          本站非官方網站，資料僅供參考。實際名額以衛福部及各醫院最新公告為準；公告常有回溯修正，本站可能尚未更新。
        </p>
      </div>
    </div>
  );
}
