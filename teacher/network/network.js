/*
 * 先生用：クラス全員のコンピュータをネットワークに分けて、ルーターでつないでいく。
 * つながり（topo）はこのページが持っていて、変えるたびにサーバへ送る（assets/netlab.js に形の説明）。
 */
import {
  addNet, addRouter, assignNums, canLink, clone, emptyTopo, exchange, gatewayOf, islands, joinStep, label, makeNets, minDigits, moveMember, peerPaths, portsOf, reasonText, removeNode,
  settle, tableRows, tablesDone, toggleLink,
} from '../../assets/netlab.js';
import { NetMap } from '../../assets/netlab-view.js';

const MATERIAL = 'net-of-nets';
const STORE_KEY = 'dtm-teacher-class'; // 授業パネル（teacher.js）と同じ鍵を使う
const $ = (id) => document.getElementById(id);

let cls = null;       // { code, token }
let classState = null;
let topo = emptyTopo();
let members = [];
let msgs = [];
let undo = [];
let tool = 'move';
let pick = null;      // えらんでいるもの { kind, id }
let linkFrom = null;  // 線のつなぎ始め
let saving = false, dirty = false;
const sync = { rev: -1, last: -1, cls: -1, mem: '', busy: false, fails: 0 };

const map = new NetMap($('map'), { onTap, onDrop });

// ---------- 授業とのやりとり ----------

function loadClass() {
  try {
    const v = JSON.parse(localStorage.getItem(STORE_KEY));
    if (v && /^\d{6}$/.test(v.code) && /^[0-9a-f]{64}$/.test(v.token)) return v;
  } catch { /* なければ新しくはじめる */ }
  return null;
}

async function call(url, method = 'GET', body) {
  const headers = {};
  if (cls) headers.Authorization = `Bearer ${cls.token}`;
  if (body) headers['Content-Type'] = 'application/json';
  const res = await fetch(url, { method, cache: 'no-store', headers, body: body ? JSON.stringify(body) : undefined });
  if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { status: res.status });
  return res.json();
}
const net = (path, method, body) => call(`/api/net/${cls.code}/${path}`, method, body);

function showStart(message = '') {
  cls = null;
  $('labView').hidden = true;
  $('startView').hidden = false;
  $('startErr').textContent = message;
}

function showLab() {
  Object.assign(sync, { rev: -1, last: -1, cls: -1, mem: '', fails: 0 });
  topo = emptyTopo(); members = []; msgs = []; undo = []; pick = null;
  $('startView').hidden = true;
  $('labView').hidden = false;
  $('code').textContent = cls.code;
  $('url').textContent = `${location.host}/c/${cls.code}`;
  render();
  poll();
}

$('startBtn').addEventListener('click', async () => {
  $('startBtn').disabled = true;
  try {
    const r = await call('/api/classes', 'POST');
    cls = { code: r.code, token: r.token };
    try { localStorage.setItem(STORE_KEY, JSON.stringify(cls)); } catch { /* このページを開いている間は使える */ }
    classState = await call(`/api/classes/${cls.code}`, 'PUT', { material: MATERIAL });
    showLab();
  } catch {
    showStart('はじめられませんでした。もう一度ためしてください。');
  }
  $('startBtn').disabled = false;
});

async function setClass(patch) {
  try {
    classState = await call(`/api/classes/${cls.code}`, 'PUT', patch);
    renderSide();
  } catch { hint('生徒の画面を変えられませんでした。もう一度押してください。', true); }
}

async function poll() {
  // 裏に置いたタブでは聞きに行かない（授業のあと開いたままでも、データベースを読み続けないように）
  if (sync.busy || !cls || document.hidden) return;
  sync.busy = true;
  let wait = 600; // メッセージが続いても、聞きに行く回数がふえすぎないように
  try {
    const d = await net(`all?rev=${sync.rev}&last=${sync.last}&cls=${sync.cls}&mem=${sync.mem}`);
    const first = sync.last < 0;
    // つながりはこのページが正しい。最初に開いたときと、ほかの画面で変えられたときだけ受け取る
    if (first || (d.rev > sync.rev && !saving && !dirty)) { topo = d.topo; sync.rev = d.rev; }
    sync.last = d.last; sync.cls = d.cls.updatedAt; sync.mem = d.mem;
    sync.fails = 0;
    classState = d.cls;
    members = d.members;
    msgs = [...msgs, ...d.msgs].slice(-300);
    $('conn').textContent = '';
    if (first) {
      $('digits').value = String(Math.max(2, Math.min(5, topo.digits)));
      $('mode').value = topo.mode;
    }
    render();
    if (d.msgs.length) renderLog();
    if (!first) for (const m of d.msgs.slice(-8)) map.send(m, m.src, m.dst);
  } catch (err) {
    if (err.status === 404 || err.status === 403) {
      sync.busy = false;
      showStart('前の授業は終わっています。新しくはじめてください。');
      return;
    }
    sync.fails++;
    $('conn').textContent = '接続をやり直しています…';
    wait = Math.min(1500 * sync.fails, 8000);
  }
  sync.busy = false;
  setTimeout(poll, wait);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });

async function save() {
  dirty = true;
  if (saving) return;
  saving = true;
  while (dirty) {
    dirty = false;
    try {
      sync.rev = Math.max(sync.rev, (await net('topo', 'PUT', topo)).rev);
      $('conn').textContent = '';
    } catch (err) {
      if (err.status && err.status < 500) { $('conn').textContent = 'つながりを保存できませんでした。'; break; }
      dirty = true;
      $('conn').textContent = '保存をやり直しています…';
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
  saving = false;
}

// いなくなったコンピュータの分を片づける
function prune() {
  const alive = new Set(members.map((m) => m.id));
  for (const key of ['place', 'nums']) for (const id of Object.keys(topo[key])) if (!alive.has(id)) delete topo[key][id];
}

// つながりを変える。change() が false を返したら、なかったことにする
function edit(change) {
  const before = clone(topo);
  if (change() === false) { topo = before; render(); return; }
  prune();
  settle(topo);
  undo = [...undo, before].slice(-40);
  save();
  render();
}

// ---------- 表示 ----------

let hintTimer = 0;
const HINTS = {
  move: 'コンピュータは別のネットワークへ引っぱって移せます。押すと、番号の変更などができます。',
  router: '図の空いている所を押すと、ルーターを置きます。',
  net: '図の空いている所を押すと、空のネットワークを置きます。',
  link: 'ルーターを押してから、つなぐ相手（ネットワークかルーター）を押します。線を押すと切れます。',
};
function hint(text, hold = false) {
  clearTimeout(hintTimer);
  $('hint').textContent = text || HINTS[tool];
  if (hold) hintTimer = setTimeout(() => hint(), 6000);
}

// 出口の番号が、自分のネットワークのルーターの番号になっているか
const gwReady = (m) => portsOf(topo, topo.place[m.id]).some(([, num]) => num === gatewayOf(topo, m));

function render() {
  const has = pick && (pick.kind === 'pc' ? members.some((m) => m.id === pick.id) : [...topo.nets, ...topo.routers].some((n) => n.id === pick.id));
  if (!has) pick = null;
  const marked = topo.gw === 'hand' ? members.map((m) => ({ ...m, gwOk: gwReady(m) })) : members;
  map.render({ topo, members: marked, showNum: $('showNum').checked, selected: linkFrom || (pick && pick.id) });
  const n = islands(topo).length;
  const alone = members.some((m) => !topo.place[m.id]);
  const done = n === 1 && topo.nets.length > 1 && !alone;
  const sum = $('sum');
  sum.classList.toggle('done', done);
  if (!members.length) sum.textContent = '生徒の参加を待っています';
  else if (!topo.nets.length) sum.textContent = `コンピュータ ${members.length} 台。まだばらばら`;
  else if (done) sum.textContent = `${topo.nets.length} 個のネットワークが 1 つにつながった！ これがインターネット`;
  else sum.textContent = `コンピュータ ${members.length} 台 ・ ネットワーク ${topo.nets.length} 個 ・ つながりのかたまり ${n} 個`;
  renderSide();
}

function renderSide() {
  $('outPanel').hidden = !classState || classState.material === MATERIAL;
  const focus = !!(classState && classState.focus);
  $('focusBtn').setAttribute('aria-pressed', focus);
  $('focusBtn').textContent = focus ? '▶ 集中を解除' : '👀 前に集中';
  $('pauseBtn').setAttribute('aria-pressed', topo.paused);
  $('pauseBtn').textContent = topo.paused ? '▶ チャットを再開' : 'チャットを止める';
  $('undoBtn').disabled = !undo.length;
  const numbered = members.some((m) => topo.nums[m.id]);
  const waiting = members.filter((m) => !topo.nums[m.id] && (topo.mode !== 'net' || topo.place[m.id])).length;
  $('numNewBtn').hidden = !numbered || !waiting;
  $('numNewBtn').textContent = `番号がない ${waiting} 台にだけくばる`;
  $('numBtn').disabled = $('netBtn').disabled = !members.length;
  $('joinBtn').disabled = islands(topo).length < 2;
  $('unjoinBtn').disabled = !topo.routers.length;
  const gone = members.filter((m) => !m.online).length;
  $('goneBtn').hidden = !gone;
  $('goneBtn').textContent = `接続が切れている ${gone} 台を消す`;
  $('gw').value = topo.gw;
  const people = members.filter((m) => !m.bot);
  $('gwNote').textContent = topo.gw === 'off' ? '使うと、ルーターにも番号がつきます。生徒は、外の相手に送るときの「わたし先」としてその番号を使います。'
    : !Object.keys(topo.ports).length ? 'ルーターをネットワークにつなぐと、ルーターの番号が図に出ます。'
      : topo.gw === 'auto' ? '全員のコンピュータに、同じネットワークのルーターの番号を設定しました。'
        : `正しい出口を入れた生徒：${people.filter(gwReady).length} / ${people.length} 人（図では緑の ✓）。ロボットは自動で入ります。`;
  $('arpChk').checked = topo.arp;
  $('rtChk').checked = topo.rt;
  $('rtRow').hidden = !topo.rt;
  if (topo.rt) {
    const done = !topo.routers.length || tablesDone(topo);
    $('teachBtn').disabled = $('teachAllBtn').disabled = done;
    $('rtNote').textContent = !topo.routers.length ? 'ルーターを置くと、直接つながるネットワークだけを表に入れます。'
      : done ? '全部のルーターの表が、今のつながりとそろっています。' : '表がまだそろっていません。教え合うと、行き方が広がります。';
  }
  renderPick();
}

function button(text, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'btn';
  b.textContent = text;
  b.addEventListener('click', onClick);
  return b;
}

// えらんだルーターの経路表
function tableOf(id) {
  const wrap = document.createElement('div');
  wrap.className = 'rt-table';
  const t = document.createElement('table');
  for (const [i, cells] of [['行き先', 'つぎに渡す相手', '通るルーター'], ...tableRows(topo, id)].entries()) {
    const tr = document.createElement('tr');
    for (const c of cells) { const d = document.createElement(i ? 'td' : 'th'); d.textContent = c; tr.append(d); }
    t.append(tr);
  }
  wrap.append(t);
  return wrap;
}

let pickKey = '';
function renderPick() {
  const box = $('pick');
  box.hidden = !pick;
  if (!pick) { pickKey = ''; return; }
  const key = JSON.stringify([pick, topo, (members.find((m) => m.id === pick.id) || {}).gw]);
  if (key === pickKey) return; // 番号を書いているとちゅうで消さない
  pickKey = key;
  box.textContent = '';
  const h = document.createElement('h3');
  const row = document.createElement('div');
  row.className = 'row';
  const { kind, id } = pick;
  let gate = '';
  if (kind === 'pc') {
    const m = members.find((v) => v.id === id);
    h.textContent = (m.bot ? '🤖 ' : '') + m.name;
    const input = document.createElement('input');
    input.inputMode = 'numeric';
    input.maxLength = 8;
    input.value = topo.nums[id] || '';
    input.setAttribute('aria-label', '番号');
    const set = () => {
      const v = input.value.normalize('NFKC').trim();
      if (v === (topo.nums[id] || '')) return;
      if (!/^\d{1,8}$/.test(v)) { hint('番号は 1〜8 けたの数字で入れてください。', true); return; }
      if (members.some((o) => o.id !== id && topo.nums[o.id] === v) || Object.values(topo.ports).includes(v)) {
        hint(`${v} 番は、もう使われています。同じ番号が 2 台あると、どちらにとどけるか決められません。`, true);
        return;
      }
      edit(() => { topo.nums[id] = v; });
    };
    gate = document.createElement('p');
    gate.className = 'note';
    gate.textContent = topo.gw === 'off' ? '' : `出口の番号：${gatewayOf(topo, m) || 'まだ決めていない'}`;
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); set(); } });
    const sel = document.createElement('select');
    sel.setAttribute('aria-label', 'つなぐネットワーク');
    sel.append(new Option('つながない', ''), ...topo.nets.map((n) => new Option(label(topo, n.id), n.id)));
    sel.value = topo.place[id] || '';
    sel.addEventListener('change', () => edit(() => { moveMember(topo, members, id, sel.value || null); }));
    row.append('番号', input, button('変える', set), sel, button('登録をはずす', () => removeMembers([id])));
  } else {
    h.textContent = label(topo, id);
    if (kind === 'router') {
      const off = topo.routers.find((v) => v.id === id).off;
      row.append(button(off ? '▶ 動かす' : '故障させる（止める）', () => edit(() => {
        const r = topo.routers.find((v) => v.id === id);
        if (r.off) delete r.off; else r.off = true;
      })));
    }
    row.append(button(kind === 'router' ? 'ルーターを消す' : 'ネットワークを消す', () => edit(() => { removeNode(topo, id); })));
  }
  box.append(h, gate, row, ...(kind === 'router' && topo.rt ? [tableOf(id)] : []), button('閉じる', () => { pick = null; render(); }));
}

function renderLog() {
  $('logN').textContent = msgs.length;
  const box = $('log');
  box.textContent = '';
  if (!$('logBox').open) return;
  const name = (id) => (members.find((m) => m.id === id) || { name: '（いない人）' }).name;
  for (const m of [...msgs].reverse()) {
    const p = document.createElement('p');
    p.classList.toggle('ng', !!m.reason);
    const time = new Date(m.at).toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });
    const to = m.dst ? `${name(m.dst)}（${m.to}）` : `${m.to} 番：とどかず（${reasonText(m.reason, m.to, (m.path[m.path.length - 1] || [])[1])}）`;
    p.textContent = `${time}　${name(m.src)}（${m.from}）→ ${to}　「${m.text}」`;
    box.append(p);
  }
}
$('logBox').addEventListener('toggle', renderLog);

// ---------- 図の操作 ----------

function onTap(hit) {
  const node = hit.kind === 'net' || hit.kind === 'router';
  if (tool === 'router' || tool === 'net') {
    if (hit.kind !== 'bg') { hint('空いている所を押してください。', true); return; }
    edit(() => { (tool === 'router' ? addRouter : addNet)(topo, hit.x, hit.y); });
    if (tool === 'router') { // 続けて線をひけるようにする
      setTool('link');
      linkFrom = topo.routers[topo.routers.length - 1].id;
      render();
      hint('置いたルーターにつなぐ相手を、続けて押してください。', true);
    }
    return;
  }
  if (tool === 'link') {
    if (hit.kind === 'link') { const [a, b] = hit.id.split('|'); edit(() => toggleLink(topo, a, b)); return; }
    const id = hit.kind === 'pc' ? topo.place[hit.id] : node ? hit.id : null;
    if (!id || id === linkFrom) { linkFrom = null; render(); return; }
    if (!linkFrom) { linkFrom = id; render(); hint(`${label(topo, id)} とつなぐ相手を押してください。`, true); return; }
    if (!canLink(linkFrom, id)) {
      hint('ネットワークどうしは、ルーターを通してつなぎます。先にルーターを置いてください。', true);
      linkFrom = null;
      render();
      return;
    }
    const from = linkFrom;
    if (from[0] !== 'r') linkFrom = id; // ルーターから続けて線をひけるように
    edit(() => toggleLink(topo, from, id));
    return;
  }
  pick = hit.kind === 'pc' || node ? { kind: hit.kind, id: hit.id } : null;
  render();
}

function onDrop(hit, to, over) {
  if (hit.kind === 'pc') {
    if ((topo.place[hit.id] || null) === over) { render(); return; }
    edit(() => { moveMember(topo, members, hit.id, over); });
    return;
  }
  edit(() => {
    const n = [...topo.nets, ...topo.routers].find((v) => v.id === hit.id);
    if (!n) return false;
    n.x = Math.round(to.x);
    n.y = Math.round(to.y);
    return true;
  });
}

function setTool(v) {
  tool = v;
  linkFrom = null;
  if (v !== 'move') pick = null;
  $('map').dataset.tool = v;
  $('toolSeg').querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.v === v));
  hint();
}
$('toolSeg').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (b) { setTool(b.dataset.v); render(); }
});

$('undoBtn').addEventListener('click', () => {
  if (!undo.length) return;
  const back = undo.pop();
  // 番号が前のものにもどるときは、まちがった相手の会話とまざらないように区切る
  back.gen = JSON.stringify(back.nums) === JSON.stringify(topo.nums) ? topo.gen : topo.gen + 1;
  topo = back;
  linkFrom = null;
  prune();
  save();
  render();
});
$('showNum').addEventListener('change', render);
$('wideBtn').addEventListener('click', () => {
  $('wideBtn').setAttribute('aria-pressed', $('labView').classList.toggle('wide'));
});

// ---------- くわしいしくみ（ARP・経路表） ----------

// 番号の頭で行き先のネットワークがわかるくばり方にする。くばり直したら true
function useNetNums() {
  if (topo.mode === 'net' && Object.keys(topo.nums).length) return false;
  assignNums(topo, members, { mode: 'net' });
  return true;
}
function tellRenum(why) {
  $('mode').value = 'net';
  $('digits').value = String(topo.digits);
  hint(`番号を「ネットワークの番号＋機械の番号」にくばり直しました。${why}`, true);
}
$('gw').addEventListener('change', () => {
  const v = $('gw').value;
  if (v !== 'off' && !topo.nets.length) { $('gw').value = topo.gw; hint('出口の番号は、先に「2. ネットワークを作る」をしてから使います。', true); return; }
  let renum = false;
  edit(() => { topo.gw = v; if (v !== 'off') renum = useNetNums(); });
  if (renum) tellRenum('番号の頭が自分とちがえば、外の相手だとわかります。');
});

$('arpChk').addEventListener('change', () => edit(() => { topo.arp = $('arpChk').checked; }));
$('rtChk').addEventListener('change', () => {
  const on = $('rtChk').checked;
  if (on && !topo.nets.length) { $('rtChk').checked = false; hint('経路表は、先に「2. ネットワークを作る」をしてから使います。', true); return; }
  let renum = false;
  edit(() => { topo.rt = on; if (on) renum = useNetNums(); });
  if (renum) tellRenum('ルーターは、番号の頭を見て行き先を決めます。');
});
$('teachBtn').addEventListener('click', () => {
  let n = 0;
  edit(() => { n = exchange(topo).length; return n > 0; });
  for (const p of peerPaths(topo)) map.fly(p, { icon: '📒', endIcon: '📒' });
  hint(`${n} 台のルーターの経路表が変わりました。ルーターを押すと、表が見えます。`, true);
});
$('teachAllBtn').addEventListener('click', () => {
  let n = 0;
  edit(() => { while (n < 100 && exchange(topo).length) n++; return n > 0; });
  for (const p of peerPaths(topo)) map.fly(p, { icon: '📒', endIcon: '📒' });
  hint(`${n} 回教え合って、全部のルーターに行きわたりました。`, true);
});

// ---------- 手順のボタン ----------

$('numBtn').addEventListener('click', () => {
  const mode = $('mode').value, digits = Number($('digits').value);
  if (mode === 'net' && !topo.nets.length) { hint('このくばり方は、先に「2. ネットワークを作る」をしてから使います。', true); return; }
  if ((topo.rt || topo.gw !== 'off') && mode !== 'net') { hint('出口の番号や経路表を使うときは、番号の頭がネットワークの番号になるくばり方だけが使えます。', true); return; }
  const need = minDigits(topo, members, mode);
  edit(() => { assignNums(topo, members, { digits, mode }); });
  if (need > digits) { $('digits').value = String(need); hint(`台数が多いので、${need} けたにしました。`, true); }
});
$('numNewBtn').addEventListener('click', () => edit(() => { assignNums(topo, members, { keep: true }); }));
$('netBtn').addEventListener('click', () => edit(() => {
  makeNets(topo, members, Number($('size').value));
  // 「ネットワークの番号＋機械の番号」のときは番号の頭が変わるので、くばり直す
  if (topo.mode === 'net' && Object.keys(topo.nums).length) assignNums(topo, members);
}));
$('joinBtn').addEventListener('click', () => edit(() => joinStep(topo, Number($('joinK').value)) > 0));
$('unjoinBtn').addEventListener('click', () => edit(() => { topo.routers = []; topo.links = []; }));
$('pauseBtn').addEventListener('click', () => edit(() => { topo.paused = !topo.paused; }));
$('focusBtn').addEventListener('click', () => setClass({ focus: !(classState && classState.focus) }));
$('outBtn').addEventListener('click', () => setClass({ material: MATERIAL }));
$('botBtn').addEventListener('click', async () => {
  try {
    const r = await net('bots', 'POST', { n: Number($('botN').value) });
    if (!r.made) hint('これ以上は足せません（全部で 80 台まで）。', true);
  } catch { hint('ロボットを足せませんでした。', true); }
});

async function removeMembers(ids) {
  try {
    for (const id of ids) await net(`members/${id}`, 'DELETE');
  } catch {
    hint('消せませんでした。もう一度押してください。', true);
    return;
  }
  members = members.filter((m) => !ids.includes(m.id));
  pick = null;
  prune();
  save();
  render();
}
$('goneBtn').addEventListener('click', () => removeMembers(members.filter((m) => !m.online).map((m) => m.id)));

setTool('move');
cls = loadClass();
if (cls) showLab();
else showStart();
