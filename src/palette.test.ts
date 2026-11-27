import { describe, expect, it } from 'vitest';
import { contrastRatio } from './contrast';
import { LOGO_PALETTE_MIN_CONTRAST, NEUTRAL_PALETTE, dominantColor, hexToOklch, paletteFromColor } from './palette';

/** 產生 n 個同色像素的 RGBA 陣列 */
function pixels(hex: string, n: number, alpha = 255): number[] {
  const v = hex.replace('#', '');
  const rgba = [parseInt(v.slice(0, 2), 16), parseInt(v.slice(2, 4), 16), parseInt(v.slice(4, 6), 16), alpha];
  return Array.from({ length: n }, () => rgba).flat();
}

const hueDistance = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));

describe('dominantColor', () => {
  it('白底上的橘色 LOGO：取到橘色，不被大面積白底影響', () => {
    const result = dominantColor([...pixels('#FFFFFF', 900), ...pixels('#E0701A', 100)]);
    expect(result).not.toBeNull();
    expect(hueDistance(hexToOklch(result!).h, hexToOklch('#E0701A').h)).toBeLessThan(8);
  });

  it('黑字為主、少量藍色點綴：取到藍色', () => {
    const result = dominantColor([...pixels('#111111', 800), ...pixels('#0089C4', 60)]);
    expect(hueDistance(hexToOklch(result!).h, hexToOklch('#0089C4').h)).toBeLessThan(8);
  });

  it('忽略透明像素', () => {
    const result = dominantColor([...pixels('#E11D48', 500, 0), ...pixels('#16A34A', 50)]);
    expect(hueDistance(hexToOklch(result!).h, hexToOklch('#16A34A').h)).toBeLessThan(8);
  });

  it('純黑白灰 LOGO：回傳 null', () => {
    expect(dominantColor([...pixels('#000000', 100), ...pixels('#FFFFFF', 100), ...pixels('#808080', 100)])).toBeNull();
  });
});

describe('paletteFromColor', () => {
  it.each(['#E0701A', '#0089C4', '#16A34A', '#E11D48', '#FACC15', '#7C3AED'])(
    '鮮豔的 %s：碼點夠暗、低飽和，對比達標且保留色相',
    (logo) => {
      const p = paletteFromColor(logo);
      expect(contrastRatio(p.qrDark, p.qrLight)).toBeGreaterThanOrEqual(LOGO_PALETTE_MIN_CONTRAST);
      const dark = hexToOklch(p.qrDark);
      const light = hexToOklch(p.qrLight);
      expect(dark.l).toBeLessThan(0.4);
      expect(dark.c).toBeLessThan(0.07);
      expect(light.l).toBeGreaterThan(0.95);
      expect(light.c).toBeLessThan(0.015);
      expect(hueDistance(dark.h, hexToOklch(logo).h)).toBeLessThan(10);
      expect(p.text).toBe(p.qrDark);
      expect(p.bgColor).toBe(p.qrLight);
    },
  );

  it('沒有主色或接近灰色：退回墨黑', () => {
    expect(paletteFromColor(null)).toEqual(NEUTRAL_PALETTE);
    expect(paletteFromColor('#7F7F80')).toEqual(NEUTRAL_PALETTE);
  });

  it('輸出皆為 #RRGGBB，可直接寫入 <input type="color">', () => {
    const p = paletteFromColor('#0089C4');
    for (const v of Object.values(p)) expect(v).toMatch(/^#[0-9A-F]{6}$/);
  });
});
