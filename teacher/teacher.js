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
  renderFlows();
}

// 選んでいる教材の「授業の流れ」。ステップを押すと、生徒の画面がそのステップの設定になる
function renderFlows() {
  const box = $('flows');
  box.textContent = '';
  const mat = window.Steps.material(state.material);
  $('flowEditLink').href = mat ? `/teacher/flows/?material=${mat.id}` : '/teacher/flows/';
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

function buildMaterials() {
  const list = $('materials');
  const items = [{ id: '', title: '何も出さない（待機）', tag: '' }, ...(window.MATERIALS || [])];
  for (const m of items) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'material';
    b.dataset.id = m.id;
    const dot = document.createElement('span');
    dot.className = 'dot';
    const title = document.createElement('span');
    title.textContent = m.title;
    b.append(dot, title);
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
    b.addEventListener('click', () => {
      if ((m.id || null) !== state.material) update({ material: m.id || null, view: null });
    });
    list.append(b);
  }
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
  if (!busy) {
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
  if (e.key === 'dtm-flows' && state) renderFlows();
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
