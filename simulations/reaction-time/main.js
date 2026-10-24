'use strict';

/*
 * 刺激と反応（中2 理2-(3) 動物の体のつくりとはたらき）
 * ものさしが落ちはじめたのを見てつかむ。落ちた距離 d から、反応にかかった時間 t ＝ √(2d ÷ g) を求める（g ＝ 9.8 m/s²）。
 * 実際にボタン（またはスペースキー）でつかむと、反応時間をはかって記録する。
 * 何人かで手をつないで刺激を伝えると、1人あたりの時間 ＝ 全体の時間 ÷ 人数。
 * 刺激 → 感覚器官（目・皮ふ）→ 感覚神経 → せきずい → 脳 → せきずい → 運動神経 → 筋肉。反射は脳を通らないので速い。
 */

const { hideable, fmt, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);
const g = 9.8;
const state = { phase: 'idle', t0: 0, drop: 0, rec: [], d: 15, n: 20, T: 5, early: false };
const lesson = { answer: 'show', lock: false };
const tOf = (cm) => Math.sqrt((2 * cm) / 100 / g);
let timer = null;

const cv = $('scene'), ctx = cv.getContext('2d');
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  const c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height;
  c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, H);
  const pxcm = (H * 0.8) / 32, x = W * 0.45, top0 = H * 0.06;
  let cm = 0;
  if (state.phase === 'fall') cm = Math.min(32, 0.5 * g * ((performance.now() - state.t0) / 1000) ** 2 * 100);
  else if (state.phase === 'done') cm = state.drop;
  // ものさし
  const top = top0 + cm * pxcm;
  c.fillStyle = '#f4e6b0'; c.strokeStyle = '#8a7a4a'; c.lineWidth = 1.5; c.fillRect(x - 22, top, 44, 32 * pxcm); c.strokeRect(x - 22, top, 44, 32 * pxcm);
  c.fillStyle = '#1f2933'; c.font = `11px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'middle';
  for (let k = 0; k <= 30; k++) { const y = top + 32 * pxcm - (k + 1) * pxcm; c.fillRect(x - 22, y, k % 5 ? 8 : 14, 1); if (k % 5 === 0) c.fillText(String(k), x - 4, y); }
  // 手（ものさしの 0 の位置で待つ）
  const hy = top0 + 31 * pxcm;
  c.fillStyle = state.phase === 'done' ? '#e8a87c' : 'rgba(232,168,124,0.7)';
  c.beginPath(); c.ellipse(x - 34, hy, 14, 22, 0, 0, Math.PI * 2); c.fill(); c.beginPath(); c.ellipse(x + 34, hy, 14, 22, 0, 0, Math.PI * 2); c.fill();
  if (state.phase === 'done') { c.fillStyle = '#d0402b'; c.font = `700 16px ${FONT}`; c.fillText(`${fmt(state.drop, 1)} cm 落ちた → ${fmt(tOf(state.drop), 3)} 秒`, x + 60, hy); }
  // 目のマーク
  c.font = `28px ${FONT}`; c.textAlign = 'center'; c.fillText('👀', W * 0.82, H * 0.2);
  if (state.phase === 'fall') requestAnimationFrame(draw);
}

function start() {
  if (state.phase === 'wait' || state.phase === 'fall') return;
  state.phase = 'wait'; state.early = false;
  $('msg').textContent = 'ものさしが落ちたら、すぐにつかもう…';
  timer = setTimeout(() => { state.phase = 'fall'; state.t0 = performance.now(); draw(); }, 1000 + Math.random() * 2000);
  draw();
}
function grab() {
  if (state.phase === 'wait') { clearTimeout(timer); state.phase = 'idle'; $('msg').textContent = 'フライング！　落ちるのを見てからつかもう'; draw(); return; }
  if (state.phase !== 'fall') return;
  const t = (performance.now() - state.t0) / 1000;
  const cm = Math.min(32, 0.5 * g * t * t * 100);
  state.phase = 'done'; state.drop = cm;
  if (cm >= 32) $('msg').textContent = 'つかめなかった…（ものさしが落ちてしまった）';
  else { state.rec.push(cm); $('msg').textContent = `反応時間 ${fmt(t, 3)} 秒`; }
  update();
}
function update() {
  const hidden = lesson.answer !== 'show';
  $('tbl').innerHTML = state.rec.length ? `<tr><th>回</th>${state.rec.map((_, i) => `<th>${i + 1}</th>`).join('')}<th>平均</th></tr><tr><th>距離</th>${state.rec.map((d) => `<td>${fmt(d, 1)} cm</td>`).join('')}<td>${fmt(state.rec.reduce((a, b) => a + b, 0) / state.rec.length, 1)} cm</td></tr><tr><th>時間</th>${state.rec.map((d) => `<td>${fmt(tOf(d), 3)}</td>`).join('')}<td>${fmt(tOf(state.rec.reduce((a, b) => a + b, 0) / state.rec.length), 3)} 秒</td></tr>` : '<tr><td>「はじめる」を押して、ものさしが落ちたら「つかむ！」を押そう。結果がここに記録されます。</td></tr>';
  $('dR').value = state.d; $('dV').textContent = `${fmt(state.d, 1)} cm`;
  $('calc').innerHTML = `d ＝ ½ g t² より　t ＝ √(2d ÷ g)<br>t ＝ √(2 × ${fmt(state.d / 100, 3)} ÷ 9.8) ＝ <b></b>`;
  hideable($('calc').querySelector('b'), `${fmt(tOf(state.d), 3)} 秒`, hidden);
  $('nR').value = state.n; $('nV').textContent = `${state.n} 人`; $('TR').value = state.T; $('TV').textContent = `${fmt(state.T, 1)} 秒`;
  $('nR').disabled = $('TR').disabled = lesson.lock;
  $('chain').innerHTML = `1人あたり ＝ ${fmt(state.T, 1)} ÷ ${state.n} ＝ <b></b><br><small>刺激（手をにぎられる）→ 皮ふ → 感覚神経 → せきずい → 脳 → せきずい → 運動神経 → 筋肉</small><br><small>反射（熱い物にふれて手を引っこめるなど）は、せきずいから直接命令が出るので、もっと速い</small>`;
  hideable($('chain').querySelector('b'), `${fmt(state.T / state.n, 3)} 秒`, hidden);
  draw();
}
$('startBtn').addEventListener('click', start);
$('grabBtn').addEventListener('click', grab);
window.addEventListener('keydown', (e) => { if (e.code === 'Space' && !(e.target instanceof HTMLInputElement)) { e.preventDefault(); if (state.phase === 'fall' || state.phase === 'wait') grab(); else start(); } });
$('dR').addEventListener('input', (e) => { state.d = Number(e.target.value); update(); });
$('nR').addEventListener('input', (e) => { state.n = Number(e.target.value); update(); });
$('TR').addEventListener('input', (e) => { state.T = Number(e.target.value); update(); });
new ResizeObserver(draw).observe(document.querySelector('.sim'));
update();

window.Steps.init('reaction-time', (v, { entered }) => {
  if (entered && v.clear) state.rec = [];
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
