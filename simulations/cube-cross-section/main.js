'use strict';

/*
 * 立方体の切断面（中1 B(2) 空間図形）
 * 立方体 ABCD−EFGH（上の面が ABCD、E は A の真下）の辺の上に 3 点 P・Q・R をとり、3 点を通る平面で切ったときの切り口をかく。
 * 点を無段階で動かす（辺の 1/4・1/3・1/2 などでピタッと止まる）と、切り口が三角形〜六角形に変わる。形の名前も判定する。
 */

const { hideable, fmt } = window.Plot;
const S3 = window.Solid3D;
const $ = (id) => document.getElementById(id);
const L = 6;
const V = { A: [0, 0, L], B: [L, 0, L], C: [L, L, L], D: [0, L, L], E: [0, 0, 0], F: [L, 0, 0], G: [L, L, 0], H: [0, L, 0] };
const EDGES = ['AB', 'BC', 'CD', 'DA', 'EF', 'FG', 'GH', 'HE', 'AE', 'BF', 'CG', 'DH'];
const EX = [
  ['正三角形（1つの頂点のまわりの3つの頂点）', [['AB', 1], ['AD', 1], ['AE', 1]]],
  ['三角形（辺の途中）', [['AB', 0.5], ['AD', 0.5], ['AE', 0.75]]],
  ['長方形（向かい合う辺を通る）', [['AB', 0], ['DC', 0], ['FG', 1]]],
  ['正方形（底面に平行）', [['AE', 0.5], ['BF', 0.5], ['CG', 0.5]]],
  ['ひし形', [['AE', 0], ['CG', 1], ['BF', 0.5]]],
  ['等脚台形', [['AB', 0.5], ['AD', 0.5], ['BF', 1]]],
  ['五角形', [['AB', 0.5], ['AD', 0.5], ['CG', 0.5]]],
  ['正六角形（辺の中点）', [['AB', 0.5], ['BF', 0.5], ['FG', 0.5]]],
];
const state = { pts: [['AB', 0.5], ['AD', 0.5], ['AE', 0.75]], plane: false, labels: true };
const lesson = { answer: 'show', lock: false };

const edgeKey = (e) => (EDGES.includes(e) ? e : e.split('').reverse().join(''));
const pos = ([e, t]) => { const a = V[e[0]], b = V[e[1]]; return a.map((x, i) => x + (b[i] - x) * t); };

function section() {
  const [P, Q, R] = state.pts.map(pos);
  const n = S3.cross(S3.sub(Q, P), S3.sub(R, P));
  if (Math.hypot(...n) < 1e-9) return { error: '3 つの点が一直線上にあるので、平面が1つに決まりません' };
  const d = S3.dot(n, P);
  const out = [];
  for (const e of EDGES) {
    const a = V[e[0]], b = V[e[1]];
    const fa = S3.dot(n, a) - d, fb = S3.dot(n, b) - d;
    if (Math.abs(fa) < 1e-9) out.push(a);
    if (Math.abs(fb) < 1e-9) out.push(b);
    if (fa * fb < -1e-18) { const t = fa / (fa - fb); out.push(a.map((x, i) => x + (b[i] - x) * t)); }
  }
  const uniq = [];
  for (const p of out) if (!uniq.some((q) => Math.hypot(...S3.sub(p, q)) < 1e-6)) uniq.push(p);
  if (uniq.length < 3) return { error: '平面が立方体の面や辺にふれるだけで、切り口ができません', n };
  const c = S3.avg(uniq);
  const nn = S3.norm(n), u = S3.norm(S3.sub(uniq[0], c)), w = S3.cross(nn, u);
  uniq.sort((p, q) => Math.atan2(S3.dot(S3.sub(p, c), w), S3.dot(S3.sub(p, c), u)) - Math.atan2(S3.dot(S3.sub(q, c), w), S3.dot(S3.sub(q, c), u)));
  // 面の上にのっているだけ（切り口が立方体の面と同じ）
  return { poly: uniq, n: nn, c };
}

function classify(poly) {
  const k = poly.length;
  const side = poly.map((p, i) => Math.hypot(...S3.sub(poly[(i + 1) % k], p)));
  const eq = (a, b) => Math.abs(a - b) < 1e-6;
  const allEq = side.every((s) => eq(s, side[0]));
  const ang = poly.map((p, i) => { const a = S3.norm(S3.sub(poly[(i + k - 1) % k], p)), b = S3.norm(S3.sub(poly[(i + 1) % k], p)); return (Math.acos(Math.max(-1, Math.min(1, S3.dot(a, b)))) * 180) / Math.PI; });
  const allRight = ang.every((a) => Math.abs(a - 90) < 1e-4);
  const par = (i, j) => { const a = S3.norm(S3.sub(poly[(i + 1) % k], poly[i])), b = S3.norm(S3.sub(poly[(j + 1) % k], poly[j])); return Math.abs(Math.abs(S3.dot(a, b)) - 1) < 1e-6; };
  if (k === 3) return allEq ? '正三角形' : (eq(side[0], side[1]) || eq(side[1], side[2]) || eq(side[0], side[2])) ? '二等辺三角形' : '三角形';
  if (k === 4) {
    if (allEq && allRight) return '正方形';
    if (allRight) return '長方形';
    if (allEq) return 'ひし形';
    if (par(0, 2) && par(1, 3)) return '平行四辺形';
    if (par(0, 2) || par(1, 3)) return (par(0, 2) ? eq(side[1], side[3]) : eq(side[0], side[2])) ? '等脚台形' : '台形';
    return '四角形';
  }
  if (k === 5) return '五角形';
  if (k === 6) return allEq && ang.every((a) => Math.abs(a - 120) < 1e-4) ? '正六角形' : '六角形';
  return `${k} 角形`;
}

const view = new S3.View($('view'), { yaw: 28, pitch: 24, onChange: () => draw() });
const cube = S3.mesh(Object.values(V), [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]);
function draw() {
  view.begin(L * 0.95, [L / 2, L / 2, L / 2]);
  view.drawMesh(cube, { fill: 'rgba(31,122,209,0.05)', stroke: '#1f2933' });
  const s = section();
  const hidden = lesson.answer !== 'show';
  if (s.n && state.plane) {
    // 平面を大きめにかく
    const c = s.c || pos(state.pts[0]);
    const u = S3.norm(S3.cross(s.n, Math.abs(s.n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), w = S3.cross(s.n, u);
    const R = L * 1.1;
    view.poly([[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, b]) => c.map((x, i) => x + R * (a * u[i] + b * w[i]))), { close: true, fill: 'rgba(138,79,209,0.08)', color: 'rgba(138,79,209,0.4)', width: 1, dash: [4, 4] });
  }
  if (s.poly && !hidden) {
    view.poly(s.poly, { close: true, fill: 'rgba(226,112,58,0.45)', color: '#d0402b', width: 3 });
  }
  if (state.labels) for (const [k, p] of Object.entries(V)) view.text(k, p, { dx: (p[0] ? 10 : -14), dy: (p[2] ? -10 : 12), bold: true, color: '#5b6672' });
  ['P', 'Q', 'R'].forEach((nm, i) => view.point(pos(state.pts[i]), { r: 6, color: ['#d0402b', '#23885b', '#8a4fd1'][i], label: nm }));
}

let built = false;
function build() {
  $('pts').innerHTML = ['P', 'Q', 'R'].map((nm, i) => `<div class="pt"><span class="nm" style="color:${['#d0402b', '#23885b', '#8a4fd1'][i]}">${nm}</span><select id="e${i}" aria-label="${nm} がのる辺">${EDGES.map((e) => `<option value="${e}">辺 ${e}</option>`).join('')}</select><div class="slider"><input type="range" id="t${i}" min="0" max="1" step="0.05" data-major="0.25" data-snap="0.3333333,0.6666667" aria-label="${nm} の位置"><span class="val" id="tv${i}"></span></div></div>`).join('');
  for (let i = 0; i < 3; i++) {
    Plot.enhanceRange($(`t${i}`));
    $(`e${i}`).addEventListener('change', (e) => { state.pts[i][0] = e.target.value; update(); });
    $(`t${i}`).addEventListener('input', (e) => { state.pts[i][1] = Number(e.target.value); update(); });
  }
}
function update() {
  if (!built) { build(); built = true; }
  const hidden = lesson.answer !== 'show';
  state.pts.forEach(([e, t], i) => {
    // 「DC」のような逆向きの名前は、選べる辺の名前に直す
    if (!EDGES.includes(e)) { state.pts[i] = [edgeKey(e), 1 - t]; }
    $(`e${i}`).value = state.pts[i][0]; $(`t${i}`).value = state.pts[i][1];
    $(`e${i}`).disabled = $(`t${i}`).disabled = lesson.lock;
    const ed = state.pts[i][0];
    $(`tv${i}`).textContent = `${ed[0]}から ${fmt(state.pts[i][1] * L, 2)}`;
  });
  $('planeChk').checked = state.plane; $('labelChk').checked = state.labels; $('exSel').disabled = lesson.lock;
  const s = section();
  if (s.error) { $('shape').textContent = '―'; $('info').textContent = s.error; }
  else {
    hideable($('shape'), classify(s.poly), hidden);
    const k = s.poly.length;
    const side = s.poly.map((p, i) => Math.hypot(...S3.sub(s.poly[(i + 1) % k], p)));
    $('info').innerHTML = `頂点の数：<b></b>　辺の長さ（立方体の1辺 ${L}）：<b></b><br><span class="note">切り口の辺は、立方体の面ごとに1本ずつできる。平行な面にできる2本の辺は平行になる。</span>`;
    const bs = $('info').querySelectorAll('b');
    hideable(bs[0], `${k}`, hidden);
    hideable(bs[1], side.map((x) => fmt(x, 2)).join('、'), hidden);
  }
  draw();
}
EX.forEach(([name], i) => { const o = document.createElement('option'); o.value = i; o.textContent = name; $('exSel').append(o); });
$('exSel').addEventListener('change', (e) => { if (e.target.value !== '') { state.pts = EX[Number(e.target.value)][1].map(([ed, t]) => [ed, t]); e.target.value = ''; update(); } });
$('planeChk').addEventListener('change', (e) => { state.plane = e.target.checked; update(); });
$('labelChk').addEventListener('change', (e) => { state.labels = e.target.checked; update(); });
new ResizeObserver(() => draw()).observe(document.querySelector('.sim'));
update();

window.Steps.init('cube-cross-section', (v, { entered }) => {
  if (entered && v.ex !== '' && v.ex !== undefined && EX[Number(v.ex)]) state.pts = EX[Number(v.ex)][1].map(([ed, t]) => [ed, t]);
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
