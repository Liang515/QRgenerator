// LOGO 載入與快取：改用輕量 SVG 向量資產，打包內嵌 < 2 KB 且任意解析度皆銳利

import headerLogoUrl from './assets/logo-mark.svg';
import defaultLogoUrl from './assets/logo-badge.svg';

export { headerLogoUrl, defaultLogoUrl };

type LogoSource = HTMLImageElement | ImageBitmap;

let defaultLogo: LogoSource | null = null;
let customLogo: LogoSource | null = null;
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

export async function loadDefaultLogo(): Promise<void> {
  defaultLogo = await loadImage(defaultLogoUrl);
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
  customLogoVersion++;
}

export function getLogo(mode: 'default' | 'custom' | 'none'): LogoSource | null {
  if (mode === 'default') return defaultLogo;
  if (mode === 'custom') return customLogo;
  return null;
}
