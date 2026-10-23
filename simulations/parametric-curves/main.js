'use strict';

/*
 * 媒介変数表示（数学C (2) 平面上の曲線）
 * 点 P(x, y) の x・y を、どちらも θ の式で表す（媒介変数表示）。θ を動かすと P が動き、その軌跡が曲線になる。
 *   円・楕円：x ＝ a cos θ、y ＝ b sin θ（θ を消去すると x²/a² ＋ y²/b² ＝ 1）
 *   サイクロイド：半径 r の円が x 軸の上をすべらずに転がるとき、円周上の点の軌跡
 *     x ＝ r(θ − sin θ)、y ＝ r(1 − cos θ)。中心から d の点ならトロコイド x ＝ rθ − d sin θ、y ＝ r − d cos θ
 *   外サイクロイド：半径 R ＝ kr の円の外側を半径 r の円が転がる（k ＝ 1 でカージオイド）
 *   内サイクロイド：半径 R ＝ kr の円の内側を転がる（k ＝ 4 でアステロイド、k ＝ 2 で線分）
 *   リサージュ曲線：x ＝ cos aθ、y ＝ sin bθ
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const TAU = Math.PI * 2;

const CURVES = {
  ellipse: {
    params: [['a', 0.5, 4, 0.5, 'a'], ['b', 0.5, 4, 0.5, 'b']],
    tmax: () => TAU,
    P: (t, s) => ({ x: s.a * Math.cos(t), y: s.b * Math.sin(t) }),
    view: () => ({ xmin: -5, xmax: 5, ymin: -4.4, ymax: 4.4 }),
    formula: (s) => `x ＝ ${co(s.a)}cos θ<br>y ＝ ${co(s.b)}sin θ`,
    answer: (s) => (s.a === s.b ? `θ を消去すると x² ＋ y² ＝ ${fmt(s.a * s.a)}（半径 ${fmt(s.a)} の円）` : `θ を消去すると x²/${fmt(s.a * s.a)} ＋ y²/${fmt(s.b * s.b)} ＝ 1（楕円）`),
    hint: '半径 a と b の2つの円をかき、角 θ の線との交点から、x は大きい円・y は小さい円の値をとると楕円になる。',
  },
  cycloid: {
    params: [['r', 0.5, 2, 0.25, 'r'], ['d', 0, 2.5, 0.25, 'd']],
    tmax: () => 2 * TAU,
    P: (t, s) => ({ x: s.r * t - s.d * Math.sin(t), y: s.r - s.d * Math.cos(t) }),
    view: (s) => ({ xmin: -1, xmax: Math.max(4 * Math.PI * s.r + 1, 8), ymin: -1, ymax: Math.max(2 * s.r, s.r + s.d) + 1 }),
    formula: (s) => (s.d === s.r
      ? (s.r === 1 ? 'x ＝ θ − sin θ<br>y ＝ 1 − cos θ' : `x ＝ ${fmt(s.r)}(θ − sin θ)<br>y ＝ ${fmt(s.r)}(1 − cos θ)`)
      : s.d === 0 ? `x ＝ ${co(s.r)}θ<br>y ＝ ${fmt(s.r)}（円の中心）`
        : `x ＝ ${co(s.r)}θ − ${co(s.d)}sin θ<br>y ＝ ${fmt(s.r)} − ${co(s.d)}cos θ`),
    answer: (s) => `1 回転（θ ＝ 2π）で ${fmt(2 * Math.PI * s.r, 2)}（＝ 2πr）進む。いちばん高い点の y ＝ ${fmt(s.r + s.d)}`,
    hint: '円がすべらずに転がるので、転がった長さ（地面の太い線）と、円周の弧の長さ rθ が等しい。d ＝ r のときサイクロイド。',
  },
  epi: {
    params: [['k', 1, 6, 1, 'k']],
    tmax: () => TAU,
    rr: (s) => 4 / (s.k + 2),
    P: (t, s) => { const r = CURVES.epi.rr(s), R = s.k * r; return { x: (R + r) * Math.cos(t) - r * Math.cos(((R + r) / r) * t), y: (R + r) * Math.sin(t) - r * Math.sin(((R + r) / r) * t) }; },
    view: () => ({ xmin: -4.6, xmax: 4.6, ymin: -4.6, ymax: 4.6 }),
    formula: (s) => `R ＝ ${s.k}r のとき<br>x ＝ ${s.k + 1}r cos θ − r cos ${s.k + 1}θ<br>y ＝ ${s.k + 1}r sin θ − r sin ${s.k + 1}θ`,
    answer: (s) => `とがった点は ${s.k} 個${s.k === 1 ? '（カージオイド）' : ''}。R ÷ r ＝ ${s.k} だから`,
    hint: '動く円が固定した円のまわりを1周する間に、円周上の点は何回地面（固定した円）にふれるかな？',
  },
  hypo: {
    params: [['k', 2, 6, 1, 'k']],
    tmax: () => TAU,
    rr: (s) => 4 / s.k,
    P: (t, s) => { const r = CURVES.hypo.rr(s), R = s.k * r; return { x: (R - r) * Math.cos(t) + r * Math.cos(((R - r) / r) * t), y: (R - r) * Math.sin(t) - r * Math.sin(((R - r) / r) * t) }; },
    view: () => ({ xmin: -4.6, xmax: 4.6, ymin: -4.6, ymax: 4.6 }),
    formula: (s) => `R ＝ ${s.k}r のとき<br>x ＝ ${s.k - 1}r cos θ ＋ r cos ${s.k - 1}θ<br>y ＝ ${s.k - 1}r sin θ − r sin ${s.k - 1}θ`,
    answer: (s) => (s.k === 2 ? 'k ＝ 2 のときは直径の上を往復する（線分になる）' : `とがった点は ${s.k} 個${s.k === 4 ? '（アステロイド）' : s.k === 3 ? '（デルトイド）' : ''}`),
    hint: '固定した円の内側を転がす。k ＝ 2 にすると、点はどんな動きをするかな？',
  },
  lissajous: {
    params: [['ka', 1, 5, 1, 'a'], ['kb', 1, 5, 1, 'b']],
    tmax: () => TAU,
    P: (t, s) => ({ x: 3.5 * Math.cos(s.ka * t), y: 3.5 * Math.sin(s.kb * t) }),
    view: () => ({ xmin: -4.6, xmax: 4.6, ymin: -4.4, ymax: 4.4 }),
    formula: (s) => `x ＝ 3.5 cos ${s.ka === 1 ? '' : s.ka}θ<br>y ＝ 3.5 sin ${s.kb === 1 ? '' : s.kb}θ`,
    answer: (s) => `x は θ が 2π 進む間に ${s.ka} 往復、y は ${s.kb} 往復する`,
    hint: 'x 方向と y 方向に、別々の速さでふれる点の軌跡。a と b の比で形が決まる。',
  },
};
const tText = (t) => (t < 1e-9 ? '0' : `${fmt(t / Math.PI, 2)}π`);
const co = (v) => (v === 1 ? '' : fmt(v));

const state = { curve: 'cycloid', a: 3, b: 2, r: 1, d: 1, k: 1, ka: 1, kb: 2, t: 0, path: 'trace', playing: false };
const lesson = { answer: 'show' };
const plane = new Plane($('plane'), { xmin: -1, xmax: 14, ymin: -1, ymax: 4 });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const C = () => CURVES[state.curve];

function curvePts(from, to) {
  const pts = [];
  const n = Math.max(2, Math.ceil(((to - from) / C().tmax()) * 1200));
  for (let i = 0; i <= n; i++) {
    const p = C().P(from + ((to - from) * i) / n, state);
    pts.push([p.x, p.y]);
  }
  return pts;
}

function draw() {
  const s = state, c = C(), t = s.t;
  const v = c.view(s);
  if (s.curve === 'cycloid') {
    // 横長の図なので、縦の余白が下（地面の下）に広がらないように上へのばす
    const rect = plane.canvas.getBoundingClientRect();
    const k = (rect.height - 16) / Math.max(1, rect.width - 16);
    v.ymax = Math.max(v.ymax, v.ymin + (v.xmax - v.xmin) * k);
  }
  plane.setView(v);
  plane.begin();
  plane.grid();
  plane.axes();
  const P = c.P(t, s);
  // 補助の図（転がる円など）
  if (s.curve === 'ellipse') {
    plane.circle(0, 0, s.a, { color: COLORS.soft, width: 1.2, dash: [5, 4] });
    plane.circle(0, 0, s.b, { color: COLORS.soft, width: 1.2, dash: [5, 4] });
    const R = Math.max(s.a, s.b);
    plane.segment(0, 0, R * Math.cos(t), R * Math.sin(t), { color: COLORS.third, width: 1.5 });
    plane.point(s.a * Math.cos(t), s.a * Math.sin(t), { r: 4, color: COLORS.main });
    plane.point(s.b * Math.cos(t), s.b * Math.sin(t), { r: 4, color: COLORS.second });
    plane.segment(P.x, P.y, s.a * Math.cos(t), s.a * Math.sin(t), { color: COLORS.main, width: 1.5, dash: [4, 3] });
    plane.segment(P.x, P.y, s.b * Math.cos(t), s.b * Math.sin(t), { color: COLORS.second, width: 1.5, dash: [4, 3] });
  } else if (s.curve === 'cycloid') {
    const cx = s.r * t;
    plane.segment(0, 0, cx, 0, { color: COLORS.warm, width: 5 });
    plane.circle(cx, s.r, s.r, { color: COLORS.main, width: 2.5, fill: 'rgba(31,122,209,0.08)' });
    // 転がった弧（接点から P まで）
    const pts = [];
    for (let i = 0; i <= 40; i++) { const a = -Math.PI / 2 - (t * i) / 40; pts.push([cx + s.r * Math.cos(a), s.r + s.r * Math.sin(a)]); }
    if (t > 0) plane.poly(pts, { color: COLORS.warm, width: 4 });
    plane.segment(cx, s.r, P.x, P.y, { color: COLORS.ink, width: 1.5 });
    plane.point(cx, s.r, { r: 3, color: COLORS.ink });
  } else if (s.curve === 'epi' || s.curve === 'hypo') {
    const r = c.rr(s), R = s.k * r, D = s.curve === 'epi' ? R + r : R - r;
    plane.circle(0, 0, R, { color: COLORS.soft, width: 2.5, fill: 'rgba(91,102,114,0.06)' });
    plane.circle(D * Math.cos(t), D * Math.sin(t), r, { color: COLORS.main, width: 2.5, fill: 'rgba(31,122,209,0.08)' });
    plane.segment(D * Math.cos(t), D * Math.sin(t), P.x, P.y, { color: COLORS.ink, width: 1.5 });
    plane.point(D * Math.cos(t), D * Math.sin(t), { r: 3, color: COLORS.ink });
  } else {
    plane.rect(-3.5, -3.5, 3.5, 3.5, { stroke: COLORS.grid, width: 1 });
    plane.segment(P.x, P.y, P.x, -3.5, { color: COLORS.main, width: 1.5, dash: [4, 3] });
    plane.segment(P.x, P.y, -3.5, P.y, { color: COLORS.second, width: 1.5, dash: [4, 3] });
    plane.point(P.x, -3.5, { r: 4, color: COLORS.main });
    plane.point(-3.5, P.y, { r: 4, color: COLORS.second });
  }
  // 軌跡
  if (s.path === 'full') plane.poly(curvePts(0, c.tmax()), { color: 'rgba(208,64,43,0.35)', width: 2.5 });
  if (s.path !== 'hide' && t > 0) plane.poly(curvePts(0, t), { color: COLORS.red, width: 3.5 });
  sketch.draw();
  plane.point(P.x, P.y, { r: 7, color: COLORS.red, label: 'P', dx: 10, dy: -8 });
}
const redraw = redrawer(draw);

function buildSliders() {
  $('sliders').innerHTML = '';
  for (const [k, lo, hi, st, name] of C().params) {
    const row = document.createElement('div');
    row.className = 'slider';
    row.dataset.k = k;
    row.innerHTML = `<span class="name">${name}</span><input type="range" min="${lo}" max="${hi}" step="${st}" aria-label="${name}"><span class="val"></span>`;
    row.querySelector('input').addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
    $('sliders').append(row);
  }
}

function update() {
  const c = C(), s = state;
  document.querySelectorAll('#curveSeg button').forEach((b) => b.classList.toggle('active', b.dataset.c === s.curve));
  document.querySelectorAll('#pathSeg button').forEach((b) => b.classList.toggle('active', b.dataset.p === s.path));
  for (const row of $('sliders').querySelectorAll('.slider')) {
    const k = row.dataset.k;
    row.querySelector('input').value = s[k];
    row.querySelector('input').disabled = !!lesson.lock;
    row.querySelector('.val').textContent = fmt(s[k]);
  }
  const tmax = c.tmax();
  s.t = Math.min(s.t, tmax);
  $('tRange').max = tmax;
  $('tRange').value = s.t;
  $('tRange').disabled = !!lesson.tLock;
  $('tVal').textContent = tText(s.t);
  $('playBtn').textContent = s.playing ? '❚❚ 止める' : '▶ 動かす';
  $('playBtn').disabled = !!lesson.tLock;
  $('formula').innerHTML = c.formula(s);
  const P = c.P(s.t, s);
  $('readout').innerHTML = `θ ＝ ${tText(s.t)}（${fmt((s.t * 180) / Math.PI, 0)}°）<br>P(${fmt(P.x, 2)}, ${fmt(P.y, 2)})${s.curve === 'cycloid' ? `<br>転がった長さ rθ ＝ ${fmt(s.r * s.t, 2)}` : ''}<br><span></span>`;
  hideable($('readout').querySelector('span'), c.answer(s), lesson.answer !== 'show');
  $('hint').textContent = c.hint;
  redraw();
}

// ---------- 操作 ----------
let last = 0;
function loop(now) {
  if (!state.playing) return;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  const tmax = C().tmax();
  state.t = Math.min(tmax, state.t + (dt * tmax) / 8);
  if (state.t >= tmax) state.playing = false;
  update();
  if (state.playing) requestAnimationFrame(loop);
}
document.querySelectorAll('#curveSeg button').forEach((b) => b.addEventListener('click', () => {
  state.curve = b.dataset.c; state.t = 0; state.playing = false; buildSliders(); update();
}));
document.querySelectorAll('#pathSeg button').forEach((b) => b.addEventListener('click', () => { state.path = b.dataset.p; update(); }));
$('tRange').addEventListener('input', (e) => { state.t = Number(e.target.value); state.playing = false; update(); });
$('playBtn').addEventListener('click', () => {
  if (state.t >= C().tmax() - 1e-6) state.t = 0;
  state.playing = !state.playing;
  last = performance.now();
  if (state.playing) requestAnimationFrame(loop);
  update();
});
$('resetBtn').addEventListener('click', () => { state.t = 0; state.playing = false; update(); });
buildSliders();
new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('parametric-curves', (v, { entered }) => {
  if (entered) {
    if (v.curve && CURVES[v.curve]) { state.curve = v.curve; buildSliders(); }
    for (const k of ['a', 'b', 'r', 'd', 'k', 'ka', 'kb']) {
      const x = Number(v[k]);
      if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x;
    }
    const t = Number(v.theta);
    state.t = v.theta !== null && v.theta !== '' && Number.isFinite(t) ? Math.max(0, t * Math.PI) : 0;
    if (v.path) state.path = v.path;
    state.playing = false;
    if (v.predict !== 'on') sketch.clear();
  }
  document.querySelectorAll('#curveSeg button').forEach((b) => { b.disabled = !!v.curveLock && b.dataset.c !== state.curve; });
  document.querySelectorAll('#pathSeg button').forEach((b) => { b.disabled = !!v.pathLock && b.dataset.p !== state.path; });
  lesson.lock = !!v.lock;
  lesson.tLock = !!v.tLock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});
