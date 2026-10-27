'use strict';

/*
 * 加熱曲線と状態変化のエネルギー（化学基礎 (2) 物質の状態）
 * −20℃ の氷 → 0℃ 融解 → 100℃ 沸騰 → 120℃ の水蒸気。1 気圧、比熱・融解熱・蒸発熱は一定とする。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const C_ICE = 2.1, C_W = 4.18, C_ST = 2.0, LF = 334, LV = 2257;
const state = { q: 0.05, m: 100 };
const lesson = { answer: 'show', lock: false };
function segs(m) { const a = C_ICE * m * 20, b = LF * m, c = C_W * m * 100, d = LV * m, e = C_ST * m * 20; return [a, a + b, a + b + c, a + b + c + d, a + b + c + d + e]; }
function Tof(Q, m) { const S = segs(m); if (Q <= S[0]) return -20 + Q / (C_ICE * m); if (Q <= S[1]) return 0; if (Q <= S[2]) return (Q - S[1]) / (C_W * m); if (Q <= S[3]) return 100; return 100 + (Q - S[3]) / (C_ST * m); }
function phase(Q, m) { const S = segs(m); if (Q < S[0]) return ['氷（固体）', '温度が上がる']; if (Q < S[1]) return ['氷 ＋ 水（融解中）', `0℃ で一定。とけた割合 ${fmt(100 * (Q - S[0]) / (S[1] - S[0]), 0)}%`]; if (Q < S[2]) return ['水（液体）', '温度が上がる']; if (Q < S[3]) return ['水 ＋ 水蒸気（沸騰中）', `100℃ で一定。蒸発した割合 ${fmt(100 * (Q - S[2]) / (S[3] - S[2]), 0)}%`]; return ['水蒸気（気体）', '温度が上がる']; }
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 1, ymin: -30, ymax: 130, pad: { l: 40, r: 10, t: 10, b: 26 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
function draw() {
  const hidden = lesson.answer !== 'show', S = segs(state.m), tot = S[4], Q = state.q * tot;
  plane.setView({ xmin: 0, xmax: tot / 1000, ymin: -30, ymax: 130 }); plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: -30, xFormat: (v) => `${fmt(v, 0)}`, yFormat: (v) => `${v}℃` });
  plane.text('kJ', tot / 1000 * 0.98, -24, { size: 11, color: '#5b6672', align: 'right' });
  sketch.draw();
  const pts = []; for (let i = 0; i <= 400; i++) { const q = (tot * i) / 400; if (!hidden || q <= Q) pts.push([q / 1000, Tof(q, state.m)]); }
  plane.poly(pts, { color: COLORS.main, width: 2.5 });
  if (!hidden) { const lab = [['融解', S[0], S[1], 0], ['沸騰', S[2], S[3], 100]]; lab.forEach(([n, a, b, T]) => { plane.segment(a / 1000, T - 8, b / 1000, T - 8, { color: COLORS.red, width: 2 }); plane.text(`${n} ${fmt((b - a) / 1000, 1)} kJ`, (a + b) / 2000, T - 16, { size: 11, color: COLORS.red, align: 'center' }); }); }
  plane.point(Q / 1000, Tof(Q, state.m), { r: 6, color: COLORS.warm });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', S = segs(state.m), Q = state.q * S[4], [ph, note] = phase(Q, state.m), n = state.m / 18;
  $('qR').value = state.q; $('qV').textContent = `${fmt(Q / 1000, 1)} kJ`; $('mR').value = state.m; $('mV').textContent = `${state.m} g`;
  $('calc').innerHTML = `${fmt(Q / 1000, 2)} kJ 加えたとき：${fmt(Tof(Q, state.m), 1)}℃<br>状態：${ph}（${note}）<br>${state.m} g ＝ ${fmt(n, 2)} mol<br>とかすのに必要な熱：<b></b><br>蒸発させるのに必要な熱：<span></span>`;
  hideable($('calc').querySelector('b'), `${fmt(n, 2)} × 6.0 ＝ ${fmt(n * 6.0, 1)} kJ`, hidden);
  hideable($('calc').querySelector('span'), `${fmt(n, 2)} × 41 ＝ ${fmt(n * 41, 1)} kJ（融解の約 ${fmt(41 / 6, 1)} 倍）`, hidden);
  redraw();
}
for (const [id, k] of [['qR', 'q'], ['mR', 'm']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('heating-curve', (v, { entered }) => {
  if (entered) { const m = Number(v.m); if (v.m !== null && v.m !== '' && v.m !== undefined && Number.isFinite(m) && m > 0) state.m = m; const q = Number(v.q); if (v.q !== null && v.q !== '' && v.q !== undefined && Number.isFinite(q)) state.q = Math.max(0, Math.min(1, q)); if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});
