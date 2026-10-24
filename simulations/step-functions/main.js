'use strict';

/*
 * いろいろな関数（中3 C(1) 関数 y＝ax² の「いろいろな事象と関数」）
 * 駐車場・タクシー・郵便の料金のように、x が変わっても y がとびとびにしか変わらない関数のグラフをかく。
 * 区間の端をふくむ（●）・ふくまない（○）に注意する。料金の決まりは無段階で変えられ、x の値を入れると料金がわかる。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const SC = {
  parking: { xl: '駐車時間（分）', yl: '料金（円）', xu: '分', yu: '円', xmax: 300, params: [['T', '最初の時間（分）', 10, 120, 10, 60], ['B', '最初の料金（円）', 0, 1000, 50, 300], ['U', 'その後の時間（分）', 10, 60, 5, 30], ['C', 'その後の料金（円）', 50, 500, 50, 100]],
    rule: (p) => `最初の ${p.T} 分まで ${p.B} 円、その後 ${p.U} 分ごとに ${p.C} 円`,
    f: (x, p) => (x <= 0 ? null : x <= p.T ? p.B : p.B + Math.ceil((x - p.T) / p.U - 1e-9) * p.C),
    cuts: (p, xmax) => { const c = [0, p.T]; for (let t = p.T + p.U; t < xmax + p.U; t += p.U) c.push(t); return c; }, left: false },
  taxi: { xl: '走った道のり（km）', yl: '料金（円）', xu: 'km', yu: '円', xmax: 6, params: [['D', '初乗りの道のり（km）', 0.5, 2, 0.1, 1.1], ['E', '初乗り料金（円）', 300, 800, 10, 500], ['F', '加算の道のり（m）', 100, 400, 5, 255], ['G', '加算の料金（円）', 50, 150, 10, 100]],
    rule: (p) => `${fmt(p.D, 2)} km まで ${p.E} 円、その後 ${p.F} m ごとに ${p.G} 円`,
    f: (x, p) => (x <= 0 ? null : x <= p.D ? p.E : p.E + Math.ceil(((x - p.D) * 1000) / p.F - 1e-9) * p.G),
    cuts: (p, xmax) => { const c = [0, p.D]; for (let t = p.D + p.F / 1000; t < xmax + p.F / 1000; t += p.F / 1000) c.push(t); return c; }, left: false },
  post: { xl: '重さ（g）', yl: '料金（円）', xu: 'g', yu: '円', xmax: 1000, params: [],
    rule: () => '50 g まで 140 円、100 g まで 180 円、150 g まで 270 円、250 g まで 320 円、500 g まで 510 円、1 kg まで 750 円（料金の例）',
    table: [[50, 140], [100, 180], [150, 270], [250, 320], [500, 510], [1000, 750]],
    f(x) { if (x <= 0) return null; for (const [w, y] of this.table) if (x <= w) return y; return null; },
    cuts() { return [0, ...this.table.map((t) => t[0])]; }, left: false },
  floor: { xl: 'x', yl: 'y', xu: '', yu: '', xmax: 5, xmin: -3, params: [],
    rule: () => 'y ＝ [x]（x をこえない最大の整数。正の数では小数点以下を切り捨て）',
    f: (x) => Math.floor(x + 1e-12), cuts: () => [-3, -2, -1, 0, 1, 2, 3, 4, 5], left: true },
};
const state = { sc: 'parking', p: {}, x: 100 };
for (const [k, s] of Object.entries(SC)) { state.p[k] = {}; for (const q of s.params) state.p[k][q[0]] = q[5]; }
const lesson = { answer: 'show', graph: 'show', lock: false };

const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 300, ymin: 0, ymax: 1000, pad: { l: 46, r: 14, t: 16, b: 26 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
Plot.draggable(plane, [{ get: () => ({ x: state.x, y: val(state.x) ?? 0 }), set: (x) => { const s = SC[state.sc]; state.x = Math.max(s.xmin ?? 0, Math.min(s.xmax, Math.round(x / xStep()) * xStep())); update(); } }], () => {});

const val = (x) => SC[state.sc].f(x, state.p[state.sc]);
const xStep = () => ({ parking: 1, taxi: 0.01, post: 1, floor: 0.01 }[state.sc]);
function pieces() {
  const s = SC[state.sc], p = state.p[state.sc], c = s.cuts(p, s.xmax).filter((x) => x <= s.xmax + 1e-9);
  const out = [];
  for (let i = 0; i + 1 < c.length; i++) { const m = (c[i] + c[i + 1]) / 2; out.push({ a: c[i], b: c[i + 1], y: val(m) }); }
  return out;
}

function draw() {
  const s = SC[state.sc], ps = pieces(), hidden = lesson.graph !== 'show';
  const ys = ps.map((q) => q.y).filter((y) => y !== null);
  const ymax = Math.max(...ys, 1) * 1.15, ymin = state.sc === 'floor' ? -3.5 : 0;
  plane.xLabel = s.xl; plane.yLabel = s.yl;
  plane.setView({ xmin: s.xmin ?? 0, xmax: s.xmax * 1.04, ymin, ymax: state.sc === 'floor' ? 5.5 : ymax, xStep: state.sc === 'floor' ? 1 : undefined, yStep: state.sc === 'floor' ? 1 : undefined });
  plane.begin(); plane.grid(); plane.axes({ ox: s.xmin ?? 0 });
  if (!hidden) {
    for (const q of ps) {
      if (q.y === null) continue;
      plane.segment(q.a, q.y, q.b, q.y, { color: COLORS.main, width: 3 });
      plane.point(q.a, q.y, { r: 5, color: COLORS.main, hollow: !s.left });
      plane.point(q.b, q.y, { r: 5, color: COLORS.main, hollow: s.left });
    }
  }
  sketch.draw();
  const y = val(state.x);
  if (y !== null && !hidden) {
    plane.segment(state.x, 0, state.x, y, { color: COLORS.red, width: 1.5, dash: [5, 4] });
    plane.segment(s.xmin ?? 0, y, state.x, y, { color: COLORS.red, width: 1.5, dash: [5, 4] });
  }
  plane.point(state.x, hidden ? 0 : (y ?? 0), { r: 7, color: COLORS.red, halo: 'rgba(208,64,43,0.15)' });
}
const redraw = redrawer(draw);

function update() {
  const s = SC[state.sc], p = state.p[state.sc], hidden = lesson.answer !== 'show';
  $('scSel').value = state.sc; $('scSel').disabled = lesson.lock;
  if ($('sliders').dataset.sc !== state.sc) {
    $('sliders').innerHTML = s.params.map(([k, n, mn, mx, st]) => `<div class="slider"><span class="name">${n}</span><input type="range" id="p-${k}" min="${mn}" max="${mx}" step="${st}" aria-label="${n}"><span class="val" id="pv-${k}"></span></div>`).join('');
    $('sliders').dataset.sc = state.sc;
    s.params.forEach(([k]) => $(`p-${k}`).addEventListener('input', (e) => { state.p[state.sc][k] = Number(e.target.value); update(); }));
    $('xR').min = s.xmin ?? 0; $('xR').max = s.xmax; $('xR').step = { parking: 10, taxi: 0.1, post: 10, floor: 0.5 }[state.sc];
  }
  s.params.forEach(([k]) => { $(`p-${k}`).value = p[k]; $(`pv-${k}`).textContent = fmt(p[k], 2); $(`p-${k}`).disabled = lesson.lock; });
  $('rule').textContent = s.rule(p);
  $('xName').textContent = s.xl;
  $('xR').value = state.x; $('xV').textContent = fmt(state.x, 2);
  const y = val(state.x);
  $('yOut').innerHTML = `${s.xl.replace(/（.*）/, '')} ${fmt(state.x, 2)}${s.xu} のとき → <b></b>`;
  hideable($('yOut').querySelector('b'), y === null ? '（決まりの範囲外）' : `${fmt(y, 2)}${s.yu}`, hidden);
  // 区切りの前後の値を表に
  const cs = s.cuts(p, s.xmax).filter((x) => x > (s.xmin ?? 0) && x <= s.xmax + 1e-9).slice(0, 5);
  const xs = [];
  for (const c of cs) { xs.push(c); xs.push(Math.round((c + xStep()) * 1000) / 1000); }
  $('tbl').innerHTML = `<tr><th>x</th>${xs.map((x) => `<td>${fmt(x, 2)}</td>`).join('')}</tr><tr><th>y</th>${xs.map((x) => `<td></td>`).join('')}</tr>`;
  [...$('tbl').rows[1].cells].slice(1).forEach((td, i) => hideable(td, fmt(val(xs[i]) ?? NaN, 2), hidden));
  $('graphStage').classList.toggle('covered', lesson.graph !== 'show');
  redraw();
}
$('scSel').addEventListener('change', (e) => { state.sc = e.target.value; state.x = SC[state.sc].xmax / 3; sketch.clear(); update(); });
$('xR').addEventListener('input', (e) => { state.x = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('step-functions', (v, { entered }) => {
  if (entered) {
    if (v.scene && v.scene !== state.sc) { state.sc = v.scene; state.x = SC[state.sc].xmax / 3; }
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  predict.apply(v.predict, entered);
  update();
});
