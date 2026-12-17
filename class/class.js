'use strict';

// 生徒側：授業の状態を数秒おきに確認して、先生が選んだ教材を表示する。

const POLL_MS = 3000;
const FED_MS = 25000; // 教材のほうから授業の状態がとどいている間
const CODE_RE = /^\d{6}$/;

const $ = (id) => document.getElementById(id);
const frame = $('frame');

const room = {
  code: null,
  material: undefined, // 表示中の教材 id（null は待機）
  view: null,          // 授業の流れの今のステップ（教材ページに渡す）
  viewKey: '',
  updatedAt: 0,        // 最後に受け取った授業の状態の時刻
  timer: 0,
  failures: 0,
};

function codeFromUrl() {
  const q = new URLSearchParams(location.search).get('code');
  if (q && CODE_RE.test(q)) return q;
  const m = location.pathname.match(/^\/c\/(\d{6})\/?$/);
  return m ? m[1] : null;
}

function showJoin(message = '') {
  clearTimeout(room.timer);
  room.code = null;
  room.material = undefined;
  room.view = null;
  room.viewKey = '';
  frame.hidden = true;
  frame.removeAttribute('src');
  $('roomView').hidden = true;
  $('joinView').hidden = false;
  $('joinError').textContent = message;
  $('joinBtn').disabled = false;
  if (location.pathname !== '/class/' || location.search) history.replaceState(null, '', '/class/');
  document.title = '授業に参加 | デジタル教材';
  $('codeInput').focus();
}

// since を付けると、サーバは変わるまで（最長 20 秒）待ってから返す
async function fetchState(code, since, signal) {
  const res = await fetch(`/api/classes/${code}${since ? `?since=${since}` : ''}`, { cache: 'no-store', signal });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

async function join(code) {
  $('joinBtn').disabled = true;
  $('joinError').textContent = '';
  let state;
  try {
    state = await fetchState(code);
  } catch {
    showJoin('つながりませんでした。もう一度ためしてね。');
    return;
  }
  if (!state) {
    showJoin('その授業コードは見つかりませんでした。');
    return;
  }
  room.code = code;
  room.failures = 0;
  history.replaceState(null, '', `/class/?code=${code}`);
  $('roomCode').textContent = code;
  $('joinView').hidden = true;
  $('roomView').hidden = false;
  apply(state);
  schedule();
}

function apply(state) {
  room.updatedAt = state.updatedAt || 0;
  if (state.material !== room.material) {
    room.material = state.material;
    const m = (window.MATERIALS || []).find((x) => x.id === state.material);
    if (m) {
      frame.src = m.path;
      frame.hidden = false;
      $('waiting').hidden = true;
      $('roomTitle').textContent = m.title;
      document.title = `${m.title} | 授業`;
    } else {
      frame.hidden = true;
      frame.removeAttribute('src');
      $('waiting').hidden = false;
      $('roomTitle').textContent = '';
      document.title = '授業 | デジタル教材';
    }
  }
  const view = state.view || null;
  const key = JSON.stringify(view);
  if (key !== room.viewKey) {
    room.view = view;
    room.viewKey = key;
    sendView();
  }

  const focus = !!state.focus;
  $('focus').hidden = !focus;
  frame.inert = focus;
  if (focus && document.activeElement === frame) frame.blur();
}

// 教材ページへ、授業の流れの今のステップを渡す（読み込み中なら、準備ができたときに渡す）
function sendView() {
  if (frame.hidden || !frame.contentWindow) return;
  frame.contentWindow.postMessage({ type: 'dtm-view', view: room.view }, location.origin);
}
window.addEventListener('message', (e) => {
  if (e.origin !== location.origin || e.source !== frame.contentWindow) return;
  if (e.data && e.data.type === 'dtm-ready') sendView();
  // サーバとやりとりする教材（net-of-nets）は、授業の状態もいっしょに受け取って渡してくれる。
  // その間は、ここから聞きに行く回数をへらす（教材が止まっても 25 秒後にはもとのやり方にもどる）
  if (e.data && e.data.type === 'dtm-class-state' && room.code) {
    const state = e.data.state;
    if (!state) { schedule(0); return; }
    if (state.code !== room.code || state.updatedAt < room.updatedAt) return;
    const before = room.material;
    room.failures = 0;
    setStatus('');
    apply(state);
    schedule(room.material === before ? FED_MS : POLL_MS);
  }
});

function setStatus(text, bad = false) {
  const el = $('roomStatus');
  el.textContent = text;
  el.classList.toggle('bad', bad);
}

function schedule(delay = POLL_MS) {
  clearTimeout(room.timer);
  if (room.waiting) { room.waiting.abort(); room.waiting = null; }
  room.timer = setTimeout(poll, delay);
}

async function poll() {
  const code = room.code;
  // 画面が見えていない間は聞きに行かない（見えたときに、すぐ聞き直す）
  if (!code || document.visibilityState === 'hidden') return;
  const ctl = room.waiting = new AbortController();
  const began = Date.now(), since = room.updatedAt;
  try {
    const state = await fetchState(code, since, ctl.signal);
    if (code !== room.code || ctl !== room.waiting) return;
    room.waiting = null;
    if (!state) {
      showJoin('授業が終わりました。');
      return;
    }
    room.failures = 0;
    setStatus('');
    if ((state.updatedAt || 0) >= room.updatedAt) apply(state);
  } catch {
    if (ctl !== room.waiting) return; // 自分でやめた分
    room.waiting = null;
    room.failures++;
    if (room.failures >= 2) setStatus('接続をやり直しています…', true);
  }
  // すぐ返ってきたのに変わっていなければ、待ってくれないサーバなので間をあける
  const quick = Date.now() - began < 1000 && room.updatedAt === since;
  schedule(room.failures ? Math.min(POLL_MS * (1 + room.failures), 15000) : quick ? POLL_MS : 200);
}

// 教材ページの「← もくじ」は授業中は不要なので隠す（同じサイト内なので触れる）
frame.addEventListener('load', () => {
  try {
    const link = frame.contentDocument.querySelector('.back-link');
    if (link) link.remove();
  } catch {
    /* 別サイトのページなら何もしない */
  }
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && room.code) schedule(0);
});

$('codeInput').addEventListener('input', (e) => {
  e.target.value = e.target.value.replace(/\D/g, '').slice(0, 6);
});

$('joinForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const code = $('codeInput').value.trim();
  if (!CODE_RE.test(code)) {
    $('joinError').textContent = '6けたの数字を入れてね。';
    return;
  }
  join(code);
});

$('leaveBtn').addEventListener('click', () => showJoin());

const initial = codeFromUrl();
if (initial) {
  $('codeInput').value = initial;
  $('joinView').hidden = false;
  join(initial);
} else {
  showJoin();
}
