'use strict';

/*
 * 3次関数の増減とグラフ（数学Ⅱ (5) 微分・積分の考え）
 * f(x) ＝ ax³ ＋ bx² ＋ cx ＋ d、f′(x) ＝ 3ax² ＋ 2bx ＋ c。
 * f′(x) ＞ 0 の区間で増加、f′(x) ＜ 0 の区間で減少。f′(x) の符号が ＋ から − に変わる点で極大、− から ＋ で極小。
 * f′(x) ＝ 0 の判別式が 0 以下なら、極値はない（ずっと増加、またはずっと減少）。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, fracText, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const PRESETS = [
  ['x³ − 3x', [1, 0, -3, 0]],
  ['x³ − 3x² ＋ 4', [1, -3, 0, 4]],
  ['−x³ ＋ 3x²', [-1, 3, 0, 0]],
  ['2x³ − 9x² ＋ 12x', [2, -9, 12, 0]],
  ['x³', [1, 0, 0, 0]],
  ['x³ ＋ 3x', [1, 0, 3, 0]],
  ['−x³ ＋ 3x ＋ 2', [-1, 0, 3, 2]],
];
const state = { a: 1, b: 0, c: -3, d: 0, color: true };
const lesson = { answer: 'show', table: 'show', graph: 'show' };
const plane = new Plane($('plane'), { equal: false, xmin: -4, xmax: 4, ymin: -6, ymax: 6, xStep: 1, yStep: 1 });
const plane2 = new Plane($('plane2'), { equal: false, xmin: -4, xmax: 4, ymin: -6, ymax: 6, xStep: 1, yStep: 2, yLabel: "y＝f′(x)" });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

const f = (x) => ((state.a * x + state.b) * x + state.c) * x + state.d;
const df = (x) => (3 * state.a * x + 2 * state.b) * x + state.c;
const V = (v) => fracText(Math.round(v * 1e9) / 1e9, 12);

// f′(x) ＝ 0 の解（小さい順）
function crit() {
  const A = 3 * state.a, B = 2 * state.b, C = state.c;
  const D = B * B - 4 * A * C;
  if (D < -1e-9) return { D, xs: [] };
  if (Math.abs(D) <= 1e-9) return { D: 0, xs: [-B / (2 * A)] };
  const r = Math.sqrt(D);
  return { D, xs: [(-B - r) / (2 * A), (-B + r) / (2 * A)].sort((p, q) => p - q) };
}

function view() {
  const { xs } = crit();
  const pts = [-2, 2, ...xs].map((x) => f(x));
  const lo = Math.min(...pts, 0), hi = Math.max(...pts, 0);
  const pad = Math.max(1.5, (hi - lo) * 0.25);
  const cx = xs.length ? (xs[0] + xs[xs.length - 1]) / 2 : 0;
  const half = Math.max(3, xs.length === 2 ? (xs[1] - xs[0]) * 1.4 : 3);
  return { xmin: Math.round(cx - half) - 0.5, xmax: Math.round(cx + half) + 0.5, ymin: Math.floor(lo - pad), ymax: Math.ceil(hi + pad) };
}

function draw() {
  const v = view();
  const span = v.ymax - v.ymin;
  plane.setView({ ...v, yStep: span > 30 ? 5 : span > 14 ? 2 : 1 });
  plane.begin();
  plane.grid();
  plane.axes();
  const { xs } = crit();
  const show = lesson.graph === 'show';
  if (show) {
    if (state.color) {
      const cuts = [plane.r.xmin, ...xs, plane.r.xmax];
      for (let i = 0; i + 1 < cuts.length; i++) {
        const m = (cuts[i] + cuts[i + 1]) / 2;
        plane.func(f, { from: cuts[i], to: cuts[i + 1], color: df(m) >= 0 ? COLORS.main : COLORS.warm, width: 3.5 });
      }
    } else plane.func(f, { color: COLORS.main, width: 3.5 });
    if (xs.length === 2) {
      for (const x of xs) {
        const isMax = (state.a > 0) === (x === xs[0]);
        const lab = lesson.answer === 'show' ? `${isMax ? '極大' : '極小'} (${V(x)}, ${V(f(x))})` : isMax ? '極大' : '極小';
        plane.point(x, f(x), { r: 6, color: COLORS.red, label: lab, labelColor: COLORS.red, dy: isMax ? -12 : 26 });
        plane.segment(x, 0, x, f(x), { color: COLORS.soft, width: 1, dash: [3, 4] });
      }
    } else if (xs.length === 1) {
      plane.point(xs[0], f(xs[0]), { r: 5, color: COLORS.third, label: lesson.answer === 'show' ? '傾き 0（極値ではない）' : '', labelColor: COLORS.third });
    }
  }
  sketch.draw();

  // f′(x)
  const dvals = [v.xmin, v.xmax, ...xs].map(df);
  const dlo = Math.min(...dvals, -1), dhi = Math.max(...dvals, 1);
  const dpad = (dhi - dlo) * 0.15;
  // 高さが大きくなりすぎないように、いちばん下から 16 までにする
  const y0 = dlo - dpad, y1 = Math.min(dhi + dpad, y0 + 16);
  plane2.setView({ xmin: v.xmin, xmax: v.xmax, ymin: y0, ymax: y1, yStep: y1 - y0 > 12 ? 4 : 2 });
  plane2.begin();
  // ＋ と − の部分をぬる
  const N = 200;
  for (let i = 0; i < N; i++) {
    const x0 = plane2.r.xmin + ((plane2.r.xmax - plane2.r.xmin) * i) / N;
    const x1 = x0 + (plane2.r.xmax - plane2.r.xmin) / N;
    const y = df((x0 + x1) / 2);
    plane2.rect(x0, 0, x1, Math.max(plane2.r.ymin, Math.min(plane2.r.ymax, y)), { fill: y >= 0 ? 'rgba(31,122,209,0.18)' : 'rgba(226,112,58,0.22)' });
  }
  plane2.grid();
  plane2.axes();
  plane2.func(df, { color: COLORS.ink, width: 2.5 });
  for (const x of xs) {
    plane2.point(x, 0, { r: 5, color: COLORS.red });
    plane2.segment(x, plane2.r.ymin, x, plane2.r.ymax, { color: COLORS.soft, width: 1, dash: [3, 4] });
  }
}
const redraw = redrawer(draw);

const poly = (cs, vars) => {
  let out = '';
  cs.forEach((c, i) => {
    if (Math.abs(c) < 1e-12) return;
    const p = vars[i];
    const mag = Math.abs(c) === 1 && p ? '' : fmt(Math.abs(c));
    out += out ? ` ${c < 0 ? '−' : '＋'} ${mag}${p}` : `${c < 0 ? '−' : ''}${mag}${p}`;
  });
  return out || '0';
};

function table() {
  const { xs } = crit();
  const cells = [];
  // 区間と点を交互に
  const sgn = (x) => (df(x) > 1e-9 ? '＋' : df(x) < -1e-9 ? '−' : '0');
  const pts = [-Infinity, ...xs, Infinity];
  for (let i = 0; i + 1 < pts.length; i++) {
    const lo = pts[i], hi = pts[i + 1];
    const m = lo === -Infinity ? hi - 1 - Math.abs(hi || 0) : hi === Infinity ? lo + 1 + Math.abs(lo || 0) : (lo + hi) / 2;
    const mid = Number.isFinite(m) ? m : 0;
    cells.push({ x: '…', d: sgn(mid), f: df(mid) > 0 ? '↗' : '↘', cls: df(mid) > 0 ? 'up' : 'down' });
    if (i < xs.length) {
      const x = xs[i];
      const before = df(x - 1e-3), after = df(x + 1e-3);
      const kind = before > 0 && after < 0 ? '極大' : before < 0 && after > 0 ? '極小' : '';
      cells.push({ x: V(x), d: '0', f: `${kind ? kind + ' ' : ''}${V(f(x))}`, cls: '' });
    }
  }
  return cells;
}

function update() {
  for (const row of $('sliders').querySelectorAll('.slider')) {
    const k = row.dataset.k;
    row.querySelector('input').value = state[k];
    row.querySelector('input').disabled = !!lesson.lock;
    row.querySelector('.val').textContent = fmt(state[k], 1);
  }
  $('presetSel').disabled = !!lesson.lock;
  const p = PRESETS.findIndex(([, c]) => c[0] === state.a && c[1] === state.b && c[2] === state.c && c[3] === state.d);
  $('presetSel').value = String(p);
  $('colorChk').checked = state.color;
  $('topStage').classList.toggle('covered', lesson.graph === 'hide');
  $('formula').innerHTML = `f(<i>x</i>) ＝ ${poly([state.a, state.b, state.c, state.d], ['<i>x</i><sup>3</sup>', '<i>x</i><sup>2</sup>', '<i>x</i>', ''])}`;
  $('dformula').innerHTML = `f′(<i>x</i>) ＝ ${poly([3 * state.a, 2 * state.b, state.c], ['<i>x</i><sup>2</sup>', '<i>x</i>', ''])}`;
  const cells = table();
  const hide = lesson.table !== 'show';
  $('inc').innerHTML = `<tr><th>x</th>${cells.map((c) => `<td>${c.x}</td>`).join('')}</tr><tr><th>f′(x)</th>${cells.map(() => '<td></td>').join('')}</tr><tr><th>f(x)</th>${cells.map(() => '<td></td>').join('')}</tr>`;
  const r1 = $('inc').rows[1].cells, r2 = $('inc').rows[2].cells;
  cells.forEach((c, i) => {
    hideable(r1[i + 1], c.d, hide);
    hideable(r2[i + 1], c.f, hide);
    if (!hide && c.cls) r2[i + 1].className = c.cls;
  });
  const { D, xs } = crit();
  const hidden = lesson.answer !== 'show';
  $('readout').innerHTML = `f′(x) ＝ 0 の判別式 D ${D > 0 ? '＞' : D < 0 ? '＜' : '＝'} 0 → <b></b>`;
  hideable($('readout').querySelector('b'), xs.length === 2
    ? `極大値・極小値がある（x ＝ ${xs.map(V).join('、')}）`
    : `極値はない（${state.a > 0 ? 'ずっと増加' : 'ずっと減少'}）`, hidden);
  redraw();
}

// ---------- 操作 ----------
PRESETS.forEach(([n], i) => {
  const o = document.createElement('option');
  o.value = String(i);
  o.textContent = `f(x) ＝ ${n}`;
  $('presetSel').append(o);
});
const custom = document.createElement('option');
custom.value = '-1';
custom.textContent = '（スライダーで自由に）';
$('presetSel').append(custom);
function setPreset(i) { [state.a, state.b, state.c, state.d] = PRESETS[i][1]; }
$('presetSel').addEventListener('change', (e) => { const i = Number(e.target.value); if (i >= 0) { setPreset(i); sketch.clear(); } update(); });
for (const [k, lo, hi, st] of [['a', -2, 2, 0.5], ['b', -9, 9, 1], ['c', -12, 12, 1], ['d', -6, 6, 1]]) {
  const row = document.createElement('div');
  row.className = 'slider';
  row.dataset.k = k;
  row.innerHTML = `<span class="name">${k}</span><input type="range" min="${lo}" max="${hi}" step="${st}" aria-label="${k}"><span class="val"></span>`;
  row.querySelector('input').addEventListener('input', (e) => {
    let v = Number(e.target.value);
    if (k === 'a' && v === 0) v = state.a > 0 ? -0.5 : 0.5;
    state[k] = v;
    update();
  });
  $('sliders').append(row);
}
$('colorChk').addEventListener('change', (e) => { state.color = e.target.checked; update(); });
new ResizeObserver(redraw).observe($('plane'));
new ResizeObserver(redraw).observe($('plane2'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('cubic-function', (v, { entered }) => {
  if (entered) {
    const i = Number(v.preset);
    if (v.preset !== null && v.preset !== '' && PRESETS[i]) setPreset(i);
    state.color = v.color !== false;
    // 予想は、新しくかき始めるとき・使わないときだけ消す（確かめるステップでは残してくらべる）
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  lesson.table = v.table;
  lesson.graph = v.graph;
  predict.apply(v.predict, entered);
  update();
});
