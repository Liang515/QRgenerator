/**
 * 讀取剪貼簿文字。
 *
 * iOS 分享選單的「拷貝」放進剪貼簿的是網址型別（text/uri-list），
 * 不一定有 text/plain，readText() 會因此失敗。
 * 有 clipboard.read() 時先用它，同時接受純文字與網址；只會跳一次系統的「貼上」泡泡。
 */
export async function readClipboardText(): Promise<string> {
  if (navigator.clipboard.read) {
    return pickText(await navigator.clipboard.read());
  }
  return navigator.clipboard.readText();
}

const TEXT_TYPES = ['text/plain', 'text/uri-list'];

export async function pickText(items: readonly ClipboardItem[]): Promise<string> {
  for (const type of TEXT_TYPES) {
    for (const item of items) {
      if (!item.types.includes(type)) continue;
      const text = await (await item.getType(type)).text();
      // text/uri-list 可能有多行與 # 註解，取第一個網址
      const value =
        type === 'text/uri-list'
          ? (text.split(/\r?\n/).find((line) => line.trim() && !line.startsWith('#')) ?? '')
          : text;
      if (value.trim()) return value;
    }
  }
  return '';
}
