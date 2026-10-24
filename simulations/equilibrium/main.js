'use strict';

/*
 * 化学平衡とルシャトリエの原理（化学 (2) 化学平衡）
 * 正反応と逆反応の速さが等しくなると、見かけ上反応が止まる（平衡状態）。
 * 条件（濃度・圧力・温度）を変えると、その変化をやわらげる向きに平衡が移動する（ルシャトリエの原理）。
 * 濃度平衡定数 K は温度だけで決まる。Q（そのときの濃度の比）が K より小さければ右へ、大きければ左へ進む。
 * 触媒は正反応・逆反応の両方を速くするので、平衡に達するまでの時間は短くなるが、平衡の位置は変わらない。
 * 2NO₂ ⇄ N₂O₄ は ΔH ＝ −57 kJ（K は 298 K で 217 L/mol）。アンモニアの K はモデルの値。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const Rg = 8.314, TWIN = 60;

const RX = {
  no2: {
    sp: [
      { f: 'NO₂', nu: -2, color: '#b5651d', unit: 0.0025, n0: 0 },
      { f: 'N₂O₄', nu: 1, color: '#7d8b99', unit: 0.0025, n0: 0.1 },
    ],
    eq: '2NO₂（赤かっ色） ⇄ N₂O₄（無色）　ΔH ＝ −57 kJ（右向きは発熱）',
    T: [270, 370, 10, 300], V0: 2, ymax: 0.15, yStep: 0.02,
    K: (T) => 217 * Math.exp((57000 / Rg) * (1 / T - 1 / 298)),
    kb: (T) => 0.03 * Math.exp(4000 * (1 / 298 - 1 / T)),
    Kunit: 'L/mol',
    adds: [['NO₂ を加える', 0, 0.02], ['N₂O₄ を加える', 1, 0.01]],
    hint: '温度を上げると、吸熱の向き（左：NO₂ がふえる）に移動して色がこくなる。体積を小さくする（圧力を上げる）と、分子の数がへる向き（右）に移動する。',
  },
  nh3: {
    sp: [
      { f: 'N₂', nu: -1, color: COLORS.main, unit: 0.05, n0: 1 },
      { f: 'H₂', nu: -3, color: '#9aa5b1', unit: 0.05, n0: 3 },
      { f: 'NH₃', nu: 2, color: COLORS.third, unit: 0.05, n0: 0 },
    ],
    eq: 'N₂ ＋ 3H₂ ⇄ 2NH₃　ΔH ＝ −92 kJ（右向きは発熱）',
    T: [600, 800, 20, 700], V0: 2, ymax: 3.5, yStep: 0.5,
    K: (T) => 0.22 * Math.exp((92000 / Rg) * (1 / T - 1 / 700)),
    kb: (T) => 0.25 * Math.exp(6000 * (1 / 700 - 1 / T)),
    Kunit: '(L/mol)²',
    adds: [['N₂ を加える', 0, 0.4], ['H₂ を加える', 1, 1.0], ['NH₃ を取り除く', 2, -0.5]],
    hint: '温度を下げると発熱の向き（右：NH₃ がふえる）に移動する。体積を小さくする（圧力を上げる）と、分子の数がへる向き（右）に移動する。触媒は平衡の位置を変えない。',
  },
};

const state = { rx: 'no2', T: 300, V: 2, cat: false };
const lesson = { answer: 'show', graph: 'show' };
let n = [], hist = [], marks = [], simT = 0, dots = [];
const rx = () => RX[state.rx];
const conc = () => n.map((x) => x / state.V);
function rates() {
  const r = rx(), c = conc(), kb = r.kb(state.T) * (state.cat ? 5 : 1), kf = kb * r.K(state.T);
  let fw = kf, bw = kb;
  r.sp.forEach((s, i) => { if (s.nu < 0) fw *= c[i] ** -s.nu; else bw *= c[i] ** s.nu; });
  return { fw, bw };
}
function Q() {
  const r = rx(), c = conc();
  let num = 1, den = 1;
  r.sp.forEach((s, i) => { if (s.nu > 0) num *= c[i] ** s.nu; else den *= c[i] ** -s.nu; });
  return den > 0 ? num / den : Infinity;
}

function reset(keepGraph, fromStart) {
  const r = rx();
  n = r.sp.map((s) => s.n0);
  if (!keepGraph) { hist = []; marks = []; simT = 0; }
  dots = r.sp.map(() => []);
  // ふつうは平衡の状態から始める（fromStart なら反応前から）
  if (!fromStart) for (let i = 0; i < 4000; i++) integrate(0.01);
  if (!keepGraph) hist.push([0, ...conc()]);
}
function integrate(dt) {
  const r = rx(), { fw, bw } = rates();
  let dxi = (fw - bw) * state.V * dt;
  // 物質量がマイナスにならないように
  r.sp.forEach((s, i) => {
    const lim = (n[i] * 0.3) / Math.abs(s.nu);
    if (s.nu * dxi < 0 && Math.abs(dxi) > lim) dxi = Math.sign(dxi) * lim;
  });
  r.sp.forEach((s, i) => { n[i] = Math.max(0, n[i] + s.nu * dxi); });
}
function mark(text) { marks.push([simT, text]); }

// ---------- かく ----------
const box = new Plane($('box'), { equal: false, xmin: 0, xmax: 16, ymin: 0, ymax: 7, pad: { l: 0, r: 0, t: 0, b: 0 } });
const graph = new Plane($('graph'), { equal: false, xmin: 0, xmax: TWIN, ymin: 0, ymax: 0.15, xStep: 5, yStep: 0.01, xLabel: '時間〔s〕', yLabel: '', pad: { l: 44, r: 12, t: 16, b: 24 } });
const sketch = new Sketch(graph, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const BX0 = 0.6, BY0 = 0.6, BY1 = 6.4, bx1 = () => BX0 + (11.5 * state.V) / 4;

function syncDots() {
  const r = rx(), x1 = bx1();
  r.sp.forEach((s, i) => {
    const want = Math.round(n[i] / s.unit), d = dots[i];
    while (d.length < want) d.push({ x: BX0 + 0.3 + Math.random() * (x1 - BX0 - 0.6), y: BY0 + 0.3 + Math.random() * (BY1 - BY0 - 0.6), a: Math.random() * 6.28 });
    while (d.length > want) d.splice(Math.floor(Math.random() * d.length), 1);
  });
}
function moveDots(dt) {
  const x1 = bx1(), sp = 1.2 * Math.sqrt(state.T / rx().T[3]);
  for (const d of dots) for (const p of d) {
    p.a += (Math.random() - 0.5) * 2;
    p.x += Math.cos(p.a) * sp * dt; p.y += Math.sin(p.a) * sp * dt;
    if (p.x < BX0 + 0.25) { p.x = BX0 + 0.25; p.a = Math.PI - p.a; }
    if (p.x > x1 - 0.25) { p.x = x1 - 0.25; p.a = Math.PI - p.a; }
    if (p.y < BY0 + 0.25) { p.y = BY0 + 0.25; p.a = -p.a; }
    if (p.y > BY1 - 0.25) { p.y = BY1 - 0.25; p.a = -p.a; }
  }
}
function drawBox() {
  box.begin();
  const r = rx(), x1 = bx1(), c = conc();
  const tint = state.rx === 'no2' ? `rgba(181,101,29,${Math.min(0.7, c[0] * 6)})` : 'rgba(31,122,209,0.04)';
  box.rect(BX0, BY0, x1, BY1, { fill: tint });
  // 分子の形：2原子・N₂O₄ は 2 つの玉、NH₃ は 3 つの玉の三角形
  const shapes = { 'NO₂': [[0, 0, 6]], 'N₂O₄': [[-4, 0, 6], [4, 0, 6]], 'N₂': [[-3.5, 0, 5], [3.5, 0, 5]], 'H₂': [[-2.5, 0, 3.5], [2.5, 0, 3.5]], 'NH₃': [[0, 4, 6], [-4, -2, 4], [4, -2, 4]] };
  r.sp.forEach((s, i) => {
    for (const p of dots[i]) for (const [dx, dy, rr] of shapes[s.f]) {
      const X = box.X(p.x) + dx * Math.cos(p.a) - dy * Math.sin(p.a), Y = box.Y(p.y) + dx * Math.sin(p.a) + dy * Math.cos(p.a);
      box.circle(box.toX(X), box.toY(Y), rr, { px: true, fill: s.color, color: '#fff', width: 1 });
    }
  });
  box.poly([[x1, BY1], [BX0, BY1], [BX0, BY0], [x1, BY0]], { color: COLORS.ink, width: 3 });
  box.rect(x1, BY0 - 0.2, x1 + 0.3, BY1 + 0.2, { fill: '#9aa5b1', stroke: COLORS.ink, width: 1.5 });
  box.rect(x1 + 0.3, 3.3, 15.8, 3.7, { fill: '#c3cad1' });
  // 凡例
  r.sp.forEach((s, i) => {
    box.circle(13.4, 6.2 - i * 0.7, 6, { px: true, fill: s.color });
    box.text(s.f, 13.7, 6.2 - i * 0.7, { size: 13, bold: true });
  });
  box.text(`${state.T} K`, 13.3, 1.2, { size: 14, bold: true, color: state.T > r.T[3] ? COLORS.red : COLORS.main });
  if (state.cat) box.text('触媒あり', 13.3, 0.6, { size: 12, color: COLORS.second });
}

function drawGraph() {
  const r = rx();
  graph.setView({ ymax: r.ymax, yStep: r.yStep });
  graph.begin();
  graph.grid();
  graph.axes();
  if (lesson.graph === 'show') {
    const h = hist[hist.length - 1];
    r.sp.forEach((s, i) => { if (hist.length > 1) graph.poly(hist.map((q) => [q[0], q[i + 1]]), { color: s.color, width: 2.5, clip: true }); });
    // 線の名前が重ならないように、14px ずつずらす
    const labs = r.sp.map((s, i) => ({ s, py: graph.Y(Math.min(h[i + 1], r.ymax * 0.97)) })).sort((a, b) => a.py - b.py);
    for (let i = 1; i < labs.length; i++) labs[i].py = Math.max(labs[i].py, labs[i - 1].py + 14);
    for (const l of labs) graph.text(l.s.f, h[0], graph.toY(l.py), { dx: 6, size: 12, bold: true, color: l.s.color });
    for (const [t, text] of marks) {
      graph.segment(t, 0, t, r.ymax, { color: 'rgba(91,102,114,0.5)', width: 1, dash: [3, 4] });
      graph.text(`▼${text}`, t, r.ymax, { dy: 2, baseline: 'top', size: 11, color: COLORS.soft });
    }
  }
  sketch.draw();
}

function draw() { drawBox(); drawGraph(); }
const redraw = redrawer(draw);

function update() {
  const s = state, r = rx(), hidden = lesson.answer !== 'show';
  document.querySelectorAll('#rxSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.k === s.rx); b.disabled = !!lesson.rxLock && b.dataset.k !== s.rx; });
  Object.assign($('TRange'), { min: r.T[0], max: r.T[1], step: r.T[2] });
  $('TRange').value = s.T; $('TVal').textContent = `${s.T} K`;
  $('VRange').value = s.V; $('VVal').textContent = `${fmt(s.V, 1)} L`;
  $('catChk').checked = s.cat;
  $('TRange').disabled = !!lesson.TLock;
  $('VRange').disabled = !!lesson.VLock;
  $('catChk').disabled = !!lesson.catLock;
  document.querySelectorAll('#addRow button').forEach((b) => { b.disabled = !!lesson.addLock; });
  $('graphStage').classList.toggle('covered', lesson.graph !== 'show');
  $('hint').textContent = r.hint;
  redraw();
}
function updateReadout() {
  const r = rx(), c = conc(), K = r.K(state.T), q = Q(), { fw, bw } = rates(), hidden = lesson.answer !== 'show';
  const lr = Math.log(q / K);
  const dir = Math.abs(lr) < 0.03 ? '平衡（見かけ上止まっている）' : lr < 0 ? '右へ進んでいる（Q ＜ K）' : '左へ進んでいる（Q ＞ K）';
  $('readout').innerHTML = `${r.eq}<br>` + r.sp.map((s, i) => `[${s.f}] ＝ ${fmt(c[i], 3)} mol/L`).join('<br>')
    + `<br>平衡定数 K ＝ <b></b><br>いまの Q ＝ <b></b><br>反応は：<b></b><br>正反応の速さ v₁ ：逆反応の速さ v₂ ＝ <b></b>`;
  const bs = $('readout').querySelectorAll('b');
  const sig = (x) => (x >= 100 ? fmt(x, 0) : x >= 1 ? fmt(x, 2) : x.toPrecision(2));
  hideable(bs[0], `${sig(K)} ${r.Kunit}`, hidden);
  hideable(bs[1], Number.isFinite(q) ? sig(q) : '∞', hidden);
  hideable(bs[2], dir, hidden);
  hideable(bs[3], bw > 0 ? `${fmt(fw / bw, 2)} ： 1` : '−', hidden);
}
function buildAdds() {
  $('addRow').innerHTML = '';
  for (const [lab, i, dn] of rx().adds) {
    const b = document.createElement('button');
    b.className = 'btn'; b.type = 'button'; b.textContent = lab;
    b.addEventListener('click', () => {
      n[i] = dn > 0 ? n[i] + dn : n[i] * (1 + dn);
      mark(lab.replace(' を', '').replace('加える', '＋').replace('取り除く', '−'));
      syncDots(); update(); updateReadout();
    });
    $('addRow').append(b);
  }
}

// ---------- 操作 ----------
let last = performance.now(), lastSample = 0, lastText = 0;
function tick(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  for (let i = 0; i < 20; i++) integrate(dt / 20);
  simT += dt;
  if (simT - lastSample >= 0.1) {
    hist.push([simT, ...conc()]); lastSample = simT;
    if (simT > TWIN) { simT = 0; lastSample = 0; hist = [[0, ...conc()]]; marks = []; }
  }
  syncDots();
  moveDots(dt);
  draw();
  if (now - lastText > 300) { lastText = now; updateReadout(); }
  requestAnimationFrame(tick);
}
document.querySelectorAll('#rxSeg button').forEach((b) => b.addEventListener('click', () => {
  if (state.rx === b.dataset.k) return;
  state.rx = b.dataset.k; state.T = rx().T[3]; state.V = rx().V0; lastSample = 0;
  reset(false); buildAdds(); update(); updateReadout();
}));
$('TRange').addEventListener('change', (e) => { mark(Number(e.target.value) > state.T0 ? '加熱' : '冷却'); });
$('TRange').addEventListener('pointerdown', () => { state.T0 = state.T; });
$('TRange').addEventListener('input', (e) => { if (state.T0 === undefined) state.T0 = state.T; state.T = Number(e.target.value); update(); });
$('TRange').addEventListener('change', () => { state.T0 = undefined; });
$('VRange').addEventListener('change', (e) => { mark(Number(e.target.value) < state.V0 ? '圧縮' : '膨張'); state.V0 = undefined; });
$('VRange').addEventListener('input', (e) => { if (state.V0 === undefined) state.V0 = state.V; state.V = Number(e.target.value); update(); });
$('catChk').addEventListener('change', (e) => { state.cat = e.target.checked; mark(state.cat ? '触媒' : '触媒なし'); update(); });
$('restartBtn').addEventListener('click', () => { simT = 0; lastSample = 0; hist = [[0, ...conc()]]; marks = []; redraw(); });
$('initBtn').addEventListener('click', () => { lastSample = 0; reset(false, true); update(); updateReadout(); });
reset(false);
buildAdds();
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();
updateReadout();
requestAnimationFrame(tick);

// ---------- 授業の流れ ----------
window.Steps.init('equilibrium', (v, { entered }) => {
  if (entered) {
    if (v.rx && RX[v.rx]) state.rx = v.rx;
    const r = rx(), T = Number(v.T), V = Number(v.V);
    state.T = v.T !== null && v.T !== '' && Number.isFinite(T) ? Math.min(r.T[1], Math.max(r.T[0], T)) : r.T[3];
    state.V = v.V !== null && v.V !== '' && Number.isFinite(V) ? V : r.V0;
    if (v.cat === 'on' || v.cat === 'off') state.cat = v.cat === 'on';
    lastSample = 0;
    reset(false, !!v.fromStart);
    buildAdds();
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.rxLock = !!v.rxLock;
  lesson.TLock = lesson.VLock = !!v.lock;
  lesson.catLock = !!v.lock;
  lesson.addLock = !!v.addLock;
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  predict.apply(v.predict, entered);
  update();
  updateReadout();
});
