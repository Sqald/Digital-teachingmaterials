/*
 * 生徒のページ。
 *  ・授業モード（授業コードがあるとき）… サーバとやりとりして、クラスの人と話す
 *  ・ひとりのとき … 相手をロボットにして、段階のボタンで先生の操作を自分でする
 * どちらも studentView() の形の state と msgs を受け取って、同じ画面を書く。
 */
import { assignNums, botReply, deliver, emptyTopo, exchange, explain, joinStep, label, makeNets, peerPaths, reasonText, settle, studentView, tableRows } from '../../assets/netlab.js';
import { NetMap } from '../../assets/netlab-view.js';

const $ = (id) => document.getElementById(id);

const ui = { state: null, msgs: [], peer: '', read: new Map(), open: new Set(), gen: 0 };
let solo = null;
let sending = false;

const map = new NetMap($('map'), {
  onTap: (hit) => { // ひとりのとき：コンピュータを押すと番号が入り、ルーターを押すと経路表が出る
    if (!solo) return;
    if (hit.kind === 'router' && solo.topo.rt) {
      solo.look = hit.id;
      show(studentView(solo.topo, solo.members, 'me'));
      $('rtPanel').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    if (hit.kind !== 'pc' || hit.id === 'me') return;
    const num = solo.topo.nums[hit.id];
    if (num) pickPeer(num);
  },
});

// ---------- 画面 ----------

function show(state) {
  const fresh = state.gen !== ui.gen || !ui.state || (ui.state.gw || {}).num !== (state.gw || {}).num;
  if (state.gen !== ui.gen) { // 番号がくばり直されたら、前の番号でのやりとりはしまう
    if (ui.gen) { ui.peer = ''; $('toIn').value = ''; }
    ui.gen = state.gen;
  }
  ui.state = state;
  $('myNum').textContent = state.num || '—';
  $('myNet').textContent = state.net ? `いる場所：${state.net}` : 'まだどこにもつながっていません';
  const reach = $('myReach');
  reach.textContent = '話せる相手：';
  const b = document.createElement('b');
  b.textContent = `${state.reach} 台`;
  reach.append(b, ` ／ 自分以外の ${state.total} 台`);
  $('say').textContent = sayText(state);
  $('textIn').disabled = $('sendBtn').disabled = state.paused || !state.num || !state.net;
  if (solo) map.render({ topo: solo.topo, members: solo.members, selected: solo.topo.rt ? solo.look : null });
  else {
    const alone = !state.net;
    map.render({ topo: state.topo, members: alone ? [{ id: 'me', name: '' }] : state.members, know: state.know });
  }
  $('mapNote').textContent = solo
    ? `コンピュータを押すと、その番号が「相手の番号」に入ります。同じ色は、つながっている範囲です。${state.know ? 'ルーターを押すと、その経路表が見えます。' : ''}`
    : 'あなたからたどれる範囲だけが見えています。相手の番号は、本人に聞こう。';
  renderGateway(state, fresh);
  $('rtNote').hidden = !state.know;
  renderTables();
  renderChat();
}

// 出口の番号（デフォルトゲートウェイ）。fresh でなければ、書いているとちゅうの数字を消さない
function renderGateway({ gw, net }, fresh) {
  $('gwPanel').hidden = !gw;
  if (!gw) return;
  const auto = gw.mode === 'auto';
  if (fresh || auto) $('gwIn').value = gw.num || '';
  $('gwIn').readOnly = auto;
  $('gwBtn').hidden = auto;
  $('gwNote').textContent = !gw.some ? 'あなたのネットワークには、まだルーターがつながっていません。'
    : auto ? '設定ずみです。外の相手あてのメッセージは、この番号のルーターにわたします。'
      : !gw.num ? `図の黒い札が、ルーターの番号です。${net}につながる線の番号を入れよう。`
        : gw.ok ? '✓ 外の相手あてのメッセージは、この番号のルーターにわたします。'
          : `✕ ${gw.num} 番で動いているルーターは、あなたのネットワークにいません。`;
}

$('gwIn').addEventListener('input', () => { $('gwIn').value = $('gwIn').value.normalize('NFKC').replace(/\D/g, ''); });
$('gwPanel').addEventListener('submit', async (e) => {
  e.preventDefault();
  const num = $('gwIn').value;
  if (solo) {
    soloSet.gwNum = num;
    solo.members.find((m) => m.id === 'me').gw = num ? `${solo.topo.gen}:${num}` : null;
    show(studentView(solo.topo, solo.members, 'me'));
    return;
  }
  $('gwBtn').disabled = true;
  try {
    const d = await (await api('gateway', { method: 'POST', body: JSON.stringify({ num }) })).json();
    if (d.state) show(d.state);
    else $('gwNote').textContent = d.error === 'removed' ? '登録がはずれました。' : d.error;
  } catch {
    $('gwNote').textContent = '決められませんでした。もう一度ためしてね。';
  }
  $('gwBtn').disabled = false;
});

// 経路表（出口のルーター。ひとりのときは、押したルーター）
function renderTables() {
  const s = ui.state;
  let gates = s.gates;
  if (solo && solo.topo.rt && solo.look && solo.topo.routers.some((r) => r.id === solo.look)) {
    gates = [{ name: label(solo.topo, solo.look), rows: tableRows(solo.topo, solo.look) }];
  }
  $('rtPanel').hidden = !s.know || !gates.length;
  const box = $('rtBox');
  box.textContent = '';
  for (const g of gates) {
    const h = document.createElement('div');
    h.className = 'label';
    h.textContent = `${g.name} の経路表`;
    box.append(h, table(['行き先', 'つぎに渡す相手', '通るルーター'], g.rows));
  }
}

function table(head, rows) {
  const wrap = document.createElement('div');
  wrap.className = 'table-wrap';
  const t = document.createElement('table');
  t.className = 'mini';
  const line = (cells, tag) => {
    const tr = document.createElement('tr');
    for (const c of cells) { const d = document.createElement(tag); d.textContent = c; tr.append(d); }
    t.append(tr);
  };
  line(head, 'th');
  rows.forEach((r) => line(r, 'td'));
  wrap.append(t);
  return wrap;
}

// ARP 表：これまでの呼びかけで覚えた、機械の住所
function renderArp() {
  const on = !!(ui.state && ui.state.topo.arp);
  $('arpPanel').hidden = !on;
  if (!on) return;
  const rows = new Map();
  for (const m of current()) if (m.mine && m.info && m.info.arp && m.info.arp.mac) rows.set(m.info.arp.ask, m.info.arp.mac);
  $('arpBox').textContent = '';
  if (rows.size) $('arpBox').append(table(['相手', '機械の住所'], [...rows]));
  else $('arpBox').textContent = 'まだ何も覚えていません。送ると、はじめに「だれ？」と呼びかけて住所を聞きます。';
}

function sayText(s) {
  if (s.paused) return 'チャットは止まっています。前を見よう。';
  if (!s.num && !s.net) return '先生が番号をくばるまで待ってね。';
  if (!s.num) return 'ネットワークに入りました。番号がくばられるまで待ってね。';
  if (!s.net) return '番号をもらいました。でも、まだだれともつながっていません。';
  if (s.nets === 1) return '同じネットワークの人と番号を教え合って、話してみよう。';
  if (s.gw && !s.gw.ok) return s.gw.num ? `${s.gw.num} 番は、あなたのネットワークの出口ではありません。ルーターの番号をたしかめよう。` : 'ルーターにつながりました。外の人と話すには、「出口の番号」を決めよう。';
  if (s.known < s.nets) return `線は ${s.nets} 個のネットワークにつながっていますが、行き方がわかるのは ${s.known} 個だけです。ルーターどうしが教え合うまで待とう。`;
  if (s.nets < s.allNets) return `ルーターで ${s.nets} 個のネットワークがつながりました。となりのネットワークの人の番号を聞いて、送ってみよう。`;
  return `${s.allNets} 個のネットワークが全部つながりました。これがインターネット＝「ネットワークのネットワーク」です。`;
}

const peerOf = (m) => (m.mine ? m.to : m.from);
const current = () => ui.msgs.filter((m) => m.gen === ui.gen);

function pickPeer(num) {
  ui.peer = num;
  $('toIn').value = num;
  $('sendErr').textContent = '';
  renderChat();
  $('textIn').focus();
}

function renderChat() {
  renderArp();
  const list = current();
  const peers = [...new Set(list.map(peerOf))];
  const lastId = (p) => Math.max(0, ...list.filter((m) => peerOf(m) === p).map((m) => m.id));
  if (ui.peer) ui.read.set(`${ui.gen}:${ui.peer}`, lastId(ui.peer));
  const box = $('peers');
  box.textContent = '';
  for (const p of peers) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = p;
    b.classList.toggle('active', p === ui.peer);
    const read = ui.read.get(`${ui.gen}:${p}`) || 0;
    const n = list.filter((m) => peerOf(m) === p && !m.mine && m.id > read).length;
    if (n) {
      const s = document.createElement('span');
      s.className = 'new';
      s.textContent = `新着${n}`;
      b.append(s);
    }
    b.addEventListener('click', () => pickPeer(p));
    box.append(b);
  }
  const log = $('log');
  log.textContent = '';
  const shown = list.filter((m) => peerOf(m) === ui.peer);
  if (!shown.length) {
    const p = document.createElement('p');
    p.className = 'note';
    p.textContent = ui.peer ? `${ui.peer} 番とのやりとりは、まだありません。` : peers.length ? '上の番号を押すと、その相手とのやりとりが出ます。' : '相手の番号を入れて、メッセージを送ろう。';
    log.append(p);
  }
  for (const m of shown) {
    const d = document.createElement('div');
    d.className = `msg${m.mine ? ' mine' : ''}${m.reason ? ' ng' : ''}`;
    const body = document.createElement('div');
    body.className = 'body';
    body.textContent = m.text;
    const via = document.createElement('div');
    via.className = 'via';
    const names = m.path.map(([, l]) => l).join(' → ');
    via.textContent = m.reason ? `✕ とどきませんでした。${reasonText(m.reason, m.to, (m.path[m.path.length - 1] || [])[1])}`
      : m.path.length === 1 ? `同じ${names}の中` : `通った道：${names}`;
    d.append(body, via);
    const steps = explain(m);
    if (steps.length) {
      const more = document.createElement('details');
      more.className = 'steps';
      more.open = ui.open.has(m.id);
      more.addEventListener('toggle', () => { if (more.open) ui.open.add(m.id); else ui.open.delete(m.id); });
      const sum = document.createElement('summary');
      sum.textContent = 'とどくまでのようす';
      const ol = document.createElement('ol');
      for (const t of steps) { const li = document.createElement('li'); li.textContent = t; ol.append(li); }
      more.append(sum, ol);
      d.append(more);
    }
    log.append(d);
  }
  log.scrollTop = log.scrollHeight;
}

function addMessages(list, animate = true) {
  const known = new Set(ui.msgs.map((m) => m.id));
  const fresh = list.filter((m) => !known.has(m.id));
  if (!fresh.length) return;
  ui.msgs.push(...fresh);
  ui.msgs.sort((a, b) => a.id - b.id);
  const incoming = fresh.filter((m) => !m.mine && m.gen === ui.gen);
  if (incoming.length && !ui.peer) { ui.peer = incoming[0].from; $('toIn').value = ui.peer; }
  renderChat();
  if (!animate) return;
  for (const m of fresh.slice(-3)) {
    map.send(m, m.mine ? 'me' : m.src, m.mine ? m.dst : 'me');
  }
}

$('toIn').addEventListener('input', () => {
  const v = $('toIn').value.normalize('NFKC').replace(/\D/g, ''); // 全角の数字でもよい
  $('toIn').value = v;
  ui.peer = v;
  $('sendErr').textContent = '';
  renderChat();
});

$('chat').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (sending) return;
  const to = $('toIn').value, text = $('textIn').value.trim();
  if (!to) { $('sendErr').textContent = '相手の番号を入れてね。'; $('toIn').focus(); return; }
  if (!text) { $('sendErr').textContent = 'メッセージを書いてね。'; $('textIn').focus(); return; }
  sending = true;
  $('sendErr').textContent = '';
  try {
    const res = await (solo ? soloSend(to, text) : classSend(to, text));
    if (res.error) $('sendErr').textContent = res.error;
    else { $('textIn').value = ''; addMessages([res.msg]); }
  } catch {
    $('sendErr').textContent = '送れませんでした。もう一度ためしてね。';
  }
  sending = false;
});

// ---------- 授業モード ----------

const room = { code: null, auth: null, rev: -1, last: 0, cls: -1, busy: false, fails: 0 };
const inClass = window.parent !== window;

function classCode() {
  for (const get of [() => location.search, () => (inClass ? window.parent.location.search : '')]) {
    try {
      const v = new URLSearchParams(get()).get('code');
      if (/^\d{6}$/.test(v || '')) return v;
    } catch { /* 別のサイトの中に入っているときは読めない */ }
  }
  return null;
}
const storeKey = () => `dtm-net-${room.code}`;
const api = (path, opt = {}) => fetch(`/api/net/${room.code}/${path}`, {
  cache: 'no-store',
  ...opt,
  headers: { ...(room.auth ? { Authorization: `Bearer ${room.auth.token}` } : {}), ...(opt.body ? { 'Content-Type': 'application/json' } : {}) },
});

// このページが受け取った授業の状態を生徒ページ（親）にも渡す。親が別に聞きに行かなくてすむ
function tellParent(state) {
  if (inClass) window.parent.postMessage({ type: 'dtm-class-state', state }, location.origin);
}

function showJoin(message = '') {
  room.auth = null;
  try { sessionStorage.removeItem(storeKey()); } catch { /* なくてもよい */ }
  $('mainView').hidden = true;
  $('joinView').hidden = false;
  $('joinErr').textContent = message;
  $('joinBtn').disabled = false;
}

function enter() {
  Object.assign(room, { rev: -1, last: 0, cls: -1, fails: 0 });
  ui.msgs = [];
  $('joinView').hidden = true;
  $('mainView').hidden = false;
  show(studentView(emptyTopo(), [], 'me'));
  poll();
}

$('joinForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = $('nameIn').value.trim();
  if (!name) { $('joinErr').textContent = 'ニックネームか出席番号を入れてね。'; return; }
  $('joinBtn').disabled = true;
  try {
    const res = await api('join', { method: 'POST', body: JSON.stringify({ name, r: Number($('rowIn').value) || null, c: Number($('colIn').value) || null }) });
    const data = await res.json();
    if (!res.ok) { showJoin(res.status === 404 ? 'この授業は終わっています。' : data.error); return; }
    room.auth = data;
    try { sessionStorage.setItem(storeKey(), JSON.stringify(data)); } catch { /* 読み直すと登録し直しになるだけ */ }
    enter();
  } catch {
    showJoin('つながりませんでした。もう一度ためしてね。');
  }
});

async function poll() {
  if (room.busy || !room.auth || document.hidden) return;
  room.busy = true;
  const auth = room.auth;
  let wait = 300;
  try {
    const res = await api(`me?rev=${room.rev}&last=${room.last}&cls=${room.cls}`);
    if (auth !== room.auth) { room.busy = false; return; }
    if (res.status === 410) { room.busy = false; showJoin('登録がはずれました。もう一度参加してね。'); return; }
    if (res.status === 404) {
      room.busy = false;
      room.auth = null;
      $('conn').textContent = '授業が終わりました。';
      $('textIn').disabled = $('sendBtn').disabled = true;
      tellParent(null);
      return;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const d = await res.json();
    const first = room.rev < 0;
    room.rev = d.rev; room.last = d.last; room.cls = d.cls.updatedAt;
    room.fails = 0;
    $('conn').textContent = '';
    show(d.state);
    addMessages(d.msgs, !first);
    tellParent(d.cls);
  } catch {
    room.fails++;
    if (room.fails >= 2) $('conn').textContent = '接続をやり直しています…';
    wait = Math.min(1500 * room.fails, 10000) + Math.random() * 1000;
  }
  room.busy = false;
  setTimeout(poll, wait);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });

async function classSend(to, text) {
  const res = await api('send', { method: 'POST', body: JSON.stringify({ to, text }) });
  return res.json();
}

// ---------- ひとりで体験 ----------

const STAGES = ['ばらばら', 'となり同士', 'ルーター 1 段目', 'ルーター 2 段目', '全部つながる'];

const soloSet = { arp: false, rt: false, gw: 'off', gwNum: '' };

function soloStart(stage, full = false) {
  const members = Array.from({ length: 16 }, (_, i) => ({ id: i === 4 ? 'me' : `b${i}`, name: i === 4 ? '' : `ロボ${i < 4 ? i + 1 : i}`, at: i, bot: i !== 4 }));
  const topo = emptyTopo();
  let seed = 11; // 番号はいつも同じになるようにする（段階を行き来しても変わらない）
  assignNums(topo, members, { digits: 3, mode: 'random' }, () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; });
  topo.arp = soloSet.arp;
  topo.rt = soloSet.rt && stage > 0;
  if (stage >= 1) makeNets(topo, members, 2);
  topo.gw = stage > 0 ? soloSet.gw : 'off';
  const byNet = topo.rt || topo.gw !== 'off';
  if (byNet) assignNums(topo, members, { digits: 3, mode: 'net' }); // 出口の番号と経路表は、番号の頭がネットワークの番号のときに使える
  for (let i = 1; i < stage; i++) joinStep(topo, 2);
  topo.gen = byNet ? 2 : 1;
  settle(topo);
  if (topo.gw === 'hand' && soloSet.gwNum) members[4].gw = `${topo.gen}:${soloSet.gwNum}`;
  if (full) while (exchange(topo).length);
  solo = { members, topo, stage, id: solo ? solo.id : 1, look: null };
  $('soloBar').hidden = false;
  $('mainView').hidden = false;
  [...$('stageSeg').children].forEach((b, i) => b.classList.toggle('active', i === stage));
  $('gwChk').checked = soloSet.gw !== 'off';
  $('arpChk').checked = soloSet.arp;
  $('rtChk').checked = soloSet.rt;
  $('teachBtn').hidden = !topo.rt || stage < 2;
  $('soloNote').textContent = soloSet.rt || soloSet.gw !== 'off' ? '番号は「ネットワークの番号＋機械の番号」です（例：301 はネットワーク 3 の 1 番目）。' : '';
  show(studentView(topo, members, 'me'));
  if (stage === 0) $('say').textContent = '番号はあるけれど、まだだれともつながっていません。「となり同士」を押してみよう。';
}

$('arpChk').addEventListener('change', () => { soloSet.arp = solo.topo.arp = $('arpChk').checked; show(studentView(solo.topo, solo.members, 'me')); });
$('gwChk').addEventListener('change', () => { soloSet.gw = $('gwChk').checked ? 'hand' : 'off'; soloSet.gwNum = ''; soloStart(solo.stage); });
$('rtChk').addEventListener('change', () => { soloSet.rt = $('rtChk').checked; soloStart(solo.stage); });
$('teachBtn').addEventListener('click', () => {
  const n = exchange(solo.topo).length;
  show(studentView(solo.topo, solo.members, 'me'));
  for (const p of peerPaths(solo.topo)) map.fly(p, { icon: '📒', endIcon: '📒' });
  $('soloNote').textContent = n ? `${n} 台のルーターの経路表が変わりました。` : 'もう新しく覚えることはありません。全部のルーターが、行き方を知っています。';
});

async function soloSend(to, text) {
  const { topo, members } = solo;
  // 前に同じ相手の住所を聞いていれば、もう聞かない
  const post = (src, dest, body) => {
    const r = deliver(topo, members, src, dest);
    if (r.info && r.info.arp) r.info.arp.hit = !!r.arpKey && ui.msgs.some((m) => m.by === src && m.gen === topo.gen && m.key === r.arpKey);
    return { ...r, msg: { id: ++solo.id, gen: topo.gen, at: Date.now(), by: src, key: r.arpKey, src, dst: r.dst, from: topo.nums[src], to: dest, text: body, info: r.info, reason: r.reason, path: r.path.map((id) => [id, label(topo, id)]), mine: src === 'me' } };
  };
  const r = post('me', to, text);
  if (!r.ok && ['self', 'nonet', 'router'].includes(r.reason)) return { error: reasonText(r.reason, to) };
  if (r.ok) {
    const now = solo;
    setTimeout(() => {
      if (solo !== now) return; // 段階を変えたら、返事はとどかない
      const back = post(r.dst, topo.nums.me, botReply(to, text));
      if (back.ok) addMessages([back.msg]);
      else $('sendErr').textContent = `${to} 番にはとどきましたが、返事が帰ってこられませんでした。${reasonText(back.reason, topo.nums.me, back.msg.path[back.msg.path.length - 1][1])}`;
    }, 900 + r.path.length * 350 + (r.info.arp && !r.info.arp.hit ? 2500 : 0));
  }
  return { msg: r.msg };
}

STAGES.forEach((name, i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = name;
  b.addEventListener('click', () => soloStart(i));
  $('stageSeg').append(b);
});

// ---------- はじめる ----------

room.code = classCode();
if (room.code) {
  try { room.auth = JSON.parse(sessionStorage.getItem(storeKey())); } catch { /* 登録からはじめる */ }
  if (room.auth && room.auth.token) enter();
  else showJoin();
}

window.Steps.init('net-of-nets', (v, { entered }) => {
  if (room.code || !entered) return; // 授業モードでは、つながりは先生用ページで変える
if (v.gw && v.gw !== soloSet.gw) { soloSet.gw = v.gw; soloSet.gwNum = ''; }
  if (v.arp) soloSet.arp = v.arp === 'on';
  if (v.rt) soloSet.rt = v.rt !== 'off';
  const stage = v.stage === '' ? (solo ? solo.stage : 0) : Number(v.stage);
  soloStart(stage, v.rt === 'full');
});
