'use strict';

/*
 * 誕生日が同じ人がいる確率（数A (2) 確率・余事象）
 * P(n) ＝ 1 − (365 × 364 × … × (365 − n ＋ 1)) ÷ 365ⁿ（1 年 365 日、どの日も同じ確率とする）。23 人で約 50.7％。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { n: 23, days: null, trials: null };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 80, ymin: 0, ymax: 1, pad: { l: 44, r: 12, t: 10, b: 26 } });
const P = (n) => { let q = 1; for (let k = 0; k < n; k++) q *= (365 - k) / 365; return 1 - q; };
const MD = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
function draw() {
  const hidden = lesson.answer !== 'show';
  plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0, xFormat: () => '', yFormat: () => '' });
  const { ctx } = plane;
  ctx.save(); ctx.font = `11px ${Plot.FONT}`; ctx.fillStyle = COLORS.soft; ctx.textAlign = 'right';
  for (let p = 0; p <= 1; p += 0.25) ctx.fillText(`${p * 100}％`, plane.pad.l - 4, plane.Y(p) + 4);
  ctx.textAlign = 'center'; for (let n = 0; n <= 80; n += 10) ctx.fillText(`${n}人`, plane.X(n), plane.h - 6);
  ctx.restore();
  plane.func(() => 0.5, { color: COLORS.soft, width: 1.5, dash: [5, 4] });
  if (!hidden) { const pts = []; for (let n = 1; n <= 80; n++) pts.push([n, P(n)]); plane.poly(pts, { color: COLORS.main, width: 3 }); plane.point(state.n, P(state.n), { r: 7, color: COLORS.warm, label: `${state.n}人：${fmt(P(state.n) * 100, 1)}％` }); }
  else plane.segment(state.n, 0, state.n, 1, { color: COLORS.warm, width: 2, dash: [4, 4] });
  if (state.trials) plane.point(state.n, state.trials.rate, { r: 6, color: COLORS.red, hollow: true, label: `1000 クラスでは ${fmt(state.trials.rate * 100, 1)}％`, dy: 20 });
  drawCal();
}
function drawCal() {
  const c = $('cal'), r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  c.width = Math.max(1, r.width * dpr); c.height = Math.max(1, r.height * dpr);
  const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, cw = (W - 40) / 31, ch = H / 12.5;
  x.clearRect(0, 0, W, H);
  const cnt = new Array(365).fill(0); if (state.days) for (const d of state.days) cnt[d]++;
  let d = 0;
  for (let m = 0; m < 12; m++) {
    x.fillStyle = '#5b6672'; x.font = `10px ${Plot.FONT}`; x.textAlign = 'right'; x.fillText(`${m + 1}月`, 34, ch * (m + 0.75));
    for (let k = 0; k < MD[m]; k++, d++) {
      x.fillStyle = cnt[d] >= 2 ? '#d0402b' : cnt[d] === 1 ? '#1f7ad1' : '#eef1f4';
      x.fillRect(40 + k * cw + 1, ch * m + 2, cw - 2, ch - 3);
    }
  }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', n = state.n;
  $('nR').value = n; $('nV').textContent = `${n} 人`; $('nR').disabled = lesson.lock;
  let q = 1; for (let k = 0; k < n; k++) q *= (365 - k) / 365;
  const pairs = (n * (n - 1)) / 2, dup = state.days ? state.days.length - new Set(state.days).size : 0;
  $('calc').innerHTML = `全員ちがう確率 ＝ 365/365 × 364/365 × … × ${365 - n + 1}/365 ＝ ${fmt(q, 4)}<br>同じ誕生日の 2 人がいる確率 ＝ 1 − ${fmt(q, 4)} ＝ <b></b><br>2 人の組の数：<sub>${n}</sub>C<sub>2</sub> ＝ ${pairs} 組${state.days ? `<br>ためしたクラス：同じ日の人が ${dup ? 'いた' : 'いなかった'}` : ''}${state.trials ? `<br>1000 クラス中 ${state.trials.hit} クラス（${fmt(state.trials.rate * 100, 1)}％）で同じ誕生日の人がいた` : ''}`;
  hideable($('calc').querySelector('b'), `${fmt((1 - q) * 100, 2)}％`, hidden);
  redraw();
}
const randomClass = () => Array.from({ length: state.n }, () => Math.floor(Math.random() * 365));
$('oneBtn').addEventListener('click', () => { state.days = randomClass(); update(); });
$('manyBtn').addEventListener('click', () => { let hit = 0; for (let t = 0; t < 1000; t++) { const d = randomClass(); if (new Set(d).size < d.length) hit++; } state.trials = { hit, rate: hit / 1000 }; update(); });
$('nR').addEventListener('input', (e) => { state.n = Number(e.target.value); state.days = null; state.trials = null; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('birthday-problem', (v, { entered }) => {
  if (entered) { const n = Number(v.n); if (v.n !== null && v.n !== '' && Number.isFinite(n)) state.n = Math.max(2, Math.min(80, Math.round(n))); state.days = null; state.trials = null; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
