// 淺色／深色模式切換：遵循 color-scheme meta 與兩態切換邏輯，並同步 iOS 狀態列與 edge-band 顏色

const STORAGE_KEY = 'color-scheme';
const THEME_COLORS = {
  light: '#FFFFFF',
  dark: '#141416',
} as const;

type ExplicitScheme = 'light' | 'dark';

const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

function readStoredScheme(): ExplicitScheme | null {
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    return val === 'light' || val === 'dark' ? val : null;
  } catch {
    return null;
  }
}

function getSystemScheme(): ExplicitScheme {
  return darkQuery.matches ? 'dark' : 'light';
}

function getRenderedScheme(): ExplicitScheme {
  return readStoredScheme() ?? getSystemScheme();
}

/** 同步 <meta name="color-scheme">、<meta name="theme-color"> 與 iOS 26 edge-band 底色 */
function syncThemeChrome(): void {
  const stored = readStoredScheme();
  const rendered = stored ?? getSystemScheme();

  const colorSchemeMeta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (colorSchemeMeta) {
    colorSchemeMeta.content = stored ?? 'light dark';
  }

  const chromeColor = THEME_COLORS[rendered];
  const themeColorMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (themeColorMeta) {
    themeColorMeta.content = chromeColor;
  }

  document.querySelectorAll<HTMLElement>('[data-edge-band]').forEach((el) => {
    el.style.backgroundColor = chromeColor;
  });
}

/** 兩態切換：若目標與系統偏好相同，移除儲存值回到跟隨系統；否則明確記住覆寫值 */
function toggleTheme(): void {
  const rendered = getRenderedScheme();
  const target: ExplicitScheme = rendered === 'dark' ? 'light' : 'dark';
  const system = getSystemScheme();

  try {
    if (target === system) {
      localStorage.removeItem(STORAGE_KEY);
    } else {
      localStorage.setItem(STORAGE_KEY, target);
    }
  } catch {
    // 即使儲存被封鎖仍立即套用到當前頁面
    const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
    if (meta) meta.content = target;
  }

  syncThemeChrome();
}

export function initTheme(toggleBtn: HTMLButtonElement): void {
  syncThemeChrome();

  toggleBtn.addEventListener('click', toggleTheme);

  // 系統配色改變時同步 chrome 顏色（不清除使用者已明確釘選的覆寫值）
  darkQuery.addEventListener('change', syncThemeChrome);

  // 跨分頁同步
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY || e.key === null) {
      syncThemeChrome();
    }
  });
}
