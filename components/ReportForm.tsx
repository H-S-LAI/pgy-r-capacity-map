"use client";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { REPORT_ENTRY, REPORT_POST, REPORT_URL } from "@/lib/site";

const MAX = 1000;

export default function ReportForm() {
  const path = usePathname();
  const [text, setText] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "failed" | "wait">("idle");
  const [trap, setTrap] = useState(""); // 隱藏欄位,真人看不到也不會填;有值就當成機器人

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    if (trap) { setState("sent"); setText(""); return; }
    // 同一個瀏覽器一分鐘內只能送一次,避免被灌爆
    const last = Number(localStorage.getItem("report-sent-at") ?? 0);
    if (Date.now() - last < 60_000) { setState("wait"); return; }
    setState("sending");
    try {
      // Google 表單不回 CORS 標頭,no-cors 送出後讀不到結果,只能確認請求有發出
      await fetch(REPORT_POST, {
        method: "POST", mode: "no-cors",
        body: new URLSearchParams({ [REPORT_ENTRY]: `${text.trim().slice(0, MAX)}\n\n（回報頁面：${path}）` }),
      });
      localStorage.setItem("report-sent-at", String(Date.now()));
      setState("sent");
      setText("");
    } catch {
      setState("failed");
    }
  }

  return (
    <form className="report" onSubmit={send}>
      <label htmlFor="report-text" className="report-title">
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="M3.5 6.5 12 13l8.5-6.5" />
        </svg>
        信箱
      </label>
      <textarea id="report-text" rows={3} value={text} onChange={(e) => { setText(e.target.value); setState("idle"); }}
        placeholder="資料錯誤、功能建議、資訊更新或其他回饋，都可以寫在這裡" maxLength={MAX} />
      <input className="trap" tabIndex={-1} autoComplete="off" aria-hidden="true" value={trap} onChange={(e) => setTrap(e.target.value)} name="website" />
      <div className="report-row">
        <button type="submit" disabled={!text.trim() || state === "sending"}>{state === "sending" ? "送出中" : "送出"}</button>
        <span className="small muted status" role="status" key={state}>
          {state === "sent" && "已送出，謝謝。"}
          {state === "failed" && <>沒有送出，請檢查網路，或改用 <a href={REPORT_URL} target="_blank" rel="noreferrer">Google 表單</a>。</>}
          
          {state === "wait" && "剛送出過，請稍候一分鐘再送。"}
        </span>
      </div>
    </form>
  );
}
