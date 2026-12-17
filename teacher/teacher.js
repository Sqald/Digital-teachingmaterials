'use strict';

// 先生側：授業コードの発行、生徒に出す教材の切り替え、「前に集中」の切り替え。

const STORE_KEY = 'dtm-teacher-class';
const SYNC_MS = 10000;

const $ = (id) => document.getElementById(id);

let cls = null;   // { code, token }
let state = null; // { material, focus, view }
let flowPick = null; // 授業の流れのパネルで選んでいる流れ
let busy = false;
let syncTimer = 0;

function load() {
  try {
    const v = JSON.parse(localStorage.getItem(STORE_KEY));
    if (v && /^\d{6}$/.test(v.code) && /^[0-9a-f]{64}$/.test(v.token)) return v;
  } catch { /* 読めなければ新しく始める */ }
  return null;
}
function save(v) {
  try {
    if (v) localStorage.setItem(STORE_KEY, JSON.stringify(v));
    else localStorage.removeItem(STORE_KEY);
  } catch { /* 保存できなくても授業は続けられる */ }
}

function studentUrl(code) {
  return `${location.origin}/c/${code}`;
}

function setStatus(text, bad = false) {
  const el = $('status');
  el.textContent = text;
  el.classList.toggle('bad', bad);
}

function showStart(message = '') {
  clearTimeout(syncTimer);
  cls = null;
  state = null;
  save(null);
  $('classView').hidden = true;
  $('startView').hidden = false;
  $('startStatus').textContent = message;
  $('startBtn').disabled = false;
}

function showClass() {
  $('startView').hidden = true;
  $('classView').hidden = false;
  $('code').textContent = cls.code;
  const url = studentUrl(cls.code);
  $('url').textContent = url;
  const qr = $('qr');
  qr.textContent = '';
  if (window.QRCode) {
    new window.QRCode(qr, { text: url, width: 168, height: 168, correctLevel: window.QRCode.CorrectLevel.M });
  }
  resetEndRow();
  render();
  scheduleSync();
}

function render() {
  if (!state) return;
  const fb = $('focusBtn');
  fb.classList.toggle('on', state.focus);
  fb.textContent = state.focus ? '▶ 集中を解除する' : '👀 前に集中';
  $('focusNote').textContent = state.focus
    ? '生徒の画面は今かくれています。押すと元にもどります'
    : '押すと、生徒の画面がかくれて「前を向こう！」と表示されます';
  document.querySelectorAll('.material').forEach((b) => {
    b.classList.toggle('active', (b.dataset.id || null) === state.material);
  });
  renderNow();
  renderFlows();
}

// 選んでいる教材の「授業の流れ」。ステップを押すと、生徒の画面がそのステップの設定になる
function renderFlows() {
  const box = $('flows');
  box.textContent = '';
  const mat = window.Steps.material(state.material);
  $('flowEditLink').href = mat ? `/teacher/flows/?material=${mat.id}` : '/teacher/flows/';
  $('slideLink').href = mat ? `/slides/?t=${mat.id}` : '/slides/';
  if (!mat) {
    box.append(note('教材を選ぶと、その教材の流れを使えます。'));
    return;
  }
  const flows = window.Steps.loadFlows().filter((f) => f.material === mat.id);
  if (!flows.length) {
    box.append(note('この教材の流れはまだありません。「流れを作る・直す」から作れます（グラフを隠す・ここで止める などをステップごとに決められます）。'));
    return;
  }
  const view = state.view;
  if (view && flows.some((f) => f.id === view.flow)) flowPick = view.flow;
  if (!flows.some((f) => f.id === flowPick)) flowPick = flows[0].id;
  const flow = flows.find((f) => f.id === flowPick);

  if (flows.length > 1) {
    const sel = document.createElement('select');
    sel.setAttribute('aria-label', '流れ');
    for (const f of flows) {
      const o = document.createElement('option');
      o.value = f.id;
      o.textContent = f.title || '（無題）';
      sel.append(o);
    }
    sel.value = flow.id;
    sel.addEventListener('change', () => { flowPick = sel.value; renderFlows(); });
    box.append(sel);
  } else {
    const t = document.createElement('div');
    t.style.fontWeight = '700';
    t.textContent = flow.title || '（無題）';
    box.append(t);
  }

  const list = document.createElement('div');
  list.className = 'steps';
  flow.steps.forEach((s, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'step-btn';
    b.classList.toggle('active', !!view && view.flow === flow.id && view.step === i);
    const num = document.createElement('span');
    num.className = 'num';
    num.textContent = String(i + 1);
    const body = document.createElement('span');
    body.className = 'body';
    body.textContent = s.title || '（無題）';
    if (s.message) {
      const msg = document.createElement('span');
      msg.className = 'msg';
      msg.textContent = s.message;
      body.append(msg);
    }
    b.append(num, body);
    b.addEventListener('click', () => update({ view: window.Steps.viewOf(flow, i) }));
    list.append(b);
  });
  box.append(list);

  const actions = document.createElement('div');
  actions.className = 'flow-actions';
  const off = document.createElement('button');
  off.type = 'button';
  off.className = 'btn small';
  off.textContent = '流れを使わない（ふつうの画面）';
  off.disabled = !view;
  off.addEventListener('click', () => update({ view: null }));
  const open = document.createElement('a');
  open.className = 'btn small';
  const step = view && view.flow === flow.id ? view.step : 0;
  open.href = `${mat.path}?flow=${flow.id}&step=${step}`;
  open.target = '_blank';
  open.rel = 'noopener';
  open.textContent = '前の画面で開く ↗';
  open.title = '先生の画面で、この流れを操作しながら見せられます';
  actions.append(off, open);
  box.append(actions);
}

function note(text) {
  const p = document.createElement('p');
  p.className = 'note';
  p.textContent = text;
  return p;
}

// ---------- 生徒に出す教材：さがす・しぼりこむ ----------
// 教科・学年・分野はトップページと同じ分け方（assets/catalog.js の CatalogKit）。分野と説明文はトップページのカードから読む。
// お気に入り（★）はトップページ・教材ページと共通（assets/favs.js）。最近出した教材・しぼりこみの条件と同じく、この端末のブラウザの中だけに保存する。
const RECENT_KEY = 'dtm-teacher-recent';
const FIND_KEY = 'dtm-teacher-finder';
const readJSON = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
const writeJSON = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 保存できなくても使える */ } };
const CK = window.CatalogKit;
const norm = CK ? CK.norm : (s) => String(s).toLowerCase().replace(/\s+/g, ' ').trim();
const KINDS = ['数学', '理科', '情報', '計算ツール'];
const GRADE_GROUPS = ['小学校', '中1', '中2', '中3', '高校'];
// favs.js が読めないときも動くように、この画面だけのお気に入りにする
const favs = window.Favs || (() => { const set = new Set(); return { has: (id) => set.has(id), toggle: (id) => (set.has(id) ? set.delete(id) : set.add(id)), count: () => set.size, on: () => {} }; })();
let recent = readJSON(RECENT_KEY, []).filter((id) => typeof id === 'string');
const find = { q: '', k: '', g: '', s: '', fav: false, flow: false, ...readJSON(FIND_KEY, {}) };
let items = [];
let sections = [];
const idOf = (m) => String(m.path || '').replace(/^\/?simulations\//, '').replace(/\/$/, '') || m.id;

function classify(it, info) {
  const tag = it.m.tag || '';
  const section = info ? info.section : '';
  it.section = section;
  it.kinds = CK ? CK.kindsOf(tag, section || tag) : new Set();
  const grades = CK ? CK.gradesOf(tag, section) : new Set();
  it.gradeGroups = new Set([...grades].map((g) => (g.startsWith('小') ? '小学校' : g)));
  it.text = norm([it.m.title, tag, it.m.id, section, info ? info.desc : ''].join(' '));
  it.sub.textContent = section;
}

// トップページのカードから、分野（見出し）と説明文を読む。読めなければ札だけで分ける
async function loadCatalog() {
  try {
    const res = await fetch('/', { cache: 'force-cache' });
    if (!res.ok) return null;
    const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
    const main = doc.querySelector('main.section');
    if (!main) return null;
    const map = new Map(), order = [];
    let sec = '';
    for (const el of Array.from(main.children)) {
      if (el.tagName === 'H2') { sec = el.textContent.trim(); continue; }
      if (!el.classList.contains('cards')) continue;
      for (const c of el.querySelectorAll('a.card')) {
        const id = (c.getAttribute('href') || '').replace(/^\/?simulations\//, '').replace(/\/$/, '');
        if (!id || map.has(id)) continue;
        map.set(id, { section: sec, desc: (c.querySelector('p') || {}).textContent || '' });
        if (!order.includes(sec)) order.push(sec);
      }
    }
    return { map, order };
  } catch { return null; }
}

function chips(box, list, key) {
  box.textContent = '';
  for (const [v, label] of [['', 'すべて'], ...list.map((x) => [x, x])]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.dataset[key] = v;
    b.textContent = label;
    box.append(b);
  }
}

function fillSections() {
  const sel = $('secSel');
  const count = (s) => items.filter((it) => it.section === s).length;
  sel.innerHTML = '';
  const all = document.createElement('option');
  all.value = '';
  all.textContent = 'すべての分野';
  sel.append(all);
  for (const s of sections) {
    const n = count(s);
    if (!n) continue;
    const o = document.createElement('option');
    o.value = s;
    o.textContent = `${s}（${n}）`;
    sel.append(o);
  }
  if (find.s && !sections.includes(find.s)) find.s = '';
}

// 見つかったことばに色をつける（そのままの文字で見つかるときだけ）
function markTitle(el, title, words) {
  el.textContent = '';
  const low = title.toLowerCase();
  const hits = [];
  for (const w of words) {
    const i = low.indexOf(w);
    if (i >= 0) hits.push([i, i + w.length]);
  }
  hits.sort((a, b) => a[0] - b[0]);
  let at = 0;
  for (const [a, b] of hits) {
    if (a < at) continue;
    el.append(title.slice(at, a));
    const mk = document.createElement('mark');
    mk.textContent = title.slice(a, b);
    el.append(mk);
    at = b;
  }
  el.append(title.slice(at));
}

function applyFind() {
  const words = norm(find.q).split(' ').filter(Boolean);
  const rawWords = find.q.toLowerCase().split(/\s+/).filter(Boolean);
  const flowIds = new Set(window.Steps.loadFlows().map((f) => f.material));
  let n = 0, total = 0;
  for (const it of items) {
    if (!it.m.id) continue;
    total++;
    const id = it.m.id;
    const ok = (!find.s || it.section === find.s)
      && (!find.k || it.kinds.has(find.k))
      && (!find.g || (it.gradeGroups.has(find.g) && (!it.kinds.has('計算ツール') || find.k === '計算ツール')))
      && (!find.fav || favs.has(id))
      && (!find.flow || flowIds.has(id))
      && words.every((w) => it.text.includes(w));
    it.el.hidden = !ok;
    if (ok) n++;
    it.flowEl.hidden = !flowIds.has(id);
    it.star.classList.toggle('on', favs.has(id));
    it.star.setAttribute('aria-pressed', String(favs.has(id)));
    markTitle(it.titleText, it.m.title, rawWords);
  }
  const filtering = !!(words.length || find.k || find.g || find.s || find.fav || find.flow);
  $('matCount').textContent = filtering ? `${n} 件見つかりました（全 ${total} 件）` : `全 ${total} 件`;
  $('matClear').hidden = !filtering;
  $('matEmpty').hidden = !(filtering && n === 0);
  document.querySelectorAll('#kindChips .chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.k === find.k)));
  document.querySelectorAll('#gradeChips .chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.g === find.g)));
  $('secSel').value = find.s;
  $('favOnly').checked = find.fav;
  $('favCount').textContent = `（${favs.count()}）`;
  $('flowOnly').checked = find.flow;
  if ($('matQ').value !== find.q) $('matQ').value = find.q;
  writeJSON(FIND_KEY, find);
}

function chooseMaterial(id) {
  if (!state) return;
  if ((id || null) !== state.material) update({ material: id || null, view: null });
}
function pushRecent(id) {
  if (!id) return;
  recent = [id, ...recent.filter((x) => x !== id)].slice(0, 8);
  writeJSON(RECENT_KEY, recent);
}

// いま出している教材と、最近出した教材
function renderNow() {
  const box = $('nowShowing');
  box.textContent = '';
  const mat = state && window.Steps.material(state.material);
  const b = document.createElement('b');
  b.textContent = mat ? mat.title : 'なし（待機）';
  box.append('いま生徒に出している教材：', b);
  if (mat && mat.teacherPage) { // 先生用の操作ページがある教材
    const a = document.createElement('a');
    a.href = mat.teacherPage;
    a.textContent = '先生用の操作ページを開く';
    box.append(a);
  }
  if (mat) {
    const it = items.find((x) => x.m.id === mat.id);
    if (it && it.el.hidden) {
      const a = document.createElement('a');
      a.href = '#';
      a.textContent = '一覧で見る';
      a.addEventListener('click', (e) => {
        e.preventDefault();
        Object.assign(find, { q: '', k: '', g: '', s: '', fav: false, flow: false });
        applyFind();
        renderNow();
        it.el.scrollIntoView({ block: 'nearest' });
      });
      box.append(a);
    }
  }
  const rb = $('recent');
  rb.textContent = '';
  const list = recent.map((id) => window.Steps.material(id)).filter(Boolean);
  rb.hidden = !list.length;
  if (!list.length) return;
  const lab = document.createElement('span');
  lab.className = 'group-label';
  lab.textContent = '最近出した：';
  rb.append(lab);
  for (const m of list) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = m.title;
    btn.title = `${m.title}${m.tag ? `（${m.tag}）` : ''}を生徒に出す`;
    btn.classList.toggle('active', !!state && state.material === m.id);
    btn.addEventListener('click', () => chooseMaterial(m.id));
    rb.append(btn);
  }
}

function buildMaterials() {
  const list = $('materials');
  const mats = [{ id: '', title: '何も出さない（待機）', tag: '' }, ...(window.MATERIALS || [])];
  for (const m of mats) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'material';
    b.dataset.id = m.id;
    const dot = document.createElement('span');
    dot.className = 'dot';
    b.append(dot);
    const it = { m, el: b };
    if (m.id) {
      const star = document.createElement('span');
      star.className = 'star';
      star.setAttribute('role', 'button');
      star.tabIndex = 0;
      star.textContent = '★';
      star.title = 'お気に入りにする（この端末に保存）';
      star.setAttribute('aria-label', `${m.title}をお気に入りにする`);
      const toggle = (e) => {
        e.stopPropagation();
        e.preventDefault();
        favs.toggle(m.id);
        applyFind();
      };
      star.addEventListener('click', toggle);
      star.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') toggle(e); });
      b.append(star);
      it.star = star;
    }
    const title = document.createElement('span');
    title.className = 'title';
    const tt = document.createElement('span');
    tt.textContent = m.title;
    const sub = document.createElement('small');
    title.append(tt, sub);
    b.append(title);
    it.titleText = tt;
    it.sub = sub;
    if (m.id) {
      const fm = document.createElement('span');
      fm.className = 'flowmark';
      fm.textContent = '流れあり';
      fm.hidden = true;
      b.append(fm);
      it.flowEl = fm;
    }
    if (m.tag) {
      const tag = document.createElement('span');
      tag.className = 'tag';
      tag.textContent = m.tag;
      b.append(tag);
    }
    if (m.path) {
      const open = document.createElement('a');
      open.className = 'open';
      open.href = m.path;
      open.target = '_blank';
      open.rel = 'noopener';
      open.textContent = '自分でも開く ↗';
      open.addEventListener('click', (e) => e.stopPropagation());
      b.append(open);
    }
    b.addEventListener('click', () => chooseMaterial(m.id));
    list.append(b);
    if (m.id) classify(it, null);
    items.push(it);
  }
  const empty = document.createElement('p');
  empty.className = 'empty';
  empty.id = 'matEmpty';
  empty.hidden = true;
  empty.textContent = '見つかりませんでした。ことばを短くするか、条件をクリアしてください。';
  list.append(empty);

  chips($('kindChips'), KINDS, 'k');
  chips($('gradeChips'), GRADE_GROUPS, 'g');
  fillSections();
  applyFind();

  $('matQ').addEventListener('input', (e) => { find.q = e.target.value; applyFind(); renderNow(); });
  $('matQ').addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && find.q) { find.q = ''; applyFind(); renderNow(); }
    // 1 件にしぼれたら Enter でそのまま出せる
    if (e.key === 'Enter') {
      const shown = items.filter((it) => it.m.id && !it.el.hidden);
      if (shown.length === 1) chooseMaterial(shown[0].m.id);
    }
  });
  $('kindChips').addEventListener('click', (e) => { const c = e.target.closest('.chip'); if (c) { find.k = c.dataset.k; applyFind(); renderNow(); } });
  $('gradeChips').addEventListener('click', (e) => { const c = e.target.closest('.chip'); if (c) { find.g = c.dataset.g; applyFind(); renderNow(); } });
  $('secSel').addEventListener('change', (e) => { find.s = e.target.value; applyFind(); renderNow(); });
  $('favOnly').addEventListener('change', (e) => { find.fav = e.target.checked; applyFind(); renderNow(); });
  // ほかの画面（トップページ・教材ページ・ほかのタブ）で ★ を変えたときも合わせる
  favs.on(() => { applyFind(); renderNow(); });
  if (window.Favs) {
    let made = false;
    $('favPanelBtn').hidden = false;
    $('favPanelBtn').addEventListener('click', () => {
      const open = $('favPanel').hidden;
      if (open && !made) { made = true; window.Favs.panel($('favPanel'), { link: `${location.origin}/`, hash: false, countNote: 'トップページ・教材ページの ★ と同じものです。' }); }
      $('favPanel').hidden = !open;
      $('favPanelBtn').setAttribute('aria-expanded', String(open));
    });
  }
  $('flowOnly').addEventListener('change', (e) => { find.flow = e.target.checked; applyFind(); renderNow(); });
  $('matClear').addEventListener('click', () => { Object.assign(find, { q: '', k: '', g: '', s: '', fav: false, flow: false }); applyFind(); renderNow(); $('matQ').focus(); });
  // 「/」キーで検索らんへ
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !$('classView').hidden) { e.preventDefault(); $('matQ').focus(); }
  });

  loadCatalog().then((cat) => {
    if (!cat) return;
    sections = cat.order;
    for (const it of items) if (it.m.id) classify(it, cat.map.get(idOf(it.m)) || null);
    fillSections();
    applyFind();
    renderNow();
  });
}

async function api(method, body) {
  const res = await fetch(`/api/classes/${cls.code}`, {
    method,
    cache: 'no-store',
    headers: {
      Authorization: `Bearer ${cls.token}`,
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 404) return { gone: true };
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function update(patch) {
  if (!cls || busy) return;
  busy = true;
  const before = state;
  state = { ...state, ...patch };
  render();
  setStatus('送信中…');
  try {
    const r = await api('PUT', patch);
    if (r.gone) { showStart('授業コードの有効期限が切れました。新しく発行してください。'); return; }
    state = { material: r.material, focus: r.focus, view: r.view || null };
    if ('material' in patch) pushRecent(r.material);
    render();
    setStatus('生徒の画面には数秒で反映されます');
  } catch {
    state = before;
    render();
    setStatus('送信できませんでした。もう一度押してください。', true);
  } finally {
    busy = false;
  }
}

function scheduleSync() {
  clearTimeout(syncTimer);
  syncTimer = setTimeout(sync, SYNC_MS);
}

// 別のタブで操作したときや、有効期限切れに気づけるように時々読み直す
async function sync() {
  if (!cls) return;
  if (!busy && document.visibilityState === 'visible') {
    try {
      const r = await api('GET');
      if (r.gone) { showStart('授業コードの有効期限が切れました。新しく発行してください。'); return; }
      state = { material: r.material, focus: r.focus, view: r.view || null };
      render();
    } catch { /* 次の確認で取り直す */ }
  }
  scheduleSync();
}

function resetEndRow() {
  const row = $('endRow');
  row.textContent = '';
  const b = document.createElement('button');
  b.className = 'btn small danger';
  b.type = 'button';
  b.textContent = '授業を終わる';
  b.addEventListener('click', askEnd);
  row.append(b);
}

function askEnd() {
  const row = $('endRow');
  row.textContent = '';
  const note = document.createElement('span');
  note.className = 'note';
  note.textContent = 'このコードは使えなくなります。終わりますか？';
  const yes = document.createElement('button');
  yes.className = 'btn small danger solid';
  yes.type = 'button';
  yes.textContent = '終わる';
  yes.addEventListener('click', endClass);
  const no = document.createElement('button');
  no.className = 'btn small';
  no.type = 'button';
  no.textContent = 'やめる';
  no.addEventListener('click', resetEndRow);
  row.append(note, yes, no);
}

async function endClass() {
  try {
    await api('DELETE');
  } catch {
    setStatus('終了の送信に失敗しました。もう一度ためしてください。', true);
    resetEndRow();
    return;
  }
  showStart('授業を終わりました。');
}

$('startBtn').addEventListener('click', async () => {
  $('startBtn').disabled = true;
  $('startStatus').textContent = '';
  try {
    const res = await fetch('/api/classes', { method: 'POST', cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const r = await res.json();
    cls = { code: r.code, token: r.token };
    state = { material: r.material, focus: r.focus, view: r.view || null };
    save(cls);
    showClass();
  } catch {
    $('startStatus').textContent = '発行できませんでした。サーバーの設定（D1）を確認してください。';
    $('startBtn').disabled = false;
  }
});

// 別のタブで流れを作り直したら、すぐ反映する
window.addEventListener('storage', (e) => {
  if (e.key === 'dtm-flows' && state) { renderFlows(); applyFind(); }
});

$('focusBtn').addEventListener('click', () => {
  if (state) update({ focus: !state.focus });
});

$('copyBtn').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(studentUrl(cls.code));
    $('copyBtn').textContent = 'コピーしました';
  } catch {
    $('copyBtn').textContent = 'コピーできませんでした';
  }
  setTimeout(() => { $('copyBtn').textContent = 'URLをコピー'; }, 1500);
});

// ---------- 開始 ----------
buildMaterials();
(async () => {
  const saved = load();
  if (!saved) { showStart(); return; }
  cls = saved;
  try {
    const r = await api('GET');
    if (r.gone) { showStart(); return; }
    state = { material: r.material, focus: r.focus, view: r.view || null };
    showClass();
  } catch {
    // 一時的につながらないだけなら、保存したコードのまま表示しておく
    state = { material: null, focus: false, view: null };
    showClass();
    setStatus('サーバーにつながりません。しばらくして再読み込みしてください。', true);
  }
})();
