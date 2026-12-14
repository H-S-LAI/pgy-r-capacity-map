"use client";
import { useState } from "react";

// 分享預覽視窗:先給使用者看要送出的文字,按「分享」才送出。手機叫出系統分享,電腦複製到剪貼簿
export default function SharePop({ draft, onClose }: { draft: string; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const send = async () => {
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ text: draft }); onClose(); } catch { /* 使用者取消 */ }
      return;
    }
    try { await navigator.clipboard.writeText(draft); setCopied(true); setTimeout(() => { setCopied(false); onClose(); }, 1200); } catch { /* 無法複製 */ }
  };
  return (
    <div className="welcome share-pop" role="dialog" aria-modal="true" aria-label="分享內容預覽" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="welcome-box">
        <div className="welcome-head"><h2>分享內容</h2><p>以下文字與連結會一起送出。</p></div>
        <div className="welcome-body"><pre className="share-text">{draft}</pre></div>
        <div className="share-actions">
          <button type="button" onClick={onClose}>取消</button>
          <button type="button" className="go" onClick={send} aria-live="polite">{copied ? "已複製文字與連結" : "分享"}</button>
        </div>
      </div>
    </div>
  );
}
