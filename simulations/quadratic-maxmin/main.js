'use strict';

/*
 * 二次関数の最大・最小（数学Ⅰ (3) 二次関数）
 * 定義域が動く：f(x) の定義域 a ≦ x ≦ a＋2 を動かすと、軸が定義域の左・中・右のどこにあるかで
 * 最大値・最小値をとる x が変わる（場合分け）。
 * 軸が動く：定義域 0 ≦ x ≦ 2 は決まっていて、f(x) ＝ (x − a)² ＋ 1 などの軸 x ＝ a が動く。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const FUNCS = {
  domain: [
    { name: 'f(x) ＝ x² − 4x ＋ 5', A: 1, p: 2, q: 1 },
    { name: 'f(x) ＝ −x² ＋ 2x ＋ 2', A: -1, p: 1, q: 3 },
    { name: 'f(x) ＝ ½x² − 2x', A: 0.5, p: 2, q: -2 },
  ],
  axis: [
    { name: 'f(x) ＝ (x − a)² ＋ 1（0 ≦ x ≦ 2）', A: 1, q: 1 },
    { name: 'f(x) ＝ −(x − a)² ＋ 3（0 ≦ x ≦ 2）', A: -1, q: 3 },
  ],
};

const state = { mode: 'domain', f: 0, t: -1, mm: false, playing: false };
const lesson = { answer: 'show' };

const plane = new Plane($('plane'), { equal: false, xmin: -5, xmax: 7, ymin: -4, ymax: 10, xStep: 1, yStep: 1 });
const mmPlane = new Plane($('mm'), { equal: false, xmin: -4, xmax: 5, ymin: -3, ymax: 12, xStep: 1, yStep: 2, xLabel: 'a', yLabel: '', pad: { l: 30, r: 10, t: 14, b: 24 } });

const cur = () => FUNCS[state.mode][state.f];
// いまの a（state.t）での関数と定義域
function setup(t = state.t) {
  const f = cur();
  if (state.mode === 'domain') return { A: f.A, p: f.p, q: f.q, L: t, R: t + 2 };
  return { A: f.A, p: t, q: f.q, L: 0, R: 2 };
}
const val = (s, x) => s.A * (x - s.p) ** 2 + s.q;
function extremes(s) {
  const cand = [s.L, s.R];
  if (s.p > s.L && s.p < s.R) cand.push(s.p);
  const vals = cand.map((x) => ({ x, y: val(s, x) }));
  const M = Math.max(...vals.map((v) => v.y)), m = Math.min(...vals.map((v) => v.y));
  const at = (y) => [...new Set(vals.filter((v) => Math.abs(v.y - y) < 1e-9).map((v) => +v.x.toFixed(6)))];
  return { M, m, Mx: at(M), mx: at(m) };
}

function draw() {
  const s = setup();
  const e = extremes(s);
  const show = lesson.answer === 'show';
  plane.setView(state.mode === 'domain' ? { xmin: -5, xmax: 8, ymin: -4, ymax: 10 } : { xmin: -4, xmax: 6, ymin: -4, ymax: 10 });
  plane.begin();
  plane.rect(s.L, plane.r.ymin, s.R, plane.r.ymax, { fill: 'rgba(226,112,58,0.1)' });
  plane.grid();
  plane.axes();
  plane.segment(s.L, plane.r.ymin, s.L, plane.r.ymax, { color: COLORS.warm, width: 1.5 });
  plane.segment(s.R, plane.r.ymin, s.R, plane.r.ymax, { color: COLORS.warm, width: 1.5 });
  plane.segment(s.p, plane.r.ymin, s.p, plane.r.ymax, { color: COLORS.second, width: 1.5, dash: [5, 4] });
  plane.text('軸', s.p, plane.r.ymax, { dx: 6, dy: 12, size: 13, bold: true, color: COLORS.second });
  plane.func((x) => val(s, x), { color: COLORS.main, width: 1.5, dash: [5, 5] });
  plane.func((x) => val(s, x), { color: COLORS.main, width: 4, from: s.L, to: s.R });
  if (show) {
    for (const x of e.Mx) plane.point(x, e.M, { r: 7, color: COLORS.red, label: `最大 ${fmt(e.M, 2)}`, labelColor: COLORS.red });
    for (const x of e.mx) plane.point(x, e.m, { r: 7, color: COLORS.main, label: `最小 ${fmt(e.m, 2)}`, labelColor: COLORS.main, dy: 22 });
  }
}

function drawMM() {
  if (!state.mm) return;
  const lo = state.mode === 'domain' ? -4 : -2, hi = state.mode === 'domain' ? 5 : 4;
  mmPlane.setView({ xmin: lo, xmax: hi });
  mmPlane.begin();
  mmPlane.grid();
  mmPlane.axes();
  const to = lesson.answer === 'show' ? hi : state.t;
  mmPlane.func((t) => extremes(setup(t)).M, { color: COLORS.red, width: 3, to });
  mmPlane.func((t) => extremes(setup(t)).m, { color: COLORS.main, width: 3, to });
  const e = extremes(setup());
  mmPlane.point(state.t, e.M, { r: 5, color: COLORS.red });
  mmPlane.point(state.t, e.m, { r: 5, color: COLORS.main });
}

function drawAll() { draw(); drawMM(); }
const redraw = redrawer(drawAll);

function caseText(s) {
  const dir = s.p < s.L ? '定義域より左' : s.p > s.R ? '定義域より右' : '定義域の中';
  return `軸 x ＝ ${fmt(s.p, 2)} は${dir}にある`;
}

function update() {
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.mode === state.mode));
  const sel = $('fSel');
  if (sel.dataset.mode !== state.mode) {
    sel.innerHTML = '';
    FUNCS[state.mode].forEach((f, i) => { const o = document.createElement('option'); o.value = i; o.textContent = f.name; sel.append(o); });
    sel.dataset.mode = state.mode;
  }
  sel.value = state.f;
  const s = setup();
  const e = extremes(s);
  const range = state.mode === 'domain' ? [-4, 5] : [-2, 4];
  $('tRange').min = range[0]; $('tRange').max = range[1];
  $('tRange').value = state.t;
  $('tName').textContent = 'a';
  $('tVal').textContent = fmt(state.t, 1);
  $('formula').innerHTML = state.mode === 'domain'
    ? `${cur().name}　（${fmt(s.L, 1)} ≦ x ≦ ${fmt(s.R, 1)}）`
    : `${cur().name.replace('− a', state.t >= 0 ? `− ${fmt(state.t, 1)}` : `＋ ${fmt(-state.t, 1)}`).replace('（0 ≦ x ≦ 2）', '')}　（0 ≦ x ≦ 2）`;
  $('mmChk').checked = state.mm;
  $('mmBox').hidden = !state.mm;
  $('playBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 動かす';
  const hidden = lesson.answer !== 'show';
  const xs = (arr) => arr.map((x) => `x ＝ ${fmt(x, 2)}`).join('、');
  $('readout').innerHTML = `${caseText(s)}<br>最大値 <b></b><br>最小値 <b></b>`;
  const bs = $('readout').querySelectorAll('b');
  hideable(bs[0], `${fmt(e.M, 2)}（${xs(e.Mx)} のとき）`, hidden);
  hideable(bs[1], `${fmt(e.m, 2)}（${xs(e.mx)} のとき）`, hidden);
  $('hint').textContent = cur().A > 0
    ? '下に凸のとき、最小値は「軸が定義域の中か外か」、最大値は「軸が定義域のまん中より左か右か」で場合分けします。'
    : '上に凸のとき、最大値は「軸が定義域の中か外か」、最小値は「軸が定義域のまん中より左か右か」で場合分けします。';
  redraw();
}

// ---------- 操作 ----------
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => {
  state.mode = b.dataset.mode; state.f = 0; state.t = -1; state.playing = false; update();
}));
$('fSel').addEventListener('change', (e) => { state.f = Number(e.target.value); update(); });
$('tRange').addEventListener('input', (e) => { state.t = Number(e.target.value); state.playing = false; update(); });
$('mmChk').addEventListener('change', (e) => { state.mm = e.target.checked; update(); });
let last = 0;
function loop(now) {
  if (!state.playing) return;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  const hi = Number($('tRange').max);
  state.t = Math.min(hi, state.t + dt * 0.8);
  if (state.t >= hi) state.playing = false;
  update();
  if (state.playing) requestAnimationFrame(loop);
}
$('playBtn').addEventListener('click', () => {
  if (state.t >= Number($('tRange').max)) state.t = Number($('tRange').min);
  state.playing = !state.playing;
  last = performance.now();
  if (state.playing) requestAnimationFrame(loop);
  update();
});

new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('quadratic-maxmin', (v, { entered }) => {
  if (entered) {
    if (v.mode) { state.mode = v.mode; state.f = 0; }
    if (v.f !== '' && v.f !== null && v.f !== undefined && FUNCS[state.mode][Number(v.f)]) state.f = Number(v.f);
    const t = Number(v.t);
    if (v.t !== null && v.t !== '' && Number.isFinite(t)) state.t = t;
    state.mm = !!v.mm;
    state.playing = false;
  }
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.mode && !!v.lock && b.dataset.mode !== v.mode; });
  $('fSel').disabled = !!v.lock;
  lesson.answer = v.answer;
  update();
});
