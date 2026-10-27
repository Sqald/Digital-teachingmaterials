'use strict';

/*
 * 神経の興奮（生物 (4) 動物の反応と行動）
 * ホジキン・ハクスリーのモデル（イカの巨大軸索、静止電位 −65 mV、6.3℃）を 0.01 ms きざみで解く。閾値は約 13、不応期は 10 ms 余り（低温のため長い）。刺激は 0.5 ms の電流パルス（強さ µA/cm²）。
 * 神経のたば：閾値のちがう 20 本の繊維（閾値 10〜35）の活動電位を足し合わせた大きさをかく。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { mode: "fiber", s: 10, n: 1, gap: 15 };
const lesson = { answer: 'show', lock: false };
function hh(stims) {
  let V = -65, m = 0.053, h = 0.596, n = 0.317; const dt = 0.01, out = [];
  const a = (v) => [0.1 * (v + 40) / (1 - Math.exp(-(v + 40) / 10)), 4 * Math.exp(-(v + 65) / 18), 0.07 * Math.exp(-(v + 65) / 20), 1 / (1 + Math.exp(-(v + 35) / 10)), 0.01 * (v + 55) / (1 - Math.exp(-(v + 55) / 10)), 0.125 * Math.exp(-(v + 65) / 80)];
  for (let t = 0; t <= 50; t += dt) {
    const I = stims.some((s) => t >= s && t < s + 0.5) ? state.s : 0, [am, bm, ah, bh, an, bn] = a(V);
    m += dt * (am * (1 - m) - bm * m); h += dt * (ah * (1 - h) - bh * h); n += dt * (an * (1 - n) - bn * n);
    const INa = 120 * m ** 3 * h * (V - 50), IK = 36 * n ** 4 * (V + 77), IL = 0.3 * (V + 54.4);
    V += dt * (I - INa - IK - IL); if (Math.round(t / dt) % 5 === 0) out.push([t, V]);
  }
  return out;
}
const stims = () => Array.from({ length: state.mode === 'fiber' ? state.n : 1 }, (_, i) => 5 + i * state.gap);
const THR = Array.from({ length: 20 }, (_, i) => 10 + (25 * i) / 19);
let cache = null;
function compute() {
  if (state.mode === 'fiber') return hh(stims());
  const k = THR.filter((t) => state.s >= t).length, saved = state.s; state.s = 40; const spike = hh([5]); state.s = saved;
  return spike.map(([t, v], i) => [t, (k / 20) * (v + 65)]);
}
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 50, ymin: -90, ymax: 60, pad: { l: 40, r: 10, t: 10, b: 24 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
function draw() {
  const hidden = lesson.answer !== 'show', fiber = state.mode === 'fiber';
  if (fiber) plane.setView({ xmin: 0, xmax: 50, ymin: -90, ymax: 60 }); else plane.setView({ xmin: 0, xmax: 50, ymin: -10, ymax: 120 });
  plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: plane.r.ymin, xFormat: (v) => `${v}ms`, yFormat: (v) => `${v}` });
  plane.text(fiber ? '膜電位 mV' : '神経全体の反応の大きさ', 0.5, plane.r.ymax - (plane.r.ymax - plane.r.ymin) * 0.04, { size: 11, color: '#5b6672' });
  stims().forEach((s) => plane.rect(s, plane.r.ymin, s + 0.5, plane.r.ymax, { fill: 'rgba(226,112,58,0.25)' }));
  if (fiber) plane.segment(0, -55, 50, -55, { color: 'rgba(208,64,43,0.5)', dash: [5, 4], width: 1.2 });
  sketch.draw();
  if (!hidden) plane.poly(cache, { color: COLORS.main, width: 2.5 });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', fiber = state.mode === 'fiber';
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('fRow').hidden = $('gRow').hidden = !fiber;
  for (const [id, k, d, u] of [['sR', 's', 1, ''], ['nR', 'n', 0, '回'], ['gR', 'gap', 1, 'ms']]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = `${fmt(state[k], d)}${u}`; }
  cache = compute();
  let spikes = 0, up = false; cache.forEach(([, v]) => { if (!up && v > 0) { spikes++; up = true; } if (v < -30) up = false; });
  const peak = Math.max(...cache.map((p) => p[1]));
  $('calc').innerHTML = fiber ? `刺激 ${state.n} 回（強さ ${fmt(state.s, 1)}）<br>興奮の回数：<b></b><br>いちばん高い膜電位：<span></span>` : `強さ ${fmt(state.s, 1)}<br>興奮した繊維：<b></b>`;
  if (fiber) { hideable($('calc').querySelector('b'), `${spikes} 回${spikes < state.n && spikes > 0 ? '（間かくが短いと、興奮のすぐあとは興奮しにくい＝不応期）' : spikes === 0 ? '（閾値より弱い）' : ''}`, hidden); hideable($('calc').querySelector('span'), `${fmt(peak, 0)} mV`, hidden); }
  else hideable($('calc').querySelector('b'), `${THR.filter((t) => state.s >= t).length} 本 / 20 本`, hidden);
  redraw();
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; sketch.clear(); update(); }));
for (const [id, k] of [['sR', 's'], ['nR', 'n'], ['gR', 'gap']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('action-potential', (v, { entered }) => {
  if (entered) { if (v.mode === 'fiber' || v.mode === 'nerve') state.mode = v.mode; for (const k of ['s', 'n', 'gap']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});
