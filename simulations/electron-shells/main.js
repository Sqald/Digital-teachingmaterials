'use strict';

/*
 * 原子の構造と電子配置・周期律（化学基礎 (2) 物質の構成粒子）
 * 原子：原子核（陽子 Z 個・中性子 A − Z 個）と電子 Z 個。電子は内側の電子殻（K 2 個、L 8 個、M …）から入る
 * （原子番号 20 までは、M 殻に 8 個入ると N 殻に入る）。
 * 最も外側の電子（最外殻電子）のうち、結合などに使われるものが価電子（貴ガスは 0）。
 * 価電子が 1〜3 個の原子は電子を失って陽イオン、6〜7 個の原子は電子を受けとって陰イオンになり、貴ガスと同じ電子配置になる。
 * 第一イオン化エネルギーは周期的に変わる（貴ガスで大きく、アルカリ金属で小さい）。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

// [記号, 名前, 質量数, 族, 第一イオン化エネルギー]
const EL = [null,
  ['H', '水素', 1, 1, 1312], ['He', 'ヘリウム', 4, 18, 2372],
  ['Li', 'リチウム', 7, 1, 520], ['Be', 'ベリリウム', 9, 2, 900], ['B', 'ホウ素', 11, 13, 801], ['C', '炭素', 12, 14, 1086],
  ['N', '窒素', 14, 15, 1402], ['O', '酸素', 16, 16, 1314], ['F', 'フッ素', 19, 17, 1681], ['Ne', 'ネオン', 20, 18, 2081],
  ['Na', 'ナトリウム', 23, 1, 496], ['Mg', 'マグネシウム', 24, 2, 738], ['Al', 'アルミニウム', 27, 13, 578], ['Si', 'ケイ素', 28, 14, 787],
  ['P', 'リン', 31, 15, 1012], ['S', '硫黄', 32, 16, 1000], ['Cl', '塩素', 35, 17, 1251], ['Ar', 'アルゴン', 40, 18, 1521],
  ['K', 'カリウム', 39, 1, 419], ['Ca', 'カルシウム', 40, 2, 590],
];
const PERIOD = (z) => (z <= 2 ? 1 : z <= 10 ? 2 : z <= 18 ? 3 : 4);
const SHELL = ['K', 'L', 'M', 'N'];

function config(n) {
  // n 個の電子を K, L, M, N に入れる（20 番まで）
  const caps = [2, 8, 8, 2];
  const out = [];
  for (const c of caps) { if (n <= 0) break; out.push(Math.min(c, n)); n -= c; }
  return out;
}
const valence = (z) => (EL[z][3] === 18 ? 0 : config(z).at(-1));
// イオンになるときの電子の増減（なりにくいものは 0）
function ionDelta(z) {
  const g = EL[z][3];
  if (g === 1 || g === 2) return -g;
  if (g === 13) return -3;
  if (g === 16 || g === 17) return 18 - g;
  if (g === 15 && z <= 15) return 3;
  return 0;
}
const SUP = { '-3': '³⁻', '-2': '²⁻', '-1': '⁻', 1: '⁺', 2: '²⁺', 3: '³⁺' };

const state = { z: 11, ion: false };
const lesson = { answer: 'show', graph: 'show' };
const atom = new Plane($('atom'), { xmin: -5, xmax: 5, ymin: -4.6, ymax: 4.6, pad: { l: 0, r: 0, t: 0, b: 0 } });
const graph = new Plane($('graph'), { equal: false, xmin: 0, xmax: 21, ymin: 0, ymax: 2600, xStep: 2, yStep: 500, xLabel: 'Z', yLabel: '', pad: { l: 40, r: 10, t: 14, b: 24 } });
const sketch = new Sketch(graph, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

let spin = 0;
function drawAtom() {
  const z = state.z, [sym, , A] = EL[z];
  const d = state.ion ? ionDelta(z) : 0;
  const ne = z + d;
  const cfg = config(ne), cfg0 = config(z);
  atom.begin();
  const R = [1.25, 2.1, 2.95, 3.8];
  const shells = Math.max(cfg0.length, cfg.length);
  for (let i = 0; i < shells; i++) {
    atom.circle(0, 0, R[i], { color: '#c3cad1', width: 1.5 });
    atom.text(SHELL[i], R[i] * Math.cos(-0.5), R[i] * Math.sin(-0.5), { dx: 6, size: 13, bold: true, color: COLORS.soft });
  }
  // 原子核
  atom.circle(0, 0, 0.75, { fill: '#fbe3d6', color: COLORS.warm, width: 2 });
  atom.text(`陽子 ${z}`, 0, 0.18, { align: 'center', size: 12, bold: true, color: COLORS.red, bg: false });
  atom.text(`中性子 ${A - z}`, 0, -0.22, { align: 'center', size: 11, color: COLORS.soft, bg: false });
  // 電子（最外殻は色を変える）
  const outer = cfg0.length - 1;
  for (let i = 0; i < shells; i++) {
    const n0 = cfg0[i] || 0, n = cfg[i] || 0, slots = Math.max(n0, n);
    for (let k = 0; k < slots; k++) {
      // 2 個ずつ対にして 4 方向に置く（L・M 殻）。K 殻と 2 個までは向かい合わせ
      const a = (slots <= 2 ? (k * Math.PI) : ((Math.floor(k / 2) * Math.PI) / 2 + ((k % 2) - 0.5) * 0.28 + (Math.floor(k / 2) >= 4 ? Math.PI / 4 : 0))) + spin * (1 - i * 0.2);
      const x = R[i] * Math.cos(a), y = R[i] * Math.sin(a);
      const lost = k >= n, gained = k >= n0;
      if (lost) atom.circle(x, y, 7, { px: true, color: COLORS.soft, width: 1.5, dash: [3, 2] });
      else atom.circle(x, y, 7, { px: true, fill: gained ? COLORS.warm : i === outer ? COLORS.main : '#5b6672' });
    }
  }
  const charge = -d;
  const label = state.ion && d ? `${sym}${SUP[charge]}` : sym;
  atom.text(label, atom.r.xmin, atom.r.ymax, { dx: 14, dy: 22, size: 26, bold: true, color: state.ion && d ? COLORS.red : COLORS.ink });
  atom.text(`電子 ${ne} 個`, atom.r.xmin, atom.r.ymax, { dx: 14, dy: 50, size: 14, color: COLORS.soft });
}

function drawGraph() {
  graph.begin();
  graph.grid();
  graph.axes();
  if (lesson.graph === 'show') {
    const pts = [];
    for (let z = 1; z <= 20; z++) pts.push([z, EL[z][4]]);
    graph.poly(pts, { color: COLORS.main, width: 2 });
    for (let z = 1; z <= 20; z++) graph.point(z, EL[z][4], { r: z === state.z ? 7 : 4, color: z === state.z ? COLORS.red : EL[z][3] === 18 ? COLORS.third : EL[z][3] === 1 ? COLORS.warm : COLORS.main });
    for (const z of [2, 10, 18]) graph.text(EL[z][0], z, EL[z][4], { dy: -14, align: 'center', size: 12, bold: true, color: COLORS.third });
    for (const z of [3, 11, 19]) graph.text(EL[z][0], z, EL[z][4], { dy: 14, align: 'center', size: 12, bold: true, color: COLORS.warm });
  }
  sketch.draw();
}

function draw() { drawAtom(); drawGraph(); }
const redraw = redrawer(draw);

function buildTable() {
  const t = $('ptable');
  t.innerHTML = '';
  for (let p = 1; p <= 4; p++) {
    for (let g = 1; g <= 18; g++) {
      const z = EL.findIndex((e, i) => e && PERIOD(i) === p && e[3] === g);
      if (z < 0) { t.append(document.createElement('span')); continue; }
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `g${g}`;
      b.dataset.z = z;
      b.innerHTML = `<small>${z}</small>${EL[z][0]}`;
      b.title = EL[z][1];
      b.addEventListener('click', () => { state.z = z; state.ion = false; update(); });
      t.append(b);
    }
  }
}

function update() {
  const z = state.z, [sym, name, A, g] = EL[z], hidden = lesson.answer !== 'show';
  document.querySelectorAll('#ptable button').forEach((b) => {
    b.classList.toggle('active', Number(b.dataset.z) === z);
    b.disabled = !!lesson.lock && Number(b.dataset.z) !== z;
  });
  $('prevBtn').disabled = z <= 1 || !!lesson.lock;
  $('nextBtn').disabled = z >= 20 || !!lesson.lock;
  const d = ionDelta(z);
  $('ionBtn').hidden = d === 0;
  $('ionBtn').setAttribute('aria-pressed', String(state.ion));
  $('ionBtn').textContent = state.ion ? 'もとの原子にもどす' : d < 0 ? `電子を ${-d} 個 失う（陽イオン）` : `電子を ${d} 個 受けとる（陰イオン）`;
  $('sym').textContent = sym;
  $('name').textContent = `${name}　原子番号 ${z}、質量数 ${A}（${PERIOD(z)} 周期 ${g} 族）`;
  const cfg = config(z);
  $('readout').innerHTML = `電子配置：<b></b><br>価電子の数：<b></b><br>なりやすいイオン：<b></b>`;
  const bs = $('readout').querySelectorAll('b');
  hideable(bs[0], cfg.map((n, i) => `${SHELL[i]}${n}`).join(' '), hidden);
  hideable(bs[1], `${valence(z)} 個${g === 18 ? '（貴ガスは 0 とする）' : ''}`, hidden);
  const charge = -d;
  const noble = { 2: 'He', 10: 'Ne', 18: 'Ar' }[z + d];
  hideable(bs[2], d ? `${sym}${SUP[charge]}（${noble} と同じ電子配置）` : g === 18 ? 'なりにくい（安定）' : 'なりにくい', hidden);
  redraw();
}

// ---------- 操作 ----------
let last = performance.now();
function tick(now) {
  spin += Math.max(0, Math.min(0.05, (now - last) / 1000)) * 0.6;
  last = now;
  drawAtom();
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
$('prevBtn').addEventListener('click', () => { state.z = Math.max(1, state.z - 1); state.ion = false; update(); });
$('nextBtn').addEventListener('click', () => { state.z = Math.min(20, state.z + 1); state.ion = false; update(); });
$('ionBtn').addEventListener('click', () => { state.ion = !state.ion; update(); });
buildTable();
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('electron-shells', (v, { entered }) => {
  if (entered) {
    const z = Number(v.z);
    if (v.z !== null && v.z !== '' && Number.isFinite(z)) state.z = Math.max(1, Math.min(20, Math.round(z)));
    state.ion = !!v.ion;
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  $('graphStage').classList.toggle('covered', v.graph !== 'show');
  predict.apply(v.predict, entered);
  update();
});
