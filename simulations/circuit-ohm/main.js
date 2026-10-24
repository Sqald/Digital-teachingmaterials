'use strict';

/*
 * 回路と電流・電圧（中2 理1-(3) 電流）
 * 抵抗1つ・直列・並列の回路で、電流計・電圧計の値を調べる。
 * 直列：電流はどこも同じ、電圧は分かれる。並列：電圧はどこも同じ、電流は分かれる。
 * オームの法則 V = RI、合成抵抗も求める。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, FONT, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const state = { mode: 'series', V: 6, R1: 10, R2: 20, flow: 'current' };
const lesson = { meters: 'show', graph: 'show' };

// ---------- 計算 ----------

function solve() {
  const { V, R1, R2, mode } = state;
  if (mode === 'single') return { R: R1, I: V / R1, I1: V / R1, I2: 0, V1: V, V2: 0 };
  if (mode === 'series') {
    const R = R1 + R2;
    const I = V / R;
    return { R, I, I1: I, I2: I, V1: I * R1, V2: I * R2 };
  }
  const R = (R1 * R2) / (R1 + R2);
  return { R, I: V / R, I1: V / R1, I2: V / R2, V1: V, V2: V };
}

// ---------- 回路図 ----------

const plane = new Plane($('circuit'), { xmin: 0, xmax: 10, ymin: 0.2, ymax: 7.6 });

// 導線（電流の向きにならべる）と、流れる電流の名前
function wires() {
  const m = state.mode;
  const left = [[[1, 3.65], [1, 6]], 'I'];
  const back = [[[9, 6], [9, 1], [1, 1], [1, 3.35]], 'I'];
  if (m === 'parallel') {
    return [
      [[[1, 3.65], [1, 6], [3, 6]], 'I'],
      [[[3, 6], [7, 6]], 'I1'],
      [[[3, 6], [3, 3.6], [7, 3.6], [7, 6]], 'I2'],
      [[[7, 6], [9, 6], [9, 1], [1, 1], [1, 3.35]], 'I'],
    ];
  }
  return [left, [[[1, 6], [9, 6]], 'I'], back];
}

function resistors() {
  const m = state.mode;
  if (m === 'single') return [{ x: 5, y: 6, name: 'R₁', R: state.R1, v: 'V1' }];
  if (m === 'series') return [{ x: 3.6, y: 6, name: 'R₁', R: state.R1, v: 'V1' }, { x: 6.4, y: 6, name: 'R₂', R: state.R2, v: 'V2' }];
  return [{ x: 5, y: 6, name: 'R₁', R: state.R1, v: 'V1' }, { x: 5, y: 3.6, name: 'R₂', R: state.R2, v: 'V2', below: true }];
}

function polyLen(pts) {
  let L = 0;
  for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return L;
}
function polyAt(pts, s) {
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
    const l = Math.hypot(bx - ax, by - ay);
    if (s <= l) return { x: ax + ((bx - ax) * s) / l, y: ay + ((by - ay) * s) / l, dx: (bx - ax) / l, dy: (by - ay) / l };
    s -= l;
  }
  const n = pts.length - 1;
  return { x: pts[n][0], y: pts[n][1], dx: 0, dy: 0 };
}

function meterCircle(x, y, letter, color) {
  plane.circle(x, y, 0.4, { fill: '#fff', color, width: 2.5 });
  plane.text(letter, x, y, { align: 'center', bold: true, color, size: 17, bg: false });
}

const val = (key, s) => {
  const v = s[key];
  if (key[0] === 'V') return `${fmt(v, 2)} V`;
  return `${fmt(v, 2)} A`;
};

let t = 0;
function draw() {
  plane.begin();
  const s = solve();
  const ws = wires();
  for (const [pts] of ws) plane.poly(pts, { color: COLORS.ink, width: 2.5 });

  // 電源（長い線が＋極）
  plane.segment(0.55, 3.65, 1.45, 3.65, { color: COLORS.ink, width: 3 });
  plane.segment(0.8, 3.35, 1.2, 3.35, { color: COLORS.ink, width: 6 });
  plane.text('＋', 0.35, 3.85, { color: COLORS.red, bold: true, align: 'center' });
  plane.text('−', 0.35, 3.15, { color: COLORS.main, bold: true, align: 'center' });
  plane.text(`電源 ${fmt(state.V, 1)} V`, 1.6, 3.5, { color: COLORS.ink, bold: true });

  // 電流・電子の流れ
  if (state.flow !== 'none') {
    const gap = 0.55;
    for (const [pts, key] of ws) {
      const I = s[key];
      if (I <= 0) continue;
      const L = polyLen(pts);
      const sign = state.flow === 'current' ? 1 : -1;
      const phase = (((t * I * 1.6 * sign) % gap) + gap) % gap;
      for (let d = phase; d < L; d += gap) {
        const p = polyAt(pts, d);
        if (state.flow === 'electron') plane.circle(p.x, p.y, 4, { px: true, fill: COLORS.main });
        else {
          const { ctx } = plane;
          const X = plane.X(p.x), Y = plane.Y(p.y);
          const a = Math.atan2(-p.dy, p.dx);
          ctx.save();
          ctx.fillStyle = COLORS.warm;
          ctx.beginPath();
          ctx.moveTo(X + 7 * Math.cos(a), Y + 7 * Math.sin(a));
          ctx.lineTo(X + 5 * Math.cos(a + 2.5), Y + 5 * Math.sin(a + 2.5));
          ctx.lineTo(X + 5 * Math.cos(a - 2.5), Y + 5 * Math.sin(a - 2.5));
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
    }
  }

  // 抵抗と電圧計
  const show = lesson.meters === 'show';
  for (const r of resistors()) {
    plane.rect(r.x - 0.7, r.y - 0.25, r.x + 0.7, r.y + 0.25, { fill: '#fff', stroke: COLORS.ink, width: 2.5 });
    plane.text(`${r.name} ${r.R}Ω`, r.x, r.y, { align: 'center', size: 13, bold: true, dy: 22 });
    const vy = r.below ? r.y - 1.25 : r.y + 1;
    plane.poly([[r.x - 1, r.y], [r.x - 1, vy], [r.x - 0.4, vy]], { color: COLORS.third, width: 1.5 });
    plane.poly([[r.x + 1, r.y], [r.x + 1, vy], [r.x + 0.4, vy]], { color: COLORS.third, width: 1.5 });
    meterCircle(r.x, vy, 'V', COLORS.third);
    plane.text(show ? val(r.v, s) : '？ V', r.x + 1.15, vy, { color: COLORS.third, bold: true, size: 14 });
  }
  // 電流計
  meterCircle(9, 3.5, 'A', COLORS.red);
  plane.text(show ? `I ＝ ${val('I', s)}` : 'I ＝ ？ A', 9, 3.5, { color: COLORS.red, bold: true, size: 14, align: 'right', dx: -26 });
  if (state.mode === 'parallel') {
    // 枝分かれした先の電流計
    meterCircle(6.55, 6, 'A', COLORS.red);
    meterCircle(6.55, 3.6, 'A', COLORS.red);
    plane.text(show ? `I₁ ＝ ${val('I1', s)}` : 'I₁ ＝ ？ A', 7.15, 6, { color: COLORS.red, bold: true, size: 13, dy: -14 });
    plane.text(show ? `I₂ ＝ ${val('I2', s)}` : 'I₂ ＝ ？ A', 7.15, 3.6, { color: COLORS.red, bold: true, size: 13, dy: 16 });
  }
}

// ---------- グラフ ----------

const graph = new Plane($('plane'), {
  equal: false, xmin: 0, xmax: 12, ymin: 0, ymax: 1, xStep: 2,
  xLabel: '電圧〔V〕', yLabel: '電流〔A〕', pad: { l: 40, r: 12, t: 22, b: 26 },
});
const sketch = new Sketch(graph, { onChange: () => redrawGraph() });

function drawGraph() {
  const s = solve();
  const top = Math.max(0.6, 12 / Math.min(s.R, state.R1, state.mode === 'single' ? state.R1 : state.R2));
  graph.setView({ ymax: Math.ceil(top * 1.1 * 5) / 5 });
  graph.begin();
  graph.grid();
  graph.axes();
  if (lesson.graph === 'show') {
    graph.func((v) => v / state.R1, { color: COLORS.third, width: 2, from: 0, dash: [6, 4] });
    if (state.mode !== 'single') {
      graph.func((v) => v / state.R2, { color: COLORS.second, width: 2, from: 0, dash: [6, 4] });
      graph.func((v) => v / s.R, { color: COLORS.red, width: 3, from: 0 });
    }
    graph.point(state.V, s.I, { r: 6, color: COLORS.red });
  }
  sketch.draw();
}
const redrawGraph = redrawer(drawGraph);
const predict = predictTools(sketch, { onChange: () => redrawGraph() });

function update() {
  const s = solve();
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.mode === state.mode));
  document.querySelectorAll('#flowSeg button').forEach((b) => b.classList.toggle('active', b.dataset.flow === state.flow));
  $('vRange').value = state.V;
  $('vVal').textContent = `${fmt(state.V, 1)} V`;
  $('r1Range').value = state.R1;
  $('r1Val').textContent = `${state.R1} Ω`;
  $('r2Range').value = state.R2;
  $('r2Val').textContent = `${state.R2} Ω`;
  $('r2Row').hidden = state.mode === 'single';

  const hidden = lesson.meters !== 'show';
  const items = [['電流 I（全体）', `${fmt(s.I, 3)} A（${fmt(s.I * 1000, 0)} mA）`]];
  if (state.mode === 'parallel') items.push(['R₁ を流れる電流 I₁', `${fmt(s.I1, 3)} A`], ['R₂ を流れる電流 I₂', `${fmt(s.I2, 3)} A`]);
  items.push(['R₁ の電圧 V₁', `${fmt(s.V1, 2)} V`]);
  if (state.mode !== 'single') items.push(['R₂ の電圧 V₂', `${fmt(s.V2, 2)} V`]);
  $('meters').innerHTML = items.map(([n]) => `<div class="readout">${n}<br><b></b></div>`).join('');
  [...$('meters').querySelectorAll('b')].forEach((b, i) => hideable(b, items[i][1], hidden));
  $('meterNote').textContent = hidden ? '（押すと開きます）' : '';
  const rule = state.mode === 'series'
    ? 'R ＝ R₁ ＋ R₂'
    : state.mode === 'parallel' ? '1/R ＝ 1/R₁ ＋ 1/R₂' : 'R ＝ V ÷ I';
  $('total').innerHTML = `回路全体の抵抗 R ＝ <b></b>　<small>（${rule}）</small>`;
  hideable($('total').querySelector('b'), `${fmt(s.R, 2)} Ω`, hidden);

  $('graphStage').classList.toggle('covered', lesson.graph === 'hide');
  $('legend').innerHTML = state.mode === 'single'
    ? `<span><i style="border-color:${COLORS.third};border-top-style:dashed"></i>R₁</span>`
    : `<span><i style="border-color:${COLORS.third};border-top-style:dashed"></i>R₁だけ</span><span><i style="border-color:${COLORS.second};border-top-style:dashed"></i>R₂だけ</span><span><i style="border-color:${COLORS.red}"></i>回路全体</span>`;
  draw();
  redrawGraph();
}

// ---------- 操作 ----------

document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.mode; update(); }));
document.querySelectorAll('#flowSeg button').forEach((b) => b.addEventListener('click', () => { state.flow = b.dataset.flow; update(); }));
$('vRange').addEventListener('input', (e) => { state.V = Number(e.target.value); update(); });
$('r1Range').addEventListener('input', (e) => { state.R1 = Number(e.target.value); update(); });
$('r2Range').addEventListener('input', (e) => { state.R2 = Number(e.target.value); update(); });

let last = performance.now();
function loop(now) {
  t += Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  if (state.flow !== 'none') draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
new ResizeObserver(() => { draw(); redrawGraph(); }).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('circuit-ohm', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    const num = (x) => (x === null || x === '' ? NaN : Number(x));
    if (Number.isFinite(num(v.V))) state.V = Math.max(0, Math.min(12, num(v.V)));
    if (Number.isFinite(num(v.R1))) state.R1 = Math.max(5, Math.min(40, num(v.R1)));
    if (Number.isFinite(num(v.R2))) state.R2 = Math.max(5, Math.min(40, num(v.R2)));
    if (v.flow) state.flow = v.flow;
    // 予想は、新しくかき始めるとき・使わないときだけ消す（確かめるステップでは残してくらべる）
    if (v.predict !== 'on') sketch.clear();
  }
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.mode && !!v.modeLock && b.dataset.mode !== v.mode; });
  $('vRange').disabled = !!v.vLock;
  $('r1Range').disabled = !!v.rLock;
  $('r2Range').disabled = !!v.rLock;
  lesson.meters = v.meters;
  lesson.graph = v.graph;
  predict.apply(v.predict, entered);
  update();
});
