<div align="center">

<img src="logo.png" alt="QR Gen Studio Logo" width="88" height="88" />

# QR Gen Studio

輸入網址或文字，即時製作高解析度、好掃描的 QR Code 海報圖片。

**[線上立即使用 →](https://q-rgenerator-psi.vercel.app)** · [功能特色](#功能特色) · [使用方式](#使用方式) · [本地開發](#本地開發) · [專案結構](#專案結構)

</div>

---

## 功能特色

### 配色與可讀性
- **精選配色與「跟著 LOGO」自動取色**：內建 4 組高對比淺底深碼預設（墨黑、暖白、深海、青綠，對比 8.5–17:1）；上傳自訂 LOGO 後可一鍵套用「跟著 LOGO」，在 OKLCH 色彩空間萃取主色相，自動產生低飽和且對比 ≥ 7:1 的協調配色，也支援手動自訂碼點、碼底、文字與海報背景 4 種顏色。
- **即時可讀性檢查**：依據 WCAG 相對亮度即時計算並顯示對比度（如 `對比 17.0:1，可掃描`）；當對比不足 3:1 或誤設為反色（淺碼深底）時會發出警告，反色時提供「一鍵對調前景／背景」按鈕快速修正。

### 中心 LOGO 與海報版面
- **三種 LOGO 模式**：內建跟隨碼點色的向量掃描標誌、拖放或選取自訂圖片（PNG、JPG、SVG），或選擇不使用；可微調比例（15%–30%）、圓角與縮放裁切（1.0x–1.5x），並自動填補碼底色避免透明圖片透出底層碼點。
- **海報排版與智慧換行**：可自由調整 QR 大小、字體大小與文字間距；說明文字支援中英文混排自動換行（中文逐字、英文以單字斷行）與 Enter 手動換行，並附帶常用快捷文字（「不加文字」、「掃碼加入 LINE 好友」、「掃碼看菜單」、「掃碼填寫問卷」等）。

### 跨裝置體驗與預覽
- **電腦工作室 × 手機三步驟**：桌面版採左側即時預覽＋右側完整屬性面板；手機版自動切換為「內容 → 外觀 → 匯出」三步驟引導流程，並支援 PWA「加入主畫面」以獨立視窗開啟。
- **放大試掃燈箱**：點擊預覽畫布或「放大試掃」按鈕即可開啟放大檢視視窗，直接以手機對準螢幕實測掃描，並顯示實際匯出解析度。
- **智慧貼上與容量防呆**：提供一鍵貼上按鈕（相容 iOS 分享選單拷貝的 `text/uri-list`）；當內容空白或超出高容錯容量上限（約 1,270 bytes）時會即時提示並停用匯出操作。
- **淺色／深色模式與設定記憶**：跟隨系統配色並支援手動切換與跨分頁同步；自動透過 `localStorage` 記住上次的網址、配色與版面設定（自訂 LOGO 圖片除外），亦提供一鍵重設。

### 高解析度匯出與分享
- **固定 3× 解析度 PNG**：透過離屏 Canvas 以固定 3 倍倍率輸出（QR 大小 280 時寬度為 1200px，足以印刷），品質不受螢幕解析度影響，檔名自動附帶時間戳（`QRGen_YYYYMMDD-HHMMSS.png`）。
- **下載、複製與原生分享**：支援直接下載 PNG、複製圖片到剪貼簿（相容 Safari 手勢授權），在支援 Web Share API 的手機裝置上更可直接「分享圖片」傳送至 LINE 或存入相簿。

## 使用方式

### 線上使用
直接開啟 **[https://q-rgenerator-psi.vercel.app](https://q-rgenerator-psi.vercel.app)** 即可使用，無需安裝。在手機瀏覽器中選擇「加入主畫面」，可獲得近似原生 App 的全螢幕體驗。

### 離線單檔版
執行 `npm run build` 後，所有程式碼、樣式與內建向量標誌都會打包進單一的 `dist/index.html`，直接雙擊用瀏覽器開啟即可完全離線運作。

> [!NOTE]
> 以 `file://` 本機路徑直接開啟時，部分瀏覽器基於安全性限制不允許「複製圖片」到剪貼簿，請改用「下載 PNG」。

## 本地開發

```bash
npm install
npm run dev
```

| 指令 | 說明 |
| --- | --- |
| `npm run dev` | 啟動本地開發伺服器（預設 `http://localhost:5173`） |
| `npm run build` | 執行 TypeScript 型別檢查並打包為單一 HTML 至 `dist/` |
| `npm run preview` | 本地預覽 `dist/` 建置結果 |
| `npm test` | 使用 Vitest 執行單元測試 |
| `npm run lint` | 使用 Biome 檢查程式碼風格與品質 |
| `npm run format` | 使用 Biome 自動格式化並修正程式碼 |

專案根目錄已內建 `vercel.json`，連接至 Vercel 即可自動完成建置與部署。

## 專案結構

```text
index.html              頁面結構、PWA Meta 與放大試掃燈箱
public/
  manifest.json         PWA 設定檔
  icons/                Favicon 與各尺寸 App 圖示
src/
  main.ts               初始化、事件綁定與手機三步驟流程
  state.ts              表單狀態同步與 localStorage 持久化
  presets.ts            4 組精選高對比配色預設
  palette.ts            OKLCH 色彩空間主色萃取與「跟著 LOGO」配色生成
  qr.ts                 QR 編碼（qrcode-generator，H 級容錯，UTF-8）
  renderer.ts           海報與內建向量標誌繪製（預覽與匯出共用）
  export.ts             3× PNG 下載、剪貼簿複製與 Web Share 分享
  clipboard.ts          跨平台剪貼簿文字／網址讀取（相容 iOS uri-list）
  logo.ts               自訂 LOGO 載入、快取與像素取色
  text.ts               中英文混排智慧換行
  contrast.ts           WCAG 相對亮度與對比度檢查
  styles.css            工作室介面、手機三步驟與深淺色主題樣式
  assets/               品牌向量圖示
  ui/
    colorPicker.ts      色票與 HEX 數值同步
    theme.ts            淺色／深色模式切換與系統狀態列同步
    toast.ts            操作提示 Toast
  *.test.ts             單元測試（palette、clipboard）
vercel.json             Vercel 建置與部署設定
biome.json              Biome Linter／Formatter 設定
```

## 技術棧

- **核心框架**：TypeScript、Vite（搭配 [`vite-plugin-singlefile`](https://github.com/richardtallent/vite-plugin-singlefile) 打包為可離線開啟的單一 HTML）
- **QR 編碼**：[`qrcode-generator`](https://github.com/kazuhikoarase/qrcode-generator)（UTF-8 位元組模式、H 級容錯）
- **字型**：Google Fonts（`Plus Jakarta Sans` + `Noto Sans TC`），離線時自動退回系統字型
- **品質與測試**：Vitest、Biome

## 掃描與製作小提醒

- **H 級容錯**：QR Code 採用最高等級容錯（約可容忍 30% 遮蔽），中心 LOGO 比例建議維持在 30% 以下。
- **內建安靜區**：QR 四周自動保留 2 個 module 寬的碼底色安靜區（quiet zone），搭配深色海報背景也容易辨識。
- **避免反色與低對比**：建議維持淺底深碼且對比 ≥ 3:1，以確保在 LINE 掃碼器、列印反光或舊款手機上都能穩定掃描。
- **優先使用短網址**：內容越長、碼點越密，建議縮短網址並在匯出前使用「放大試掃」實測。

## 授權

本專案採用 [MIT License](LICENSE) 授權。
