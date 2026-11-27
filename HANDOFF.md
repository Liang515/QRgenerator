# HANDOFF

## 目前狀態 (Current Status)

2026-11-27：UI 改版完成，已 commit（`ef3ff30`）並推上 main，Vercel 自動部署成功（https://q-rgenerator-psi.vercel.app 已確認是新版）。改版前的 Gemini 版已存成 commit `5eef30b`，可用 `git diff 5eef30b` 看本次全部改動。
設計提案畫布：https://claude.ai/artifact/YUJpZqRD6AL8ZHhZrhGzWj（使用者選了：電腦版 A、手機版 B）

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
2. PWA 圖示與 favicon（`public/icons/*`、`src/assets/logo-mark.svg`）仍是藍色漸層，可考慮改成墨黑版，與新介面一致。
3. 專案目前沒有 linter／formatter，需要的話可加 Biome。
