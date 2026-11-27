import './styles.css';
import { $, type AppState, type LogoMode, readForm, writeForm, saveState, loadState, clearState } from './state';
import { presets, DEFAULT_PRESET } from './presets';
import { encodeQr } from './qr';
import { headerLogoUrl, getLogo, loadCustomLogo, loadDefaultLogo } from './logo';
import { drawPoster } from './renderer';
import { getContrastReport } from './contrast';
import { EXPORT_SCALE, copyPng, downloadPng, canShareFiles, prepareShareFile, sharePng } from './export';
import { showToast } from './ui/toast';
import { colorPickers, syncColorPickers } from './ui/colorPicker';
import { initTheme } from './ui/theme';

let logoMode: LogoMode = 'default';
let activePreset: string | null = DEFAULT_PRESET;
let initialDefaults: AppState;

const SLIDER_IDS = ['qrSlider', 'fontSlider', 'gapSlider', 'logoSlider', 'logoRadiusSlider', 'logoZoomSlider'] as const;

const currentState = (): AppState => readForm(logoMode, activePreset);

/** 更新滑桿進度條百分比 (供 WebKit 線性漸層軌道使用) */
function syncSliderProgress(slider: HTMLInputElement): void {
  const min = Number(slider.min);
  const max = Number(slider.max);
  const val = Number(slider.value);
  const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
  slider.style.setProperty('--progress', `${pct}%`);
}

function syncAllSliders(): void {
  for (const id of SLIDER_IDS) {
    syncSliderProgress($<HTMLInputElement>(id));
  }
}

// --- 繪製預覽 (同步執行：LOGO 與字型都已事先載入並快取) ---
function render(): void {
  const s = currentState();

  $('qrVal').textContent = String(s.qrSize);
  $('fontVal').textContent = String(s.fontSize);
  $('gapVal').textContent = String(s.gap);
  $('logoVal').textContent = `${Math.round(s.logoScale * 100)}%`;
  $('logoRadiusVal').textContent = String(s.logoRadius);
  $('logoZoomVal').textContent = `${s.logoZoom.toFixed(2)}x`;
  syncAllSliders();

  // 對比度檢查：同步左側警告、反色一鍵對調按鈕、手機分頁提醒點與預覽工具列狀態
  const report = getContrastReport(s.qrDark, s.qrLight);
  const warningBox = $('contrastWarning');
  $('contrastWarningText').textContent = report.warning ?? '';
  warningBox.classList.toggle('show', report.warning !== null);
  $('swapQrColorsBtn').hidden = !report.inverted;
  $('styleWarnDot').hidden = report.warning === null;

  const badge = $('contrastBadge');
  badge.classList.remove('is-ok', 'is-warn', 'is-error');
  if (report.inverted) {
    badge.classList.add('is-error');
    $('contrastBadgeText').textContent = '反色警告';
  } else if (report.warning) {
    badge.classList.add('is-warn');
    $('contrastBadgeText').textContent = `對比 ${report.ratio.toFixed(1)}:1`;
  } else {
    badge.classList.add('is-ok');
    $('contrastBadgeText').textContent = `${report.ratio.toFixed(1)}:1 可掃描`;
  }

  const qr = encodeQr(s.url);
  const preview = $('previewArea');
  preview.classList.toggle('has-error', !qr.ok);
  $<HTMLButtonElement>('downloadBtn').disabled = !qr.ok;
  $<HTMLButtonElement>('copyBtn').disabled = !qr.ok;
  $<HTMLButtonElement>('shareBtn').disabled = !qr.ok;
  $<HTMLButtonElement>('expandPreviewBtn').disabled = !qr.ok;
  $('clearUrlBtn').hidden = !s.url;

  if (!qr.ok) {
    $('qrError').textContent = qr.reason;
    $('exportDimBadge').textContent = '—';
  } else {
    posterSize = drawPoster($<HTMLCanvasElement>('mainCanvas'), s, qr, getLogo(s.logoMode), window.devicePixelRatio || 1);
    const outW = Math.round(posterSize.width * EXPORT_SCALE);
    const outH = Math.round(posterSize.height * EXPORT_SCALE);
    $('exportDimBadge').textContent = `${outW} × ${outH} px`;
    fitCanvas();
    if (canShareFiles()) debouncedPrepareShare();
  }

  saveState(s);
}

// --- 預覽縮放：依預覽區可用空間等比縮小 (不放大)，手機上整張海報都看得到 ---
let posterSize = { width: 0, height: 0 };
function fitCanvas(): void {
  const box = document.querySelector<HTMLElement>('.canvas-container');
  if (!box || !posterSize.width) return;
  const cs = getComputedStyle(box);
  const availW = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const availH = box.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  const k = Math.min(1, availW / posterSize.width, availH / posterSize.height);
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

// --- 配色預設 ---
function buildPresetCards(): void {
  const grid = $('presetGrid');
  for (const [key, p] of Object.entries(presets)) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'preset-card';
    card.dataset.preset = key;

    const dots = document.createElement('div');
    dots.className = 'preset-colors';
    for (const color of [p.canvasBg, p.qrLight, p.qrDark]) {
      const dot = document.createElement('div');
      dot.className = 'color-dot';
      dot.style.background = color;
      dots.append(dot);
    }
    const name = document.createElement('span');
    name.className = 'preset-name';
    name.textContent = p.name;

    card.append(dots, name);
    card.addEventListener('click', () => applyPreset(key));
    grid.append(card);
  }
}

function markActivePreset(): void {
  document.querySelectorAll<HTMLElement>('.preset-card').forEach((card) => {
    const active = card.dataset.preset === activePreset;
    card.classList.toggle('active', active);
    card.setAttribute('aria-pressed', String(active));
  });
}

function applyPreset(key: string, silent = false): void {
  const p = presets[key];
  if (!p) return;
  activePreset = key;
  $<HTMLInputElement>('bgColor').value = p.canvasBg;
  $<HTMLInputElement>('textColor').value = p.text;
  $<HTMLInputElement>('qrColorDark').value = p.qrDark;
  $<HTMLInputElement>('qrColorLight').value = p.qrLight;
  syncColorPickers();
  markActivePreset();
  render();
  if (!silent) showToast(`已套用「${p.name}」配色`);
}

// --- LOGO 模式 ---
function setLogoMode(mode: LogoMode): void {
  logoMode = mode;
  document.querySelectorAll<HTMLElement>('.logo-mode-btn').forEach((btn) => {
    const active = btn.dataset.mode === mode;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-checked', String(active));
  });
  $('uploadGroup').hidden = mode !== 'custom';
  document.querySelectorAll<HTMLElement>('.logo-option').forEach((el) => {
    el.hidden = mode === 'none';
  });
  render();
}

// --- 放大預覽燈箱 (<dialog closedby="any"> + Safari 降級) ---
function openPreviewDialog(): void {
  const s = currentState();
  const qr = encodeQr(s.url);
  if (!qr.ok) return;

  const dialog = $<HTMLDialogElement>('previewDialog');
  const dialogCanvas = $<HTMLCanvasElement>('dialogCanvas');
  const size = drawPoster(dialogCanvas, s, qr, getLogo(s.logoMode), Math.max(2, window.devicePixelRatio || 1));
  const outW = Math.round(size.width * EXPORT_SCALE);
  const outH = Math.round(size.height * EXPORT_SCALE);
  $('dialogMeta').textContent = `匯出解析度 ${outW} × ${outH} px · 可直接對準螢幕試掃`;
  dialog.showModal();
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
  markActivePreset();
  setLogoMode('default');
  showToast('已重設為預設值');
}

function bindEvents(): void {
  // 主題切換與重設
  initTheme($<HTMLButtonElement>('themeToggle'));
  $('resetBtn').addEventListener('click', resetAll);

  // 文字輸入：延遲重繪
  for (const id of ['urlInput', 'descInput']) {
    $(id).addEventListener('input', debouncedRender);
  }

  // 滑桿：即時更新進度條與數值，延遲重繪畫布
  for (const id of SLIDER_IDS) {
    const slider = $<HTMLInputElement>(id);
    slider.addEventListener('input', () => {
      syncSliderProgress(slider);
      debouncedRender();
    });
  }

  // 手動調色會取消預設配色的選取狀態
  for (const p of colorPickers) {
    $(p.input).addEventListener('input', () => {
      activePreset = null;
      syncColorPickers();
      markActivePreset();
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
    markActivePreset();
    render();
    showToast('已對調條碼前景與背景色');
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
    showToast('已套用自訂 LOGO');
    render();
  });

  $('downloadBtn').addEventListener('click', async () => {
    try {
      const { width, height } = await downloadPng(currentState());
      showToast(`已下載 PNG（${width} × ${height} px）`);
    } catch (err) {
      console.error('下載失敗:', err);
      showToast('下載失敗，請重新整理頁面後再試一次', true);
    }
  });

  $('copyBtn').addEventListener('click', () => {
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

  $('gridToggle').addEventListener('click', () => {
    const hidden = $('previewArea').classList.toggle('no-grid');
    $('gridToggle').classList.toggle('active', !hidden);
    $('gridToggle').setAttribute('aria-pressed', String(!hidden));
  });

  // 放大試掃燈箱
  setupDialogLightDismiss();
  $('expandPreviewBtn').addEventListener('click', openPreviewDialog);
  $('mobileExpandBtn').addEventListener('click', openPreviewDialog);
  $('mainCanvas').addEventListener('click', openPreviewDialog);
  $('mainCanvas').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openPreviewDialog();
    }
  });

  // 設定分頁 (手機版)
  const tabs = document.querySelectorAll<HTMLButtonElement>('.tab-btn');
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabs.forEach((t) => {
        const selected = t === tab;
        t.setAttribute('aria-selected', String(selected));
        $(`panel-${t.dataset.tab}`).classList.toggle('is-active', selected);
      });
    });
  });

  // 手機輸入文字時隱藏底部操作列，保留更多編輯視野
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
  if (navigator.clipboard?.readText) {
    $('pasteBtn').hidden = false;
    $('pasteBtn').addEventListener('click', async () => {
      try {
        const text = (await navigator.clipboard.readText()).trim();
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
  $<HTMLImageElement>('headerLogo').src = headerLogoUrl;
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
  }
  syncColorPickers();
  markActivePreset();
  bindEvents();

  // 等預設 LOGO 和網頁字型都準備好再畫，避免第一次量字寬時用到備用字型
  await Promise.allSettled([loadDefaultLogo(), document.fonts.ready]);
  setLogoMode(logoMode);
}

init();
