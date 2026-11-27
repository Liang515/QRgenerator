// 依 LOGO 取色：找出 LOGO 的主色相，再壓暗、降飽和成「好掃又不跟 LOGO 搶」的海報配色。
// 在 OKLCH 色彩空間調整，明度與彩度的變化較符合人眼感受。

import { contrastRatio } from './contrast';

export interface Palette {
  qrDark: string;
  qrLight: string;
  text: string;
  bgColor: string;
}

/** LOGO 沒有明顯彩色 (黑白灰) 時使用的配色，與「墨黑」預設相同 */
export const NEUTRAL_PALETTE: Palette = {
  qrDark: '#1C1C1E',
  qrLight: '#FFFFFF',
  text: '#1C1C1E',
  bgColor: '#FFFFFF',
};

/** 碼點與碼底的最低對比；比掃描門檻 (3:1) 高很多，留給列印、反光與舊手機 */
export const LOGO_PALETTE_MIN_CONTRAST = 7;

const DARK_L = 0.36;
const DARK_MAX_C = 0.06;
const LIGHT_L = 0.975;
const LIGHT_MAX_C = 0.012;
/** 彩度低於此值的像素視為黑白灰，不參與主色判斷 */
const MIN_PIXEL_CHROMA = 0.04;
const HUE_BINS = 24;

interface Oklch {
  l: number;
  c: number;
  h: number;
}

const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const fromLinear = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

function rgbToOklch(r: number, g: number, b: number): Oklch {
  const [lr, lg, lb] = [r, g, b].map((v) => toLinear(v / 255));
  const l_ = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m_ = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s_ = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const bb = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;
  const h = (Math.atan2(bb, a) * 180) / Math.PI;
  return { l: L, c: Math.hypot(a, bb), h: h < 0 ? h + 360 : h };
}

function oklchToHex({ l, c, h }: Oklch): string {
  const rad = (h * Math.PI) / 180;
  const a = c * Math.cos(rad);
  const b = c * Math.sin(rad);
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const rgb = [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ];
  return (
    '#' +
    rgb
      .map((v) => Math.round(Math.min(1, Math.max(0, fromLinear(v))) * 255))
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

export function hexToOklch(hex: string): Oklch {
  const v = hex.replace('#', '');
  return rgbToOklch(parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16));
}

/**
 * 從 RGBA 像素 (ImageData.data 格式) 找出主色相的代表色。
 * 以色相分桶、用彩度加權，避免大面積白底或黑字主導結果。沒有彩色像素時回傳 null。
 */
export function dominantColor(pixels: Uint8ClampedArray | number[]): string | null {
  const bins = Array.from({ length: HUE_BINS }, () => ({ weight: 0, l: 0, c: 0, x: 0, y: 0 }));
  for (let i = 0; i + 3 < pixels.length; i += 4) {
    if (pixels[i + 3] < 128) continue;
    const p = rgbToOklch(pixels[i], pixels[i + 1], pixels[i + 2]);
    if (p.c < MIN_PIXEL_CHROMA) continue;
    const bin = bins[Math.floor(p.h / (360 / HUE_BINS)) % HUE_BINS];
    const rad = (p.h * Math.PI) / 180;
    bin.weight += p.c;
    bin.l += p.l * p.c;
    bin.c += p.c * p.c;
    bin.x += Math.cos(rad) * p.c;
    bin.y += Math.sin(rad) * p.c;
  }
  const best = bins.reduce((a, b) => (b.weight > a.weight ? b : a));
  if (best.weight === 0) return null;
  const h = (Math.atan2(best.y, best.x) * 180) / Math.PI;
  return oklchToHex({ l: best.l / best.weight, c: best.c / best.weight, h: h < 0 ? h + 360 : h });
}

/** 由主色產生海報配色：碼點與文字為暗、低飽和的同色相，碼底與海報底為極淡的同色相 */
export function paletteFromColor(hex: string | null): Palette {
  if (!hex) return NEUTRAL_PALETTE;
  const { c, h } = hexToOklch(hex);
  if (c < MIN_PIXEL_CHROMA) return NEUTRAL_PALETTE;

  const light = oklchToHex({ l: LIGHT_L, c: Math.min(c, LIGHT_MAX_C), h });
  let l = DARK_L;
  let dark = oklchToHex({ l, c: Math.min(c, DARK_MAX_C), h });
  while (contrastRatio(dark, light) < LOGO_PALETTE_MIN_CONTRAST && l > 0.1) {
    l -= 0.02;
    dark = oklchToHex({ l, c: Math.min(c, DARK_MAX_C), h });
  }
  return { qrDark: dark, qrLight: light, text: dark, bgColor: light };
}
