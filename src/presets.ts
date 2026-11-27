// 配色預設：QR 本體一律「淺底深碼」且對比 ≥ 3:1，6 組設計在手機／電腦皆為對稱 3×2 網格

export interface Preset {
  name: string;
  canvasBg: string;
  text: string;
  qrDark: string;
  qrLight: string;
}

export const presets: Record<string, Preset> = {
  classic: {
    name: '暖白經典',
    canvasBg: '#FAF8F5',
    text: '#1E293B',
    qrDark: '#1E293B',
    qrLight: '#FAF8F5',
  },
  ocean: {
    name: '品牌海洋藍',
    canvasBg: '#F0F7FF',
    text: '#1E3A5F',
    qrDark: '#1D4ED8',
    qrLight: '#FFFFFF',
  },
  mono: {
    name: '極簡純黑',
    canvasBg: '#FFFFFF',
    text: '#0F172A',
    qrDark: '#0F172A',
    qrLight: '#FFFFFF',
  },
  mint: {
    name: '翡翠薄荷',
    canvasBg: '#F4FBF7',
    text: '#1B4332',
    qrDark: '#2D6A4F',
    qrLight: '#FFFFFF',
  },
  forest: {
    name: '森林暗奢',
    canvasBg: '#1E293B',
    text: '#F8FAFC',
    qrDark: '#2D6A4F',
    qrLight: '#F8FAFC',
  },
  luxe: {
    name: '香檳摩登',
    canvasBg: '#171717',
    text: '#F7F5F0',
    qrDark: '#8A6D3B',
    qrLight: '#F7F5F0',
  },
};

export const DEFAULT_PRESET = 'classic';
