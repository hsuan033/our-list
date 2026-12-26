// 手繪便條：畫板 + 便條牆。筆畫存成座標，用 SVG 畫出來。
import { FRAMES } from './frames.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const NOTE_COLS = 'id,paper,strokes,created_by,created_at';
const MAX_NOTES = 100;
const MAX_CHARS = 200000; // 資料庫上限是 300000（資料庫會多算空白）
const MIN_STEP = 4; // 太近的點不記，省空間
const PAPERS = {
  yellow: '黃色', pink: '粉紅色', blue: '藍色', green: '綠色',
  ...Object.fromEntries(Object.entries(FRAMES).map(([key, f]) => [key, f.label])),
};
const INKS = { '#2a2623': '黑筆', '#d13f2c': '紅筆', '#2563b8': '藍筆', '#2f7d4a': '綠筆' };
const WIDTHS = { 10: '細', 24: '粗' };

const $ = (sel) => document.querySelector(sel);

// ---------------------------------------------------------------- SVG
function pathData(p) {
  if (p.length <= 2) return `M${p[0]} ${p[1]}l0.1 0`; // 只點一下 = 一個點
  let d = `M${p[0]} ${p[1]}`;
  for (let i = 2; i < p.length - 2; i += 2) {
    d += `Q${p[i]} ${p[i + 1]} ${(p[i] + p[i + 2]) / 2} ${(p[i + 1] + p[i + 3]) / 2}`;
  }
  return `${d}L${p[p.length - 2]} ${p[p.length - 1]}`;
}

function strokePath(stroke) {
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', pathData(stroke.p));
  path.setAttribute('stroke', stroke.c);
  path.setAttribute('stroke-width', stroke.w);
  return path;
}

// 主題紙的外框（一般的色紙沒有外框）
function frameNodes(paper) {
  const frame = FRAMES[paper];
  if (!frame) return [];
  return frame.shapes.map((s) => {
    if (s.text) {
      const t = document.createElementNS(SVG_NS, 'text');
      t.setAttribute('x', s.x);
      t.setAttribute('y', s.y);
      t.setAttribute('font-size', s.size);
      t.setAttribute('font-family', 'Tahoma, Verdana, sans-serif');
      t.setAttribute('font-weight', s.bold ? '700' : '400');
      t.setAttribute('dominant-baseline', 'hanging');
      t.setAttribute('fill', s.fill);
      t.textContent = s.text;
      return t;
    }
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', s.d);
    path.setAttribute('fill', s.fill || 'none');
    if (s.alpha != null) path.setAttribute('fill-opacity', s.alpha);
    if (s.stroke) {
      path.setAttribute('stroke', s.stroke);
      path.setAttribute('stroke-width', s.w);
    }
    return path;
  });
}

function noteSvg(note, label) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 1000 1000');
  svg.setAttribute('class', 'ink');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', label);
  svg.append(...frameNodes(note.paper), ...note.strokes.map(strokePath));
  return svg;
}

// 選紙的小按鈕上放外框的縮圖
const thumbs = {};
function frameThumb(paper) {
  if (!thumbs[paper]) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('xmlns', SVG_NS);
    svg.setAttribute('viewBox', '0 0 1000 1000');
    svg.append(...frameNodes(paper));
    const markup = new XMLSerializer().serializeToString(svg);
    thumbs[paper] = `center / cover url("data:image/svg+xml,${encodeURIComponent(markup)}")`;
  }
  return thumbs[paper];
}

// ---------------------------------------------------------------- 主程式
export function createNotes({ sb, toast, onChange }) {
  let notes = [];
  let status = 'loading'; // loading | ready | missing（還沒跑 notes.sql）| error
  let userId = null; // null = 沒登入
  let channel = null;
  let timer;

  // ---- 資料
  async function refresh() {
    const forUser = userId;
    if (!forUser) return;
    const { data, error } = await sb
      .from('notes')
      .select(NOTE_COLS)
      .order('created_at', { ascending: false })
      .limit(MAX_NOTES);
    if (userId !== forUser) return; // 等待時登出了
    if (error) {
      const missing = error.code === 'PGRST205' || error.code === '42P01';
      if (missing) status = 'missing';
      else if (status !== 'ready') status = 'error';
      else toast(`便條讀取失敗：${error.message}`);
    } else {
      status = 'ready';
      notes = data;
      subscribe();
    }
    onChange();
  }

  function scheduleRefresh() {
    clearTimeout(timer);
    timer = setTimeout(refresh, 150);
  }

  // 跟清單分開的頻道：資料表還沒建好時，不會影響清單的即時同步
  function subscribe() {
    if (channel) return;
    channel = sb
      .channel('our-list-notes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notes' }, scheduleRefresh)
      .subscribe((s) => {
        if (s === 'SUBSCRIBED') scheduleRefresh();
      });
  }

  function start(id) {
    userId = id;
    refresh();
  }

  function stop() {
    userId = null;
    clearTimeout(timer);
    if (channel) sb.removeChannel(channel);
    channel = null;
    notes = [];
    status = 'loading';
    draft = newDraft();
    if (pad.open) pad.close();
  }

  async function remove(note) {
    notes = notes.filter((n) => n.id !== note.id);
    onChange();
    const { error } = await sb.from('notes').delete().eq('id', note.id);
    if (error) {
      toast(`刪除失敗：${error.message}`);
      scheduleRefresh();
      return;
    }
    toast('已撕掉便條', '復原', async () => {
      const { error: e } = await sb.from('notes').insert(note);
      if (e) toast(`復原失敗：${e.message}`);
      scheduleRefresh();
    });
  }

  // ---- 便條牆
  function render() {
    const message = {
      loading: '讀取中…',
      missing: '便條還沒設定好：請先到 Supabase 執行 notes.sql',
      error: '便條讀取失敗，請稍後再試',
      ready: notes.length ? '' : '還沒有便條，畫一張給對方吧 ✏️',
    }[status];
    $('#notes-message').textContent = message;
    $('#notes-message').hidden = !message;
    $('#new-note').hidden = status !== 'ready';
    $('#new-note').textContent = draft.strokes.length ? '✏️ 繼續畫' : '✏️ 畫一張';
    $('#notes-wall').replaceChildren(...notes.map(noteCard));
  }

  function noteCard(note) {
    const li = document.createElement('li');
    li.className = 'note';
    li.dataset.paper = note.paper;
    if (FRAMES[note.paper]) li.dataset.frame = '';
    li.style.setProperty('--tilt', `${(parseInt(note.id.slice(0, 2), 16) % 5) - 2}deg`);

    const who = note.created_by === userId ? '我' : '對方';
    const when = new Date(note.created_at).toLocaleString('zh-TW', {
      month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false,
    });

    const foot = document.createElement('div');
    foot.className = 'note-foot';
    const text = document.createElement('span');
    text.textContent = `${who}・${when}`;
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'note-del';
    del.textContent = '✕';
    del.setAttribute('aria-label', `撕掉${who} ${when} 的便條`);
    del.addEventListener('click', () => remove(note));
    foot.append(text, del);

    li.append(noteSvg(note, `${who}畫的便條`), foot);
    return li;
  }

  // ---- 畫板
  const pad = $('#pad');
  const surface = $('#pad-surface');
  const newDraft = () => ({ id: crypto.randomUUID(), paper: 'yellow', strokes: [] });
  let draft = newDraft();
  let ink = Object.keys(INKS)[0];
  let width = Number(Object.keys(WIDTHS)[0]);
  let live = null; // 正在畫的那一筆 { pointerId, stroke, path }
  let saving = false;

  function choices(container, options, selected, className, pick) {
    container.replaceChildren(
      ...Object.entries(options).map(([value, label]) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = className;
        btn.dataset.value = value;
        btn.setAttribute('aria-label', label);
        btn.setAttribute('aria-pressed', String(value === String(selected)));
        if (className === 'swatch ink-swatch') btn.style.setProperty('--swatch', value);
        if (FRAMES[value]) btn.style.setProperty('--swatch', frameThumb(value));
        btn.addEventListener('click', () => {
          pick(value);
          renderTools();
        });
        return btn;
      }),
    );
  }

  function renderTools() {
    surface.dataset.paper = draft.paper;
    choices($('#pad-inks'), INKS, ink, 'swatch ink-swatch', (v) => (ink = v));
    choices($('#pad-widths'), WIDTHS, width, 'swatch width-swatch', (v) => (width = Number(v)));
    choices($('#pad-papers'), PAPERS, draft.paper, 'swatch paper-swatch', (v) => {
      draft.paper = v;
      redraw();
    });
    updateButtons();
  }

  function updateButtons() {
    const empty = draft.strokes.length === 0;
    $('#pad-undo').disabled = empty || saving;
    $('#pad-clear').disabled = empty || saving;
    $('#pad-save').disabled = empty || saving;
    $('#pad-save').textContent = saving ? '貼上中…' : '貼上';
  }

  function redraw() {
    surface.replaceChildren(...frameNodes(draft.paper), ...draft.strokes.map(strokePath));
    updateButtons();
  }

  function addPoint(e) {
    const r = surface.getBoundingClientRect();
    const at = (v, start, size) => Math.round(Math.min(1, Math.max(0, (v - start) / size)) * 1000);
    const x = at(e.clientX, r.left, r.width);
    const y = at(e.clientY, r.top, r.height);
    const p = live.stroke.p;
    if (p.length && Math.hypot(x - p[p.length - 2], y - p[p.length - 1]) < MIN_STEP) return;
    p.push(x, y);
  }

  surface.addEventListener('pointerdown', (e) => {
    if (live || saving || e.button !== 0) return; // 只認第一根手指
    e.preventDefault();
    surface.setPointerCapture(e.pointerId);
    live = { pointerId: e.pointerId, stroke: { c: ink, w: width, p: [] } };
    addPoint(e);
    live.path = strokePath(live.stroke);
    surface.append(live.path);
  });

  surface.addEventListener('pointermove', (e) => {
    if (e.pointerId !== live?.pointerId) return;
    const events = e.getCoalescedEvents?.() ?? [];
    (events.length ? events : [e]).forEach(addPoint);
    live.path.setAttribute('d', pathData(live.stroke.p));
  });

  function endStroke(e) {
    if (e.pointerId !== live?.pointerId) return;
    draft.strokes.push(live.stroke);
    live = null;
    updateButtons();
  }
  surface.addEventListener('pointerup', endStroke);
  surface.addEventListener('pointercancel', endStroke);

  $('#new-note').addEventListener('click', () => {
    $('#pad-error').textContent = '';
    renderTools();
    redraw();
    pad.showModal();
  });

  // 關掉時保留還沒貼上的畫，下次可以繼續
  $('#pad-close').addEventListener('click', () => pad.close());
  pad.addEventListener('close', () => {
    live = null;
    onChange();
  });

  $('#pad-undo').addEventListener('click', () => {
    draft.strokes.pop();
    redraw();
  });

  $('#pad-clear').addEventListener('click', () => {
    draft.strokes = [];
    redraw();
  });

  $('#pad-save').addEventListener('click', async () => {
    const sent = draft;
    const fail = (msg) => ($('#pad-error').textContent = msg);
    fail('');
    if (JSON.stringify(sent.strokes).length > MAX_CHARS) {
      fail('這張畫太多筆了，請復原幾筆再貼上');
      return;
    }
    saving = true;
    updateButtons();
    const { error } = await sb
      .from('notes')
      .insert({ id: sent.id, paper: sent.paper, strokes: sent.strokes });
    saving = false;
    if (draft !== sent) return; // 等待時登出了
    // 23505 = 上次其實已經存進去了，只是沒收到回應
    if (error && error.code !== '23505') {
      fail(`貼上失敗：${error.message}`);
      updateButtons();
      return;
    }
    draft = newDraft();
    pad.close();
    refresh();
  });

  return { start, stop, render, scheduleRefresh };
}
