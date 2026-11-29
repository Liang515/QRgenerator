import './styles.css';
import { readClipboardText } from './clipboard';
import { getContrastReport } from './contrast';
import { canShareFiles, copyPng, downloadPng, EXPORT_SCALE, prepareShareFile, sharePng } from './export';
import { getCustomLogoColor, getLogo, hasCustomLogo, loadCustomLogo } from './logo';
import { paletteFromColor } from './palette';
import { DEFAULT_PRESET, LOGO_PRESET, presets } from './presets';
import { encodeQr } from './qr';
import { drawPoster } from './renderer';
import { $, type AppState, clearState, type LogoMode, loadState, readForm, saveState, writeForm } from './state';
import { colorPickers, syncColorPickers } from './ui/colorPicker';
import { initTheme } from './ui/theme';
import { showToast } from './ui/toast';

let logoMode: LogoMode = 'default';
let activePreset: string | null = DEFAULT_PRESET;
let initialDefaults: AppState;

const desktopQuery = matchMedia('(min-width: 851px)');
const actionButtons = (action: string) => document.querySelectorAll<HTMLButtonElement>(`[data-action="${action}"]`);

const currentState = (): AppState => readForm(logoMode, activePreset);

// --- 手機版步驟 ---
const STEPS = [
  { title: '內容', next: '下一步：選外觀' },
  { title: '外觀', next: '下一步：匯出' },
  { title: '匯出', next: '' },
];
let step = 1;

function setStep(n: number): void {
  step = Math.min(STEPS.length, Math.max(1, n));
  $('app').dataset.step = String(step);
  $('stepTitle').textContent = STEPS[step - 1].title;
  $('stepCount').textContent = `${step}／${STEPS.length}`;
  $('nextLabel').textContent = STEPS[step - 1].next;
  window.scrollTo({ top: 0 });
}

// --- 繪製預覽 (同步執行：自訂 LOGO 與字型都已事先載入並快取) ---
function render(): void {
  const s = currentState();

  $('qrVal').textContent = String(s.qrSize);
  $('fontVal').textContent = String(s.fontSize);
  $('gapVal').textContent = String(s.gap);
  $('logoVal').textContent = `${Math.round(s.logoScale * 100)}%`;
  $('logoRadiusVal').textContent = String(s.logoRadius);
  $('logoZoomVal').textContent = `${s.logoZoom.toFixed(2)}x`;

  // 對比度檢查：配色區警告、反色一鍵對調、預覽右下角狀態
  const report = getContrastReport(s.qrDark, s.qrLight);
  $('contrastWarningText').textContent = report.warning ?? '';
  $('contrastWarning').classList.toggle('show', report.warning !== null);
  $('swapQrColorsBtn').hidden = !report.inverted;

  const badge = $('contrastBadge');
  badge.classList.remove('is-ok', 'is-warn', 'is-error');
  if (report.inverted) {
    badge.classList.add('is-error');
    $('contrastBadgeText').textContent = '反色，可能掃不到';
  } else if (report.warning) {
    badge.classList.add('is-warn');
    $('contrastBadgeText').textContent = `對比 ${report.ratio.toFixed(1)}:1，偏低`;
  } else {
    badge.classList.add('is-ok');
    $('contrastBadgeText').textContent = `對比 ${report.ratio.toFixed(1)}:1，可掃描`;
  }

  const qr = encodeQr(s.url);
  $('previewArea').classList.toggle('has-error', !qr.ok);
  for (const action of ['download', 'copy', 'share', 'expand']) {
    actionButtons(action).forEach((btn) => {
      btn.disabled = !qr.ok;
    });
  }
  $('clearUrlBtn').hidden = !s.url;
  $('clearDescBtn').hidden = !s.desc;

  if (!qr.ok) {
    $('qrError').textContent = qr.reason;
    $('exportDimBadge').textContent = '—';
  } else {
    posterSize = drawPoster(
      $<HTMLCanvasElement>('mainCanvas'),
      s,
      qr,
      getLogo(s.logoMode),
      window.devicePixelRatio || 1,
    );
    const outW = Math.round(posterSize.width * EXPORT_SCALE);
    const outH = Math.round(posterSize.height * EXPORT_SCALE);
    $('exportDimBadge').textContent = `${outW} × ${outH} px`;
    fitCanvas();
    if (canShareFiles()) debouncedPrepareShare();
  }

  saveState(s);
}

// --- 預覽縮放：依預覽區可用空間等比縮小 (不放大)，整張海報都看得到 ---
let posterSize = { width: 0, height: 0 };
function fitCanvas(): void {
  const box = document.querySelector<HTMLElement>('.canvas-container');
  if (!box || !posterSize.width) return;
  const cs = getComputedStyle(box);
  const availW = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const availH = box.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  const k = Math.max(0, Math.min(1, availW / posterSize.width, availH / posterSize.height));
  const canvas = $<HTMLCanvasElement>('mainCanvas');
  canvas.style.width = `${Math.floor(posterSize.width * k)}px`;
  canvas.style.height = `${Math.floor(posterSize.height * k)}px`;
}

function debounce<A extends unknown[]>(fn: (...args: A) => void, ms: number) {
  let timer: number | undefined;
  return (...args: A) => {
    clearTimeout(timer);
    timer = window.setTimeout(() => fn(...args), ms);
  };
}
const debouncedRender = debounce(render, 60);
// iOS Safari 要求 navigator.share 在點擊當下呼叫，所以預先把要分享的 PNG 準備好
const debouncedPrepareShare = debounce(() => prepareShareFile(currentState()), 400);

// --- 配色 ---
const CHECK_ICON =
  '<svg class="preset-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
const SPARK_ICON =
  '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z"/></svg>';

function presetButton(key: string, name: string, hint: string): HTMLButtonElement {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'preset';
  btn.dataset.preset = key;
  btn.setAttribute('role', 'radio');

  const swatch = document.createElement('span');
  swatch.className = 'preset-swatch';
  const text = document.createElement('span');
  text.className = 'preset-text';
  const nameEl = document.createElement('span');
  nameEl.className = 'preset-name';
  nameEl.textContent = name;
  const hintEl = document.createElement('span');
  hintEl.className = 'preset-hint';
  hintEl.textContent = hint;
  text.append(nameEl, hintEl);

  btn.append(swatch, text);
  btn.insertAdjacentHTML('beforeend', CHECK_ICON);
  btn.addEventListener('click', () => applyPreset(key));
  return btn;
}

function buildPresetCards(): void {
  const grid = $('presetGrid');
  for (const [key, p] of Object.entries(presets)) {
    const btn = presetButton(key, p.name, p.hint);
    const swatch = btn.querySelector<HTMLElement>('.preset-swatch')!;
    swatch.style.setProperty('--sw-bg', p.qrLight);
    swatch.style.setProperty('--sw-fg', p.qrDark);
    grid.append(btn);
  }
  const logoBtn = presetButton(LOGO_PRESET, '跟著 LOGO', '取 LOGO 主色，自動調暗、降低飽和');
  logoBtn.classList.add('is-logo');
  logoBtn.querySelector('.preset-swatch')!.innerHTML = SPARK_ICON;
  grid.append(logoBtn);
}

/** 同步選取狀態、「跟著 LOGO」是否可用，以及配色區右上角的名稱 */
function syncPresetUi(): void {
  document.querySelectorAll<HTMLButtonElement>('.preset').forEach((btn) => {
    btn.setAttribute('aria-checked', String(btn.dataset.preset === activePreset));
  });

  const logoReady = logoMode === 'custom' && hasCustomLogo();
  const logoBtn = document.querySelector<HTMLButtonElement>(`.preset[data-preset="${LOGO_PRESET}"]`)!;
  logoBtn.disabled = !logoReady;
  const logoColor = logoReady ? getCustomLogoColor() : null;
  logoBtn.querySelector<HTMLElement>('.preset-swatch')!.style.setProperty('--sw-logo', logoColor ?? '');
  // 電腦版方塊太窄，名稱縮成「LOGO」
  logoBtn.querySelector('.preset-name')!.textContent = desktopQuery.matches ? 'LOGO' : '跟著 LOGO';
  $('logoPaletteHint').hidden = logoReady;

  $('presetName').textContent =
    activePreset === LOGO_PRESET ? '跟著 LOGO' : activePreset ? presets[activePreset].name : '自訂';
}

function setColors(c: { bgColor: string; text: string; qrDark: string; qrLight: string }): void {
  $<HTMLInputElement>('bgColor').value = c.bgColor.toLowerCase();
  $<HTMLInputElement>('textColor').value = c.text.toLowerCase();
  $<HTMLInputElement>('qrColorDark').value = c.qrDark.toLowerCase();
  $<HTMLInputElement>('qrColorLight').value = c.qrLight.toLowerCase();
  syncColorPickers();
}

function applyPreset(key: string): void {
  if (key === LOGO_PRESET) {
    const color = getCustomLogoColor();
    setColors(paletteFromColor(color));
    if (!color) showToast('這個 LOGO 沒有明顯的主色，先用墨黑');
  } else {
    const p = presets[key];
    if (!p) return;
    setColors({ bgColor: p.canvasBg, text: p.text, qrDark: p.qrDark, qrLight: p.qrLight });
  }
  activePreset = key;
  syncPresetUi();
  render();
}

// --- LOGO 模式 ---
function setLogoMode(mode: LogoMode): void {
  logoMode = mode;
  document.querySelectorAll<HTMLElement>('.logo-mode-btn').forEach((btn) => {
    btn.setAttribute('aria-checked', String(btn.dataset.mode === mode));
  });
  $('uploadGroup').hidden = mode !== 'custom';
  document.querySelectorAll<HTMLElement>('.logo-option').forEach((el) => {
    el.hidden = mode === 'none';
  });
  // 不再使用自訂 LOGO 時，「跟著 LOGO」的顏色保留，但改視為自訂配色
  if (activePreset === LOGO_PRESET && mode !== 'custom') activePreset = null;
  syncPresetUi();
  render();
}

// --- 放大試掃燈箱 (<dialog closedby="any"> + Safari 降級) ---
function openPreviewDialog(): void {
  const s = currentState();
  const qr = encodeQr(s.url);
  if (!qr.ok) return;

  const dialogCanvas = $<HTMLCanvasElement>('dialogCanvas');
  const size = drawPoster(dialogCanvas, s, qr, getLogo(s.logoMode), Math.max(2, window.devicePixelRatio || 1));
  const outW = Math.round(size.width * EXPORT_SCALE);
  const outH = Math.round(size.height * EXPORT_SCALE);
  $('dialogMeta').textContent = `匯出解析度 ${outW} × ${outH} px · 可直接對準螢幕試掃`;
  $<HTMLDialogElement>('previewDialog').showModal();
}

function setupDialogLightDismiss(): void {
  const dialog = $<HTMLDialogElement>('previewDialog');
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      const rect = dialog.getBoundingClientRect();
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width;
      if (!inside) dialog.close();
    });
  }
}

function resetAll(): void {
  clearState();
  writeForm(initialDefaults);
  activePreset = DEFAULT_PRESET;
  syncColorPickers();
  setLogoMode('default');
  setStep(1);
  showToast('已重設為預設值');
}

/** 電腦版的進階設定一律展開；手機版預設收合 */
function syncAdvanced(): void {
  const advanced = $<HTMLDetailsElement>('advanced');
  if (desktopQuery.matches) advanced.open = true;
  syncPresetUi();
}

function bindEvents(): void {
  initTheme($<HTMLButtonElement>('themeToggle'));
  actionButtons('reset').forEach((btn) => {
    btn.addEventListener('click', resetAll);
  });

  // 步驟
  $('nextBtn').addEventListener('click', () => setStep(step + 1));
  $('stepBack').addEventListener('click', () => setStep(step - 1));
  document.querySelectorAll<HTMLElement>('[data-goto]').forEach((el) => {
    el.addEventListener('click', () => setStep(Number(el.dataset.goto)));
  });
  desktopQuery.addEventListener('change', syncAdvanced);

  // 文字輸入：延遲重繪
  for (const id of ['urlInput', 'descInput']) {
    $(id).addEventListener('input', debouncedRender);
  }
  $('clearDescBtn').addEventListener('click', () => {
    $<HTMLTextAreaElement>('descInput').value = '';
    render();
  });
  document.querySelectorAll<HTMLButtonElement>('.desc-chips .chip:not(.chip-clear)').forEach((chip) => {
    chip.addEventListener('click', () => {
      $<HTMLTextAreaElement>('descInput').value = chip.textContent ?? '';
      render();
    });
  });

  for (const id of ['qrSlider', 'fontSlider', 'gapSlider', 'logoSlider', 'logoRadiusSlider', 'logoZoomSlider']) {
    $(id).addEventListener('input', debouncedRender);
  }

  // 手動調色會取消預設配色的選取狀態
  for (const p of colorPickers) {
    $(p.input).addEventListener('input', () => {
      activePreset = null;
      syncColorPickers();
      syncPresetUi();
      debouncedRender();
    });
  }

  // 反色警告時一鍵對調前景／背景色
  $('swapQrColorsBtn').addEventListener('click', () => {
    const darkInput = $<HTMLInputElement>('qrColorDark');
    const lightInput = $<HTMLInputElement>('qrColorLight');
    [darkInput.value, lightInput.value] = [lightInput.value, darkInput.value];
    activePreset = null;
    syncColorPickers();
    syncPresetUi();
    render();
    showToast('已對調碼點與碼底顏色');
  });

  document.querySelectorAll<HTMLElement>('.logo-mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => setLogoMode(btn.dataset.mode as LogoMode));
  });

  // 上傳區拖曳高亮與檔案讀取
  const dropzone = $('uploadDropzone');
  ['dragenter', 'dragover'].forEach((evt) => {
    dropzone.addEventListener(evt, () => dropzone.classList.add('is-dragover'));
  });
  ['dragleave', 'drop'].forEach((evt) => {
    dropzone.addEventListener(evt, () => dropzone.classList.remove('is-dragover'));
  });

  $<HTMLInputElement>('logoInput').addEventListener('change', async (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    try {
      await loadCustomLogo(file);
    } catch {
      showToast('這個檔案無法讀取，請換一張圖片', true);
      return;
    }
    $('uploadStatusMain').textContent = `已選取：${file.name}`;
    $('uploadStatusSub').textContent = '點擊可重新上傳';
    if (activePreset === LOGO_PRESET) {
      applyPreset(LOGO_PRESET); // 換了 LOGO，配色跟著重算
    } else {
      syncPresetUi();
      render();
    }
    showToast(getCustomLogoColor() ? '已套用 LOGO，可在配色選「跟著 LOGO」' : '已套用自訂 LOGO');
  });

  actionButtons('download').forEach((btn) => {
    btn.addEventListener('click', async () => {
      try {
        const { width, height } = await downloadPng(currentState());
        showToast(`已下載 PNG（${width} × ${height} px）`);
      } catch (err) {
        console.error('下載失敗:', err);
        showToast('下載失敗，請重新整理頁面後再試一次', true);
      }
    });
  });

  actionButtons('copy').forEach((btn) => {
    btn.addEventListener('click', () => {
      copyPng(currentState())
        .then(() => showToast('圖片已複製到剪貼簿'))
        .catch((err: Error) => {
          console.error('剪貼簿寫入錯誤:', err);
          if (err.message === 'unsupported') {
            showToast('這個瀏覽器不支援複製圖片，請改用下載', true);
          } else if (location.protocol === 'file:') {
            showToast('用 file:// 開啟時瀏覽器可能不允許複製，請改用下載', true);
          } else {
            showToast('複製失敗，瀏覽器拒絕寫入剪貼簿，請改用下載', true);
          }
        });
    });
  });

  // 放大試掃燈箱
  setupDialogLightDismiss();
  actionButtons('expand').forEach((btn) => {
    btn.addEventListener('click', openPreviewDialog);
  });
  $('mainCanvas').addEventListener('click', openPreviewDialog);
  $('mainCanvas').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openPreviewDialog();
    }
  });

  // 手機輸入文字時收起底部列，保留更多編輯視野
  const textFields = [$('urlInput'), $('descInput')];
  for (const field of textFields) {
    field.addEventListener('focus', () => document.body.classList.add('keyboard-open'));
    field.addEventListener('blur', () => {
      window.setTimeout(() => {
        if (!textFields.includes(document.activeElement as HTMLElement)) {
          document.body.classList.remove('keyboard-open');
        }
      }, 120);
    });
  }

  // 網址欄：貼上與清除
  const urlInput = $<HTMLInputElement>('urlInput');
  if (navigator.clipboard) {
    $('pasteBtn').hidden = false;
    $('pasteBtn').addEventListener('click', async () => {
      try {
        const text = (await readClipboardText()).trim();
        if (!text) return showToast('剪貼簿是空的', true);
        urlInput.value = text;
        render();
      } catch {
        showToast('無法讀取剪貼簿，請長按輸入框手動貼上', true);
      }
    });
  }
  $('clearUrlBtn').addEventListener('click', () => {
    urlInput.value = '';
    render();
    urlInput.focus();
  });
  // 手機鍵盤按「完成」時收起鍵盤
  urlInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') urlInput.blur();
  });

  // 分享 (手機上可直接傳到 LINE、存到相簿)
  if (canShareFiles()) {
    $('shareBtn').hidden = false;
    $('actionRow').classList.add('has-share');
    $('shareBtn').addEventListener('click', () => {
      sharePng(currentState()).catch((err: Error) => {
        if (err.name === 'AbortError') return; // 使用者自己關掉分享選單
        console.error('分享失敗:', err);
        showToast('分享失敗，請改用下載', true);
      });
    });
  }

  new ResizeObserver(fitCanvas).observe(document.querySelector('.canvas-container')!);

  // 螢幕倍率改變 (例如視窗拖到另一個螢幕) 時重繪，維持清晰度
  matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`).addEventListener('change', render);

  // 網頁字型較晚載入完成時，重新量字寬並重繪
  document.fonts.addEventListener('loadingdone', debouncedRender);
}

async function init(): Promise<void> {
  buildPresetCards();
  initialDefaults = readForm('default', DEFAULT_PRESET);

  // 還原上次設定；欄位初始值當作預設值
  const saved = loadState();
  if (saved) {
    if (saved.url === 'https://google.com') saved.url = initialDefaults.url;
    const merged = { ...initialDefaults, ...saved };
    writeForm(merged);
    logoMode = merged.logoMode === 'custom' ? 'default' : merged.logoMode; // 自訂圖片無法跨工作階段保存
    activePreset = merged.preset;
    if (activePreset === LOGO_PRESET) {
      activePreset = null; // LOGO 沒有保存，顏色留著當自訂配色
    } else if (activePreset && !presets[activePreset]) {
      // 舊版的高飽和預設 (classic、ocean…) 已移除，改回墨黑
      const p = presets[DEFAULT_PRESET];
      setColors({ bgColor: p.canvasBg, text: p.text, qrDark: p.qrDark, qrLight: p.qrLight });
      activePreset = DEFAULT_PRESET;
    }
  }
  syncColorPickers();
  bindEvents();
  syncAdvanced();
  setStep(1);

  // 等網頁字型準備好再畫，避免第一次量字寬時用到備用字型
  await document.fonts.ready;
  setLogoMode(logoMode);
}

init();
