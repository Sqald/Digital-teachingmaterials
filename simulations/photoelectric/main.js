'use strict';

/*
 * 光電効果（物理 (4) 原子・電子と光）
 * 金属に光を当てると電子が飛び出す。飛び出すかどうかは光の強さではなく振動数で決まる。
 * 光子のエネルギー hν が仕事関数 W より大きいと、運動エネルギーの最大値 K₀ ＝ hν − W の電子が飛び出す。
 * K₀-ν グラフは傾き h の直線で、ν 軸との交点が限界振動数 ν₀ ＝ W/h。光を強くすると、飛び出す電子の数が増える。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const METALS = { Cs: { name: 'セシウム', W: 2.14 }, Na: { name: 'ナトリウム', W: 2.36 }, Zn: { name: '亜鉛', W: 4.31 }, Pt: { name: '白金', W: 5.65 } };

const state = { metal: 'Na', lam: 400, I: 3, recs: [] };
const lesson = { answer: 'show', graph: 'show' };
const eV = (lam) => 1240 / lam;
const nu = (lam) => 3000 / lam; // ×10¹⁴ Hz
const K0 = () => eV(state.lam) - METALS[state.metal].W;

function wlColor(nm) {
  if (nm < 380) return [150, 90, 220];
  let r = 0, g = 0, b = 0;
  if (nm < 440) { r = (440 - nm) / 60; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; } else if (nm < 510) { g = 1; b = (510 - nm) / 20; } else if (nm < 580) { r = (nm - 510) / 70; g = 1; } else if (nm < 645) { r = 1; g = (645 - nm) / 65; } else r = 1;
  return [r, g, b].map((x) => Math.round(255 * Math.min(1, x)));
}

const scene = new Plane($('scene'), { equal: false, xmin: 0, xmax: 16, ymin: 0, ymax: 8, pad: { l: 0, r: 0, t: 0, b: 0 } });
const graph = new Plane($('graph'), { equal: false, xmin: 0, xmax: 20.5, ymin: -6, ymax: 6.5, xStep: 2, yStep: 1, xLabel: 'ν〔×10¹⁴ Hz〕', yLabel: 'K₀〔eV〕', pad: { l: 36, r: 12, t: 14, b: 24 } });
const sketch = new Sketch(graph, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

let photons = [], electrons = [];
function drawScene() {
  scene.begin();
  const col = wlColor(state.lam), k = K0();
  // 金属板
  scene.rect(2, 1, 3, 7, { fill: '#b8bfc6', stroke: COLORS.ink, width: 2 });
  scene.text(METALS[state.metal].name, 2.5, 1, { dy: 14, align: 'center', size: 13, bold: true });
  // 光子（波打つ矢印）
  for (const p of photons) {
    const pts = [];
    for (let i = 0; i <= 20; i++) { const x = p.x - 1.2 + i * 0.06; pts.push([x, p.y + 0.12 * Math.sin((x * 2 * Math.PI) / (state.lam / 160))]); }
    scene.poly(pts, { color: `rgb(${col[0]},${col[1]},${col[2]})`, width: 2.5 });
  }
  // 電子
  for (const e of electrons) {
    scene.circle(e.x, e.y, 5, { px: true, fill: COLORS.main });
    scene.text('e⁻', e.x, e.y, { dy: -10, align: 'center', size: 10, color: COLORS.main });
  }
  scene.text('光', 14.5, 7.3, { align: 'center', size: 14, bold: true, color: `rgb(${col[0]},${col[1]},${col[2]})` });
  if (k <= 0) scene.text('電子は飛び出さない', 6, 4, { size: 16, bold: true, color: COLORS.red });
}

function drawGraph() {
  graph.begin();
  graph.grid();
  graph.axes();
  const W = METALS[state.metal].W;
  if (lesson.graph === 'show') {
    if (lesson.answer === 'show') {
      graph.func((n) => 0.4136 * n - W, { from: 0, to: 20.5, color: 'rgba(31,122,209,0.3)', width: 2, dash: [6, 4] });
      graph.func((n) => 0.4136 * n - W, { from: W / 0.4136, to: 20.5, color: COLORS.main, width: 2.5 });
      graph.point(W / 0.4136, 0, { r: 5, color: COLORS.third, label: 'ν₀', dy: 14, dx: 4 });
    }
    for (const r of state.recs) graph.point(r[0], r[1], { r: 6, color: r[1] > 0 ? COLORS.red : COLORS.soft });
  }
  if (lesson.graph === 'show' && lesson.answer === 'show') graph.point(nu(state.lam), Math.max(0, K0()), { r: 7, color: COLORS.warm, ring: COLORS.ink });
  sketch.draw();
}

function draw() { drawScene(); drawGraph(); }
const redraw = redrawer(draw);

function update() {
  const s = state, hidden = lesson.answer !== 'show', m = METALS[s.metal];
  document.querySelectorAll('#metalSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.k === s.metal); b.disabled = !!lesson.metalLock && b.dataset.k !== s.metal; });
  $('lamRange').value = s.lam; $('lamVal').textContent = `${s.lam} nm`;
  $('intRange').value = s.I; $('intVal').textContent = s.I;
  $('lamRange').disabled = !!lesson.lamLock;
  $('graphStage').classList.toggle('covered', lesson.graph !== 'show');
  const E = eV(s.lam), k = E - m.W;
  $('readout').innerHTML = `光子 1 個のエネルギー hν ＝ ${fmt(E, 2)} eV（ν ＝ ${fmt(nu(s.lam), 2)}×10¹⁴ Hz）<br>${m.name}の仕事関数 W ＝ ${m.W} eV<br>電子は：<b></b><br>K₀ ＝ hν − W ＝ <b></b><br>阻止電圧 V₀ ＝ K₀/e ＝ <b></b>`;
  const bs = $('readout').querySelectorAll('b');
  hideable(bs[0], k > 0 ? `飛び出す（光が強いほど数が多い）` : '飛び出さない（光をどんなに強くしても）', hidden);
  hideable(bs[1], k > 0 ? `${fmt(k, 2)} eV` : '−（飛び出さない）', hidden);
  hideable(bs[2], k > 0 ? `${fmt(k, 2)} V` : '−', hidden);
  redraw();
}

// ---------- 操作 ----------
let last = performance.now(), acc = 0;
function tick(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  acc += dt * state.I * 3;
  while (acc > 1) { acc -= 1; photons.push({ x: 15, y: 1.5 + Math.random() * 5 }); }
  const k = K0();
  photons = photons.filter((p) => {
    p.x -= dt * 9;
    if (p.x <= 3) {
      if (k > 0) {
        // 運動エネルギーは 0〜K₀ の間（K₀ がいちばん速い）
        const sp = Math.sqrt(k * (0.4 + 0.6 * Math.random())) * 2.2;
        const a = (Math.random() - 0.5) * 1.2;
        electrons.push({ x: 3.1, y: p.y, vx: sp * Math.cos(a), vy: sp * Math.sin(a) });
      }
      return false;
    }
    return true;
  });
  electrons = electrons.filter((e) => { e.x += e.vx * dt; e.y += e.vy * dt; return e.x < 16 && e.y > 0 && e.y < 8; });
  drawScene();
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
document.querySelectorAll('#metalSeg button').forEach((b) => b.addEventListener('click', () => { state.metal = b.dataset.k; state.recs = []; electrons = []; update(); }));
$('lamRange').addEventListener('input', (e) => { state.lam = Number(e.target.value); electrons = []; update(); });
$('intRange').addEventListener('input', (e) => { state.I = Number(e.target.value); update(); });
$('recBtn').addEventListener('click', () => {
  const n = nu(state.lam);
  state.recs = state.recs.filter((r) => Math.abs(r[0] - n) > 1e-6);
  state.recs.push([n, Math.max(0, K0())]);
  update();
});
$('clearBtn').addEventListener('click', () => { state.recs = []; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('photoelectric', (v, { entered }) => {
  if (entered) {
    if (v.metal && METALS[v.metal]) state.metal = v.metal;
    const lam = Number(v.lam), I = Number(v.I);
    if (v.lam !== null && v.lam !== '' && Number.isFinite(lam)) state.lam = lam;
    if (v.I !== null && v.I !== '' && Number.isFinite(I)) state.I = I;
    if (v.reset) state.recs = [];
    electrons = [];
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.metalLock = !!v.metalLock;
  lesson.lamLock = !!v.lamLock;
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  predict.apply(v.predict, entered);
  update();
});
