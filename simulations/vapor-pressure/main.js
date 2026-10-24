'use strict';

/*
 * 蒸気圧と状態図（化学 (1) 物質の状態変化）
 * 蒸気圧：液体と気体がつり合ったときの、気体（蒸気）の圧力。温度が高いほど大きい（蒸気圧曲線）。
 * 蒸気圧が外の圧力（大気圧）と等しくなると、液体の内部からも気体が出てくる。これが沸騰で、そのときの温度が沸点。
 * 状態図：温度と圧力で、固体・液体・気体のどれになるかを表した図。三重点・臨界点がある。
 * 蒸気圧はアントワンの式、状態図の線は三重点・沸点・臨界点を通る式で近似した（水の融解曲線の傾きは大げさにかいてある）。
 */

const { Plane, Sketch, predictTools, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

// アントワンの式（mmHg）→ kPa
const SUBS = {
  water: { name: '水', A: 8.07131, B: 1730.63, C: 233.426, color: COLORS.main },
  ethanol: { name: 'エタノール', A: 8.20417, B: 1642.89, C: 230.3, color: COLORS.second },
  ether: { name: 'ジエチルエーテル', A: 6.92032, B: 1064.07, C: 228.8, color: COLORS.third },
};
const pv = (k, t) => { const s = SUBS[k]; return 0.133322 * 10 ** (s.A - s.B / (s.C + t)); };
const bp = (k, P) => { const s = SUBS[k]; return s.B / (s.A - Math.log10(P / 0.133322)) - s.C; };

// 状態図。蒸発曲線は ln P ＝ A − B/(T + C)（T は K）で三重点・沸点・臨界点を通るようにした
const PD = {
  water: {
    name: '水', tmin: -40, tmax: 420, lmin: -2, lmax: 5, xStep: 40,
    tp: [0.01, 0.611], cp: [374, 22064],
    vap: (t) => Math.exp(16.554 - 3980.5 / (t + 273.15 - 39.654)),
    sub: (t) => 0.611 * Math.exp((-51059 / 8.314) * (1 / (t + 273.15) - 1 / 273.16)),
    melt: (P) => 0.01 - 2.5 * Math.log10(P / 0.611), // 本当の傾きはもっと小さい
    atm: [['融点 0 ℃', 0], ['沸点 100 ℃', 100]],
  },
  co2: {
    name: '二酸化炭素', tmin: -100, tmax: 60, lmin: 0, lmax: 5, xStep: 20,
    tp: [-56.6, 518], cp: [31, 7380],
    vap: (t) => Math.exp(15.396 - 1957.3 / (t + 273.15 - 2.55)),
    sub: (t) => 518 * Math.exp((-3140) * (1 / (t + 273.15) - 1 / 216.55)),
    melt: (P) => -56.6 + 8 * Math.log10(P / 518),
    atm: [['昇華点 −78.5 ℃', -78.5]],
  },
};
function phaseOf(k, t, P) {
  const d = PD[k];
  if (t >= d.cp[0] && P >= d.cp[1]) return 'super';
  if (P >= d.tp[1]) {
    if (t < d.melt(P)) return 'solid';
    if (t >= d.cp[0]) return 'gas';
    return P >= d.vap(t) || P >= d.cp[1] ? 'liquid' : 'gas';
  }
  if (t < d.tp[0] && P >= d.sub(t)) return 'solid';
  return 'gas';
}
const PHASE = { solid: '固体', liquid: '液体', gas: '気体', super: '超臨界流体' };
const PCOL = { solid: 'rgba(31,122,209,0.16)', liquid: 'rgba(35,136,91,0.16)', gas: 'rgba(226,112,58,0.12)', super: 'rgba(138,79,209,0.14)' };

const state = { mode: 'curve', sub: 'water', t: 60, Pext: 101.3, pd: 'water', pt: 25, pl: Math.log10(101.3) };
const lesson = { answer: 'show', graph: 'show' };
const offset = () => (PD[state.pd].lmin < 0 ? PD[state.pd].lmin : 0); // 状態図の縦軸 y ＝ log₁₀P − offset

const scene = new Plane($('scene'), { equal: false, xmin: 0, xmax: 16, ymin: 0, ymax: 7, pad: { l: 0, r: 0, t: 0, b: 0 } });
const graph = new Plane($('graph'), { equal: false, pad: { l: 52, r: 12, t: 14, b: 24 } });
const sketch = new Sketch(graph, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
draggable(graph, [{
  get: () => ({ x: state.pt, y: state.pl - offset() }),
  set: (x, y) => {
    const d = PD[state.pd];
    state.pt = Math.round(Math.min(d.tmax, Math.max(d.tmin, x)));
    state.pl = Math.round(Math.min(d.lmax, Math.max(d.lmin, y + offset())) * 50) / 50;
    update();
  },
  enabled: () => state.mode === 'phase' && !lesson.lock,
}], () => {});

// ---------- 粒子のようす ----------
let rising = [], bubbles = [], parts = [];
function initParts() {
  parts = [];
  for (let i = 0; i < 36; i++) parts.push({ i, x: 1 + Math.random() * 6, y: 0.8 + Math.random() * 5, vx: Math.random() - 0.5, vy: Math.random() - 0.5 });
}
initParts();

function stepScene(dt) {
  if (state.mode === 'curve') {
    const p = pv(state.sub, state.t), boil = p >= state.Pext;
    if (Math.random() < dt * Math.min(30, p / 4)) rising.push({ x: 1.6 + Math.random() * 4.8, y: 3.3, vx: (Math.random() - 0.5) * 0.8, vy: 0.8 + Math.random() });
    if (boil && Math.random() < dt * Math.min(25, 6 + (p - state.Pext) / 3)) bubbles.push({ x: 1.8 + Math.random() * 4.4, y: 0.9, r: 3 });
    for (const m of rising) { m.x += m.vx * dt; m.y += m.vy * dt; }
    for (const b of bubbles) { b.y += dt * 1.5; b.r += dt * 6; }
    rising = rising.filter((m) => m.y < 7);
    bubbles = bubbles.filter((b) => b.y < 3.2);
    if (!boil) bubbles = [];
  } else {
    const ph = phaseOf(state.pd, state.pt, 10 ** state.pl);
    const sp = { solid: 0, liquid: 1.2, gas: 3.5, super: 2 }[ph];
    const top = ph === 'liquid' ? 3 : 6.4;
    for (const q of parts) {
      if (ph === 'solid') {
        const gx = 1.6 + (q.i % 6) * 0.95, gy = 0.85 + Math.floor(q.i / 6) * 0.5;
        q.x += (gx - q.x) * Math.min(1, dt * 6) + (Math.random() - 0.5) * 0.02;
        q.y += (gy - q.y) * Math.min(1, dt * 6) + (Math.random() - 0.5) * 0.02;
        continue;
      }
      q.vx += (Math.random() - 0.5) * dt * 4; q.vy += (Math.random() - 0.5) * dt * 4;
      const v = Math.hypot(q.vx, q.vy) || 1;
      q.vx *= sp / v; q.vy *= sp / v;
      q.x += q.vx * dt; q.y += q.vy * dt;
      if (q.x < 1.2) { q.x = 1.2; q.vx = Math.abs(q.vx); }
      if (q.x > 6.8) { q.x = 6.8; q.vx = -Math.abs(q.vx); }
      if (q.y < 0.8) { q.y = 0.8; q.vy = Math.abs(q.vy); }
      if (q.y > top) { q.y = Math.max(0.8, top - Math.random() * 0.3); q.vy = -Math.abs(q.vy); }
    }
  }
}

function drawScene() {
  scene.begin();
  if (state.mode === 'curve') {
    const s = SUBS[state.sub], p = pv(state.sub, state.t), boil = p >= state.Pext;
    // ビーカーと液体
    scene.rect(1.2, 0.6, 6.8, 3.3, { fill: 'rgba(31,122,209,0.18)' });
    for (const b of bubbles) scene.circle(b.x, b.y, b.r, { px: true, fill: 'rgba(255,255,255,0.85)', color: s.color, width: 1.5 });
    scene.poly([[1.2, 5], [1.2, 0.6], [6.8, 0.6], [6.8, 5]], { color: COLORS.ink, width: 3 });
    for (const m of rising) scene.circle(m.x, m.y, 4, { px: true, fill: s.color });
    // ガスバーナーの炎（温度が高いほど大きい）
    const fl = 0.15 + (state.t / 120) * 0.45;
    for (const x of [2.5, 4, 5.5]) scene.poly([[x - 0.25, 0.05], [x, 0.05 + fl], [x + 0.25, 0.05]], { close: true, fill: 'rgba(226,112,58,0.8)' });
    scene.text(s.name, 4, 2, { align: 'center', size: 15, bold: true, color: s.color });
    if (boil) scene.text('沸騰！', 4, 5.8, { align: 'center', size: 18, bold: true, color: COLORS.red });
    else scene.text('液面から蒸発しているだけ', 4, 5.8, { align: 'center', size: 13, color: COLORS.soft });
    // 蒸気圧と外の圧力のくらべ
    const base = 0.8, h = 5.4, pm = 200, bx = 10;
    const bar = (x, P, col, lab) => {
      const top = base + (h * Math.min(P, pm)) / pm;
      scene.rect(x - 0.6, base, x + 0.6, top, { fill: col });
      scene.text(lab, x, base, { align: 'center', dy: 14, size: 12, bold: true });
      if (lesson.answer === 'show' || col === '#9aa5b1') scene.text(`${fmt(P, 1)} kPa`, x, top, { align: 'center', dy: -10, size: 12 });
    };
    scene.segment(bx - 1.5, base, bx + 4.5, base, { width: 2 });
    bar(bx, p, s.color, '蒸気圧');
    bar(bx + 3, state.Pext, '#9aa5b1', '外の圧力');
    scene.text(p >= state.Pext ? '≧' : '＜', bx + 1.5, 3.5, { align: 'center', size: 26, bold: true, color: lesson.answer === 'show' ? COLORS.ink : 'rgba(0,0,0,0)', bg: false });
  } else {
    const P = 10 ** state.pl, ph = phaseOf(state.pd, state.pt, P);
    scene.rect(1, 0.6, 7, 6.6, { fill: PCOL[ph], stroke: COLORS.ink, width: 3 });
    for (const q of parts) scene.circle(q.x, q.y, 9, { px: true, fill: COLORS.main, color: '#fff', width: 1 });
    const hidden = lesson.answer !== 'show';
    scene.text(hidden ? '？' : PHASE[ph], 11.5, 4.2, { align: 'center', size: 34, bold: true, color: hidden ? COLORS.soft : COLORS.ink });
    scene.text(`${state.pt} ℃、${pText(P)}`, 11.5, 2.4, { align: 'center', size: 15 });
  }
}

function pText(P) {
  if (P >= 1000) return `${fmt(P / 1000, P >= 10000 ? 0 : 1)} MPa`;
  return `${fmt(P, P < 1 ? 3 : P < 10 ? 2 : 1)} kPa`;
}

// ---------- グラフ ----------
function drawGraph() {
  if (state.mode === 'curve') {
    graph.setView({ xmin: 0, xmax: 120, ymin: 0, ymax: 200, xStep: 10, yStep: 20 });
    graph.xLabel = 't〔℃〕'; graph.yLabel = 'P〔kPa〕';
    graph.begin();
    graph.grid();
    graph.axes();
    if (lesson.graph === 'show') {
      graph.segment(0, state.Pext, 120, state.Pext, { color: COLORS.soft, width: 2, dash: [6, 5] });
      graph.text(`外の圧力 ${fmt(state.Pext, 1)} kPa`, 2, state.Pext, { dy: -10, size: 12, color: COLORS.soft });
      if (lesson.answer === 'show') {
        for (const k of Object.keys(SUBS)) {
          const cur = k === state.sub;
          graph.func((t) => pv(k, t), { from: 0, to: 120, color: cur ? SUBS[k].color : 'rgba(91,102,114,0.35)', width: cur ? 3 : 1.5 });
        }
        const b = bp(state.sub, state.Pext);
        if (b >= 0 && b <= 120) {
          graph.segment(b, 0, b, state.Pext, { color: COLORS.red, width: 1.5, dash: [4, 4] });
          graph.point(b, state.Pext, { r: 5, color: COLORS.red, label: `沸点 ${fmt(b, 1)} ℃`, dx: 6 });
        }
        graph.point(state.t, Math.min(pv(state.sub, state.t), 199), { r: 7, color: COLORS.warm, ring: COLORS.ink });
      }
    }
  } else {
    const d = PD[state.pd], off = offset();
    graph.setView({ xmin: d.tmin, xmax: d.tmax, ymin: 0, ymax: d.lmax - off, xStep: d.xStep, yStep: 1 });
    graph.xLabel = 't〔℃〕'; graph.yLabel = 'P';
    graph.begin();
    const show = lesson.graph === 'show' && lesson.answer === 'show';
    if (show) {
      // 状態ごとに色をぬる（小さなます目で判定）
      const nx = 90, ny = 60, r = graph.r;
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
        const t = r.xmin + ((i + 0.5) * (r.xmax - r.xmin)) / nx, y = r.ymin + ((j + 0.5) * (r.ymax - r.ymin)) / ny;
        graph.rect(r.xmin + (i * (r.xmax - r.xmin)) / nx, r.ymin + (j * (r.ymax - r.ymin)) / ny, r.xmin + ((i + 1) * (r.xmax - r.xmin)) / nx + 0.01, r.ymin + ((j + 1) * (r.ymax - r.ymin)) / ny + 0.001, { fill: PCOL[phaseOf(state.pd, t, 10 ** (y + off))] });
      }
    }
    graph.grid();
    graph.axes({ ox: d.tmin, yFormat: (y) => { const P = 10 ** (y + off); return P >= 10000 ? `${P / 10000}万` : fmt(P, 2); } });
    graph.text('〔kPa〕', d.tmin, d.lmax - off, { dx: 22, dy: 8, size: 11, color: COLORS.soft });
    if (lesson.graph === 'show') {
      const Y = (P) => Math.log10(P) - off;
      const atm = Y(101.3);
      graph.segment(d.tmin, atm, d.tmax, atm, { color: COLORS.soft, width: 1.5, dash: [6, 5] });
      graph.text('1 気圧（101.3 kPa）', d.tmax, atm, { align: 'right', dy: -10, size: 11, color: COLORS.soft });
      if (show) {
        const [tt, tP] = d.tp, [ct, cP] = d.cp;
        graph.func((t) => Y(d.sub(t)), { from: d.tmin, to: tt, color: COLORS.ink, width: 2.5 });
        graph.func((t) => Y(d.vap(t)), { from: tt, to: ct, color: COLORS.ink, width: 2.5 });
        const mp = [];
        for (let l = Math.log10(tP); l <= d.lmax + 1e-9; l += 0.05) mp.push([d.melt(10 ** l), l - off]);
        graph.poly(mp, { color: COLORS.ink, width: 2.5, clip: true });
        graph.point(tt, Y(tP), { r: 5, color: COLORS.red, label: '三重点', dx: 8, dy: 16 });
        graph.point(ct, Y(cP), { r: 5, color: COLORS.red, label: '臨界点', dx: 8, dy: 4 });
        for (const [lab, t] of d.atm) graph.point(t, atm, { r: 4, color: COLORS.third, label: lab, dx: 6, dy: -4 });
        const lab = (s, t, l) => graph.text(s, t, l - off, { align: 'center', size: 15, bold: true, color: COLORS.soft });
        if (state.pd === 'water') { lab('固体', -22, 3); lab('液体', 160, 3.4); lab('気体', 250, 0); lab('超臨界流体', 360, 4.85); }
        else { lab('固体', -85, 3.6); lab('液体', 0, 3.9); lab('気体', 10, 1.5); lab('超臨界', 48, 4.6); }
      }
      graph.point(state.pt, state.pl - off, { r: 8, color: COLORS.warm, ring: COLORS.ink });
    }
  }
  sketch.draw();
}

function draw() { drawScene(); drawGraph(); }
const redraw = redrawer(draw);

function update() {
  const s = state, hidden = lesson.answer !== 'show', curve = s.mode === 'curve';
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === s.mode); b.disabled = !!lesson.modeLock && b.dataset.m !== s.mode; });
  document.querySelectorAll('#subSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.k === s.sub); b.disabled = !!lesson.subLock && b.dataset.k !== s.sub; });
  document.querySelectorAll('#pdSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.k === s.pd); b.disabled = !!lesson.subLock && b.dataset.k !== s.pd; });
  $('curveCtl').hidden = !curve; $('phaseCtl').hidden = curve;
  $('tRange').value = s.t; $('tVal').textContent = `${s.t} ℃`;
  $('pRange').value = s.Pext; $('pVal').textContent = fmt(s.Pext, 1);
  const d = PD[s.pd];
  Object.assign($('ptRange'), { min: d.tmin, max: d.tmax }); $('ptRange').value = s.pt; $('ptVal').textContent = `${s.pt} ℃`;
  Object.assign($('ppRange'), { min: d.lmin, max: d.lmax }); $('ppRange').value = s.pl; $('ppVal').textContent = pText(10 ** s.pl);
  for (const id of ['tRange', 'pRange', 'ptRange', 'ppRange']) $(id).disabled = !!lesson.lock;
  document.querySelectorAll('#pPreset button').forEach((b) => { b.disabled = !!lesson.lock; });
  $('graphLabel').textContent = curve ? '温度と蒸気圧（蒸気圧曲線）' : `${d.name}の状態図（縦の目もりは 10 倍ずつ）`;
  $('graphStage').classList.toggle('covered', lesson.graph !== 'show');
  if (curve) {
    const p = pv(s.sub, s.t), b = bp(s.sub, s.Pext);
    $('readout').innerHTML = `${SUBS[s.sub].name}の ${s.t} ℃ の蒸気圧 ＝ <b></b><br>外の圧力 ＝ ${fmt(s.Pext, 1)} kPa<br>このときの沸点 ＝ <b></b><br>いまは：<b></b>`;
    const bs = $('readout').querySelectorAll('b');
    hideable(bs[0], `${fmt(p, 1)} kPa`, hidden);
    hideable(bs[1], `${fmt(b, 1)} ℃`, hidden);
    hideable(bs[2], p >= s.Pext ? '沸騰している（蒸気圧 ≧ 外の圧力）' : '沸騰していない（蒸気圧 ＜ 外の圧力）', hidden);
    $('hint').textContent = '蒸気圧が外の圧力と等しくなる温度が沸点。山の上では外の圧力が小さいので、低い温度で沸騰する。';
  } else {
    const P = 10 ** s.pl;
    $('readout').innerHTML = `${d.name}：${s.pt} ℃、${pText(P)}<br>状態：<b></b><br>三重点：${d.tp[0]} ℃、${pText(d.tp[1])}<br>臨界点：${d.cp[0]} ℃、${pText(d.cp[1])}`;
    hideable($('readout').querySelector('b'), PHASE[phaseOf(s.pd, s.pt, P)], hidden);
    $('hint').textContent = s.pd === 'water'
      ? '水の融解曲線は左に少しかたむいている（おすと氷がとける）。図ではかたむきを大げさにかいてある。'
      : '二酸化炭素は三重点が 1 気圧より高いので、1 気圧では液体にならずに昇華する（ドライアイス）。';
  }
  redraw();
}

// ---------- 操作 ----------
let last = performance.now();
function tick(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  stepScene(dt);
  drawScene();
  requestAnimationFrame(tick);
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
document.querySelectorAll('#subSeg button').forEach((b) => b.addEventListener('click', () => { state.sub = b.dataset.k; rising = []; bubbles = []; update(); }));
document.querySelectorAll('#pdSeg button').forEach((b) => b.addEventListener('click', () => {
  state.pd = b.dataset.k;
  const d = PD[state.pd];
  state.pt = Math.min(d.tmax, Math.max(d.tmin, state.pt));
  state.pl = Math.min(d.lmax, Math.max(d.lmin, state.pl));
  update();
}));
$('tRange').addEventListener('input', (e) => { state.t = Number(e.target.value); update(); });
$('pRange').addEventListener('input', (e) => { state.Pext = Number(e.target.value); update(); });
document.querySelectorAll('#pPreset button').forEach((b) => b.addEventListener('click', () => { state.Pext = Number(b.dataset.p); update(); }));
$('ptRange').addEventListener('input', (e) => { state.pt = Number(e.target.value); update(); });
$('ppRange').addEventListener('input', (e) => { state.pl = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();
requestAnimationFrame(tick);

// ---------- 授業の流れ ----------
window.Steps.init('vapor-pressure', (v, { entered }) => {
  if (entered) {
    if (v.mode === 'curve' || v.mode === 'phase') state.mode = v.mode;
    if (v.sub && SUBS[v.sub]) state.sub = v.sub;
    if (v.pd && PD[v.pd]) state.pd = v.pd;
    const num = (x) => (x !== null && x !== '' && x !== undefined && Number.isFinite(Number(x)) ? Number(x) : null);
    if (num(v.t) !== null) state.t = num(v.t);
    if (num(v.Pext) !== null) state.Pext = num(v.Pext);
    const d = PD[state.pd];
    if (num(v.pt) !== null) state.pt = Math.min(d.tmax, Math.max(d.tmin, num(v.pt)));
    if (num(v.pP) !== null && num(v.pP) > 0) state.pl = Math.min(d.lmax, Math.max(d.lmin, Math.log10(num(v.pP))));
    rising = []; bubbles = [];
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.modeLock = !!v.modeLock;
  lesson.subLock = !!v.subLock;
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  predict.apply(v.predict, entered);
  update();
});
