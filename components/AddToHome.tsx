"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

// 手機上的「加入主畫面」小提示。歡迎視窗看過之後才出現，關掉就不再出現；
// 已經從主畫面打開、或用電腦看時不顯示
const KEY = "a2hs-hidden-v1";
type Mode = "ios" | "android" | "line";
type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

const store = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return "1"; } },
  hide: () => { try { localStorage.setItem(KEY, "1"); } catch {} },
};

export default function AddToHome() {
  const path = usePathname();
  const [mode, setMode] = useState<Mode | null>(null);
  const [open, setOpen] = useState(false);
  const install = useRef<InstallEvent | null>(null);

  // 判斷是哪種手機；Android 要等瀏覽器說可以安裝
  useEffect(() => {
    const standalone = matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone;
    if (standalone || store.get(KEY)) return;
    const ua = navigator.userAgent;
    if (/\bLine\//i.test(ua)) { setMode("line"); return; }
    const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    if (ios) {
      // 只在 Safari 裡提示（Chrome 等其他 App 內建瀏覽器的分享選單不一定有加入主畫面）
      if (/CriOS|FxiOS|EdgiOS|FBAN|FBAV|Instagram|MicroMessenger/i.test(ua)) return;
      setMode("ios");
      return;
    }
    if (!/Android/i.test(ua)) return;
    const onPrompt = (e: Event) => { e.preventDefault(); install.current = e as InstallEvent; setMode("android"); };
    const onInstalled = () => { store.hide(); setOpen(false); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);

  // 歡迎視窗關掉之後，換頁或下次進站時再出現，不跟它疊在一起
  useEffect(() => {
    if (!mode || open || !store.get("welcome-seen-v1") || store.get(KEY)) return;
    const t = setTimeout(() => setOpen(true), 2500);
    return () => clearTimeout(t);
  }, [mode, path, open]);

  if (!open || !mode) return null;
  const close = () => { store.hide(); setOpen(false); };
  const add = async () => {
    const e = install.current;
    if (!e) return;
    await e.prompt();
    const { outcome } = await e.userChoice;
    install.current = null;
    if (outcome === "accepted") close(); else { setOpen(false); setMode(null); }
  };
  const external = () => {
    const u = new URL(location.href);
    u.searchParams.set("openExternalBrowser", "1");
    return u.toString();
  };

  return (
    <div className="a2hs" role="dialog" aria-label="加入主畫面">
      <img src="/icon-192.png" alt="" width={44} height={44} />
      <div className="a2hs-text">
        <b>把容額地圖加到主畫面</b>
        {mode === "ios" && (
          <span>點 Safari 的 <ShareIcon />（或 ⋯ → 分享），選「加入主畫面」</span>
        )}
        {mode === "android" && <span>下次從主畫面直接打開</span>}
        {mode === "line" && (
          <span>LINE 裡沒辦法加，<a href={external()}>改用瀏覽器開啟</a>後再加</span>
        )}
      </div>
      {mode === "android" && <button type="button" className="a2hs-add" onClick={add}>加入</button>}
      <button type="button" className="a2hs-close" aria-label="不用了" onClick={close}>×</button>
    </div>
  );
}

function ShareIcon() {
  return (
    <svg className="a2hs-share" viewBox="0 0 16 20" width="13" height="16" aria-label="分享圖示" role="img">
      <path d="M8 1v12M4 5l4-4 4 4M5 8H2v11h12V8h-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
