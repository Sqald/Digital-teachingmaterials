'use strict';

/*
 * ベクトル・行列の計算機（数C ベクトル・数C 発展 行列・計算ツール）
 * 平面・空間のベクトル a・b の成分を無段階で変える（図の矢印の先もドラッグできる。整数の点でピタッと止まる）と、
 * 和・差・実数倍・大きさ・内積・なす角・正射影・外積を求める。行列では、単位正方形と格子が一次変換でどう移るかを見る。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const CA = COLORS.main, CB = COLORS.red, CS = COLORS.second, CK = COLORS.third, CX = COLORS.warm;

const state = { mode: '2d', a: [3, 1, 2], b: [1, 3, -1], k: 2, M: [1, 1, 0, 1], show: { sum: true, dif: false, k: false, proj: false, cross: true }, yaw: 35, pitch: 22 };
const lesson = { answer: 'show', modeLock: false, valLock: false };
const MATS = [
  ['2倍に拡大', [2, 0, 0, 2]], ['x 軸に関して対称移動', [1, 0, 0, -1]], ['y ＝ x に関して対称移動', [0, 1, 1, 0]],
  ['90° 回転', [0, -1, 1, 0]], ['45° 回転', [Math.SQRT1_2, -Math.SQRT1_2, Math.SQRT1_2, Math.SQRT1_2]], ['ずらす（せん断）', [1, 1, 0, 1]],
  ['x 軸への正射影', [1, 0, 0, 0]], ['逆行列がない（直線につぶれる）', [1, 2, 0.5, 1]],
];

const dim = () => (state.mode === '3d' ? 3 : 2);
const vec = (v) => v.slice(0, dim());
const dot = (u, v) => u.reduce((s, x, i) => s + x * v[i], 0);
const norm = (u) => Math.sqrt(dot(u, u));
const vs = (v) => `(${v.map((x) => fmt(x, 3)).join(', ')})`;
// 整数の2乗の和なら √ の形も
function sqrtForm(n2) {
  const r = Math.round(n2);
  if (Math.abs(n2 - r) > 1e-9 || r < 0) return fmt(Math.sqrt(n2), 4);
  let k = 1, m = r;
  for (let f = 2; f * f <= m; f++) while (m % (f * f) === 0) { m /= f * f; k *= f; }
  if (m === 1) return String(k);
  return `${k === 1 ? '' : k}√${m}（≈ ${fmt(Math.sqrt(n2), 4)}）`;
}

// ---------- 図 ----------
const plane = new Plane($('plane'), { xmin: -10, xmax: 10, ymin: -10, ymax: 10 });
const snapPt = (x) => (Math.abs(x - Math.round(x)) < 0.22 ? Math.round(x) : Math.round(x * 10) / 10);
const handles = [
  { get: () => ({ x: state.a[0], y: state.a[1] }), set: (x, y) => { state.a[0] = snapPt(x); state.a[1] = snapPt(y); update(); }, enabled: () => state.mode === '2d' && !lesson.valLock },
  { get: () => ({ x: state.b[0], y: state.b[1] }), set: (x, y) => { state.b[0] = snapPt(x); state.b[1] = snapPt(y); update(); }, enabled: () => state.mode === '2d' && !lesson.valLock },
];
Plot.draggable(plane, handles, () => {});

function proj3(p) {
  const y = (state.yaw * Math.PI) / 180, e = (state.pitch * Math.PI) / 180;
  const sx = -p[0] * Math.sin(y) + p[1] * Math.cos(y);
  const sy = p[2] * Math.cos(e) - (p[0] * Math.cos(y) + p[1] * Math.sin(y)) * Math.sin(e);
  return [sx, sy];
}

function draw() {
  const hidden = lesson.answer !== 'show';
  if (state.mode === '2d') {
    const a = vec(state.a), b = vec(state.b);
    const m = Math.max(6, ...[...a, ...b, a[0] + b[0], a[1] + b[1]].map((x) => Math.abs(x) * 1.2));
    plane.setView({ xmin: -m, xmax: m, ymin: -m, ymax: m });
    plane.begin(); plane.grid(); plane.axes();
    if (state.show.sum) {
      plane.segment(a[0], a[1], a[0] + b[0], a[1] + b[1], { color: 'rgba(208,64,43,0.4)', width: 1.5, dash: [5, 4] });
      plane.segment(b[0], b[1], a[0] + b[0], a[1] + b[1], { color: 'rgba(31,122,209,0.4)', width: 1.5, dash: [5, 4] });
      plane.vector(0, 0, a[0] + b[0], a[1] + b[1], { color: CS, width: 3 });
      plane.text('a＋b', a[0] + b[0], a[1] + b[1], { dx: 8, dy: -8, color: CS, bold: true });
    }
    if (state.show.dif) {
      plane.vector(b[0], b[1], a[0], a[1], { color: CX, width: 2.5, dash: [6, 4] });
      plane.vector(0, 0, a[0] - b[0], a[1] - b[1], { color: CX, width: 3 });
      plane.text('a−b', a[0] - b[0], a[1] - b[1], { dx: 8, dy: -8, color: CX, bold: true });
    }
    if (state.show.k) {
      plane.vector(0, 0, state.k * a[0], state.k * a[1], { color: CK, width: 6 });
      plane.text(`${fmt(state.k, 2)}a`, state.k * a[0], state.k * a[1], { dx: 8, dy: 14, color: CK, bold: true });
    }
    if (state.show.proj && norm(b) > 1e-9) {
      const t = dot(a, b) / dot(b, b);
      plane.segment(a[0], a[1], t * b[0], t * b[1], { color: COLORS.soft, width: 1.5, dash: [4, 3] });
      plane.vector(0, 0, t * b[0], t * b[1], { color: COLORS.soft, width: 5 });
    }
    plane.vector(0, 0, a[0], a[1], { color: CA, width: 3.5 });
    plane.vector(0, 0, b[0], b[1], { color: CB, width: 3.5 });
    plane.point(a[0], a[1], { r: 5, color: CA, label: hidden ? 'a' : `a ${vs(a)}`, labelColor: CA });
    plane.point(b[0], b[1], { r: 5, color: CB, label: hidden ? 'b' : `b ${vs(b)}`, labelColor: CB });
    return;
  }
  if (state.mode === '3d') {
    const a = state.a, b = state.b;
    const cr = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const all = [a, b, [a[0] + b[0], a[1] + b[1], a[2] + b[2]], ...(state.show.cross ? [cr] : [])];
    const m = Math.max(5, ...all.flat().map((x) => Math.abs(x) * 0.85));
    plane.setView({ xmin: -m, xmax: m, ymin: -m, ymax: m });
    plane.begin();
    // 床の格子（xy 平面）
    const L = Math.ceil(m * 0.8);
    for (let i = -L; i <= L; i += Math.max(1, Math.round(L / 6))) {
      const p1 = proj3([i, -L, 0]), p2 = proj3([i, L, 0]), q1 = proj3([-L, i, 0]), q2 = proj3([L, i, 0]);
      plane.segment(p1[0], p1[1], p2[0], p2[1], { color: COLORS.grid, width: 1 });
      plane.segment(q1[0], q1[1], q2[0], q2[1], { color: COLORS.grid, width: 1 });
    }
    for (const [ax, name] of [[[L, 0, 0], 'x'], [[0, L, 0], 'y'], [[0, 0, L], 'z']]) {
      const p = proj3(ax), n = proj3(ax.map((x) => -x));
      plane.segment(n[0], n[1], 0, 0, { color: COLORS.soft, width: 1.2, dash: [3, 3] });
      plane.vector(0, 0, p[0], p[1], { color: COLORS.ink, width: 1.5, head: 8 });
      plane.text(name, p[0], p[1], { dx: 6, dy: -6, bold: true });
    }
    const arrow = (v, col, label, w = 3.5) => {
      // 床への影（高さがわかるように）
      const f = proj3([v[0], v[1], 0]), p = proj3(v);
      plane.segment(f[0], f[1], p[0], p[1], { color: 'rgba(91,102,114,0.45)', width: 1, dash: [3, 3] });
      plane.segment(0, 0, f[0], f[1], { color: 'rgba(91,102,114,0.3)', width: 1, dash: [3, 3] });
      plane.vector(0, 0, p[0], p[1], { color: col, width: w });
      plane.text(label, p[0], p[1], { dx: 8, dy: -8, color: col, bold: true });
    };
    if (state.show.sum) arrow([a[0] + b[0], a[1] + b[1], a[2] + b[2]], CS, 'a＋b', 3);
    if (state.show.dif) arrow([a[0] - b[0], a[1] - b[1], a[2] - b[2]], CX, 'a−b', 3);
    if (state.show.k) arrow(a.map((x) => x * state.k), CK, `${fmt(state.k, 2)}a`, 5);
    if (state.show.cross && !hidden) arrow(cr, COLORS.ink, 'a×b', 3);
    arrow(a, CA, hidden ? 'a' : `a ${vs(a)}`);
    arrow(b, CB, hidden ? 'b' : `b ${vs(b)}`);
    return;
  }
  // 行列
  const [p, q, r, s] = state.M;
  const T = (x, y) => [p * x + q * y, r * x + s * y];
  const corners = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y]) => T(x, y));
  const a = [state.a[0], state.a[1]], Ta = T(a[0], a[1]);
  const m = Math.max(4, ...[...corners.flat(), ...a, ...Ta].map((x) => Math.abs(x) * 1.25));
  plane.setView({ xmin: -m, xmax: m, ymin: -m, ymax: m });
  plane.begin(); plane.grid(); plane.axes();
  // 移った格子
  const G = Math.ceil(m);
  for (let i = -G; i <= G; i++) {
    const u1 = T(i, -G), u2 = T(i, G), w1 = T(-G, i), w2 = T(G, i);
    plane.segment(u1[0], u1[1], u2[0], u2[1], { color: 'rgba(138,79,209,0.18)', width: 1 });
    plane.segment(w1[0], w1[1], w2[0], w2[1], { color: 'rgba(138,79,209,0.18)', width: 1 });
  }
  plane.poly([[0, 0], [1, 0], [1, 1], [0, 1]], { close: true, fill: 'rgba(91,102,114,0.12)', color: COLORS.soft, width: 1.5, dash: [4, 3] });
  plane.poly(corners, { close: true, fill: 'rgba(138,79,209,0.25)', color: CK, width: 2.5 });
  plane.vector(0, 0, p, r, { color: CA, width: 3 });
  plane.vector(0, 0, q, s, { color: CB, width: 3 });
  plane.text('A(1,0)', p, r, { dx: 6, dy: 12, color: CA, bold: true, size: 12 });
  plane.text('A(0,1)', q, s, { dx: 6, dy: -10, color: CB, bold: true, size: 12 });
  plane.vector(0, 0, a[0], a[1], { color: COLORS.soft, width: 2, dash: [5, 4] });
  plane.point(a[0], a[1], { r: 4, color: COLORS.soft, label: 'x', labelColor: COLORS.soft });
  plane.vector(0, 0, Ta[0], Ta[1], { color: CS, width: 3 });
  plane.point(Ta[0], Ta[1], { r: 5, color: CS, label: hidden ? 'Ax' : `Ax ${vs(Ta)}`, labelColor: CS });
}
const redraw = redrawer(draw);

// 空間のときはドラッグで回す
let rot = null;
$('plane').addEventListener('pointerdown', (e) => { if (state.mode === '3d') { rot = { x: e.clientX, y: e.clientY, yaw: state.yaw, pitch: state.pitch }; $('plane').setPointerCapture(e.pointerId); } });
$('plane').addEventListener('pointermove', (e) => {
  if (!rot) return;
  state.yaw = rot.yaw - (e.clientX - rot.x) * 0.5;
  state.pitch = Math.max(-80, Math.min(80, rot.pitch + (e.clientY - rot.y) * 0.4));
  redraw();
});
$('plane').addEventListener('pointerup', () => { rot = null; });

// ---------- 表示 ----------
function update() {
  const hidden = lesson.answer !== 'show';
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.modeLock && b.dataset.m !== state.mode; });
  const is3 = state.mode === '3d', mat = state.mode === 'mat';
  $('azRow').hidden = !is3; $('bzRow').hidden = !is3;
  $('matPanel').hidden = !mat;
  for (const id of ['bx', 'by', 'k']) $(id).closest('.slider').hidden = mat;
  $('kRow').hidden = mat;
  document.querySelectorAll('#vecPanel .grp')[1].hidden = mat;
  document.querySelectorAll('#vecPanel .grp')[0].textContent = mat ? '移すベクトル x' : 'ベクトル a';
  $('showRow').hidden = mat;
  $('crossRow').hidden = !is3;
  $('projChk').closest('label').hidden = is3;
  $('hint').textContent = { '2d': '矢印の先をドラッグして動かせます（整数の点でピタッと止まる）。', '3d': '図をドラッグすると回せます。点線は xy 平面への影。', mat: '紫の格子は、方眼の格子が行列 A で移ったもの。うすい正方形が移った先が紫の平行四辺形。' }[state.mode];
  const ids = { ax: [state.a, 0], ay: [state.a, 1], az: [state.a, 2], bx: [state.b, 0], by: [state.b, 1], bz: [state.b, 2] };
  for (const [id, [arr, i]] of Object.entries(ids)) { $(id).value = arr[i]; $(id).disabled = lesson.valLock; $(`${id}V`).textContent = fmt(arr[i], 2); }
  $('k').value = state.k; $('kV').textContent = fmt(state.k, 2); $('k').disabled = lesson.valLock;
  ['mp', 'mq', 'mr', 'ms'].forEach((id, i) => { $(id).value = state.M[i]; $(`${id}V`).textContent = fmt(state.M[i], 3); $(id).disabled = lesson.valLock; });
  for (const [k, id] of [['sum', 'sumChk'], ['dif', 'difChk'], ['k', 'kChk'], ['proj', 'projChk'], ['cross', 'crossChk']]) $(id).checked = state.show[k];

  const rows = [];
  if (!mat) {
    const a = vec(state.a), b = vec(state.b);
    const ab = dot(a, b), na = norm(a), nb = norm(b);
    const cos = na && nb ? ab / (na * nb) : NaN;
    rows.push(['a ＋ b', vs(a.map((x, i) => x + b[i]))]);
    rows.push(['a − b', vs(a.map((x, i) => x - b[i]))]);
    rows.push([`${fmt(state.k, 2)}a`, vs(a.map((x) => x * state.k))]);
    rows.push(['|a|', `√(${a.map((x) => `${fmt(x, 2)}²`).join(' ＋ ')}) ＝ ${sqrtForm(dot(a, a))}`]);
    rows.push(['|b|', sqrtForm(dot(b, b))]);
    rows.push(['内積 a・b', `${a.map((x, i) => `${fmt(x, 2)}×${b[i] < 0 ? `(${fmt(b[i], 2)})` : fmt(b[i], 2)}`).join(' ＋ ')} ＝ ${fmt(ab, 4)}`]);
    rows.push(['なす角 θ', Number.isFinite(cos) ? `cos θ ＝ a・b ÷ (|a||b|) ＝ ${fmt(cos, 4)}　→　θ ＝ ${fmt((Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI, 2)}°${Math.abs(ab) < 1e-9 ? '（垂直）' : ''}` : '—']);
    if (!is3) {
      rows.push(['平行四辺形の面積', `|a₁b₂ − a₂b₁| ＝ ${fmt(Math.abs(a[0] * b[1] - a[1] * b[0]), 4)}`]);
      if (nb) { const t = ab / (nb * nb); rows.push(['a の b への正射影', `(a・b ÷ |b|²) b ＝ ${vs(b.map((x) => x * t))}`]); }
    } else {
      const cr = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      rows.push(['外積 a × b（発展）', `${vs(cr)}（a にも b にも垂直）`]);
      rows.push(['平行四辺形の面積', `|a × b| ＝ √(|a|²|b|² − (a・b)²) ＝ ${sqrtForm(dot(cr, cr))}`]);
    }
  } else {
    const [p, q, r, s] = state.M, det = p * s - q * r;
    const a = [state.a[0], state.a[1]];
    rows.push(['A x', `(${fmt(p, 3)}×${fmt(a[0], 2)} ＋ ${fmt(q, 3)}×${fmt(a[1], 2)}, ${fmt(r, 3)}×${fmt(a[0], 2)} ＋ ${fmt(s, 3)}×${fmt(a[1], 2)}) ＝ ${vs([p * a[0] + q * a[1], r * a[0] + s * a[1]])}`]);
    rows.push(['行列式 ps − qr', `${fmt(det, 4)}（面積は ${fmt(Math.abs(det), 4)} 倍${det < 0 ? '、向きが裏返る' : ''}）`]);
    rows.push(['逆行列 A⁻¹', Math.abs(det) < 1e-12 ? 'ない（平面が直線や点につぶれる）' : `1/${fmt(det, 4)} × (${fmt(s, 3)}  ${fmt(-q, 3)} ／ ${fmt(-r, 3)}  ${fmt(p, 3)})`]);
    rows.push(['A²', (() => { const m2 = [p * p + q * r, p * q + q * s, r * p + s * r, r * q + s * s]; return `(${fmt(m2[0], 3)}  ${fmt(m2[1], 3)} ／ ${fmt(m2[2], 3)}  ${fmt(m2[3], 3)})`; })()]);
  }
  $('res').innerHTML = rows.map(([h]) => `<tr><th>${h}</th></tr><tr><td></td></tr>`).join('');
  [...$('res').querySelectorAll('td')].forEach((td, i) => hideable(td, rows[i][1], hidden));
  redraw();
}

// ---------- 操作 ----------
const bind = (id, fn) => $(id).addEventListener('input', (e) => { fn(Number(e.target.value)); update(); });
bind('ax', (v) => { state.a[0] = v; }); bind('ay', (v) => { state.a[1] = v; }); bind('az', (v) => { state.a[2] = v; });
bind('bx', (v) => { state.b[0] = v; }); bind('by', (v) => { state.b[1] = v; }); bind('bz', (v) => { state.b[2] = v; });
bind('k', (v) => { state.k = v; });
['mp', 'mq', 'mr', 'ms'].forEach((id, i) => bind(id, (v) => { state.M[i] = v; }));
for (const [k, id] of [['sum', 'sumChk'], ['dif', 'difChk'], ['k', 'kChk'], ['proj', 'projChk'], ['cross', 'crossChk']]) $(id).addEventListener('change', (e) => { state.show[k] = e.target.checked; update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
MATS.forEach(([name], i) => { const o = document.createElement('option'); o.value = i; o.textContent = name; $('matSel').append(o); });
$('matSel').addEventListener('change', (e) => { if (e.target.value !== '') { state.M = MATS[Number(e.target.value)][1].slice(); e.target.value = ''; update(); } });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('vector-calculator', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    const num = (x) => (x !== null && x !== '' && x !== undefined && Number.isFinite(Number(x)) ? Number(x) : null);
    [['a1', state.a, 0], ['a2', state.a, 1], ['a3', state.a, 2], ['b1', state.b, 0], ['b2', state.b, 1], ['b3', state.b, 2]].forEach(([key, arr, i]) => { const n = num(v[key]); if (n !== null) arr[i] = Math.max(-10, Math.min(10, n)); });
    if (v.mat !== '' && v.mat !== undefined && MATS[Number(v.mat)]) state.M = MATS[Number(v.mat)][1].slice();
  }
  lesson.modeLock = !!v.modeLock;
  lesson.valLock = !!v.valLock;
  lesson.answer = v.answer;
  update();
});
