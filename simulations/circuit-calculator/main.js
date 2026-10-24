'use strict';

/*
 * 回路の計算機（中2 理1-(3) 電流と電圧・物理基礎 (4)・計算ツール）
 * 抵抗の直列・並列の組み合わせを選び、電源の電圧と抵抗の値を無段階で変えると、
 * 合成抵抗・全体の電流と、それぞれの抵抗にかかる電圧・流れる電流・消費電力を求める（オームの法則）。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

// 回路のつなぎ方：{ s: [...] } 直列、{ p: [...] } 並列、数は抵抗の番号
const TOPOS = {
  s2: { name: '直列（R₁・R₂）', t: { s: [0, 1] } },
  p2: { name: '並列（R₁・R₂）', t: { p: [0, 1] } },
  s3: { name: '直列（R₁・R₂・R₃）', t: { s: [0, 1, 2] } },
  p3: { name: '並列（R₁・R₂・R₃）', t: { p: [0, 1, 2] } },
  sp: { name: 'R₁ と（R₂・R₃ の並列）の直列', t: { s: [0, { p: [1, 2] }] } },
  ps: { name: '（R₁・R₂ の直列）と R₃ の並列', t: { p: [{ s: [0, 1] }, 2] } },
  pp: { name: '（R₁・R₂ の並列）と（R₃・R₄ の並列）の直列', t: { s: [{ p: [0, 1] }, { p: [2, 3] }] } },
  one: { name: '抵抗 1 つ（R₁）', t: { s: [0] } },
};
const SUB = ['₁', '₂', '₃', '₄'];
const RCOL = [COLORS.main, COLORS.red, COLORS.second, COLORS.third];

const state = { topo: 'sp', V: 12, R: [10, 20, 30, 40], flow: true, labels: true };
const lesson = { answer: 'show', calc: 'show', topoLock: false, valLock: false };

const leaves = (n, out = []) => { if (typeof n === 'number') out.push(n); else (n.s || n.p).forEach((c) => leaves(c, out)); return out; };
function req(n) {
  if (typeof n === 'number') return state.R[n];
  if (n.s) return n.s.reduce((a, c) => a + req(c), 0);
  return 1 / n.p.reduce((a, c) => a + 1 / req(c), 0);
}
// 電圧 V がかかるときの各抵抗の電圧・電流
function assign(n, V, out) {
  if (typeof n === 'number') { out[n] = { V, I: V / state.R[n] }; return; }
  if (n.s) { const I = V / req(n); n.s.forEach((c) => assign(c, I * req(c), out)); }
  else n.p.forEach((c) => assign(c, V, out));
}
const name = (n) => (typeof n === 'number' ? `R${SUB[n]}` : n.s ? n.s.map(name).join('＋') : `(${n.p.map(name).join('∥')})`);

// ---------- 回路図 ----------
const plane = new Plane($('plane'), { xmin: 0, xmax: 16, ymin: -8, ymax: 2, pad: { l: 8, r: 8, t: 8, b: 8 } });
function size(n) {
  if (typeof n === 'number') return { w: 3, h: 1.6 };
  const ss = (n.s || n.p).map(size);
  if (n.s) return { w: ss.reduce((a, s) => a + s.w, 0), h: Math.max(...ss.map((s) => s.h)) };
  return { w: Math.max(...ss.map((s) => s.w)) + 1.2, h: ss.reduce((a, s) => a + s.h, 0) };
}
let wires = []; // 電流の点を動かす道すじ [{pts, I}]
function layout(n, x, y, I, res) {
  const sz = size(n);
  if (typeof n === 'number') {
    res.push({ k: n, x, y, w: sz.w });
    wires.push({ pts: [[x, y], [x + sz.w, y]], I });
    return;
  }
  if (n.s) {
    let cx = x;
    for (const c of n.s) { const s = size(c); layout(c, cx, y, I, res); cx += s.w; }
    return;
  }
  // 並列：上から順に枝を並べる
  const top = y + sz.h / 2;
  let cy = top;
  const ys = [];
  for (const c of n.p) {
    const s = size(c);
    const by = cy - s.h / 2;
    ys.push(by);
    const Ic = (I * req(n)) / req(c);
    const inner = sz.w - 1.2;
    const pad = (inner - s.w) / 2;
    plane.segment(x, by, x + 0.6 + pad, by, { color: COLORS.ink, width: 2 });
    plane.segment(x + 0.6 + pad + s.w, by, x + sz.w, by, { color: COLORS.ink, width: 2 });
    wires.push({ pts: [[x, y], [x, by], [x + 0.6 + pad, by]], I: Ic });
    wires.push({ pts: [[x + 0.6 + pad + s.w, by], [x + sz.w, by], [x + sz.w, y]], I: Ic });
    layout(c, x + 0.6 + pad, by, Ic, res);
    cy -= s.h;
  }
  plane.segment(x, Math.max(...ys), x, Math.min(...ys), { color: COLORS.ink, width: 2 });
  plane.segment(x + sz.w, Math.max(...ys), x + sz.w, Math.min(...ys), { color: COLORS.ink, width: 2 });
}

let phase = 0;
function draw() {
  const t = TOPOS[state.topo].t;
  const sz = size(t);
  const W = sz.w + 3, H = sz.h + 3.4;
  plane.setView({ xmin: -0.6, xmax: W + 0.6, ymin: -H + 0.4, ymax: sz.h / 2 + 1 });
  plane.begin();
  wires = [];
  const Rt = req(t), I = state.V / Rt;
  const x0 = 1.5, x1 = x0 + sz.w, yb = -sz.h / 2 - 2;
  const res = [];
  // 外側の導線と電源
  plane.segment(0.5, 0, x0, 0, { color: COLORS.ink, width: 2 });
  plane.segment(x1, 0, W - 0.5, 0, { color: COLORS.ink, width: 2 });
  plane.segment(W - 0.5, 0, W - 0.5, yb, { color: COLORS.ink, width: 2 });
  plane.segment(0.5, 0, 0.5, yb, { color: COLORS.ink, width: 2 });
  const bx = W / 2;
  plane.segment(0.5, yb, bx - 0.25, yb, { color: COLORS.ink, width: 2 });
  plane.segment(bx + 0.25, yb, W - 0.5, yb, { color: COLORS.ink, width: 2 });
  plane.segment(bx - 0.25, yb - 0.7, bx - 0.25, yb + 0.7, { color: COLORS.ink, width: 3 }); // 長い方が＋
  plane.segment(bx + 0.25, yb - 0.35, bx + 0.25, yb + 0.35, { color: COLORS.ink, width: 5 });
  plane.text(`電源 ${fmt(state.V, 2)} V`, bx, yb - 0.7, { align: 'center', dy: 16, bold: true });
  plane.text('＋', bx - 0.25, yb + 0.7, { align: 'center', dy: -8, size: 12 });
  wires.push({ pts: [[bx - 0.25, yb], [0.5, yb], [0.5, 0], [x0, 0]], I });
  wires.push({ pts: [[x1, 0], [W - 0.5, 0], [W - 0.5, yb], [bx + 0.25, yb]], I });
  layout(t, x0, 0, I, res);
  const out = {};
  assign(t, state.V, out);
  const hidden = lesson.answer !== 'show';
  for (const r of res) {
    const col = RCOL[r.k];
    plane.segment(r.x, r.y, r.x + 0.5, r.y, { color: COLORS.ink, width: 2 });
    plane.segment(r.x + r.w - 0.5, r.y, r.x + r.w, r.y, { color: COLORS.ink, width: 2 });
    plane.rect(r.x + 0.5, r.y - 0.32, r.x + r.w - 0.5, r.y + 0.32, { fill: '#fff', stroke: col, width: 2.5 });
    plane.text(`R${SUB[r.k]} ${fmt(state.R[r.k], 2)}Ω`, r.x + r.w / 2, r.y, { align: 'center', size: 12, bold: true, color: col });
    if (state.labels && !hidden) {
      const o = out[r.k];
      plane.text(`${fmt(o.I, 3)} A・${fmt(o.V, 3)} V`, r.x + r.w / 2, r.y - 0.32, { align: 'center', dy: 11, size: 11, color: COLORS.soft });
    }
  }
  if (state.labels && !hidden) plane.text(`全体 ${fmt(I, 3)} A`, 0.5, yb / 2, { dx: 6, size: 12, color: COLORS.warm, bold: true });
  // 電流の点
  if (state.flow && Number.isFinite(I) && I > 0) {
    for (const w of wires) {
      let L = 0;
      const seg = [];
      for (let i = 1; i < w.pts.length; i++) { const d = Math.hypot(w.pts[i][0] - w.pts[i - 1][0], w.pts[i][1] - w.pts[i - 1][1]); seg.push(d); L += d; }
      const gap = 0.9;
      const off = ((phase * w.I) % gap + gap) % gap;
      for (let s = off; s < L; s += gap) {
        let rest = s, i = 0;
        while (i < seg.length - 1 && rest > seg[i]) { rest -= seg[i]; i++; }
        const a = w.pts[i], b = w.pts[i + 1], u = seg[i] ? rest / seg[i] : 0;
        plane.circle(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 3, { px: true, fill: 'rgba(226,112,58,0.85)' });
      }
    }
  }
}
const redraw = redrawer(draw);

// ---------- 表示 ----------
function buildR() {
  $('rs').innerHTML = [0, 1, 2, 3].map((k) => `<div class="slider" id="row${k}"><span class="name" style="color:${RCOL[k]}">R${SUB[k]}</span><input type="range" id="r${k}" min="1" max="100" step="1" aria-label="抵抗 R${SUB[k]}"><span class="val" id="rv${k}"></span></div>`).join('');
  for (let k = 0; k < 4; k++) {
    Plot.enhanceRange($(`r${k}`));
    $(`r${k}`).addEventListener('input', (e) => { state.R[k] = Number(e.target.value); update(); });
  }
}

function update() {
  const t = TOPOS[state.topo].t;
  const used = leaves(t);
  $('topoSel').value = state.topo;
  $('topoSel').disabled = lesson.topoLock;
  $('VRange').value = state.V;
  $('VRange').disabled = lesson.valLock;
  $('VVal').textContent = `${fmt(state.V, 2)} V`;
  for (let k = 0; k < 4; k++) {
    $(`row${k}`).hidden = !used.includes(k);
    $(`r${k}`).value = state.R[k];
    $(`r${k}`).disabled = lesson.valLock;
    $(`rv${k}`).textContent = `${fmt(state.R[k], 2)} Ω`;
  }
  $('flowChk').checked = state.flow;
  $('labelChk').checked = state.labels;
  const hidden = lesson.answer !== 'show';
  const Rt = req(t), I = state.V / Rt;
  const out = {};
  assign(t, state.V, out);
  $('total').innerHTML = `合成抵抗 R ＝ <b></b><br>全体の電流 I ＝ V ÷ R ＝ ${fmt(state.V, 2)} ÷ <b></b> ＝ <b></b><br>全体の電力 P ＝ VI ＝ <b></b>`;
  const tb = $('total').querySelectorAll('b');
  hideable(tb[0], `${fmt(Rt, 3)} Ω`, hidden);
  hideable(tb[1], fmt(Rt, 3), hidden);
  hideable(tb[2], `${fmt(I, 3)} A`, hidden);
  hideable(tb[3], `${fmt(state.V * I, 3)} W`, hidden);
  $('parts').innerHTML = '<tr><th>抵抗</th><th>抵抗の値</th><th>電圧</th><th>電流</th><th>電力</th></tr>'
    + used.map((k) => `<tr><td style="color:${RCOL[k]};font-weight:700">R${SUB[k]}</td><td>${fmt(state.R[k], 2)} Ω</td><td class="a"></td><td class="a"></td><td class="a"></td></tr>`).join('');
  const cells = [...$('parts').querySelectorAll('td.a')];
  used.forEach((k, i) => {
    hideable(cells[i * 3], `${fmt(out[k].V, 3)} V`, hidden);
    hideable(cells[i * 3 + 1], `${fmt(out[k].I, 3)} A`, hidden);
    hideable(cells[i * 3 + 2], `${fmt(out[k].V * out[k].I, 3)} W`, hidden);
  });
  // 計算のしかた
  $('calcPanel').hidden = lesson.calc === 'hide';
  const lines = [];
  const walk = (n) => {
    if (typeof n === 'number') return;
    (n.s || n.p).forEach(walk);
    if (n.s) lines.push([`直列 ${name(n)}：抵抗をたす`, `${n.s.map((c) => fmt(req(c), 3)).join(' ＋ ')} ＝ ${fmt(req(n), 3)} Ω`]);
    else lines.push([`並列 ${name(n)}：逆数をたす（1/R ＝ 1/R₁ ＋ 1/R₂ …）`, `1 ÷ (${n.p.map((c) => `1/${fmt(req(c), 3)}`).join(' ＋ ')}) ＝ ${fmt(req(n), 3)} Ω${n.p.length === 2 ? `（積 ÷ 和 ＝ ${fmt(req(n.p[0]) * req(n.p[1]), 3)} ÷ ${fmt(req(n.p[0]) + req(n.p[1]), 3)}）` : ''}`]);
  };
  walk(t);
  lines.push(['全体の電流（オームの法則 I ＝ V ÷ R）', `${fmt(state.V, 2)} ÷ ${fmt(Rt, 3)} ＝ ${fmt(I, 3)} A`]);
  lines.push(['それぞれの抵抗', '直列の部分は電流が同じで、電圧は抵抗の比に分かれる。並列の部分は電圧が同じで、電流が分かれる。']);
  $('calc').innerHTML = lines.map(([h]) => `<div class="h">${h}</div><div class="s"></div>`).join('');
  [...$('calc').querySelectorAll('.s')].forEach((d, i) => hideable(d, lines[i][1], hidden && i < lines.length - 1));
  redraw();
}

// ---------- 操作 ----------
for (const [k, tp] of Object.entries(TOPOS)) {
  const o = document.createElement('option');
  o.value = k; o.textContent = tp.name;
  $('topoSel').append(o);
}
buildR();
$('topoSel').addEventListener('change', (e) => { state.topo = e.target.value; update(); });
$('VRange').addEventListener('input', (e) => { state.V = Number(e.target.value); update(); });
$('flowChk').addEventListener('change', (e) => { state.flow = e.target.checked; update(); });
$('labelChk').addEventListener('change', (e) => { state.labels = e.target.checked; update(); });
let lastT = performance.now();
function tick(now) {
  const dt = Math.max(0, Math.min(0.05, (now - lastT) / 1000));
  lastT = now;
  if (state.flow) { phase += dt * 1.5; draw(); }
  requestAnimationFrame(tick);
}
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();
requestAnimationFrame(tick);

// ---------- 授業の流れ ----------
window.Steps.init('circuit-calculator', (v, { entered }) => {
  if (entered) {
    if (v.topo && TOPOS[v.topo]) state.topo = v.topo;
    const V = Number(v.V);
    if (v.V !== null && v.V !== '' && Number.isFinite(V)) state.V = Math.min(24, Math.max(0, V));
    ['R1', 'R2', 'R3', 'R4'].forEach((key, k) => {
      const r = Number(v[key]);
      if (v[key] !== null && v[key] !== '' && Number.isFinite(r) && r > 0) state.R[k] = Math.min(100, r);
    });
  }
  lesson.topoLock = !!v.topoLock;
  lesson.valLock = !!v.valLock;
  lesson.answer = v.answer;
  lesson.calc = v.calc;
  update();
});
