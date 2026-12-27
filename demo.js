// 展示模式：網址加 ?demo 就不用登入，用假資料跑真的 App（切分頁、打勾、新增、刪除、畫便條都能用）。
// 資料只存在記憶體裡，重新整理就回到初始狀態，不會碰到 Supabase。
// 這裡只模擬 app.js 和 notes.js 用到的那幾個 Supabase 方法。

const ME = 'demo-me';
const PARTNER = 'demo-partner';

const ago = (minutes) => new Date(Date.now() - minutes * 60 * 1000).toISOString();

function wave(y, amp) {
  const p = [];
  for (let x = 180; x <= 820; x += 40) p.push(x, Math.round(y + Math.sin((x - 180) / 70) * amp));
  return p;
}

function heart() {
  const p = [];
  for (let t = 0; t <= Math.PI * 2 + 0.01; t += 0.15) {
    const x = 16 * Math.sin(t) ** 3;
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    p.push(Math.round(500 + x * 18), Math.round(460 - y * 18));
  }
  return p;
}

function seed() {
  const lists = [
    { id: 'shopping', slug: 'shopping', name: 'Shopping', sort_order: 1 },
    { id: 'todo', slug: 'todo', name: 'To do', sort_order: 2 },
    { id: 'date-ideas', slug: 'date-ideas', name: 'Date ideas', sort_order: 3 },
  ];
  let n = 0;
  const item = (list_id, title, done = false) => ({
    id: `demo-${++n}`,
    list_id,
    title,
    done,
    done_at: done ? ago(30) : null,
    created_at: ago(1000 - n),
  });
  const items = [
    item('todo', 'Pay the power bill'),
    item('todo', 'Book Saturday dinner'),
    item('todo', 'Water the plants'),
    item('todo', 'Take out trash', true),
    item('shopping', 'Milk'),
    item('shopping', 'Eggs'),
    item('shopping', 'Detergent'),
    item('shopping', 'Bananas'),
    item('shopping', 'Coffee beans'),
    item('shopping', 'Bread', true),
    item('date-ideas', 'Picnic in the park'),
    item('date-ideas', 'Try the new ramen place'),
    item('date-ideas', 'Pottery class', true),
  ];
  const notes = [
    {
      id: 'a1demo-note-heart',
      paper: 'pink',
      strokes: [{ c: '#d13f2c', w: 24, p: heart() }],
      created_by: PARTNER,
      created_at: ago(90),
    },
    {
      id: 'c3demo-note-wave',
      paper: 'yellow',
      strokes: [
        { c: '#2a2623', w: 10, p: wave(420, 60) },
        { c: '#2563b8', w: 10, p: wave(580, 40) },
      ],
      created_by: ME,
      created_at: ago(600),
    },
  ];
  return { lists, items, notes };
}

const db = seed();
const copy = (row) => JSON.parse(JSON.stringify(row));
const ok = (data = null) => Promise.resolve({ data, error: null });

// 模擬 Supabase 的查詢：可以串 .eq() .in() .order() .limit()，最後 await 拿結果
function query(table, run) {
  const filters = [];
  let sort = null;
  let max = Infinity;
  const q = {
    eq(col, val) { filters.push((r) => r[col] === val); return q; },
    in(col, vals) { filters.push((r) => vals.includes(r[col])); return q; },
    order(col, opts = {}) { sort = { col, asc: opts.ascending !== false }; return q; },
    limit(n) { max = n; return q; },
    then(resolve, reject) {
      const match = (r) => filters.every((f) => f(r));
      return Promise.resolve(run(db[table], match, sort, max)).then(resolve, reject);
    },
  };
  return q;
}

function from(table) {
  return {
    select() {
      return query(table, (rows, match, sort, max) => {
        let out = rows.filter(match).map(copy);
        if (sort) {
          const { col, asc } = sort;
          out.sort((a, b) => (a[col] < b[col] ? -1 : a[col] > b[col] ? 1 : 0) * (asc ? 1 : -1));
        }
        return { data: out.slice(0, max), error: null };
      });
    },
    insert(rows) {
      for (const row of [].concat(rows)) {
        db[table].push({
          done: false,
          done_at: null,
          created_by: ME,
          created_at: new Date().toISOString(),
          ...copy(row),
        });
      }
      return ok();
    },
    update(changes) {
      return query(table, (rows, match) => {
        for (const r of rows.filter(match)) {
          Object.assign(r, changes);
          if ('done' in changes) r.done_at = changes.done ? new Date().toISOString() : null;
        }
        return { data: null, error: null };
      });
    },
    delete() {
      return query(table, (rows, match) => {
        db[table] = rows.filter((r) => !match(r));
        return { data: null, error: null };
      });
    },
  };
}

export function createDemoClient() {
  const session = { user: { id: ME } };
  return {
    auth: {
      onAuthStateChange(cb) {
        setTimeout(() => cb('SIGNED_IN', session), 0);
        return { data: { subscription: { unsubscribe() {} } } };
      },
      signInWithPassword: () => ok(),
      signOut: () => ok(),
    },
    from,
    channel() {
      const ch = {
        on: () => ch,
        subscribe(cb) { setTimeout(() => cb && cb('SUBSCRIBED'), 0); return ch; },
      };
      return ch;
    },
    removeChannel() {},
  };
}
