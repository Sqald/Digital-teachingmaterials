'use strict';

/*
 * 2つのさいころの確率（中2 D(2) 確率）
 * 大小2つのさいころを投げるとき、起こりうる場合は 6×6＝36 通りで、どれも同様に確からしい。
 * 和が 7 になるのは 6 通りでいちばん多い。たくさん投げた実験の相対度数と、表から求めた確率をくらべる。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const EVENTS = {
  sum: { name: '出た目の和が □', pick: true },
  same: { name: '同じ目が出る（ゾロ目）', test: (a, b) => a === b },
  six: { name: '少なくとも1つは 6 の目', test: (a, b) => a === 6 || b === 6 },
  even: { name: '2つとも偶数の目', test: (a, b) => a % 2 === 0 && b % 2 === 0 },
  mult: { name: '出た目の積が 6 の倍数', test: (a, b) => (a * b) % 6 === 0 },
};

const emptyPairs = () => Array.from({ length: 7 }, () => Array(7).fill(0));
const state = { pairs: emptyPairs(), total: 0, last: null, event: 'sum', sum: 7, guess: null };
const lesson = { theory: 'show', table: 'show', answer: 'show' };

const plane = new Plane($('plane'), { equal: false, xmin: 1.2, xmax: 12.8, ymin: 0, ymax: 0.25, xStep: 1, yStep: 0.05, xLabel: '和', yLabel: '相対度数', pad: { l: 44, r: 12, t: 22, b: 26 } });

const ways = (s) => 6 - Math.abs(s - 7);
const test = (a, b) => (state.event === 'sum' ? a + b === state.sum : EVENTS[state.event].test(a, b));
const favorable = () => { let n = 0; for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (test(a, b)) n++; return n; };

function gcd(a, b) { return b ? gcd(b, a % b) : a; }
const frac = (n, d) => { const g = gcd(n, d); return `${n / g}/${d / g}`; };

function roll(n) {
  for (let i = 0; i < n; i++) {
    const a = 1 + Math.floor(Math.random() * 6), b = 1 + Math.floor(Math.random() * 6);
    state.pairs[a][b]++;
    state.total++;
    state.last = [a, b];
  }
}
// 和ごとの回数と、調べることが起こった回数（大小の目の組ごとの記録から数える）
function sumCounts() {
  const c = Array(13).fill(0);
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) c[a + b] += state.pairs[a][b];
  return c;
}
function hits() {
  let n = 0;
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (test(a, b)) n += state.pairs[a][b];
  return n;
}
function clearRecord() { state.pairs = emptyPairs(); state.total = 0; state.last = null; }

function drawDie(canvas, v, color) {
  const r = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = r.width * dpr; canvas.height = r.height * dpr;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, r.width, r.height);
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(3, 3, r.width - 6, r.height - 6, 9);
  ctx.fill(); ctx.stroke();
  if (!v) return;
  const P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[v];
  ctx.fillStyle = v === 1 ? COLORS.red : COLORS.ink;
  for (const [x, y] of P) {
    ctx.beginPath();
    ctx.arc(r.width / 2 + x * r.width * 0.25, r.height / 2 + y * r.height * 0.25, v === 1 ? 6 : 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function draw() {
  const rel = sumCounts().map((c) => (state.total ? c / state.total : 0));
  const ymax = Math.max(0.2, ...rel.slice(2)) * 1.12;
  plane.setView({ ymax, yStep: ymax > 0.5 ? 0.1 : 0.05 });
  plane.begin();
  plane.grid();
  plane.axes();
  for (let s = 2; s <= 12; s++) {
    const hl = state.event === 'sum' && s === state.sum;
    plane.rect(s - 0.35, 0, s + 0.35, rel[s], { fill: hl ? 'rgba(226,112,58,0.55)' : 'rgba(31,122,209,0.45)', stroke: hl ? COLORS.warm : COLORS.main, width: 1.5 });
    if (lesson.theory === 'show') {
      const p = ways(s) / 36;
      plane.segment(s - 0.45, p, s + 0.45, p, { color: COLORS.red, width: 3 });
    }
  }
  if (lesson.theory === 'show') plane.func((x) => (x >= 2 && x <= 12 ? (6 - Math.abs(x - 7)) / 36 : NaN), { color: 'rgba(208,64,43,0.35)', width: 1.5, dash: [4, 4] });
}
const redraw = redrawer(draw);

function update() {
  drawDie($('die1'), state.last && state.last[0], COLORS.main);
  drawDie($('die2'), state.last && state.last[1], COLORS.second);
  $('last').innerHTML = state.last ? `大 <b>${state.last[0]}</b>　小 <b>${state.last[1]}</b>　和 <b>${state.last[0] + state.last[1]}</b>` : 'まだ投げていません';
  $('total').textContent = `（${state.total} 回）`;
  $('theoryLegend').hidden = lesson.theory !== 'show';
  // 予想
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.g === state.guess)));
  const gr = $('guessResult');
  gr.className = 'result';
  gr.textContent = '';
  if (state.guess && lesson.answer === 'show') {
    const ok = state.guess === '7';
    gr.textContent = ok ? '正解！ 7 は 6 通り' : 'ちがうよ。表で数えてみよう';
    gr.classList.add(ok ? 'ok' : 'ng');
  } else if (state.guess) gr.textContent = '実験して確かめよう';
  // 事象
  $('eventSel').value = state.event;
  const name = state.event === 'sum' ? `出た目の和が ${state.sum}` : EVENTS[state.event].name;
  const fav = favorable();
  const hidden = lesson.answer !== 'show';
  $('readout').innerHTML = `${name}<br>実験：${state.total} 回中 ${hits()} 回（相対度数 ${state.total ? fmt(hits() / state.total, 3) : '−'}）<br>確率：<b></b>`;
  hideable($('readout').querySelector('b'), `${fav}/36 ＝ ${frac(fav, 36)}（≒ ${fmt(fav / 36, 3)}）`, hidden);
  // 表
  $('tableBox').hidden = lesson.table === 'hide';
  const t = $('table');
  t.innerHTML = '';
  const head = document.createElement('tr');
  head.innerHTML = '<th>大＼小</th>' + [1, 2, 3, 4, 5, 6].map((b) => `<th class="d2">${b}</th>`).join('');
  t.append(head);
  for (let a = 1; a <= 6; a++) {
    const tr = document.createElement('tr');
    tr.innerHTML = `<th class="d1">${a}</th>`;
    for (let b = 1; b <= 6; b++) {
      const td = document.createElement('td');
      td.textContent = state.event === 'sum' || state.event === 'mult' ? (state.event === 'sum' ? a + b : a * b) : `${a},${b}`;
      if (lesson.table === 'hideY') {
        td.classList.add('hidden', 'reveal');
        td.addEventListener('click', () => td.classList.remove('hidden', 'reveal'));
      } else if (test(a, b) && !hidden) td.classList.add('hit');
      tr.append(td);
    }
    t.append(tr);
  }
  $('tableNote').textContent = lesson.table === 'hideY' ? '（押すと開きます）' : '';
  redraw();
}

// ---------- 操作 ----------

for (const [id, e] of Object.entries(EVENTS)) {
  if (id === 'sum') {
    for (let s = 2; s <= 12; s++) {
      const o = document.createElement('option');
      o.value = `sum${s}`;
      o.textContent = `出た目の和が ${s}`;
      $('eventSel').append(o);
    }
  } else {
    const o = document.createElement('option');
    o.value = id;
    o.textContent = e.name;
    $('eventSel').append(o);
  }
}
const origUpdate = update;
// select の value は sumN の形なので、表示のときに合わせる
function syncSelect() { $('eventSel').value = state.event === 'sum' ? `sum${state.sum}` : state.event; }
$('eventSel').addEventListener('change', (e) => {
  const v = e.target.value;
  if (v.startsWith('sum')) { state.event = 'sum'; state.sum = Number(v.slice(3)); } else state.event = v;
  refresh();
});
function refresh() { origUpdate(); syncSelect(); }
document.querySelectorAll('[data-n]').forEach((b) => b.addEventListener('click', () => { roll(Number(b.dataset.n)); refresh(); }));
$('resetBtn').addEventListener('click', () => { clearRecord(); refresh(); });
document.querySelectorAll('#guess button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; refresh(); }));

new ResizeObserver(redraw).observe($('plane'));
refresh();

// ---------- 授業の流れ ----------
window.Steps.init('two-dice', (v, { entered }) => {
  if (entered) {
    if (v.event) {
      if (v.event.startsWith('sum')) { state.event = 'sum'; state.sum = Number(v.event.slice(3)); } else state.event = v.event;
    }
    if (v.reset) clearRecord();
    state.guess = null;
  }
  $('eventSel').disabled = !!v.eventLock;
  lesson.theory = v.theory;
  lesson.table = v.table;
  lesson.answer = v.answer;
  refresh();
});
