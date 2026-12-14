"use client";
import { useState } from "react";
import SharePop from "./SharePop";

// 頁尾的「分享本站」:分享整個網站
export default function ShareSite() {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <>
      <button type="button" className="linkish" onClick={() => setDraft(`PGY/R 容額地圖：查各醫院的 PGY 與專科住院醫師訓練容額，資料整理自衛福部公告。\n來查查看哪些醫院有你想申請的科別 👉 ${location.origin}/`)}>分享本站</button>
      {draft !== null && <SharePop draft={draft} onClose={() => setDraft(null)} />}
    </>
  );
}
