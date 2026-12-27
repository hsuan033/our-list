// 我們的便條 — iPhone 主畫面 widget（Scriptable）
// 顯示最新的一張手繪便條，點 widget 打開網頁。建議用小型 widget。
//
// 不用改這份程式。widget 密碼跟「我們的清單」共用，存在 iPhone 的鑰匙圈裡；
// 如果還沒存過，第一次按 ▶︎ 時會跳出視窗請你貼上。

const KEYCHAIN_KEY = 'our-list-widget-secret'; // 跟 our-list.js 一樣

const SUPABASE_URL = 'https://uyuyhrbdbhxxgyyaoxni.supabase.co';
const SUPABASE_KEY = 'sb_publishable_5EKfyVW95-j55jsm5sCinA_aofNj7vo';
const APP_URL = 'https://hsuan033.github.io/our-list/';
const REFRESH_MINUTES = 15; // 建議 iOS 多久更新一次（實際由 iOS 決定）

// 紙的顏色跟網頁一樣，深色模式也不變
const PAPERS = { yellow: '#fdeb9c', pink: '#fbd0d3', blue: '#cbe3f5', green: '#d3e9c0' };
const FOOT_COLOR = new Color('#5c5348');

// 主題紙的外框。這段是從網站的 frames.js 整段複製過來的，兩邊要一樣。
// ---- FRAMES 開始
const FRAMES = (() => {
  const r = Math.round;
  const rect = (x, y, w, h) => `M${x} ${y} L${x + w} ${y} L${x + w} ${y + h} L${x} ${y + h} Z`;
  const circle = (cx, cy, rad) => {
    const k = r(rad * 0.5523);
    return `M${cx - rad} ${cy} C${cx - rad} ${cy - k} ${cx - k} ${cy - rad} ${cx} ${cy - rad} ` +
      `C${cx + k} ${cy - rad} ${cx + rad} ${cy - k} ${cx + rad} ${cy} ` +
      `C${cx + rad} ${cy + k} ${cx + k} ${cy + rad} ${cx} ${cy + rad} ` +
      `C${cx - k} ${cy + rad} ${cx - rad} ${cy + k} ${cx - rad} ${cy} Z`;
  };
  const pairs = (d, f) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => f(+x, +y));
  const shift = (d, dx, dy) => pairs(d, (x, y) => `${x + dx} ${y + dy}`);
  const mirror = (d) => pairs(d, (x, y) => `${1000 - x} ${y}`);
  const mix = (a, b, t) => '#' + [1, 3, 5].map((i) => {
    const v = r(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t);
    return v.toString(16).padStart(2, '0');
  }).join('');
  const range = (n) => [...Array(n).keys()];

  // ---- 舞台：綠色布簾、粉紅窗簾綁小花、黃色舞台
  const ink = '#2a1f1c';
  const curtain = 'M0 0 L250 0 C230 260 160 400 85 470 C160 560 200 780 190 1000 L0 1000 Z';
  const fold = 'M95 240 C85 330 70 410 55 465 M55 490 C70 600 80 720 80 880';
  const petals = (cx, cy) => range(5).map((i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    return circle(r(cx + 40 * Math.cos(a)), r(cy + 40 * Math.sin(a)), 36);
  });
  const flower = (cx, cy) => [
    ...petals(cx, cy).map((d) => ({ d, stroke: ink, w: 14 })), // 先描外框，再蓋上花瓣
    ...petals(cx, cy).map((d) => ({ d, fill: '#e8604c' })),
    { d: circle(cx, cy, 20), fill: '#fbf1e8', stroke: ink, w: 7 },
  ];
  const stage = [
    { d: rect(0, 0, 1000, 1000), fill: '#fbf1e8' },
    { d: rect(0, 900, 1000, 100), fill: '#f6d55a', stroke: ink, w: 8 },
    { d: curtain, fill: '#ec9dbf', stroke: ink, w: 8 },
    { d: mirror(curtain), fill: '#ec9dbf', stroke: ink, w: 8 },
    { d: fold, stroke: ink, w: 6 },
    { d: mirror(fold), stroke: ink, w: 6 },
    {
      d: 'M0 0 L1000 0 L1000 120 Q917 190 833 120 Q750 190 667 120 Q583 190 500 120 ' +
        'Q417 190 333 120 Q250 190 167 120 Q83 190 0 120 Z',
      fill: '#5a9a4a', stroke: ink, w: 8,
    },
    ...flower(85, 470),
    ...flower(915, 470),
  ];

  // ---- 吐司：格子餐巾上一片吐司
  const crust = 'M110 900 L110 310 C30 290 20 130 150 85 C340 20 660 20 850 85 ' +
    'C980 130 970 290 890 310 L890 900 Q890 930 860 930 L140 930 Q110 930 110 900 Z';
  const bread = [
    { d: rect(0, 0, 1000, 1000), fill: '#fbf3e4' },
    ...range(10).map((i) => ({ d: rect(i * 100, 0, 50, 1000), fill: '#e8a537', alpha: 0.5 })),
    ...range(10).map((i) => ({ d: rect(0, i * 100, 1000, 50), fill: '#eca88c', alpha: 0.45 })),
    { d: shift(crust, 34, 18), fill: '#8a5a2b' },
    { d: crust, fill: '#b97a35' },
    {
      d: 'M150 870 L150 275 C80 255 80 150 180 120 C360 65 640 65 820 120 ' +
        'C920 150 920 255 850 275 L850 870 Q850 892 828 892 L172 892 Q150 892 150 870 Z',
      fill: '#fbf3e1',
    },
  ];

  // ---- 復古視窗：灰色視窗、藍色標題列、白色畫布、下面一條狀態列
  const button = (x) => [
    { d: rect(x, 28, 52, 44), fill: '#c0c0c0', stroke: '#0a0a0a', w: 3 },
    { d: rect(x + 3, 31, 46, 3), fill: '#ffffff' },
    { d: rect(x + 3, 31, 3, 38), fill: '#ffffff' },
  ];
  const retro = [
    { d: rect(0, 0, 1000, 1000), fill: '#c0c0c0' },
    { d: rect(0, 0, 1000, 6), fill: '#ffffff' },
    { d: rect(0, 0, 6, 1000), fill: '#ffffff' },
    { d: rect(6, 988, 988, 6), fill: '#808080' },
    { d: rect(988, 6, 6, 982), fill: '#808080' },
    { d: rect(0, 994, 1000, 6), fill: '#0a0a0a' },
    { d: rect(994, 0, 6, 1000), fill: '#0a0a0a' },
    // 標題列：深藍到淺藍
    ...range(10).map((i) => ({
      d: rect(16 + r(i * 96.8), 16, 98, 68),
      fill: mix('#000080', '#1084d0', i / 9),
    })),
    { text: 'our note', x: 34, y: 31, size: 38, fill: '#ffffff', bold: true },
    ...button(796),
    { d: rect(810, 57, 22, 6), fill: '#0a0a0a' },
    ...button(852),
    { d: rect(866, 38, 24, 22), stroke: '#0a0a0a', w: 5 },
    ...button(920),
    { d: 'M935 39 L957 61 M957 39 L935 61', stroke: '#0a0a0a', w: 6 },
    ...['File', 'Edit', 'View', 'Help'].map((text, i) => (
      { text, x: 34 + i * 100, y: 102, size: 30, fill: '#0a0a0a' }
    )),
    // 凹下去的白色畫布
    { d: rect(30, 148, 940, 752), fill: '#ffffff' },
    { d: rect(30, 148, 940, 5), fill: '#808080' },
    { d: rect(30, 148, 5, 752), fill: '#808080' },
    { d: rect(35, 153, 930, 4), fill: '#0a0a0a' },
    { d: rect(35, 153, 4, 747), fill: '#0a0a0a' },
    // 狀態列
    { d: rect(16, 920, 968, 3), fill: '#808080' },
    { d: rect(16, 920, 3, 60), fill: '#808080' },
    { d: rect(16, 977, 968, 3), fill: '#ffffff' },
    { d: rect(981, 920, 3, 60), fill: '#ffffff' },
  ];

  return {
    stage: { label: 'Stage', bg: '#fbf1e8', foot: '#2a1f1c', shapes: stage },
    bread: { label: 'Toast', bg: '#fbf3e4', foot: '#4b3222', shapes: bread },
    retro: { label: 'Retro window', bg: '#c0c0c0', foot: '#0a0a0a', shapes: retro },
  };
})();
// ---- FRAMES 結束

const CANVAS = 480; // 圖片的像素大小；太大會超過 widget 的記憶體上限
const family = config.widgetFamily || 'small';
const IMAGE_SIZE = { small: 118, medium: 118, large: 290, extraLarge: 290 }[family] ?? 118;

// ------------------------------------------------------------------ 密碼
function savedSecret() {
  return Keychain.contains(KEYCHAIN_KEY) ? Keychain.get(KEYCHAIN_KEY) : '';
}

async function askForSecret() {
  const a = new Alert();
  a.title = 'Paste the widget secret';
  a.message = 'Paste the widget secret from Supabase below.';
  a.addTextField('Widget secret', '');
  a.addAction('Save');
  a.addCancelAction('Cancel');
  if ((await a.present()) === -1) return '';
  // 去掉不小心一起複製到的空白、換行或引號
  const value = a.textFieldValue(0).replace(/[\s'"‘’“”]/g, '');
  if (value) Keychain.set(KEYCHAIN_KEY, value);
  return value;
}

// ------------------------------------------------------------------ 讀資料
async function load(secret) {
  const fm = FileManager.local();
  const cachePath = fm.joinPath(fm.cacheDirectory(), 'our-note-widget.json');
  try {
    const req = new Request(`${SUPABASE_URL}/rest/v1/rpc/widget_note`);
    req.method = 'POST';
    req.headers = { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' };
    req.body = JSON.stringify({ secret });
    req.timeoutInterval = 10;
    const rows = await req.loadJSON();
    if (!Array.isArray(rows)) {
      if (rows && rows.code === 'PGRST202') {
        return { note: null, message: 'Run widget-note.sql in Supabase first' };
      }
      throw new Error((rows && rows.message) || 'Unexpected response');
    }
    const note = rows[0] || null;
    fm.writeString(cachePath, JSON.stringify({ note }));
    return { note, message: 'No notes yet\nTap to draw one' };
  } catch (e) {
    // 沒網路時顯示上一次的便條
    if (fm.fileExists(cachePath)) {
      const { note } = JSON.parse(fm.readString(cachePath));
      if (note) return { note, stale: true };
    }
    return { note: null, message: 'Couldn’t load. Try again later.' };
  }
}

// ------------------------------------------------------------------ 畫便條
// 把外框的 path 文字（M L Q C Z）變成 Scriptable 的 Path
function toPath(d, k) {
  const tokens = d.match(/[MLQCZ]|-?[\d.]+/g);
  const path = new Path();
  let i = 0;
  const pt = () => new Point(Number(tokens[i++]) * k, Number(tokens[i++]) * k);
  while (i < tokens.length) {
    const cmd = tokens[i++];
    if (cmd === 'M') path.move(pt());
    else if (cmd === 'L') path.addLine(pt());
    else if (cmd === 'Q') { const c = pt(); path.addQuadCurve(pt(), c); }
    else if (cmd === 'C') { const c1 = pt(); const c2 = pt(); path.addCurve(pt(), c1, c2); }
    else if (cmd === 'Z') path.closeSubpath();
  }
  return path;
}

function drawFrame(ctx, frame, k) {
  for (const s of frame.shapes) {
    if (s.text) {
      ctx.setFont(s.bold ? Font.boldSystemFont(s.size * k) : Font.systemFont(s.size * k));
      ctx.setTextColor(new Color(s.fill));
      ctx.drawText(s.text, new Point(s.x * k, s.y * k));
      continue;
    }
    if (s.fill) {
      ctx.addPath(toPath(s.d, k));
      ctx.setFillColor(new Color(s.fill, s.alpha ?? 1));
      ctx.fillPath();
    }
    if (s.stroke) {
      ctx.addPath(toPath(s.d, k));
      ctx.setStrokeColor(new Color(s.stroke));
      ctx.setLineWidth(s.w * k);
      ctx.strokePath();
    }
  }
}

function drawNote(strokes, frame) {
  const ctx = new DrawContext();
  ctx.size = new Size(CANVAS, CANVAS);
  ctx.opaque = false;
  ctx.respectScreenScale = false;

  const k = CANVAS / 1000; // 筆畫座標是 0–1000
  if (frame) drawFrame(ctx, frame, k);
  for (const { c, w, p } of strokes) {
    if (!p || p.length < 2) continue;
    const at = (i) => new Point(p[i] * k, p[i + 1] * k);
    const mid = (i) => new Point(((p[i] + p[i + 2]) / 2) * k, ((p[i + 1] + p[i + 3]) / 2) * k);
    const width = w * k;
    const last = p.length - 2;

    if (last > 0) {
      const path = new Path();
      path.move(at(0));
      for (let i = 2; i < last; i += 2) path.addQuadCurve(mid(i), at(i));
      path.addLine(at(last));
      ctx.addPath(path);
      ctx.setStrokeColor(new Color(c));
      ctx.setLineWidth(width);
      ctx.strokePath();
    }

    // 筆畫兩端補圓點，看起來才圓；只點一下的也會是一個點
    ctx.setFillColor(new Color(c));
    for (const end of [at(0), at(last)]) {
      ctx.fillEllipse(new Rect(end.x - width / 2, end.y - width / 2, width, width));
    }
  }
  return ctx.getImage();
}

function timeLabel(iso) {
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const today = d.toDateString() === new Date().toDateString();
  return today ? time : `${d.getMonth() + 1}/${d.getDate()} ${time}`;
}

function build({ note, message, stale }) {
  const frame = note && FRAMES[note.paper];
  if (frame) return buildFramed(note, frame, stale);

  const w = new ListWidget();
  w.backgroundColor = new Color((note && PAPERS[note.paper]) || PAPERS.yellow);
  w.setPadding(8, 10, 8, 10);
  w.url = APP_URL;
  w.refreshAfterDate = new Date(Date.now() + REFRESH_MINUTES * 60 * 1000);

  w.addSpacer();
  if (note) {
    const img = w.addImage(drawNote(note.strokes));
    img.imageSize = new Size(IMAGE_SIZE, IMAGE_SIZE);
    img.centerAlignImage();
  }
  const text = w.addText(note ? `${stale ? '⚠︎ ' : ''}${timeLabel(note.created_at)}` : message);
  text.font = Font.systemFont(note ? 10 : 13);
  text.textColor = FOOT_COLOR;
  text.centerAlignText();
  w.addSpacer();
  return w;
}

// 主題紙：外框加筆畫整張當背景，時間放在最下面那條（舞台、狀態列…）
function buildFramed(note, frame, stale) {
  const w = new ListWidget();
  w.backgroundColor = new Color(frame.bg);
  w.backgroundImage = drawNote(note.strokes, frame);
  w.setPadding(0, 0, 4, 0);
  w.url = APP_URL;
  w.refreshAfterDate = new Date(Date.now() + REFRESH_MINUTES * 60 * 1000);

  w.addSpacer();
  const text = w.addText(`${stale ? '⚠︎ ' : ''}${timeLabel(note.created_at)}`);
  text.font = Font.systemFont(10);
  text.textColor = new Color(frame.foot);
  text.centerAlignText();
  return w;
}

// ------------------------------------------------------------------ 執行
let secret = savedSecret();
if (!secret && !config.runsInWidget) secret = await askForSecret();

const widget = build(
  secret ? await load(secret) : { note: null, message: 'Open Scriptable, run this script with ▶︎, and paste the secret' },
);

if (config.runsInWidget) {
  Script.setWidget(widget);
} else {
  await widget.presentSmall();
}
Script.complete();
// （程式結尾）
