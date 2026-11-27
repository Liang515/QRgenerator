# HANDOFF

## 目前狀態 (Current Status)

2026-11-27：已完成 **LOGO 重製（純幾何 QR 定位框 + 2×2 碼點 SVG，無任何星芒／近似他牌元素）** 與 **現代 Studio 介面重構（電腦版＋手機版＋淺色／深色模式切換）**。

### 已完成與已驗證項目
1. **全新幾何向量 LOGO**：
   - 建立 [src/assets/logo-mark.svg](src/assets/logo-mark.svg)（滿版漸層 App Icon / Header 標誌）、[src/assets/logo-badge.svg](src/assets/logo-badge.svg)（QR 中心預設徽章）與 [public/icons/favicon.svg](public/icons/favicon.svg)（圓角瀏覽器分頁圖示）。
   - 重新產出無透明圓角黑邊風險的滿版 PWA / iOS 圖示（`public/icons/icon-180.png`、`192.png`、`512.png`）與 README 用 [logo.png](logo.png)（512×512），並更新 [public/manifest.json](public/manifest.json)（`purpose: "any maskable"`）。
   - 移除舊版 78 KB PNG（`src/assets/logo-256.png`），單一打包檔案 `dist/index.html` 縮小至 **89.59 kB（gzip 26.12 kB）**。
2. **現代 Studio 極簡介面 + 淺色／深色模式**：
   - 新增 [src/ui/theme.ts](src/ui/theme.ts)，採用 `<meta name="color-scheme" content="light dark">` + 渲染前防閃爍腳本 + `light-dark()`（附 `@media (prefers-color-scheme: dark)` 降級）+ 跨分頁同步，並同步更新 `<meta name="theme-color">` 與 iOS 26 `edge-band` 底色。
   - **電腦版（`>= 851px`）**：改為滿版 Studio 工作區，左側固定人體工學寬度（`376–432px`），右側預覽成為主角；頂部浮動狀態列顯示點陣格線切換、實際 3x 匯出尺寸、即時對比度安全狀態與放大預覽鈕；底部明確區分主按鈕「下載 PNG」（置左加寬）與次要按鈕「分享／複製」。
   - **手機版（`<= 850px`）**：完整保留 iOS 26 `edge-band`、`status-shield` 與 `standalone` 頂部保護；預覽區加入「放大試掃」燈箱（原生 `<dialog closedby="any">` 附 Safari 點擊背景關閉降級）；分頁列加入圖示與配色警告圓點；聚焦輸入框時自動收合底部操作列避免鍵盤擠壓；底部操作列改為一主二輔（「分享」主按鈕 +「下載」「複製」次要按鈕）。
   - **色彩與操作體驗**：補齊第 6 組配色預設「極簡純黑」（[src/presets.ts](src/presets.ts)）讓電腦與手機皆為對稱 3×2 網格；反色警告新增「一鍵對調前景／背景」；頂部加入一鍵「重設」按鈕；滑桿支援進度填色與 Firefox 樣式；LOGO 上傳區補上拖曳高亮。
3. **建置與視覺驗證**：
   - `npm run build`（`tsc --noEmit && vite build`）零錯誤通過。
   - 以 headless Chrome 驗證電腦版 1440×900（淺色／深色）與手機版 390×844（iframe 隔離視口，淺色／深色）排版與跨分頁主題同步皆正常。

## 變更檔案 (Modified Files)

- `src/assets/logo-mark.svg`（新建）
- `src/assets/logo-badge.svg`（新建）
- `src/assets/logo-256.png`（刪除）
- `public/icons/favicon.svg`（新建）
- `public/icons/icon-180.png`、`icon-192.png`、`icon-512.png`、`logo.png`、`public/manifest.json`（更新）
- `src/ui/theme.ts`（新建）
- `index.html`、`src/styles.css`、`src/main.ts`、`src/logo.ts`、`src/presets.ts`、`src/contrast.ts`、`src/state.ts`（更新）

## 待辦下一步 (Next Steps)

1. 在實機 iOS Safari 與「加入主畫面」standalone 模式實測淺色／深色切換時狀態列、edge-band 霧化與鍵盤彈起時的捲動手感。
2. 視使用者需求，可進一步實作進階功能（如 HEX 色碼手動輸入、SVG 向量 QR 匯出、自訂 LOGO 縮圖預覽與移除按鈕）。
3. 確認滿意後執行 `git commit` 並部署至 Vercel。
