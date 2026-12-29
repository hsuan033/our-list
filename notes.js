// 手繪便條：畫板 + 便條牆。筆畫存成座標，用 SVG 畫出來。
import { FRAMES } from './frames.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
const NOTE_COLS = 'id,paper,strokes,created_by,created_at';
const MAX_NOTES = 100;
const MAX_CHARS = 200000; // 資料庫上限是 300000（資料庫會多算空白）
const MIN_STEP = 4; // 太近的點不記，省空間
const PAPERS = {
  yellow: 'Yellow', pink: 'Pink', blue: 'Blue', green: 'Green',
  ...Object.fromEntries(Object.entries(FRAMES).filter(([, f]) => !f.retired).map(([key, f]) => [key, f.label])),
};
const INKS = { '#2a2623': 'Black pen', '#d13f2c': 'Red pen', '#2563b8': 'Blue pen', '#2f7d4a': 'Green pen' };
const WIDTHS = { 10: 'Thin', 24: 'Thick' };
// 能畫的地方是便條中間的長方形，四周留一圈不能畫的邊（牆上便條的 CSS px）：
// 上面到 ✕ 下方再 16px、下面到頭像和日期上方再 12px、左右各 12px
const DEL_SPACE = 16;
const FOOT_SPACE = 12;
const SIDE_SPACE = 12;
// 主題紙能畫的地方（座標 0–1000）：inside = 只能畫在這個長方形裡，avoid = 這些圖案上不能畫
// frames.js 跟 widget 共用一份，所以這些只放在這裡
const DRAW_AREAS = {
  retro: { inside: [39, 157, 970, 900] }, // 白色畫布裡面
  stage: { avoid: (shapes) => shapes.slice(1) }, // 窗簾、上面的布簾、花、黃色地板都不能畫
};

const $ = (sel) => document.querySelector(sel);

// ---------------------------------------------------------------- SVG
function pathData(p) {
  if (!p.length) return '';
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
      else toast(`Couldn't load notes: ${error.message}`);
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
      toast(`Couldn't delete: ${error.message}`);
      scheduleRefresh();
      return;
    }
    toast('Note torn off', 'Undo', async () => {
      const { error: e } = await sb.from('notes').insert(note);
      if (e) toast(`Couldn't undo: ${e.message}`);
      scheduleRefresh();
    });
  }

  // ---- 便條牆
  function render() {
    // 跟清單的空狀態一樣：一行標題、下面一行說明
    const [title, text] = {
      loading: ['Loading…', ''],
      missing: ['Notes aren’t set up yet', 'Run notes.sql in Supabase first.'],
      error: ['Couldn’t load notes', 'Try again later.'],
      ready: notes.length ? ['', ''] : ['No notes yet', 'Draw one for your partner.'],
    }[status];
    $('#notes-title').textContent = title;
    $('#notes-text').textContent = text;
    $('#notes-text').hidden = !text;
    $('#notes-message').hidden = !title;
    $('#new-note').hidden = status !== 'ready';
    $('#new-note').textContent = draft.strokes.length ? 'Keep drawing' : 'Draw a note';
    $('#notes-wall').replaceChildren(...notes.map(noteCard));
  }

  function noteCard(note) {
    const li = document.createElement('li');
    li.className = 'note';
    li.dataset.paper = note.paper;
    if (FRAMES[note.paper]) li.dataset.frame = '';
    li.style.setProperty('--tilt', `${(parseInt(note.id.slice(0, 2), 16) % 5) - 2}deg`);
    if (FRAMES[note.paper]) li.style.setProperty('--foot', FRAMES[note.paper].foot);

    const mine = note.created_by === userId;
    const who = mine ? 'Me' : 'Partner';
    // 英式寫法：日在前、月份用縮寫，例如 27 Dec, 02:20
    const when = new Date(note.created_at).toLocaleString('en-GB', {
      day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false,
    });

    const foot = document.createElement('div');
    foot.className = 'note-foot';
    // 誰寫的用頭像表示：我的是粉紅色，partner 的是藍綠色
    const avatar = document.createElement('img');
    avatar.className = 'note-avatar';
    avatar.src = mine ? 'icons/me.svg' : 'icons/partner.svg';
    avatar.alt = who;
    const text = document.createElement('span');
    text.textContent = when;
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'note-del';
    del.textContent = '✕';
    del.setAttribute('aria-label', `Tear off ${mine ? 'my' : 'partner’s'} note from ${when}`);
    del.addEventListener('click', () => remove(note));
    foot.append(avatar, text);

    li.append(noteSvg(note, mine ? 'Note I drew' : 'Note my partner drew'), foot, del);
    return li;
  }

  // ---- 畫板
  const pad = $('#pad');
  const surface = $('#pad-surface');
  // groups：每一次下筆分成了幾筆（碰到不能畫的地方會斷開），復原時一次拿掉一整次
  const newDraft = () => ({ id: crypto.randomUUID(), paper: 'yellow', strokes: [], groups: [] });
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
        if (className === 'swatch width-swatch') btn.style.setProperty('--swatch', ink); // 粗細用現在的筆色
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
    const note = $('#pad-note');
    note.dataset.paper = draft.paper;
    if (FRAMES[draft.paper]) note.dataset.frame = '';
    else delete note.dataset.frame; // 主題紙不貼膠帶，跟牆上一樣
    if (FRAMES[draft.paper]) note.style.setProperty('--foot', FRAMES[draft.paper].foot);
    else note.style.removeProperty('--foot');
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
    $('#pad-save').disabled = empty || saving;
    $('#pad-save').textContent = saving ? 'Posting…' : 'Post';
  }

  function redraw() {
    surface.replaceChildren(...frameNodes(draft.paper), ...draft.strokes.map(strokePath));
    updateButtons();
  }

  // 畫的地方跟牆上一樣：SVG 是長方形，畫只放在中間的正方形裡
  function surfaceBox() {
    const r = surface.getBoundingClientRect();
    const side = Math.min(r.width, r.height);
    return { side, left: r.left + (r.width - side) / 2, top: r.top + (r.height - side) / 2 };
  }

  // 不夾在 0–1000 裡：手指跑出紙外就算碰到邊，畫不出去
  function toPad(e, box) {
    const at = (v, start) => Math.round(((v - start) / box.side) * 1000);
    return [at(e.clientX, box.left), at(e.clientY, box.top)];
  }

  // 能畫的長方形，換算成畫布上的座標（0–1000）
  function drawRect(box) {
    const note = $('#pad-note');
    const px = box.side / note.offsetWidth; // 牆上 1px 在畫板上是幾 px
    const k = 1000 / box.side;
    // ✕ 本身的大小：字的寬度，以字的中心為中心的正方形
    const range = document.createRange();
    range.selectNodeContents($('#pad-del'));
    const g = range.getBoundingClientRect();
    const delBottom = (g.top + g.bottom) / 2 + g.width / 2;
    // 畫板裡的日期縮小了，但牆上是原本的大小：先拿掉縮小再量
    note.classList.add('measuring');
    const footTop = Math.min($('#pad-avatar').getBoundingClientRect().top, $('#pad-date').getBoundingClientRect().top);
    note.classList.remove('measuring');
    return [
      SIDE_SPACE * px * k,
      (delBottom + DEL_SPACE * px - box.top) * k,
      1000 - SIDE_SPACE * px * k,
      (footTop - FOOT_SPACE * px - box.top) * k,
    ];
  }

  // 主題紙上不能畫的圖案：放進一個看不見的 SVG，才能問「這一點在不在圖案上」
  let probe = null;
  function avoidPaths(paper, half) {
    const area = DRAW_AREAS[paper];
    if (!area?.avoid) return [];
    if (!probe) {
      probe = document.createElementNS(SVG_NS, 'svg');
      probe.setAttribute('aria-hidden', 'true');
      probe.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
      document.body.append(probe);
    }
    const paths = area.avoid(FRAMES[paper].shapes).filter((sh) => sh.d).map((sh) => {
      const path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute('d', sh.d);
      path.setAttribute('stroke-width', String(half * 2 + (sh.w || 0)));
      path.setAttribute('stroke-linejoin', 'round');
      path.setAttribute('stroke-linecap', 'round');
      return path;
    });
    probe.replaceChildren(...paths);
    return paths;
  }

  function blocked([x, y]) {
    const { half, inside, avoid } = live.area;
    if (x < inside[0] + half || x > inside[2] - half || y < inside[1] + half || y > inside[3] - half) return true;
    if (!avoid.length) return false;
    const pt = new DOMPoint(x, y);
    return avoid.some((path) => path.isPointInFill(pt) || path.isPointInStroke(pt));
  }

  // out 在外面、inside 在裡面：找兩點之間、還在外面的最後一點（就是碰到邊的地方）
  function edge(out, inside) {
    let a = out;
    let b = inside;
    for (let i = 0; i < 10; i++) {
      const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (blocked(m)) b = m;
      else a = m;
    }
    return a.map(Math.round);
  }

  function push([x, y], force) {
    const p = live.stroke.p;
    if (!force && p.length && Math.hypot(x - p[p.length - 2], y - p[p.length - 1]) < MIN_STEP) return;
    p.push(x, y);
    live.path.setAttribute('d', pathData(p));
  }

  // 從不能畫的地方出來：前面那段收起來，接著畫新的一筆
  function split() {
    if (!live.stroke.p.length) return;
    draft.strokes.push(live.stroke);
    live.count += 1;
    live.stroke = { c: live.stroke.c, w: live.stroke.w, p: [] };
    live.path = strokePath(live.stroke);
    surface.append(live.path);
  }

  function addPoint(e) {
    const cur = toPad(e, live.box);
    const prev = live.raw;
    live.raw = cur;
    const inNow = blocked(cur);
    if (!prev) {
      if (!inNow) push(cur, true);
      return;
    }
    if (blocked(prev)) {
      if (inNow) return;
      split();
      push(edge(cur, prev), true); // 從邊上接著畫
      push(cur);
      return;
    }
    if (inNow) {
      push(edge(prev, cur), true); // 畫到邊上就停
      return;
    }
    // 兩點都在外面，但手很快劃過一個角：中間有碰到也要斷開
    const steps = Math.ceil(Math.hypot(cur[0] - prev[0], cur[1] - prev[1]) / 4);
    const hits = [];
    for (let i = 1; i < steps; i++) {
      const pt = [prev[0] + ((cur[0] - prev[0]) * i) / steps, prev[1] + ((cur[1] - prev[1]) * i) / steps];
      if (blocked(pt)) hits.push(pt);
    }
    if (hits.length) {
      push(edge(prev, hits[0]), true);
      split();
      push(edge(cur, hits[hits.length - 1]), true);
    }
    push(cur);
  }

  surface.addEventListener('pointerdown', (e) => {
    if (live || saving || e.button !== 0) return; // 只認第一根手指
    e.preventDefault();
    surface.setPointerCapture(e.pointerId);
    const box = surfaceBox();
    const stroke = { c: ink, w: width, p: [] };
    live = { pointerId: e.pointerId, stroke, path: strokePath(stroke), box, raw: null, count: 0 };
    const half = width / 2;
    // 便條的安全邊距，主題紙再跟它自己能畫的地方取交集
    // 主題紙的圖案（白色畫布的邊、窗簾、花）也一樣離 12px
    const space = (SIDE_SPACE * 1000) / $('#pad-note').offsetWidth;
    const rect = drawRect(box);
    const frame = DRAW_AREAS[draft.paper]?.inside;
    const inside = frame
      ? [Math.max(rect[0], frame[0] + space), Math.max(rect[1], frame[1] + space), Math.min(rect[2], frame[2] - space), Math.min(rect[3], frame[3] - space)]
      : rect;
    live.area = { half, inside, avoid: avoidPaths(draft.paper, half + space) };
    surface.append(live.path);
    addPoint(e);
  });

  surface.addEventListener('pointermove', (e) => {
    if (e.pointerId !== live?.pointerId) return;
    const events = e.getCoalescedEvents?.() ?? [];
    (events.length ? events : [e]).forEach(addPoint);
  });

  function endStroke(e) {
    if (e.pointerId !== live?.pointerId) return;
    if (live.stroke.p.length) {
      draft.strokes.push(live.stroke);
      live.count += 1;
    } else {
      live.path.remove();
    }
    if (live.count) draft.groups.push(live.count);
    live = null;
    updateButtons();
  }
  surface.addEventListener('pointerup', endStroke);
  surface.addEventListener('pointercancel', endStroke);

  // 畫板裡的便條排成跟牆上一樣寬，再整張放大到畫板的大小：
  // 膠帶、✕、底部的頭像和日期都在一樣的位置，畫多大貼上去就多大
  function wallNoteWidth() {
    const wall = $('#notes-wall');
    const cs = getComputedStyle(wall);
    const inner = wall.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const w = (inner - parseFloat(cs.columnGap || 0)) / 2;
    return w > 0 ? w : 160;
  }
  function fitNote() {
    const w = wallNoteWidth();
    const stage = $('#pad-stage').clientWidth;
    const note = $('#pad-note');
    note.style.setProperty('--note-w', `${w}px`);
    note.style.setProperty('--note-scale', String(stage / w));
  }
  window.addEventListener('resize', () => pad.open && fitNote());

  $('#new-note').addEventListener('click', () => {
    $('#pad-error').textContent = '';
    $('#pad-date').textContent = new Date().toLocaleString('en-GB', {
      day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false,
    });
    const w = wallNoteWidth(); // 牆還看得到的時候先量
    renderTools();
    redraw();
    pad.showModal();
    $('#pad-note').style.setProperty('--note-w', `${w}px`);
    fitNote();
  });

  // 關掉時保留還沒貼上的畫，下次可以繼續
  $('#pad-close').addEventListener('click', () => pad.close());
  // 點畫板外面的暗色地方也關掉：按下和放開都要在外面，畫到外面放開不算
  const outside = (e) => {
    if (e.target !== pad) return false;
    const r = pad.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  let downOutside = false;
  pad.addEventListener('pointerdown', (e) => (downOutside = outside(e)));
  pad.addEventListener('click', (e) => {
    if (downOutside && outside(e)) pad.close();
    downOutside = false;
  });
  pad.addEventListener('close', () => {
    live = null;
    onChange();
  });

  $('#pad-undo').addEventListener('click', () => {
    draft.strokes.splice(-(draft.groups.pop() ?? 1));
    redraw();
  });

  $('#pad-save').addEventListener('click', async () => {
    const sent = draft;
    const fail = (msg) => ($('#pad-error').textContent = msg);
    fail('');
    if (JSON.stringify(sent.strokes).length > MAX_CHARS) {
      fail('This drawing has too many strokes. Undo a few, then post.');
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
      fail(`Couldn't post: ${error.message}`);
      updateButtons();
      return;
    }
    draft = newDraft();
    pad.close();
    refresh();
  });

  return { start, stop, render, scheduleRefresh };
}
