// LOGO 載入與快取。預設標誌改由 renderer 以向量直接畫 (顏色跟著碼點色)，這裡只處理使用者上傳的圖片。

import { dominantColor } from './palette';

export type LogoSource = HTMLImageElement | ImageBitmap;
/** 'badge' = 內建標誌，由 renderer 依碼點色繪製 */
export type PosterLogo = LogoSource | 'badge' | null;

let customLogo: LogoSource | null = null;
let customLogoColor: string | null = null;
/** 每次換自訂圖片就 +1，讓預先產生的分享檔知道要重做 */
export let customLogoVersion = 0;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`無法載入圖片：${src.slice(0, 60)}`));
    img.src = src;
  });
}

/** 把 LOGO 縮成 48×48 取樣像素，找出主色 */
function sampleColor(logo: LogoSource): string | null {
  const size = 48;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) return null;
  g.drawImage(logo, 0, 0, size, size);
  try {
    return dominantColor(g.getImageData(0, 0, size, size).data);
  } catch {
    return null; // 理論上本機檔案不會跨來源，保險起見
  }
}

/** 讀取使用者上傳的圖片。SVG 無法用 createImageBitmap，改走 <img> */
export async function loadCustomLogo(file: File): Promise<void> {
  if (file.type === 'image/svg+xml') {
    const url = URL.createObjectURL(file);
    try {
      customLogo = await loadImage(url);
    } finally {
      // 圖片已解碼，SVG 的 <img> 仍可繼續繪製
      URL.revokeObjectURL(url);
    }
  } else {
    customLogo = await createImageBitmap(file);
  }
  customLogoColor = sampleColor(customLogo);
  customLogoVersion++;
}

export const hasCustomLogo = (): boolean => customLogo !== null;

/** 自訂 LOGO 的主色；沒有上傳或 LOGO 是黑白灰時為 null */
export const getCustomLogoColor = (): string | null => customLogoColor;

export function getLogo(mode: 'default' | 'custom' | 'none'): PosterLogo {
  if (mode === 'default') return 'badge';
  if (mode === 'custom') return customLogo;
  return null;
}
