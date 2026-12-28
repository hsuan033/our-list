import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import { createNotes } from './notes.js';
import { createDemoClient } from './demo.js';

// 網址加 ?demo：不用登入，用假資料展示（見 demo.js）
const DEMO = new URLSearchParams(location.search).has('demo');

const sb = DEMO
  ? createDemoClient()
  : createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true },
    });

const ITEM_COLS = 'id,list_id,title,done,done_at,created_at';
const DONE_TTL_MS = 24 * 60 * 60 * 1000; // 打勾後 24 小時隱藏（資料庫每小時也會清一次）

const NOTES_TAB = 'notes'; // 便條分頁（不是資料庫裡的清單）

// 每個分頁的顏色（style.css 的 data-tint）：便條是米白紙，清單照順序輪流用粉、綠、黃、紫、薄荷
const LIST_TINTS = ['pink', 'green', 'yellow', 'lavender', 'mint'];
function tintOf(id) {
  if (id === NOTES_TAB) return 'paper';
  const i = state.lists.findIndex((l) => l.id === id);
  return i < 0 ? 'paper' : LIST_TINTS[i % LIST_TINTS.length];
}

const $ = (sel) => document.querySelector(sel);
const state = {
  lists: [],
  items: [],
  current: localStorage.getItem('currentList'),
  channel: null,
  started: false,
};

const notes = createNotes({ sb, toast, onChange: render });

// ---------------------------------------------------------------- 登入 / 登出
function showView(view) {
  $('#login-view').hidden = view !== 'login';
  $('#app-view').hidden = view !== 'app';
  if (view !== 'app') delete document.documentElement.dataset.tint; // 登入頁整頁是天空藍
}

sb.auth.onAuthStateChange((_event, session) => {
  // 官方建議不要在這個 callback 裡直接 await Supabase 呼叫
  setTimeout(() => (session ? start(session) : stop()), 0);
});

$('#login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = e.submitter || $('#login-form button');
  btn.disabled = true;
  $('#login-error').textContent = '';
  const { error } = await sb.auth.signInWithPassword({
    email: $('#email').value.trim(),
    password: $('#password').value,
  });
  btn.disabled = false;
  if (error) {
    $('#login-error').textContent =
      error.message === 'Invalid login credentials' ? 'Wrong email or password' : `Couldn't log in: ${error.message}`;
  } else {
    $('#password').value = '';
  }
});


$('#logout').addEventListener('click', async () => {
  if (DEMO) {
    toast('Demo mode: there is no account to log out of');
    return;
  }
  const { error } = await sb.auth.signOut(); // 成功後 onAuthStateChange 會回到登入頁
  if (error) toast(`Couldn't log out: ${error.message}`);
});

async function start(session) {
  if (state.started) return;
  state.started = true;
  showView('app');
  notes.start(session.user.id);
  await refresh();
  subscribe();
  if (DEMO) toast('Demo mode: sample data, nothing is saved');
}

function stop() {
  state.started = false;
  notes.stop();
  if (state.channel) sb.removeChannel(state.channel);
  state.channel = null;
  state.lists = [];
  state.items = [];
  showView('login');
}

// ---------------------------------------------------------------- 讀取 + 即時同步
async function refresh() {
  const [lists, items] = await Promise.all([
    sb.from('lists').select('id,slug,name,sort_order').order('sort_order'),
    sb.from('items').select(ITEM_COLS).order('created_at'),
  ]);
  const error = lists.error || items.error;
  if (error) {
    toast(`Couldn't load: ${error.message}`);
    return;
  }
  state.lists = lists.data;
  state.items = items.data;
  // 便條是第一個分頁，所以沒選過或清單不見時就打開便條
  if (state.current !== NOTES_TAB && !state.lists.some((l) => l.id === state.current)) selectList(NOTES_TAB);
  render();
}

let refreshTimer;
function scheduleRefresh() {
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(refresh, 150);
}

function subscribe() {
  state.channel = sb
    .channel('our-list')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'items' }, scheduleRefresh)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'lists' }, scheduleRefresh)
    .subscribe((status) => {
      // 重新連上時補抓一次，避免斷線期間漏掉變動
      if (status === 'SUBSCRIBED') scheduleRefresh();
    });
}

// App 從背景回到前景時（手機很常發生）重新整理
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !state.started) return;
  scheduleRefresh();
  notes.scheduleRefresh();
});

// ---------------------------------------------------------------- 操作
function selectList(id) {
  state.current = id ?? null;
  if (id) localStorage.setItem('currentList', id);
}

async function addItem(title) {
  const item = {
    id: crypto.randomUUID(),
    list_id: state.current,
    title,
    done: false,
    done_at: null,
    created_at: new Date().toISOString(),
  };
  state.items.push(item);
  render();
  const { error } = await sb.from('items').insert({ id: item.id, list_id: item.list_id, title });
  if (error) {
    state.items = state.items.filter((i) => i !== item);
    render();
    toast(`Couldn't add: ${error.message}`);
  }
}

async function toggleItem(item) {
  const done = !item.done;
  item.done = done;
  item.done_at = done ? new Date().toISOString() : null;
  render();
  const { error } = await sb.from('items').update({ done }).eq('id', item.id);
  if (error) {
    toast(`Couldn't update: ${error.message}`);
    scheduleRefresh();
  }
}

async function deleteItem(item) {
  state.items = state.items.filter((i) => i.id !== item.id);
  render();
  const { error } = await sb.from('items').delete().eq('id', item.id);
  if (error) {
    toast(`Couldn't delete: ${error.message}`);
    scheduleRefresh();
    return;
  }
  toast(`Deleted “${item.title}”`, 'Undo', async () => {
    const { id, list_id, title, done, created_at } = item;
    const { error: e } = await sb.from('items').insert({ id, list_id, title, done, created_at });
    if (e) toast(`Couldn't undo: ${e.message}`);
    scheduleRefresh();
  });
}

$('#add-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const input = $('#add-input');
  const title = input.value.trim();
  if (!title || !state.current) return;
  input.value = '';
  $('#add-button').disabled = true;
  addItem(title);
  input.focus();
});

// 中文輸入法選字時按 Enter 不要送出
$('#add-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.isComposing || e.keyCode === 229)) e.preventDefault();
});

// 還沒輸入文字前「+」不能按
$('#add-input').addEventListener('input', (e) => {
  $('#add-button').disabled = !e.target.value.trim();
});

// ---------------------------------------------------------------- 畫面
function itemsOf(listId) {
  return state.items.filter((i) => i.list_id === listId);
}

function openItems(listId = state.current) {
  return itemsOf(listId).filter((i) => !i.done);
}

function doneItems(listId = state.current) {
  const cutoff = Date.now() - DONE_TTL_MS;
  return itemsOf(listId)
    .filter((i) => i.done && (!i.done_at || Date.parse(i.done_at) > cutoff))
    .sort((a, b) => (a.done_at || '').localeCompare(b.done_at || '')); // 剛打勾的排在最後
}

function render() {
  renderTabs();
  document.documentElement.dataset.tint = tintOf(state.current);

  const showNotes = state.current === NOTES_TAB;
  $('#lists-view').hidden = showNotes;
  $('#notes-view').hidden = !showNotes;
  if (showNotes) {
    notes.render();
    return;
  }

  const open = openItems();
  const done = doneItems();

  // 打勾的項目留在同一個清單，只是排到最後、顏色淡掉
  fillList($('#todo-items'), [...open, ...done]);

  $('#empty').hidden = open.length > 0 || done.length > 0;
}

function renderTabs() {
  const nav = $('#tabs');
  nav.replaceChildren(
    ...[{ id: NOTES_TAB, name: 'Sticky notes' }, ...state.lists].map((list, i, all) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.role = 'tab';
      btn.className = 'tab';
      btn.dataset.tint = tintOf(list.id);
      btn.style.zIndex = String(all.length - i); // 像資料夾標籤：左邊的壓在右邊上面
      btn.setAttribute('aria-selected', String(list.id === state.current));
      btn.textContent = list.name;
      btn.addEventListener('click', () => {
        selectList(list.id);
        render();
      });
      return btn;
    }),
  );
}

const X_ICON =
  '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" ' +
  'stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

function fillList(ul, items) {
  ul.replaceChildren(
    ...items.map((item) => {
      const li = document.createElement('li');
      li.className = item.done ? 'item is-done' : 'item';

      const label = document.createElement('label');
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = item.done;
      box.addEventListener('change', () => toggleItem(item));
      const text = document.createElement('span');
      text.className = 'title';
      text.textContent = item.title;
      label.append(box, text);

      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'del';
      del.setAttribute('aria-label', `Delete “${item.title}”`);
      del.innerHTML = X_ICON;
      del.addEventListener('click', () => deleteItem(item));

      li.append(label, del);
      return li;
    }),
  );
}

// ---------------------------------------------------------------- 提示訊息
let toastTimer;
function toast(message, actionLabel, action) {
  const el = $('#toast');
  const btn = $('#toast-action');
  $('#toast-text').textContent = message;
  btn.hidden = !actionLabel;
  btn.textContent = actionLabel || '';
  btn.onclick = action
    ? () => {
        el.hidden = true;
        action();
      }
    : null;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.hidden = true), actionLabel ? 5000 : 3500);
}
