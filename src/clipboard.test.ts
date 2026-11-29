import { describe, expect, it } from 'vitest';
import { pickText } from './clipboard';

function item(data: Record<string, string>): ClipboardItem {
  return {
    types: Object.keys(data),
    getType: async (type: string) => new Blob([data[type]], { type }),
  } as unknown as ClipboardItem;
}

describe('pickText', () => {
  it('優先取純文字', async () => {
    expect(await pickText([item({ 'text/uri-list': 'https://a.com', 'text/plain': 'hello' })])).toBe('hello');
  });

  it('只有網址型別時也讀得到（iOS 分享選單的拷貝）', async () => {
    expect(await pickText([item({ 'text/uri-list': '# comment\r\nhttps://a.com/x\r\nhttps://b.com' })])).toBe(
      'https://a.com/x',
    );
  });

  it('沒有文字型別時回傳空字串', async () => {
    expect(await pickText([item({ 'image/png': 'x' })])).toBe('');
  });
});
