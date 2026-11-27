// 配色預設：一律淺底深碼、低飽和，碼點接近黑 (對比 8.5–17:1)。海報是畫面上唯一有顏色的東西，不跟 LOGO 搶。
// 另有「跟著 LOGO」選項 (LOGO_PRESET)，顏色由 palette.ts 依上傳的 LOGO 即時產生。

export interface Preset {
  name: string;
  hint: string;
  canvasBg: string;
  text: string;
  qrDark: string;
  qrLight: string;
}

export const presets: Record<string, Preset> = {
  ink: {
    name: '墨黑',
    hint: '白底黑碼，最安全',
    canvasBg: '#FFFFFF',
    text: '#1C1C1E',
    qrDark: '#1C1C1E',
    qrLight: '#FFFFFF',
  },
  paper: {
    name: '暖白',
    hint: '米白紙感',
    canvasBg: '#F7F4EF',
    text: '#2A2723',
    qrDark: '#2A2723',
    qrLight: '#F7F4EF',
  },
  navy: {
    name: '深海',
    hint: '沉穩藍黑',
    canvasBg: '#F2F8FB',
    text: '#0B2B3C',
    qrDark: '#0B2B3C',
    qrLight: '#F2F8FB',
  },
  teal: {
    name: '青綠',
    hint: '低調藍綠',
    canvasBg: '#F1F7F7',
    text: '#0B2B3C',
    qrDark: '#0E4F5C',
    qrLight: '#F1F7F7',
  },
};

export const DEFAULT_PRESET = 'ink';
export const LOGO_PRESET = 'logo';
