# 交接筆記（2026-12-13）

給下一個接手的 Claude Code session。**開源（repo 改公開）前把這個檔刪掉或改寫。**

## 現況

- 正式網址：https://capacity-site-five.vercel.app （Vercel 專案 `capacity-site`，scope `h-s-lais-projects`）
- GitHub：`H-S-LAI/pgy-r-capacity-map`，**目前是 private**。push 到 `main` 就會自動部署到正式網址。
- **push＝上線**：每次 push 前要先問使用者。
- 本機 commit 不用問；commit 訊息用繁中，結尾加 Co-Authored-By。
- Vercel CLI 上傳曾撞到免費額度（api-upload-free），所以部署一律走 GitHub push，不用 `vercel deploy`。
- Vercel 用量查詢：`vercel metrics` 要付費方案，不能用；流量請使用者在後台 Analytics 看。

## 技術

- Next.js 16 static export（`output: "export"`、trailingSlash），React 19，Leaflet＋OSM 底圖。
- `vercel.json` 必須是 `{"framework":"nextjs","outputDirectory":".next"}`。改成 `out` 會在 Vercel 上失敗（routes-manifest 找不到）。
- 資料：`source/` 的三個 CSV → `npm run build`（內含 `scripts/build-data.mjs`）→ `data/data.json`。
- 原始 CSV 在專案外面，用 `npm run sync-source` 從上層資料夾複製進 `source/`。
- 信箱：網站表單送到 Google 表單。
  - 位址設定在 `lib/site.ts`。
  - 表單在使用者帳號裡叫「未命名表單」，標題是「容額地圖：回報資料錯誤」。
  - 已開「新回應寄 email 通知」。

## 頁面

- `/` 容額地圖：一句話篩選「列出 [縣市] 的醫院，看 [PGY/科別] 住院醫師訓練容額」，地圖加列表。
  - 第一次從首頁進站會跳歡迎頁（`components/Welcome.tsx`）。
  - 歡迎頁有兩個按鈕：「今年容額地圖」「歷年容額變化」。
  - 點歡迎頁外面或按 Esc 也能關；看過一次後記在 localStorage `welcome-seen-v1`。
- `/specialty/` 歷年變化：「看 [各科▾] 住院醫師訓練容額」。
  - 預設是各科總表；選科後原地換到 `/specialty/[slug]/`。
  - 單科頁的醫院欄固定寬度，各種說明收在「備註」裡，點開才看得到。
- `/want/` 我想要：科別按鈕複選，加評鑑層級、縣市、「要有 PGY」，結果是卡片。
  - 上方句子：「我想要有 X 容額的 [層級]，在 [縣市]」，層級字用層級色。
- `/hospital/[slug]/` 醫院頁。

## 設計規則（使用者很在意，別亂改）

- 設計方向 A「公告直讀」：白底、黑字、直角、1px 細線、黑色按鈕。
  - 不要圓角、陰影、漸層、螢光筆或手寫筆觸。
  - 不要多加顏色。
- **只有評鑑層級上色**：
  - 醫學中心 #0b63b6
  - 區域醫院－準醫學中心 #b4407f
  - 區域醫院 #0a8463
  - 地區醫院 #d98200
  - 無資料／其他 #8a9099
- 灰色說明文字用公告口吻，例如「116 學年度尚未公告，僅列出 115 學年度名額。」不要口語、不要 AI 腔。
- 互動回饋要低調；動畫要尊重 reduced-motion。

## 待辦／可做

- 使用者可能還沒在 Vercel 後台按「Enable Analytics」。按了之後要重新部署一次才開始記錄：推一個空 commit，推之前先問。
- 幾家精神專科醫院（松德院區、凱旋、三總北投）在地圖上顯示灰點。
  - 原因可能是醫院屬性表沒比對到它們的院名，要補一份對照表。
- Google 表單的檔名和題目還是舊的（「回報資料錯誤」），網站上已經改叫「信箱」，表單可以跟著改；要先問使用者。
- 地圖圖例還寫「無評鑑層級資料」，「我想要」頁已經改叫「其他」，要不要統一還沒決定。
- 開源時：
  - 授權建議程式碼用 MIT、資料用 CC BY 4.0。
  - 要不要保留完整 git 歷史由使用者決定；他目前傾向全部公開。
- 網址裡的 `-five` 是 Vercel 自動加的。想換網址的話，可以改專案名稱或買自訂網域，使用者還沒決定。
