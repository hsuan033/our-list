// 我們的清單 — iPhone 主畫面 widget（Scriptable）
// 顯示每份清單還沒打勾的項目，點 widget 打開網頁。
//
// ⚠️ 把下面 SECRET 的引號裡換成你的 widget 密碼（Supabase 的 app_secrets）。
//    這份程式放在 GitHub 上的版本不含密碼，密碼只存在你的手機裡。
//
// Widget 參數（長按 widget → 編輯小工具 → Parameter，可留空）：
//   留空      → 顯示所有清單
//   shopping  → 只顯示購物清單
//   todo      → 只顯示待辦事項

const SECRET = 'PASTE_WIDGET_SECRET_HERE';

const SUPABASE_URL = 'https://uyuyhrbdbhxxgyyaoxni.supabase.co';
const SUPABASE_KEY = 'sb_publishable_5EKfyVW95-j55jsm5sCinA_aofNj7vo';
const APP_URL = 'https://hsuan033.github.io/our-list/';
const REFRESH_MINUTES = 15; // 建議 iOS 多久更新一次（實際由 iOS 決定）

const LIGHT = { bg: '#f6f2ec', text: '#2a2623', muted: '#8a827a', accent: '#d9634c' };
const DARK = { bg: '#1b1a19', text: '#f1ece6', muted: '#9b938b', accent: '#e8775f' };
const color = (k) => Color.dynamic(new Color(LIGHT[k]), new Color(DARK[k]));

const family = config.widgetFamily || 'medium';
const onlySlug = (args.widgetParameter || '').trim();
const MAX_ITEMS = { small: 0, medium: 5, large: 13, extraLarge: 13 }[family] ?? 5;
const hasSecret = SECRET && SECRET !== 'PASTE_WIDGET_SECRET_HERE';

// ------------------------------------------------------------------ 讀資料
async function load() {
  const fm = FileManager.local();
  const cachePath = fm.joinPath(fm.cacheDirectory(), 'our-list-widget.json');
  try {
    const req = new Request(
      `${SUPABASE_URL}/rest/v1/rpc/widget_items?secret=${encodeURIComponent(SECRET)}`,
    );
    req.headers = { apikey: SUPABASE_KEY };
    req.timeoutInterval = 10;
    const rows = await req.loadJSON();
    if (!Array.isArray(rows)) throw new Error((rows && rows.message) || '回應格式不對');
    const data = { rows, fetchedAt: Date.now() };
    fm.writeString(cachePath, JSON.stringify(data));
    return { ...data, stale: false };
  } catch (e) {
    // 沒網路時顯示上一次的資料
    if (fm.fileExists(cachePath)) {
      return { ...JSON.parse(fm.readString(cachePath)), stale: true };
    }
    return { rows: [], fetchedAt: null, stale: true, error: String(e) };
  }
}

function groupByList(rows) {
  const lists = new Map();
  for (const r of rows) {
    if (onlySlug && r.list_slug !== onlySlug) continue;
    if (!lists.has(r.list_slug)) lists.set(r.list_slug, { name: r.list_name, items: [] });
    lists.get(r.list_slug).items.push(r.title);
  }
  return [...lists.values()];
}

function timeLabel(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// ------------------------------------------------------------------ 畫面
function addText(stack, text, { size = 13, bold = false, c = 'text', lines = 1 } = {}) {
  const t = stack.addText(text);
  t.font = bold ? Font.boldSystemFont(size) : Font.systemFont(size);
  t.textColor = color(c);
  t.lineLimit = lines;
  return t;
}

function addColumn(parent, list, width) {
  const col = parent.addStack();
  col.layoutVertically();
  if (width) col.size = new Size(width, 0);

  const head = col.addStack();
  head.centerAlignContent();
  addText(head, list.name, { size: 13, bold: true });
  head.addSpacer(5);
  addText(head, String(list.items.length), { size: 13, bold: true, c: 'accent' });
  col.addSpacer(5);

  const shown = list.items.slice(0, MAX_ITEMS);
  for (const title of shown) {
    addText(col, `○  ${title}`, { size: 13 });
    col.addSpacer(3);
  }
  const more = list.items.length - shown.length;
  if (more > 0) addText(col, `還有 ${more} 項…`, { size: 11, c: 'muted' });
  col.addSpacer();
}

function build(data) {
  const w = new ListWidget();
  w.backgroundColor = color('bg');
  w.setPadding(14, 14, 14, 14);
  w.url = APP_URL;
  w.refreshAfterDate = new Date(Date.now() + REFRESH_MINUTES * 60 * 1000);

  // 標題列
  const top = w.addStack();
  top.centerAlignContent();
  addText(top, family === 'small' ? '清單' : '我們的清單', { size: 12, bold: true, c: 'accent' });
  top.addSpacer();
  const time = timeLabel(data.fetchedAt);
  if (time) addText(top, data.stale ? `⚠︎ ${time}` : time, { size: 10, c: 'muted' });
  w.addSpacer(8);

  if (!hasSecret) {
    addText(w, '請打開 Scriptable，把 widget 密碼貼到程式最上面的 SECRET。', { size: 12, c: 'muted', lines: 4 });
    w.addSpacer();
    return w;
  }

  const lists = groupByList(data.rows);

  if (!lists.length) {
    addText(w, data.error ? '讀取失敗，稍後再試' : '清單都清空了 ✨', { size: 13, c: 'muted', lines: 2 });
    w.addSpacer();
    return w;
  }

  if (family === 'small') {
    // 小 widget：只顯示每份清單還剩幾項
    for (const list of lists.slice(0, 4)) {
      const row = w.addStack();
      row.centerAlignContent();
      addText(row, list.name, { size: 14, bold: true });
      row.addSpacer();
      addText(row, String(list.items.length), { size: 20, bold: true, c: 'accent' });
      w.addSpacer(6);
    }
    w.addSpacer();
    return w;
  }

  // 中、大 widget：最多兩欄，每欄一份清單
  const cols = lists.slice(0, 2);
  const widgetWidth = Device.screenSize().width * 0.85;
  const gap = 14;
  const colWidth = cols.length === 2 ? (widgetWidth - 28 - gap) / 2 : 0;

  const row = w.addStack();
  row.layoutHorizontally();
  cols.forEach((list, i) => {
    if (i > 0) row.addSpacer(gap);
    addColumn(row, list, colWidth);
  });
  if (cols.length === 1) row.addSpacer();
  w.addSpacer();
  return w;
}

// ------------------------------------------------------------------ 執行
const data = hasSecret ? await load() : { rows: [], fetchedAt: null, stale: false };
const widget = build(data);

if (config.runsInWidget) {
  Script.setWidget(widget);
} else {
  if (!hasSecret) {
    const a = new Alert();
    a.title = '還沒貼上密碼';
    a.message = '請把 widget 密碼貼到程式最上面的 SECRET 引號裡，再按一次 ▶︎。';
    a.addAction('好');
    await a.present();
  }
  // 在 App 裡按 ▶︎ 時預覽
  await widget.presentMedium();
}
Script.complete();
