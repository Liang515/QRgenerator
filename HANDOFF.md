# HANDOFF

## 目前狀態 (Current Status)

2026-11-27：最新已部署 commit 是 `4986fbf`（新 LOGO＋不加文字），production 已用 curl 確認 favicon 與 `clearDescBtn` 上線。working tree 乾淨。

UI 改版 commit 為 `ef3ff30`。改版前的 Gemini 版已存成 commit `5eef30b`，可用 `git diff 5eef30b` 看本次全部改動。
設計提案畫布：https://claude.ai/artifact/YUJpZqRD6AL8ZHhZrhGzWj（使用者選了：電腦版 A、手機版 B）

### 2026-11-27 追加：新 LOGO＋海報文字清空（`4986fbf`，已部署）

- **LOGO 換成「掃描框＋箭頭」（提案 D5，墨黑底白線）**：提案頁 https://claude.ai/artifact/XvhPnvWiB5rfBF6GdhfJ3w（第三輪有 Q／R 字母融合版 F1–F4，使用者先選 D5）。
  - 同一組 24×24 路徑用在：`src/assets/logo-mark.svg`（圖示原檔）、`public/icons/favicon.svg`、`icon-180/192/512.png`（用 headless Chrome 從 logo-mark.svg 轉出）、頂列小圖示、`renderer.ts` 的預設 QR 中心標誌（`BADGE_PATH`，Path2D）。
  - `manifest.json` 的 theme／background 改為 #FFFFFF。
- **海報文字「✕ 不加文字」**：在快捷文字最前面，文字空白時自動隱藏；清空後海報只剩 QR（1200×1200）。
- 驗證：tsc、12 項測試、build 通過；截圖確認圖示與中心標誌。headless Chrome 的 BarcodeDetector 沒跑出結果，**新中心標誌尚未用手機實際掃描確認**（覆蓋面積與舊標誌相同）。

### 已完成與已驗證

1. **電腦版（≥ 851px）＝ Inspector 工作室**：頂列（重設、深淺色、複製圖片、下載 PNG）＋中間點陣預覽（左下「放大試掃」、右下對比與輸出尺寸）＋右側 360px 面板（內容／配色／自訂顏色／版面／中心 LOGO）。
2. **手機版（≤ 850px）＝ 三步驟**：1 內容 → 2 外觀 → 3 匯出。
   - 頂列有返回鍵、步驟名稱與三段進度條。
   - 底部第 1、2 步是「下一步」，第 3 步是分享（主按鈕）、下載、複製。
   - 進階設定（自訂顏色、尺寸、LOGO）收在第 2 步的折疊區。
   - 保留 iOS 26 的 edge-band、status-shield、主畫面模式的頂部留白，以及鍵盤彈出時收起底部列。
3. **配色收斂**：
   - 介面只用黑白灰。
   - 預設 4 組低飽和配色：墨黑、暖白、深海、青綠（`src/presets.ts`）。
   - 舊版存過的 classic、ocean… 等預設會自動改回墨黑（已用 headless Chrome 驗證）。
4. **跟著 LOGO**（`src/palette.ts`）：上傳自訂 LOGO 後可選。
   - 取 LOGO 主色（依色相分桶、用彩度加權），在 OKLCH 色彩空間壓暗、降飽和，碼點與碼底對比 ≥ 7:1。
   - 黑白灰的 LOGO 會退回墨黑。
5. **預設中心標誌**改由 `renderer.ts` 以向量繪製，底色跟著碼點色；刪除 `src/assets/logo-badge.svg`。
6. 驗證結果：
   - `npm run build` 通過。
   - `npm test`（Vitest，新增）12 項通過。
   - headless Chrome 截圖檢查過：電腦版淺色、深色、跟著 LOGO；手機版三個步驟、深色＋進階展開。

## 變更檔案 (Modified Files)

`4986fbf`：

- `index.html`（頂列圖示、「不加文字」按鈕）、`src/main.ts`、`src/styles.css`、`src/renderer.ts`（`BADGE_PATH`）
- `src/assets/logo-mark.svg`、`public/icons/favicon.svg`、`public/icons/icon-180|192|512.png`、`public/manifest.json`

`ef3ff30`（UI 改版）：

- `index.html`（body 重寫）、`src/styles.css`（重寫）、`src/main.ts`
- `src/palette.ts`、`src/palette.test.ts`（新增）
- `src/presets.ts`、`src/logo.ts`、`src/renderer.ts`、`src/ui/theme.ts`
- `package.json`（加 vitest 與 `npm test`）
- `src/assets/logo-badge.svg`（刪除）

## 待辦下一步 (Next Steps)

1. 實機 iOS Safari／主畫面模式測試：
   - 第 2 步預覽固定在頂部時的位置（`--topbar-h`）
   - 鍵盤彈出時的畫面
   - 分享按鈕
2. 用手機掃預設海報，確認新中心標誌（掃描框＋箭頭）不影響辨識；iOS 主畫面圖示有快取，需刪掉重加才會換新。
3. 使用者「先用 D5」，之後可能改成 F1（掃描框本身是 Q＋箭頭尾巴、框內 R），路徑在提案頁原始碼裡。要換時改同一組路徑：`logo-mark.svg`、`favicon.svg`、`index.html` 頂列、`renderer.ts` 的 `BADGE_PATH`，再用 headless Chrome 從 `logo-mark.svg` 重轉三個 PNG（`--force-device-scale-factor=1 --window-size=N,N`）。
4. （已完成，`cf1def0`）已加 Biome 2.6.9：`npm run lint` 檢查、`npm run format` 自動修正。設定在 `biome.json`，只管 `src/`、根目錄 `.ts`／`.json`；關掉 noNonNullAssertion、noImportantStyles、noDescendingSpecificity；CSS 不自動排版（使用者要保留原本的緊湊寫法），但仍做 lint。
