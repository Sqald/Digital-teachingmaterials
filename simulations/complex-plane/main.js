'use strict';

/*
 * 複素数平面（数学C (2) 複素数平面）
 * 複素数 a ＋ bi を点 (a, b) で表す。極形式 z ＝ r(cos θ ＋ i sin θ)（r ＝ |z|、θ ＝ arg z）。
 * 和：ベクトルの和（平行四辺形）。積：|zw| ＝ |z||w|、arg zw ＝ arg z ＋ arg w（回転と拡大）。
 * 商：|z/w| ＝ |z|/|w|、arg(z/w) ＝ arg z − arg w。共役 z̄：実軸について対称。
 * ド・モアブルの定理：zⁿ ＝ rⁿ(cos nθ ＋ i sin nθ)。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const G = window.Geom;
const $ = (id) => document.getElementById(id);

const state = { op: 'mul', z: { x: 2, y: 1 }, w: { x: 1, y: 1 }, n: 6, arg: true };
const lesson = { answer: 'show' };
const plane = new Plane($('plane'), { xmin: -5, xmax: 5, ymin: -4, ymax: 4, xLabel: '実軸', yLabel: '虚軸' });

const mul = (p, q) => ({ x: p.x * q.x - p.y * q.y, y: p.x * q.y + p.y * q.x });
const div = (p, q) => { const d = q.x * q.x + q.y * q.y; return { x: (p.x * q.x + p.y * q.y) / d, y: (p.y * q.x - p.x * q.y) / d }; };
const sup = (k) => String(k).split('').map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(c)]).join('');
const abs = (p) => Math.hypot(p.x, p.y);
const argDeg = (p) => { const d = G.deg(Math.atan2(p.y, p.x)); return Math.abs(d) < 1e-9 ? 0 : d; };
const cstr = (p, d = 2) => {
  const re = Math.abs(p.x) < 1e-9 ? 0 : p.x, im = Math.abs(p.y) < 1e-9 ? 0 : p.y;
  if (!im) return fmt(re, d);
  const imS = Math.abs(Math.abs(im) - 1) < 1e-9 ? 'i' : `${fmt(Math.abs(im), d)}i`;
  if (!re) return `${im < 0 ? '−' : ''}${imS}`;
  return `${fmt(re, d)} ${im < 0 ? '−' : '＋'} ${imS}`;
};
const polar = (p) => `${fmt(abs(p), 3)}(cos ${fmt(argDeg(p), 1)}° ＋ i sin ${fmt(argDeg(p), 1)}°)`;

function result() {
  const { op, z, w, n } = state;
  if (op === 'sum') return { x: z.x + w.x, y: z.y + w.y };
  if (op === 'mul') return mul(z, w);
  if (op === 'div') return abs(w) > 1e-9 ? div(z, w) : null;
  if (op === 'conj') return { x: z.x, y: -z.y };
  let p = { x: 1, y: 0 };
  for (let k = 0; k < n; k++) p = mul(p, z);
  return p;
}

function arc(p, r, col, label) {
  const a = Math.atan2(p.y, p.x);
  const c = plane.ctx;
  c.save(); c.strokeStyle = col; c.lineWidth = 2;
  c.beginPath(); c.arc(plane.X(0), plane.Y(0), r, 0, -a, a > 0); c.stroke(); c.restore();
  if (label) {
    const m = a / 2, rr = (r + 12) / plane.sx;
    plane.text(label, rr * Math.cos(m), rr * Math.sin(m), { color: col, bold: true, size: 13, align: 'center' });
  }
}

function view() {
  const pts = [state.z, state.w, result() || { x: 0, y: 0 }];
  if (state.op === 'pow') { let p = { x: 1, y: 0 }; for (let k = 0; k < state.n; k++) { p = mul(p, state.z); pts.push(p); } }
  let m = 3;
  for (const p of pts) m = Math.max(m, Math.abs(p.x) + 0.8, (Math.abs(p.y) + 0.8) / 0.8);
  m = Math.min(m, 30);
  return { xmin: -m, xmax: m, ymin: -m * 0.8, ymax: m * 0.8 };
}

function draw() {
  plane.setView(view());
  plane.begin();
  plane.grid();
  plane.axes();
  const { op, z, w } = state;
  const R = result();
  const show = lesson.answer === 'show';
  plane.circle(0, 0, 1, { color: 'rgba(91,102,114,0.5)', width: 1.2, dash: [4, 4] });
  const vec = (p, col, width = 3, dash) => plane.vector(0, 0, p.x, p.y, { color: col, width, dash });
  if (op === 'sum' && show) {
    plane.poly([[0, 0], [z.x, z.y], [R.x, R.y], [w.x, w.y]], { close: true, color: COLORS.soft, width: 1, dash: [4, 4] });
  }
  if (op === 'mul' && show) {
    // 三角形 O・1・z と 三角形 O・w・zw は相似
    plane.poly([[0, 0], [1, 0], [z.x, z.y]], { close: true, fill: 'rgba(31,122,209,0.12)', color: COLORS.main, width: 1 });
    plane.poly([[0, 0], [w.x, w.y], [R.x, R.y]], { close: true, fill: 'rgba(208,64,43,0.12)', color: COLORS.red, width: 1 });
  }
  if (op === 'conj') plane.segment(z.x, z.y, z.x, -z.y, { color: COLORS.soft, width: 1.2, dash: [4, 4] });
  if (op === 'pow') {
    let p = { x: 1, y: 0 };
    const pts = [[1, 0]];
    for (let k = 1; k <= state.n; k++) { p = mul(p, z); pts.push([p.x, p.y]); }
    plane.poly(pts, { color: COLORS.third, width: 1.5, dash: [5, 4] });
    pts.slice(2).forEach(([x, y], i) => {
      const k = i + 2;
      plane.point(x, y, { r: 4.5, color: k === state.n ? COLORS.red : COLORS.third, label: `z${sup(k)}`, labelColor: k === state.n ? COLORS.red : COLORS.third, dx: 6, dy: -6 });
    });
  }
  if (state.arg) {
    if (abs(z) > 0.05) arc(z, 30, COLORS.main, 'θ₁');
    if (op !== 'pow' && op !== 'conj' && abs(w) > 0.05) arc(w, 46, COLORS.warm, 'θ₂');
    if (R && show && abs(R) > 0.05 && op !== 'sum') arc(R, 62, COLORS.red, '');
  }
  vec(z, COLORS.main);
  plane.point(z.x, z.y, { r: 6.5, color: COLORS.main, halo: 'rgba(31,122,209,0.15)', label: 'z', labelColor: COLORS.main });
  if (op !== 'conj' && op !== 'pow') {
    vec(w, COLORS.warm);
    plane.point(w.x, w.y, { r: 6.5, color: COLORS.warm, halo: 'rgba(226,112,58,0.15)', label: 'w', labelColor: COLORS.warm });
  }
  if (R && show && op !== 'pow') {
    vec(R, COLORS.red, 3.5);
    const name = { sum: 'z＋w', mul: 'zw', div: 'z/w', conj: 'z̄' }[op];
    plane.point(R.x, R.y, { r: 6.5, color: COLORS.red, label: name, labelColor: COLORS.red });
  }
}
const redraw = redrawer(draw);

function update() {
  document.querySelectorAll('#opSeg button').forEach((b) => b.classList.toggle('active', b.dataset.op === state.op));
  $('powCtl').hidden = state.op !== 'pow';
  $('nRange').value = state.n; $('nVal').textContent = state.n;
  $('argChk').checked = state.arg;
  const { op, z, w, n } = state;
  const R = result();
  const hidden = lesson.answer !== 'show';
  const name = { sum: 'z ＋ w', mul: 'zw', div: 'z / w', conj: 'z̄', pow: `z<sup>${n}</sup>` }[op];
  $('formula').innerHTML = name;
  let lines = [`z ＝ ${cstr(z)} ＝ ${polar(z)}`];
  if (op !== 'conj' && op !== 'pow') lines.push(`w ＝ ${cstr(w)} ＝ ${polar(w)}`);
  let check = '';
  if (op === 'mul') check = `|z||w| ＝ ${fmt(abs(z) * abs(w), 3)}、θ₁ ＋ θ₂ ＝ ${fmt(argDeg(z) + argDeg(w), 1)}°`;
  if (op === 'div') check = abs(w) > 1e-9 ? `|z| ÷ |w| ＝ ${fmt(abs(z) / abs(w), 3)}、θ₁ − θ₂ ＝ ${fmt(argDeg(z) - argDeg(w), 1)}°` : '';
  if (op === 'pow') check = `ド・モアブル：|z|<sup>${n}</sup> ＝ ${fmt(abs(z) ** n, 3)}、${n} × θ₁ ＝ ${fmt(n * argDeg(z), 1)}°`;
  lines.push(`${name} ＝ <b></b>`);
  $('readout').innerHTML = lines.join('<br>') + (check ? `<br><span class="note">${check}</span>` : '');
  hideable($('readout').querySelector('b'), R ? `${cstr(R, 3)}<br>＝ ${polar(R)}` : 'w ＝ 0 では割れない', hidden);
  $('note').textContent = {
    sum: '和はベクトルの和と同じ。z と w でできる平行四辺形の頂点になる。',
    mul: 'w をかけると、z は「|w| 倍に拡大して、arg w だけ回転」する。青い三角形と赤い三角形は相似。',
    div: 'w でわると、|w| 分の1に縮めて、arg w だけ逆向きに回転する。',
    conj: '共役な複素数 z̄ は、z を実軸について折り返した点。z ＋ z̄ は実数、z z̄ ＝ |z|²。',
    pow: 'z を何回もかけると、長さは |z| 倍ずつ、角は arg z ずつふえる。|z| ＝ 1 なら単位円の上を回る。',
  }[op];
  redraw();
}

// ---------- 操作 ----------
document.querySelectorAll('#opSeg button').forEach((b) => b.addEventListener('click', () => { state.op = b.dataset.op; update(); }));
$('nRange').addEventListener('input', (e) => { state.n = Number(e.target.value); update(); });
$('argChk').addEventListener('change', (e) => { state.arg = e.target.checked; update(); });
document.querySelectorAll('[data-z]').forEach((b) => b.addEventListener('click', () => {
  const v = b.dataset.z;
  state.z = v === '1+i' ? { x: 1, y: 1 } : { x: Math.cos(G.rad(Number(v))), y: Math.sin(G.rad(Number(v))) };
  update();
}));
// 0.25 きざみ。|z| が 1 に近いときは、単位円の上で 15° きざみにすいつく
function snapC(x, y) {
  const r = Math.hypot(x, y);
  if (Math.abs(r - 1) < 0.12) {
    const a = Math.round(G.deg(Math.atan2(y, x)) / 15) * 15;
    return { x: Math.cos(G.rad(a)), y: Math.sin(G.rad(a)) };
  }
  return { x: Math.round(x * 4) / 4, y: Math.round(y * 4) / 4 };
}
draggable(plane, [
  { get: () => state.z, set: (x, y) => { state.z = snapC(x, y); }, enabled: () => !lesson.lock },
  { get: () => state.w, set: (x, y) => { state.w = snapC(x, y); }, enabled: () => !lesson.lock && state.op !== 'conj' && state.op !== 'pow' },
], () => update());
new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('complex-plane', (v, { entered }) => {
  if (entered) {
    if (v.op) state.op = v.op;
    const nums = ['zx', 'zy', 'wx', 'wy'].map((k) => (v[k] === null || v[k] === '' ? NaN : Number(v[k])));
    if (Number.isFinite(nums[0]) && Number.isFinite(nums[1])) state.z = { x: nums[0], y: nums[1] };
    if (Number.isFinite(nums[2]) && Number.isFinite(nums[3])) state.w = { x: nums[2], y: nums[3] };
    if (v.zdeg !== null && v.zdeg !== '' && Number.isFinite(Number(v.zdeg))) state.z = { x: Math.cos(G.rad(Number(v.zdeg))), y: Math.sin(G.rad(Number(v.zdeg))) };
    const n = Number(v.n);
    if (v.n !== null && v.n !== '' && Number.isFinite(n)) state.n = Math.max(1, Math.min(12, Math.round(n)));
    state.arg = v.arg !== false;
  }
  document.querySelectorAll('#opSeg button').forEach((b) => { b.disabled = !!v.op && !!v.opLock && b.dataset.op !== v.op; });
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
