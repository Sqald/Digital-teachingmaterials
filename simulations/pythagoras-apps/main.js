'use strict';

/*
 * 三平方の定理の利用（中3 B(3) 三平方の定理）
 * 直方体の対角線・円錐や正四角錐の高さ・座標上の2点間の距離・円の弦の長さを、図の中の直角三角形を見つけて求める。
 * 寸法は無段階で変えられ、整数のときは √ を簡単にした形（例 √50 ＝ 5√2）も出す。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const S3 = window.Solid3D;
const $ = (id) => document.getElementById(id);

const PARAMS = {
  box: [['a', '縦 AB', 1, 10, 0.5, 3], ['b', '横 BC', 1, 10, 0.5, 4], ['c', '高さ CG', 1, 10, 0.5, 12]],
  cone: [['r', '底面の半径 r', 1, 6, 0.5, 3], ['l', '母線 ℓ', 2, 10, 0.5, 5]],
  pyr: [['a', '底面の1辺 a', 2, 10, 0.5, 6], ['e', '側面の辺 OA', 2, 10, 0.5, 5]],
  coord: [],
  chord: [['r', '半径 r', 1, 6, 0.5, 5], ['d', '中心からの距離 d', 0, 6, 0.5, 3]],
};
const state = { sc: 'box', v: {}, A: { x: -3, y: -2 }, B: { x: 3, y: 6 } };
for (const [k, ps] of Object.entries(PARAMS)) { state.v[k] = {}; for (const p of ps) state.v[k][p[0]] = p[5]; }
const lesson = { answer: 'show', lock: false };

// √ を簡単にする（整数のときだけ）
function sqrtForm(s) {
  const r = Math.round(s);
  if (Math.abs(s - r) > 1e-9 || r < 0) return `√${fmt(s, 3)} ≒ ${fmt(Math.sqrt(s), 3)}`;
  let k = 1, m = r;
  for (let i = 2; i * i <= m; i++) while (m % (i * i) === 0) { m /= i * i; k *= i; }
  if (m === 1) return `√${r} ＝ ${k}`;
  return `√${r}${k > 1 ? ` ＝ ${k}√${m}` : ''} ≒ ${fmt(Math.sqrt(r), 3)}`;
}
const sq = (x) => `${fmt(x, 2)}²`;

const view = new S3.View($('view'), { yaw: 35, pitch: 22, onChange: () => draw() });
const plane = new Plane($('plane'), { xmin: -8, xmax: 8, ymin: -6, ymax: 8 });
draggable(plane, ['A', 'B'].map((n) => ({ get: () => state[n], set: (x, y) => { if (lesson.lock) return; state[n] = { x: Math.round(x), y: Math.round(y) }; update(); }, enabled: () => state.sc === 'coord' })), () => {});

function cur() {
  const v = state.v[state.sc];
  if (state.sc === 'cone') v.l = Math.max(v.l, v.r + 0.5);
  if (state.sc === 'pyr') v.e = Math.max(v.e, Math.ceil((v.a / Math.SQRT2 + 0.1) * 2) / 2);
  if (state.sc === 'chord') v.d = Math.min(v.d, v.r);
  return v;
}

function draw() {
  const v = cur(), hidden = lesson.answer !== 'show';
  if (state.sc === 'box') {
    const { a, b, c } = v;
    view.begin(Math.hypot(a, b, c) * 0.55, [0, 0, c / 2]);
    view.drawMesh(S3.shapes.box(a, b, c), { fill: 'rgba(31,122,209,0.06)', stroke: '#1f2933' });
    const P = { A: [-a / 2, -b / 2, c], B: [a / 2, -b / 2, c], C: [a / 2, b / 2, c], D: [-a / 2, b / 2, c], E: [-a / 2, -b / 2, 0], F: [a / 2, -b / 2, 0], G: [a / 2, b / 2, 0], H: [-a / 2, b / 2, 0] };
    // 上の面 ABCD を上に、E は A の真下。対角線 AG と、直角三角形 ACG
    view.poly([P.A, P.C, P.G], { close: true, fill: 'rgba(226,112,58,0.22)' });
    view.line(P.A, P.C, { color: COLORS.second, width: 3 });
    view.line(P.C, P.G, { color: COLORS.main, width: 3 });
    view.line(P.A, P.G, { color: COLORS.red, width: 4 });
    for (const [k, p] of Object.entries(P)) view.text(k, p, { dx: p[0] > 0 ? 8 : -16, dy: p[2] ? -8 : 12, bold: true, color: '#5b6672' });
    if (!hidden) view.text(fmt(Math.hypot(a, b, c), 2), [(P.A[0] + P.G[0]) / 2, (P.A[1] + P.G[1]) / 2, c / 2], { dx: 8, color: COLORS.red, bold: true });
  } else if (state.sc === 'cone' || state.sc === 'pyr') {
    const cone = state.sc === 'cone';
    const r = cone ? v.r : v.a / Math.SQRT2, slant = cone ? v.l : v.e, h = Math.sqrt(slant * slant - r * r);
    view.begin(Math.max(r, h) * 0.75, [0, 0, h / 2]);
    view.drawMesh(cone ? S3.shapes.pyramid(48, r, h) : S3.shapes.pyramid(4, r, h), { fill: 'rgba(31,122,209,0.07)', stroke: '#1f2933' });
    const Ap = cone ? [r, 0, 0] : [r * Math.cos(-Math.PI / 4), r * Math.sin(-Math.PI / 4), 0];
    view.poly([[0, 0, 0], Ap, [0, 0, h]], { close: true, fill: 'rgba(226,112,58,0.25)' });
    view.line([0, 0, 0], Ap, { color: COLORS.second, width: 3 });
    view.line(Ap, [0, 0, h], { color: COLORS.main, width: 3 });
    view.line([0, 0, 0], [0, 0, h], { color: COLORS.red, width: 3.5, dash: [6, 4] });
    view.text('O', [0, 0, h], { dx: 8, dy: -8, bold: true });
    view.text(cone ? 'A' : 'A', Ap, { dx: 8, dy: 10, bold: true });
    view.text('H', [0, 0, 0], { dx: -16, dy: 10, bold: true });
    if (!hidden) view.text(`h ＝ ${fmt(h, 2)}`, [0, 0, h / 2], { dx: -70, color: COLORS.red, bold: true });
  } else {
    plane.begin(); plane.grid(); plane.axes();
    if (state.sc === 'coord') {
      const { A, B } = state, C = { x: B.x, y: A.y };
      plane.poly([[A.x, A.y], [C.x, C.y], [B.x, B.y]], { close: true, fill: 'rgba(226,112,58,0.2)' });
      plane.segment(A.x, A.y, C.x, C.y, { color: COLORS.second, width: 3 });
      plane.segment(C.x, C.y, B.x, B.y, { color: COLORS.main, width: 3 });
      plane.segment(A.x, A.y, B.x, B.y, { color: COLORS.red, width: 4 });
      plane.text(`${fmt(Math.abs(B.x - A.x), 0)}`, (A.x + C.x) / 2, A.y, { dy: A.y <= B.y ? 14 : -14, align: 'center', bold: true, color: COLORS.second });
      plane.text(`${fmt(Math.abs(B.y - A.y), 0)}`, C.x, (C.y + B.y) / 2, { dx: A.x <= B.x ? 10 : -20, bold: true, color: COLORS.main });
      plane.point(A.x, A.y, { r: 7, color: COLORS.ink, label: `A(${A.x}, ${A.y})`, halo: 'rgba(31,122,209,0.15)' });
      plane.point(B.x, B.y, { r: 7, color: COLORS.ink, label: `B(${B.x}, ${B.y})`, halo: 'rgba(31,122,209,0.15)' });
    } else {
      const { r, d } = v, half = Math.sqrt(Math.max(0, r * r - d * d));
      plane.circle(0, 0, r, { color: COLORS.ink, width: 2.5, fill: 'rgba(31,122,209,0.05)' });
      plane.poly([[0, 0], [0, d], [half, d]], { close: true, fill: 'rgba(226,112,58,0.25)' });
      plane.segment(-half, d, half, d, { color: COLORS.red, width: 4 });
      plane.segment(0, 0, 0, d, { color: COLORS.second, width: 3 });
      plane.segment(0, 0, half, d, { color: COLORS.main, width: 3 });
      plane.point(0, 0, { r: 4, color: COLORS.ink, label: 'O', dx: -16 });
      plane.point(-half, d, { r: 5, color: COLORS.red, label: 'A', dx: -18 }); plane.point(half, d, { r: 5, color: COLORS.red, label: 'B' });
      plane.point(0, d, { r: 4, color: COLORS.second, label: 'M', dx: 4, dy: -6 });
    }
  }
}
const redraw = redrawer(draw);

function update() {
  const v = cur(), hidden = lesson.answer !== 'show', three = ['box', 'cone', 'pyr'].includes(state.sc);
  $('scSel').value = state.sc; $('scSel').disabled = lesson.lock;
  $('stage3').hidden = !three; $('stage2').hidden = three;
  const ps = PARAMS[state.sc];
  if ($('sliders').dataset.sc !== state.sc) {
    $('sliders').innerHTML = ps.map(([k, n, mn, mx, st]) => `<div class="slider"><span class="name">${n}</span><input type="range" id="p-${k}" min="${mn}" max="${mx}" step="${st}" aria-label="${n}"><span class="val" id="pv-${k}"></span></div>`).join('');
    $('sliders').dataset.sc = state.sc;
    ps.forEach(([k]) => $(`p-${k}`).addEventListener('input', (e) => { state.v[state.sc][k] = Number(e.target.value); update(); }));
  }
  ps.forEach(([k]) => { $(`p-${k}`).value = v[k]; $(`pv-${k}`).textContent = fmt(v[k], 2); $(`p-${k}`).disabled = lesson.lock; });
  $('note').textContent = three ? '立体はドラッグで回せます。オレンジの直角三角形に三平方の定理を使います。' : state.sc === 'coord' ? '点 A・B をドラッグ（整数の点でピタッと止まる）。x 軸・y 軸に平行な辺をもつ直角三角形をつくります。' : '弦 AB の中点 M と中心 O を結ぶと、OM ⊥ AB。';
  let lines, ans;
  if (state.sc === 'box') {
    const { a, b, c } = v, ac2 = a * a + b * b;
    lines = [`△ABC で　AC² ＝ ${sq(a)} ＋ ${sq(b)} ＝ ${fmt(ac2, 3)}`, `△ACG で　AG² ＝ AC² ＋ CG² ＝ ${fmt(ac2, 3)} ＋ ${sq(c)} ＝ ${fmt(ac2 + c * c, 3)}`];
    ans = `AG ＝ ${sqrtForm(ac2 + c * c)}`;
  } else if (state.sc === 'cone') {
    const { r, l } = v, h2 = l * l - r * r, h = Math.sqrt(h2);
    lines = [`△OAH で　OH² ＝ OA² − AH² ＝ ${sq(l)} − ${sq(r)} ＝ ${fmt(h2, 3)}`];
    ans = `高さ h ＝ ${sqrtForm(h2)}<br>体積 ＝ ⅓ × π × ${sq(r)} × ${fmt(h, 3)} ≒ ${fmt((Math.PI * r * r * h) / 3, 3)}`;
  } else if (state.sc === 'pyr') {
    const { a, e } = v, ah2 = (a * a) / 2, h2 = e * e - ah2, h = Math.sqrt(h2);
    lines = [`底面の対角線の半分 AH：AH² ＝ (${fmt(a, 2)}√2 ÷ 2)² ＝ ${fmt(ah2, 3)}`, `△OAH で　OH² ＝ ${sq(e)} − ${fmt(ah2, 3)} ＝ ${fmt(h2, 3)}`];
    ans = `高さ h ＝ ${sqrtForm(h2)}<br>体積 ＝ ⅓ × ${sq(a)} × ${fmt(h, 3)} ≒ ${fmt((a * a * h) / 3, 3)}`;
  } else if (state.sc === 'coord') {
    const { A, B } = state, dx = B.x - A.x, dy = B.y - A.y;
    lines = [`横の長さ ＝ ${fmt(Math.abs(dx), 0)}、たての長さ ＝ ${fmt(Math.abs(dy), 0)}`, `AB² ＝ ${Math.abs(dx)}² ＋ ${Math.abs(dy)}² ＝ ${dx * dx + dy * dy}`];
    ans = `AB ＝ ${sqrtForm(dx * dx + dy * dy)}`;
  } else {
    const { r, d } = v, m2 = r * r - d * d;
    lines = [`△OMB で　MB² ＝ OB² − OM² ＝ ${sq(r)} − ${sq(d)} ＝ ${fmt(m2, 3)}`, `MB ＝ ${sqrtForm(m2)}`];
    ans = `弦 AB ＝ 2 × MB ≒ ${fmt(2 * Math.sqrt(Math.max(0, m2)), 3)}${m2 < 1e-9 ? '（d ＝ r のときは接線になり、弦の長さは 0）' : ''}`;
  }
  $('calc').innerHTML = lines.map((l) => `<span class="ln"></span>`).join('<br>') + '<br><b></b>';
  $('calc').querySelectorAll('.ln').forEach((s, i) => hideable(s, lines[i], hidden));
  hideable($('calc').querySelector('b'), ans, hidden);
  redraw();
}
$('scSel').addEventListener('change', (e) => { state.sc = e.target.value; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('pythagoras-apps', (v, { entered }) => {
  if (entered && v.scene) state.sc = v.scene;
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
