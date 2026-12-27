// 我們的清單 — iPhone 主畫面 widget（Scriptable）
// 顯示每份清單還沒打勾的項目，點 widget 打開網頁。
//
// 不用改這份程式：第一次在 Scriptable 裡按 ▶︎ 時，會跳出視窗請你貼上
// widget 密碼（Supabase 的 app_secrets），密碼存在 iPhone 的鑰匙圈裡，
// 不會出現在程式碼或 GitHub 上。之後再按 ▶︎ 可以預覽或更換密碼。
//
// Widget 參數（長按 widget → Edit Widget → Parameter，可留空）：
//   留空      → 顯示所有清單
//   shopping  → 只顯示購物清單
//   todo      → 只顯示待辦事項

const KEYCHAIN_KEY = 'our-list-widget-secret';

const SUPABASE_URL = 'https://uyuyhrbdbhxxgyyaoxni.supabase.co';
const SUPABASE_KEY = 'sb_publishable_5EKfyVW95-j55jsm5sCinA_aofNj7vo';
const APP_URL = 'https://hsuan033.github.io/our-list/';
const REFRESH_MINUTES = 15; // 建議 iOS 多久更新一次（實際由 iOS 決定）

const LIGHT = { bg: '#f6f2ec', text: '#2a2623', muted: '#8a827a', accent: '#d9634c' };
const DARK = { bg: '#1b1a19', text: '#f1ece6', muted: '#9b938b', accent: '#e8775f' };
const color = (k) => Color.dynamic(new Color(LIGHT[k]), new Color(DARK[k]));

const family = config.widgetFamily || 'medium';
const onlySlug = (args.widgetParameter || '').trim();
const SMALL_ROWS = 7; // 小 widget 總共放得下幾行（包含清單名稱）
const MAX_ITEMS = { medium: 5, large: 13, extraLarge: 13 }[family] ?? 5;

// ------------------------------------------------------------------ 密碼
function savedSecret() {
  return Keychain.contains(KEYCHAIN_KEY) ? Keychain.get(KEYCHAIN_KEY) : '';
}

async function askForSecret(title) {
  const a = new Alert();
  a.title = title;
  a.message = 'Paste the widget secret from Supabase below.';
  a.addTextField('Widget secret', '');
  a.addAction('Save');
  a.addCancelAction('Cancel');
  if ((await a.present()) === -1) return savedSecret();
  // 去掉不小心一起複製到的空白、換行或引號
  const value = a.textFieldValue(0).replace(/[\s'"‘’“”]/g, '');
  if (value) Keychain.set(KEYCHAIN_KEY, value);
  return value || savedSecret();
}

async function appMenu() {
  const a = new Alert();
  a.title = 'Our little life widget';
  a.addAction('Preview widget');
  a.addAction('Change secret');
  a.addCancelAction('Close');
  return a.present();
}

let SECRET = savedSecret();
let preview = true;
if (!config.runsInWidget) {
  if (!SECRET) {
    SECRET = await askForSecret('First run: paste the widget secret');
  } else {
    const choice = await appMenu();
    if (choice === -1) preview = false;
    if (choice === 1) SECRET = await askForSecret('Change the widget secret');
  }
}
const hasSecret = Boolean(SECRET);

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
    if (!Array.isArray(rows)) throw new Error((rows && rows.message) || 'Unexpected response');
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
  if (more > 0) addText(col, `${more} more…`, { size: 11, c: 'muted' });
  col.addSpacer();
}

// 把有限的行數輪流分給每份清單，某份項目少時，剩下的行數給其他清單
function shareRows(lists, rows) {
  const shown = lists.map(() => 0);
  while (rows > 0) {
    const before = rows;
    lists.forEach((list, i) => {
      if (rows > 0 && shown[i] < list.items.length) {
        shown[i] += 1;
        rows -= 1;
      }
    });
    if (rows === before) break; // 全部都顯示了
  }
  return shown;
}

// 小 widget：空間小，省掉標題列，直接列出項目。放不下的看清單名稱旁的總數。
function buildSmall(w, allLists, data) {
  w.setPadding(12, 14, 12, 12);
  const lists = allLists.slice(0, 3);
  const shown = shareRows(lists, SMALL_ROWS - lists.length);

  lists.forEach((list, i) => {
    if (i > 0) w.addSpacer(4);
    const head = w.addStack();
    head.centerAlignContent();
    addText(head, list.name, { size: 12, bold: true });
    head.addSpacer(4);
    addText(head, String(list.items.length), { size: 12, bold: true, c: 'accent' });
    head.addSpacer();
    const time = i === 0 ? timeLabel(data.fetchedAt) : '';
    if (time) addText(head, data.stale ? `⚠︎ ${time}` : time, { size: 9, c: 'muted' });

    for (const title of list.items.slice(0, shown[i])) {
      w.addSpacer(2);
      addText(w, `○ ${title}`, { size: 12 });
    }
  });
  w.addSpacer();
}

function build(data) {
  const w = new ListWidget();
  w.backgroundColor = color('bg');
  w.setPadding(14, 14, 14, 14);
  w.url = APP_URL;
  w.refreshAfterDate = new Date(Date.now() + REFRESH_MINUTES * 60 * 1000);

  const lists = groupByList(data.rows);
  if (family === 'small' && lists.length) {
    buildSmall(w, lists, data);
    return w;
  }

  // 標題列
  const top = w.addStack();
  top.centerAlignContent();
  addText(top, family === 'small' ? 'Lists' : 'Our little life', { size: 12, bold: true, c: 'accent' });
  top.addSpacer();
  const time = timeLabel(data.fetchedAt);
  if (time) addText(top, data.stale ? `⚠︎ ${time}` : time, { size: 10, c: 'muted' });
  w.addSpacer(8);

  if (!hasSecret) {
    addText(w, 'Open Scriptable, run this script with ▶︎, and paste the widget secret.', { size: 12, c: 'muted', lines: 4 });
    w.addSpacer();
    return w;
  }

  if (!lists.length) {
    addText(w, data.error ? 'Couldn’t load. Try again later.' : 'All clear', { size: 13, c: 'muted', lines: 2 });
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
const data = hasSecret && preview ? await load() : { rows: [], fetchedAt: null, stale: false };
const widget = build(data);

if (config.runsInWidget) {
  Script.setWidget(widget);
} else if (preview) {
  // 在 App 裡按 ▶︎ 時預覽
  await widget.presentMedium();
}
Script.complete();
// （程式結尾）
