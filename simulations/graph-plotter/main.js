'use strict';

/*
 * 関数グラフ電卓（中1〜数Ⅲ・計算ツール）
 * 式を3つまで入力してグラフをかく。式の中の文字 a・b・c・k・p・q はスライダーで無段階に変えられる（整数でピタッ）。
 * 表示している範囲の x 切片・y 切片・極大・極小・2つのグラフの交点を数値で求め（二分法・黄金分割）、値の表もつくる。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, niceStep, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const VARS = ['x', 'a', 'b', 'c', 'k', 'p', 'q'];
const PARAMS = ['a', 'b', 'c', 'k', 'p', 'q'];
const FCOL = [COLORS.main, COLORS.red, COLORS.second];
const NAMES = ['①', '②', '③'];
const PRESETS = [
  ['ax+b', '一次関数 y＝ax＋b', { a: 2, b: 1 }],
  ['ax^2', 'y＝ax²', { a: 1 }],
  ['ax^2+bx+c', '二次関数 y＝ax²＋bx＋c', { a: 1, b: -2, c: -3 }],
  ['a(x-p)^2+q', '二次関数 y＝a(x−p)²＋q', { a: 1, p: 2, q: -1 }],
  ['a/x', '反比例 y＝a/x', { a: 6 }],
  ['x^3-3x', '3次関数 y＝x³−3x', {}],
  ['a sin(bx)+c', '三角関数 y＝a sin bx＋c', { a: 2, b: 1, c: 0 }],
  ['a^x', '指数関数 y＝aˣ', { a: 2 }],
  ['log_a(x)', '対数関数 y＝logₐx', { a: 2 }],
  ['√(x)', '無理関数 y＝√x', {}],
  ['|x-a|', '絶対値 y＝|x−a|', { a: 1 }],
  ['1/(x-p)+q', '分数関数 y＝1/(x−p)＋q', { p: 1, q: 2 }],
];
const VIEWS = {
  std: { xmin: -10, xmax: 10, ymin: -10, ymax: 10 },
  small: { xmin: -5, xmax: 5, ymin: -5, ymax: 5 },
  trig: { xmin: -2 * Math.PI, xmax: 2 * Math.PI, ymin: -3.5, ymax: 3.5 },
  first: { xmin: -1, xmax: 20, ymin: -1, ymax: 20 },
  big: { xmin: -50, xmax: 50, ymin: -50, ymax: 50 },
};

const state = {
  src: ['x^2-2x-3', '', ''],
  on: [true, true, true],
  p: { a: 1, b: 0, c: 0, k: 1, p: 0, q: 0 },
  x: 1,
  pts: true,
  home: { ...VIEWS.std },
};
const lesson = { answer: 'show', graph: 'show', exprLock: false, paramLock: false, table: 'show' };
let comp = [null, null, null];

const plane = new Plane($('plane'), { ...VIEWS.std });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

// ---------- 式 ----------
function buildFx() {
  const box = $('fx');
  box.innerHTML = '';
  for (let i = 0; i < 3; i++) {
    const sw = document.createElement('label');
    sw.className = 'check';
    sw.innerHTML = `<input type="checkbox" ${state.on[i] ? 'checked' : ''} aria-label="${NAMES[i]}を表示"><span class="sw" style="background:${FCOL[i]}"></span>`;
    const yl = document.createElement('span');
    yl.className = 'yl';
    yl.textContent = `${NAMES[i]} y ＝`;
    const inp = document.createElement('input');
    inp.type = 'text';
    inp.id = `f${i}`;
    inp.value = state.src[i];
    inp.placeholder = i ? '（なくてもよい）' : '式を入れる';
    inp.setAttribute('aria-label', `式${NAMES[i]}`);
    inp.autocomplete = 'off';
    inp.spellcheck = false;
    const err = document.createElement('div');
    err.className = 'err';
    err.id = `err${i}`;
    box.append(sw, yl, inp, err);
    sw.querySelector('input').addEventListener('change', (e) => { state.on[i] = e.target.checked; update(); });
    inp.addEventListener('input', () => { state.src[i] = inp.value; compileAll(); update(); });
  }
}

function compileAll() {
  comp = state.src.map((s) => (s.trim() ? Expr.compile(s, VARS) : null));
  comp.forEach((c, i) => { $(`err${i}`).textContent = c && c.error ? `読めません：${c.error}` : ''; });
}

const scope = (x) => ({ x, ...state.p });
const fOf = (i) => {
  const c = comp[i];
  if (!c || c.error || !state.on[i]) return null;
  return (x) => c.fn(scope(x));
};
const active = () => [0, 1, 2].filter((i) => fOf(i));

// ---------- 文字のスライダー ----------
const RANGE = { a: [-10, 10], b: [-10, 10], c: [-10, 10], k: [-10, 10], p: [-10, 10], q: [-10, 10] };
function buildParams() {
  const box = $('params');
  box.innerHTML = PARAMS.map((v) => `<div class="slider" id="row-${v}" hidden><span class="name">${v}</span><input type="range" id="${v}Range" min="${RANGE[v][0]}" max="${RANGE[v][1]}" step="1" aria-label="${v} の値"><span class="val" id="${v}Val"></span></div>`).join('');
  for (const v of PARAMS) {
    const r = $(`${v}Range`);
    Plot.enhanceRange(r);
    r.addEventListener('input', () => { state.p[v] = Number(r.value); update(); });
  }
}

// ---------- 交点などを求める ----------
function bisect(g, a, b) {
  let ga = g(a);
  for (let k = 0; k < 60; k++) {
    const m = (a + b) / 2, gm = g(m);
    if (!Number.isFinite(gm)) return null;
    if ((gm > 0) === (ga > 0)) { a = m; ga = gm; } else b = m;
  }
  return (a + b) / 2;
}
function golden(g, a, b, sign) {
  // sign＝1 で最大、−1 で最小
  const r = (Math.sqrt(5) - 1) / 2;
  let c = b - r * (b - a), d = a + r * (b - a);
  for (let k = 0; k < 80; k++) {
    if (sign * g(c) > sign * g(d)) b = d; else a = c;
    c = b - r * (b - a); d = a + r * (b - a);
  }
  return (a + b) / 2;
}
function roots(g, x0, x1, ySpan) {
  const N = 1200, out = [];
  let px = x0, py = g(x0);
  for (let i = 1; i <= N; i++) {
    const x = x0 + ((x1 - x0) * i) / N, y = g(x);
    if (Number.isFinite(py) && Number.isFinite(y)) {
      if (py === 0) out.push(px);
      else if ((py < 0) !== (y < 0) && y !== 0) {
        // 漸近線をまたぐところ（値が大きくとぶ）は除く
        if (Math.abs(py) < ySpan && Math.abs(y) < ySpan) {
          const r = bisect(g, px, x);
          if (r !== null && Math.abs(g(r)) < 1e-6 * Math.max(1, ySpan)) out.push(r);
        }
      }
    }
    px = x; py = y;
  }
  if (Number.isFinite(py) && py === 0) out.push(px);
  return out;
}
function extrema(f, x0, x1, ySpan) {
  const N = 1200, out = [];
  const xs = [], ys = [];
  for (let i = 0; i <= N; i++) { const x = x0 + ((x1 - x0) * i) / N; xs.push(x); ys.push(f(x)); }
  for (let i = 1; i < N; i++) {
    const a = ys[i - 1], b = ys[i], c = ys[i + 1];
    if (![a, b, c].every(Number.isFinite)) continue;
    if (Math.abs(b - a) > ySpan / 4 || Math.abs(c - b) > ySpan / 4) continue;
    if (b > a && b >= c && !(b === c && b === a)) {
      const x = golden(f, xs[i - 1], xs[i + 1], 1);
      out.push({ x, y: f(x), kind: '極大' });
    } else if (b < a && b <= c && !(b === c && b === a)) {
      const x = golden(f, xs[i - 1], xs[i + 1], -1);
      out.push({ x, y: f(x), kind: '極小' });
    }
  }
  // 同じ点が2回入らないように
  return out.filter((p, j) => out.findIndex((q) => Math.abs(q.x - p.x) < (x1 - x0) / 600) === j);
}
const uniq = (arr, tol) => arr.filter((x, j) => arr.findIndex((y) => Math.abs(y - x) < tol) === j);

function keyPoints() {
  const r = plane.r || plane.view;
  const x0 = r.xmin, x1 = r.xmax, ySpan = (r.ymax - r.ymin) * 3;
  const tol = (x1 - x0) / 500;
  const pts = [];
  for (const i of active()) {
    const f = fOf(i);
    const ex = extrema(f, x0, x1, ySpan);
    for (const x of uniq(roots(f, x0, x1, ySpan), tol)) pts.push({ i, kind: 'x 切片', x, y: 0 });
    for (const e of ex) if (Math.abs(e.y) < 1e-7 && !pts.some((p) => p.i === i && p.kind === 'x 切片' && Math.abs(p.x - e.x) < tol)) pts.push({ i, kind: 'x 切片', x: e.x, y: 0 });
    const y0 = f(0);
    if (Number.isFinite(y0) && x0 <= 0 && x1 >= 0) pts.push({ i, kind: 'y 切片', x: 0, y: y0 });
    for (const e of ex) pts.push({ i, kind: e.kind, x: e.x, y: e.y });
  }
  const act = active();
  for (let u = 0; u < act.length; u++) for (let w = u + 1; w < act.length; w++) {
    const f = fOf(act[u]), g = fOf(act[w]);
    const d = (x) => f(x) - g(x);
    for (const x of uniq(roots(d, x0, x1, ySpan), tol)) pts.push({ i: act[u], j: act[w], kind: '交点', x, y: f(x) });
  }
  return pts.filter((p) => Number.isFinite(p.y)).slice(0, 40);
}

// ---------- かく ----------
let cachePts = [];
function draw() {
  plane.begin();
  plane.grid();
  plane.axes();
  const showCurves = lesson.graph === 'show';
  if (showCurves) {
    for (const i of active()) plane.func(fOf(i), { color: FCOL[i], width: 3 });
    if (state.pts && lesson.answer === 'show') {
      for (const p of cachePts) {
        if (p.y < plane.r.ymin || p.y > plane.r.ymax) continue;
        plane.point(p.x, p.y, { r: 4.5, color: '#fff', ring: p.kind === '交点' ? COLORS.ink : FCOL[p.i] });
      }
    }
    // 読みとる点
    for (const i of active()) {
      const y = fOf(i)(state.x);
      if (Number.isFinite(y) && y >= plane.r.ymin && y <= plane.r.ymax) {
        plane.segment(state.x, 0, state.x, y, { color: 'rgba(91,102,114,0.5)', width: 1, dash: [4, 4] });
        plane.point(state.x, y, { r: 6, color: FCOL[i], label: lesson.answer === 'show' ? `(${fmt(state.x, 2)}, ${fmt(y, 3)})` : '', labelColor: FCOL[i] });
      }
    }
  } else {
    plane.text('グラフの線は隠してあります', plane.r.xmin + (plane.r.xmax - plane.r.xmin) * 0.03, plane.r.ymax - (plane.r.ymax - plane.r.ymin) * 0.05, { color: COLORS.soft, size: 13 });
  }
  sketch.draw();
}
const redraw = redrawer(draw);

function syncXRange() {
  const v = plane.view;
  const r = $('xRange');
  const st = niceStep(v.xmax - v.xmin, 20);
  r.step = st;
  r.min = Math.ceil(v.xmin / st) * st;
  r.max = Math.floor(v.xmax / st) * st;
  state.x = Math.min(Number(r.max), Math.max(Number(r.min), state.x));
  r.value = state.x;
}

function renderTable() {
  const t = $('table');
  const start = Number($('tStart').value), step = Number($('tStep').value);
  const act = active();
  if (!Number.isFinite(start) || !(step > 0) || !act.length || lesson.table === 'hide') { t.innerHTML = lesson.table === 'hide' ? '<tr><td>表は隠してあります</td></tr>' : ''; return; }
  const xs = Array.from({ length: 7 }, (_, k) => Number((start + k * step).toFixed(10)));
  let html = `<tr><th>x</th>${xs.map((x) => `<td>${fmt(x, 3)}</td>`).join('')}</tr>`;
  for (const i of act) {
    html += `<tr><th style="color:${FCOL[i]}">${NAMES[i]}</th>${xs.map((x) => {
      const y = fOf(i)(x);
      const txt = Number.isFinite(y) ? fmt(y, 3) : '×';
      return lesson.table === 'hideY' ? `<td class="hidden reveal" data-v="${txt}">？</td>` : `<td>${txt}</td>`;
    }).join('')}</tr>`;
  }
  t.innerHTML = html;
  t.querySelectorAll('td.reveal').forEach((td) => td.addEventListener('click', () => { td.textContent = td.dataset.v; td.classList.remove('hidden', 'reveal'); }));
}

function update() {
  const used = new Set();
  for (let i = 0; i < 3; i++) if (comp[i] && !comp[i].error) comp[i].vars.forEach((v) => used.add(v));
  let anyParam = false;
  for (const v of PARAMS) {
    const row = $(`row-${v}`);
    row.hidden = !used.has(v);
    if (used.has(v)) anyParam = true;
    $(`${v}Range`).value = state.p[v];
    $(`${v}Range`).disabled = lesson.paramLock;
    row.classList.toggle('locked', lesson.paramLock);
    $(`${v}Val`).textContent = fmt(state.p[v], 2);
  }
  $('paramPanel').hidden = !anyParam;
  for (let i = 0; i < 3; i++) {
    const inp = $(`f${i}`);
    if (document.activeElement !== inp) inp.value = state.src[i];
    inp.disabled = lesson.exprLock;
  }
  $('presetSel').disabled = lesson.exprLock;
  $('ptsChk').checked = state.pts;

  plane.begin(); // 範囲（plane.r）を先に決める
  syncXRange();
  $('xVal').textContent = fmt(state.x, 2);
  const hidden = lesson.answer !== 'show';
  const act = active();
  $('readout').innerHTML = act.length
    ? act.map((i) => `<span style="color:${FCOL[i]}">${NAMES[i]}</span> x ＝ ${fmt(state.x, 3)} のとき y ＝ <b id="ro${i}"></b>`).join('<br>')
    : '式を入れてください';
  for (const i of act) {
    const y = fOf(i)(state.x);
    hideable($(`ro${i}`), Number.isFinite(y) ? fmt(y, 4) : '（値がない）', hidden || lesson.graph !== 'show');
  }
  cachePts = keyPoints();
  const list = $('points');
  if (!cachePts.length) list.innerHTML = '<li>なし</li>';
  else {
    list.innerHTML = cachePts.map((p) => `<li><span style="color:${FCOL[p.i]}">${NAMES[p.i]}${p.j !== undefined ? `<span style="color:${FCOL[p.j]}">${NAMES[p.j]}</span>` : ''}</span> ${p.kind}：<b></b></li>`).join('');
    [...list.querySelectorAll('b')].forEach((b, k) => hideable(b, `(${fmt(cachePts[k].x, 4)}, ${fmt(cachePts[k].y, 4)})`, hidden));
  }
  renderTable();
  redraw();
}

// ---------- 操作 ----------
buildFx();
buildParams();
for (const [src, name] of PRESETS) {
  const o = document.createElement('option');
  o.value = src; o.textContent = name;
  $('presetSel').append(o);
}
$('presetSel').addEventListener('change', (e) => {
  const p = PRESETS.find(([s]) => s === e.target.value);
  if (!p) return;
  state.src = [p[0], '', ''];
  Object.assign(state.p, p[2]);
  if (p[0].includes('sin')) setView(VIEWS.trig);
  else if (p[0].includes('log') || p[0].startsWith('√')) setView({ xmin: -2, xmax: 12, ymin: -5, ymax: 5 });
  e.target.value = '';
  compileAll();
  update();
});
$('ptsChk').addEventListener('change', (e) => { state.pts = e.target.checked; update(); });
$('xRange').addEventListener('input', (e) => { state.x = Number(e.target.value); update(); });
$('tStart').addEventListener('input', renderTable);
$('tStep').addEventListener('input', renderTable);

function setView(v) {
  plane.setView({ ...v });
  state.home = { ...v };
}
function zoomAt(f, cx, cy) {
  plane.zoom(f, cx, cy);
  update();
}
$('zoomIn').addEventListener('click', () => { const v = plane.view; zoomAt(0.8, (v.xmin + v.xmax) / 2, (v.ymin + v.ymax) / 2); });
$('zoomOut').addEventListener('click', () => { const v = plane.view; zoomAt(1.25, (v.xmin + v.xmax) / 2, (v.ymin + v.ymax) / 2); });
$('homeBtn').addEventListener('click', () => { plane.setView({ ...state.home }); update(); });
const canvas = $('plane');
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  const p = plane.eventPos(e);
  zoomAt(e.deltaY > 0 ? 1.12 : 1 / 1.12, p.x, p.y);
}, { passive: false });
let drag = null;
canvas.addEventListener('pointerdown', (e) => {
  if (sketch.enabled) return;
  const p = plane.eventPos(e);
  // グラフの線の近くなら読みとる点を動かす
  const near = lesson.graph === 'show' && active().some((i) => { const y = fOf(i)(p.x); return Number.isFinite(y) && Math.abs(plane.Y(y) - p.py) < 14; });
  drag = near ? { mode: 'trace' } : { mode: 'pan', px: p.px, py: p.py, v: { ...plane.view } };
  canvas.setPointerCapture(e.pointerId);
  if (near) { state.x = p.x; update(); }
});
canvas.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const p = plane.eventPos(e);
  if (drag.mode === 'trace') { state.x = p.x; update(); return; }
  const dx = (p.px - drag.px) / plane.sx, dy = (p.py - drag.py) / plane.sy;
  plane.setView({ xmin: drag.v.xmin - dx, xmax: drag.v.xmax - dx, ymin: drag.v.ymin + dy, ymax: drag.v.ymax + dy });
  update();
});
const endDrag = () => { drag = null; };
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

compileAll();
new ResizeObserver(() => update()).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('graph-plotter', (v, { entered }) => {
  if (entered) {
    if (v.f1 || v.f2 || v.f3) state.src = [v.f1 || '', v.f2 || '', v.f3 || ''];
    for (const k of PARAMS) {
      const n = Number(v[k]);
      if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(n)) state.p[k] = Math.min(10, Math.max(-10, n));
    }
    if (v.view && VIEWS[v.view]) setView(VIEWS[v.view]);
    state.on = [true, true, true];
    compileAll();
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.exprLock = !!v.exprLock;
  lesson.paramLock = !!v.paramLock;
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  lesson.table = v.table;
  predict.apply(v.predict, entered);
  update();
});
