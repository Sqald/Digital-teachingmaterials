'use strict';

/*
 * 常用対数と桁数（数Ⅱ (5) 指数関数・対数関数）
 * log₁₀ aⁿ ＝ n log₁₀ a。整数部分 ＋ 1 が桁数、10^(小数部分) の整数部分が最高位の数字。
 * aⁿ そのものは BigInt で計算して確かめる。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { a: 2, n: 100 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 200, ymin: 0, ymax: 70, pad: { l: 40, r: 12, t: 8, b: 24 } });
const big = () => (BigInt(state.a) ** BigInt(state.n)).toString();
function drawScale() {
  const c = $('scale'), r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  c.width = Math.max(1, r.width * dpr); c.height = Math.max(1, r.height * dpr);
  const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, L = 20, R = W - 20, X = (v) => L + Math.log10(v) * (R - L), hidden = lesson.answer !== 'show';
  x.clearRect(0, 0, W, H);
  x.strokeStyle = '#1f2933'; x.lineWidth = 2; x.beginPath(); x.moveTo(L, 60); x.lineTo(R, 60); x.stroke();
  for (let d = 1; d <= 10; d++) { x.fillStyle = d % 2 ? '#eef1f4' : '#f8f9fa'; if (d < 10) x.fillRect(X(d), 30, X(d + 1) - X(d), 30); x.beginPath(); x.moveTo(X(d), 52); x.lineTo(X(d), 68); x.stroke(); x.fillStyle = '#1f2933'; x.font = `700 13px ${Plot.FONT}`; x.textAlign = 'center'; x.fillText(String(d), X(d), 84); if ([1, 2, 3, 5, 10].includes(d)) { x.fillStyle = '#5b6672'; x.font = `10px ${Plot.FONT}`; x.fillText(fmt(Math.log10(d), 4), X(d), 100); } }
  const lg = state.n * Math.log10(state.a), f = lg - Math.floor(lg);
  x.fillStyle = COLORS.red; x.beginPath(); x.moveTo(L + f * (R - L), 56); x.lineTo(L + f * (R - L) - 7, 42); x.lineTo(L + f * (R - L) + 7, 42); x.fill();
  x.font = `700 12px ${Plot.FONT}`; x.fillText(hidden ? '小数部分 ？' : `小数部分 ${fmt(f, 4)}`, L + f * (R - L), 24);
}
function draw() {
  drawScale();
  const hidden = lesson.answer !== 'show', la = Math.log10(state.a), maxD = Math.floor(200 * la) + 1;
  plane.setView({ xmin: 0, xmax: 200, ymin: 0, ymax: maxD * 1.08 });
  plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0 });
  if (!hidden) plane.func((n) => n * la + 1, { color: 'rgba(31,122,209,0.4)', width: 1.5, dash: [5, 4] });
  const pts = []; for (let n = 1; n <= 200; n++) pts.push([n, Math.floor(n * la) + 1]);
  for (let i = 0; i < pts.length; i++) plane.segment(pts[i][0] - 0.5, pts[i][1], pts[i][0] + 0.5, pts[i][1], { color: COLORS.main, width: 2 });
  const d = Math.floor(state.n * la) + 1;
  plane.point(state.n, d, { r: 7, color: COLORS.warm, label: hidden ? '?' : `${d} 桁` });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', { a, n } = state, la = Math.log10(a), lg = n * la, I = Math.floor(lg), f = lg - I, lead = Math.floor(10 ** f + 1e-12), s = big();
  $('aR').value = a; $('nR').value = n; $('aV').textContent = a; $('nV').textContent = n; $('aR').disabled = lesson.lock;
  $('calc').innerHTML = `log₁₀ ${a}<sup>${n}</sup> ＝ ${n} × log₁₀ ${a} ＝ ${n} × ${fmt(la, 4)} ＝ ${fmt(lg, 4)}<br>桁数 ＝ ${I} ＋ 1 ＝ <b></b><br>10<sup>${fmt(f, 4)}</sup> ＝ ${fmt(10 ** f, 4)} → 最高位の数字：<span></span><br>${a}<sup>${n}</sup> ≈ ${fmt(10 ** f, 4)} × 10<sup>${I}</sup>`;
  hideable($('calc').querySelector('b'), `${I + 1} 桁`, hidden);
  hideable($('calc').querySelector('span'), String(lead), hidden);
  $('num').textContent = hidden ? `${a}^${n} ＝ ？` : `${a}^${n} ＝ ${s}（${s.length} 桁、最高位 ${s[0]}）`;
  redraw();
}
for (const k of ['a', 'n']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('common-log', (v, { entered }) => {
  if (entered) for (const k of ['a', 'n']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = Math.round(x); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
