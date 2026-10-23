'use strict';

/*
 * 母平均の推定・信頼区間（数学B (2) 統計的な推測）
 * 母集団（母平均 m、母標準偏差 σ）から大きさ n の標本をとり、標本平均 X̄ を求める。
 *   信頼度 95% の信頼区間：X̄ − 1.96 σ/√n ≦ m ≦ X̄ ＋ 1.96 σ/√n（99% なら 2.58）
 * 標本を何度もとって区間を作ると、およそ 95%（99%）の区間が m をふくむ。
 * σ は「わかっている」として計算する（教科書の例と同じ）。母集団は正規分布にしたがう数で作る。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const POP = { m: 7.0, sigma: 1.2, unit: '時間', name: 'ある県の高校生全員の、1日の睡眠時間' };
const Z = { 95: 1.96, 99: 2.58 };
const MAXK = 100;
const state = { n: 25, conf: 95, list: [], showMu: true };
const lesson = { answer: 'show' };
const plane = new Plane($('plane'), { equal: false, xmin: 5.5, xmax: 8.5, ymin: 0, ymax: MAXK + 1, xStep: 0.5, yStep: 10, xLabel: POP.unit, yLabel: '', pad: { l: 12, r: 12, t: 12, b: 26 } });
const rand = Math.random;

function gauss() {
  let u = 0, v = 0;
  while (u === 0) u = rand();
  while (v === 0) v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
function sample() {
  let s = 0;
  for (let i = 0; i < state.n; i++) s += POP.m + POP.sigma * gauss();
  const xbar = s / state.n;
  const e = (Z[state.conf] * POP.sigma) / Math.sqrt(state.n);
  return { xbar, lo: xbar - e, hi: xbar + e, n: state.n, conf: state.conf };
}
const hit = (it) => it.lo <= POP.m && POP.m <= it.hi;

function draw() {
  // 区間がはみ出さないように、標本の大きさに合わせて横の範囲を決める
  const e = (Z[state.conf] * POP.sigma) / Math.sqrt(state.n);
  const half = Math.max(1, e * 2.6);
  plane.setView({ xmin: POP.m - half, xmax: POP.m + half, xStep: half > 2 ? 1 : half > 1.2 ? 0.5 : 0.25 });
  plane.begin();
  plane.grid();
  plane.axes({ ox: plane.r.xmin, yFormat: () => '' });
  const list = state.list.slice(-MAXK);
  list.forEach((it, i) => {
    const y = list.length - i; // 新しいものが上
    const ok = hit(it) || !state.showMu;
    const col = ok ? COLORS.main : COLORS.red;
    plane.segment(it.lo, y, it.hi, y, { color: col, width: list.length > 60 ? 1.6 : 2.5 });
    plane.point(it.xbar, y, { r: list.length > 60 ? 1.8 : 3, color: col });
  });
  if (state.showMu) {
    plane.segment(POP.m, 0, POP.m, plane.r.ymax, { color: COLORS.second, width: 2.5 });
    plane.text(`母平均 m ＝ ${fmt(POP.m, 1)}`, POP.m, plane.r.ymax, { dx: 6, dy: 10, bold: true, color: COLORS.second, size: 13 });
  }
}
const redraw = redrawer(draw);

function update() {
  $('story').textContent = `${POP.name}（母集団）から、n 人を無作為に選んで平均を調べる。母標準偏差は σ ＝ ${POP.sigma} ${POP.unit}とわかっているとする。`;
  $('nRange').value = state.n; $('nVal').textContent = state.n;
  $('nRange').disabled = !!lesson.lock;
  document.querySelectorAll('#confSeg button').forEach((b) => { b.classList.toggle('active', Number(b.dataset.c) === state.conf); b.disabled = !!lesson.lock; });
  $('muChk').checked = state.showMu;
  const hidden = lesson.answer !== 'show';
  const z = Z[state.conf];
  const e = (z * POP.sigma) / Math.sqrt(state.n);
  const it = state.list[state.list.length - 1];
  $('last').innerHTML = it
    ? `最後の標本（n ＝ ${it.n}）：標本平均 X̄ ＝ ${fmt(it.xbar, 3)}<br>${fmt(it.xbar, 3)} ± ${z} × ${POP.sigma}/√${it.n}<br>→ ${fmt(it.lo, 3)} ≦ m ≦ ${fmt(it.hi, 3)}`
    : `まだ標本をとっていません。<br>区間の幅の半分：${z} × ${POP.sigma}/√${state.n} ＝ ${fmt(e, 3)}`;
  const list = state.list;
  const k = list.filter(hit).length;
  $('readout').innerHTML = `とった区間 ${list.length} 本<br>m をふくむ区間：<b></b><br>区間の幅（n ＝ ${state.n}）：${fmt(2 * e, 3)} ${POP.unit}`;
  hideable($('readout').querySelector('b'), list.length ? `${k} 本（${fmt((k / list.length) * 100, 1)}%）` : '−', hidden || !state.showMu);
  redraw();
}

// ---------- 操作 ----------
document.querySelectorAll('[data-m]').forEach((b) => b.addEventListener('click', () => {
  for (let i = 0; i < Number(b.dataset.m); i++) state.list.push(sample());
  if (state.list.length > 1000) state.list.splice(0, state.list.length - 1000);
  update();
}));
$('resetBtn').addEventListener('click', () => { state.list = []; update(); });
$('nRange').addEventListener('input', (e) => { state.n = Number(e.target.value); update(); });
document.querySelectorAll('#confSeg button').forEach((b) => b.addEventListener('click', () => { state.conf = Number(b.dataset.c); update(); }));
$('muChk').addEventListener('change', (e) => { state.showMu = e.target.checked; update(); });
new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('confidence-interval', (v, { entered }) => {
  if (entered) {
    const n = Number(v.n);
    if (v.n !== null && v.n !== '' && Number.isFinite(n)) state.n = Math.max(5, Math.min(200, Math.round(n / 5) * 5));
    const c = Number(v.conf);
    if (c === 95 || c === 99) state.conf = c;
    if (v.reset) state.list = [];
    state.showMu = v.mu !== false;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
