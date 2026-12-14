import type { Metadata, Viewport } from "next";
import Header from "@/components/Header";
import { data } from "@/lib/data";
import ReportForm from "@/components/ReportForm";
import Welcome from "@/components/Welcome";
import { NOTION_URL } from "@/lib/site";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

export const metadata: Metadata = { title: "PGY/R 容額地圖", description: "查各醫院的 PGY 與專科住院醫師訓練容額，資料整理自衛福部公告。" };
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function Layout({ children }: { children: React.ReactNode }) {
  const { meta } = data;
  return (
    <html lang="zh-Hant-TW">
      <body>
        <Header updated={[meta.specLatestDate, meta.pgyLatestDate].sort().at(-1)!} />
        <main>{children}</main>
        <footer>
          <ReportForm />
          <p>
            本站整理衛生福利部公告的 PGY 及專科醫師訓練容額，僅供參考。實際名額以衛福部及各醫院最新公告為準；
            公告常有回溯修正，本站可能尚未更新。本站非官方網站，與衛福部及各醫院無關。
          </p>
          <p>
            評鑑層級整理自衛福部醫院評鑑合格名單，地圖位置來自國土測繪中心醫療設施資料。
            最新公告日期：專科 {meta.specLatestDate}，PGY {meta.pgyLatestDate}。
          </p>
          <p className="links">
            <a href="/sources/">原始公告</a>
            <a href="https://dep.mohw.gov.tw/DOMA/fp-2713-46862-106.html" target="_blank" rel="noreferrer">專科容額公告頁</a>
            <a href="https://dep.mohw.gov.tw/DOMA/lp-964-106.html" target="_blank" rel="noreferrer">PGY 公告專區</a>
          </p>
          <p>
            整理：LHS｜<a href="mailto:capacitymaplhs@icloud.com">capacitymaplhs@icloud.com</a>｜
            <a href="https://github.com/pgyr-capacitytw/pgy-r-capacity-map" target="_blank" rel="noreferrer">原始碼 GitHub</a>｜
            <a href={NOTION_URL} target="_blank" rel="noreferrer">Notion 資料庫</a>｜資料 CC BY 4.0、程式碼 MIT
          </p>
        </footer>
        <Welcome />
        <Analytics />
      </body>
    </html>
  );
}
