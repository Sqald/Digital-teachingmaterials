'use strict';

/*
 * 結晶格子（化学 (1) 固体の構造）
 * 単位格子：結晶の中でくり返される最小の箱。頂点の原子は 1/8、辺の上は 1/4、面の上は 1/2、内部は 1 個分だけその箱にふくまれる。
 * 体心立方格子：2 個・配位数 8・√3a ＝ 4r・充填率 68％。面心立方格子：4 個・配位数 12・√2a ＝ 4r・充填率 74％。
 * 六方最密構造：六角柱に 6 個（頂点 1/6 × 12、面 1/2 × 2、内部 3）・配位数 12・充填率 74％。
 * 図は 3D の点を回転させて、奥のものから順にかく（正射影）。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const S3 = Math.sqrt(3), S2 = Math.sqrt(2), C_HCP = Math.sqrt(8 / 3);
const NA = 6.02e23;

// a ＝ 1 としたときの原子の半径（実際の大きさ）と、例の物質
const LAT = {
  sc: { name: '単純立方格子', basis: [[0, 0, 0, 'A']], r: { A: 0.5 }, center: [0, 0, 1], coord: 6, rel: 'a ＝ 2r',
    ex: { name: 'ポロニウム Po', a: 0.335, M: 209 } },
  bcc: { name: '体心立方格子', basis: [[0, 0, 0, 'A'], [0.5, 0.5, 0.5, 'A']], r: { A: S3 / 4 }, center: [0.5, 0.5, 0.5], coord: 8, rel: '√3 a ＝ 4r（立方体の対角線の上で原子がふれ合う）',
    ex: { name: '鉄 Fe', a: 0.287, M: 55.85 } },
  fcc: { name: '面心立方格子', basis: [[0, 0, 0, 'A'], [0.5, 0.5, 0, 'A'], [0.5, 0, 0.5, 'A'], [0, 0.5, 0.5, 'A']], r: { A: S2 / 4 }, center: [1, 0.5, 0.5], coord: 12, rel: '√2 a ＝ 4r（面の対角線の上で原子がふれ合う）',
    ex: { name: '銅 Cu', a: 0.361, M: 63.55 } },
  hcp: { name: '六方最密構造', r: { A: 0.5 }, center: [0, 0, C_HCP], coord: 12, rel: 'a ＝ 2r、c ＝ √(8/3) a ≒ 1.63a',
    ex: { name: 'マグネシウム Mg', a: 0.321, M: 24.31 } },
  nacl: { name: '塩化ナトリウム型', basis: [[0, 0, 0, 'Cl'], [0.5, 0.5, 0, 'Cl'], [0.5, 0, 0.5, 'Cl'], [0, 0.5, 0.5, 'Cl'], [0.5, 0, 0, 'Na'], [0, 0.5, 0, 'Na'], [0, 0, 0.5, 'Na'], [0.5, 0.5, 0.5, 'Na']],
    r: { Cl: 0.181 / 0.564, Na: 0.102 / 0.564 }, center: [0.5, 0.5, 0.5], coord: 6, rel: 'a ＝ 2(r₊ ＋ r₋)（辺の上で Na⁺ と Cl⁻ がふれ合う）',
    ex: { name: '塩化ナトリウム NaCl', a: 0.564, M: 58.44 } },
};
const SPECIES = { A: { label: '原子', color: '#7d8b99' }, Na: { label: 'Na⁺', color: '#8a4fd1' }, Cl: { label: 'Cl⁻', color: '#23885b' } };
const FRAC_COLOR = { '1/8': COLORS.main, '1/6': COLORS.third, '1/4': COLORS.second, '1/2': COLORS.warm, '1': COLORS.red };

const state = { lat: 'bcc', size: 'small', frac: false, coord: false, spin: true, yaw: 0.6, pitch: 0.35 };
const lesson = { answer: 'show' };

// ---------- 原子の位置 ----------
const EPS = 1e-6;
// 六方最密：A 層（z ＝ 0, c）と B 層（z ＝ c/2）
function hcpPoints(range) {
  const pts = [];
  for (let m = -range; m <= range; m++) for (let n = -range; n <= range; n++) {
    const x = m + n / 2, y = (n * S3) / 2;
    for (let k = -1; k <= 2; k++) pts.push([x, y, k * C_HCP, 'A']);
    for (let k = -1; k <= 1; k++) pts.push([x + 0.5, y + S3 / 6, (k + 0.5) * C_HCP, 'A']);
  }
  return pts;
}
function cubicPoints(L, range) {
  const pts = [];
  for (let i = -range; i <= range; i++) for (let j = -range; j <= range; j++) for (let k = -range; k <= range; k++)
    for (const [x, y, z, sp] of L.basis) pts.push([x + i, y + j, z + k, sp]);
  return pts;
}
const allPoints = (k, range) => (k === 'hcp' ? hcpPoints(range + 1) : cubicPoints(LAT[k], range));

// 六角形の辺の外向きの向き（30°, 90°, …）
const HEX_N = [0, 1, 2, 3, 4, 5].map((i) => [Math.cos(Math.PI / 6 + (i * Math.PI) / 3), Math.sin(Math.PI / 6 + (i * Math.PI) / 3)]);
// 単位格子の中の原子と、それぞれが何個分ふくまれるか
function cellAtoms(k) {
  const out = [];
  for (const [x, y, z, sp] of allPoints(k, 1)) {
    let f = 1;
    if (k === 'hcp') {
      if (z < -EPS || z > C_HCP + EPS) continue;
      const d = HEX_N.map(([nx, ny]) => x * nx + y * ny);
      if (d.some((v) => v > S3 / 2 + EPS)) continue;
      if (Math.abs(z) < EPS || Math.abs(z - C_HCP) < EPS) f *= 0.5;
      const onEdge = d.filter((v) => Math.abs(v - S3 / 2) < EPS).length;
      if (onEdge === 2) f /= 3; else if (onEdge === 1) f /= 2;
    } else {
      if ([x, y, z].some((v) => v < -EPS || v > 1 + EPS)) continue;
      for (const v of [x, y, z]) if (Math.abs(v) < EPS || Math.abs(v - 1) < EPS) f *= 0.5;
    }
    out.push({ p: [x, y, z], sp, f });
  }
  return out;
}
function neighbors(k) {
  const c = LAT[k].center, pts = allPoints(k, 2), csp = pts.find((q) => Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]) < EPS)[3];
  let dmin = Infinity;
  const ds = pts.map((q) => Math.hypot(q[0] - c[0], q[1] - c[1], q[2] - c[2]));
  ds.forEach((d) => { if (d > EPS && d < dmin) dmin = d; });
  return { c, csp, list: pts.filter((_, i) => Math.abs(ds[i] - dmin) < 1e-4).map((q) => ({ p: q.slice(0, 3), sp: q[3] })) };
}
const fracText = (f) => (Math.abs(f - 1) < EPS ? '1' : `1/${Math.round(1 / f)}`);
function countBy(atoms) {
  const res = {};
  for (const a of atoms) {
    const g = (res[a.sp] ||= {});
    const t = fracText(a.f);
    g[t] = (g[t] || 0) + 1;
  }
  return res;
}
function edges(k) {
  if (k === 'hcp') {
    const v = [0, 1, 2, 3, 4, 5].map((i) => [Math.cos((i * Math.PI) / 3), Math.sin((i * Math.PI) / 3)]);
    const e = [];
    for (let i = 0; i < 6; i++) {
      const [a, b] = [v[i], v[(i + 1) % 6]];
      e.push([[...a, 0], [...b, 0]], [[...a, C_HCP], [...b, C_HCP]], [[...a, 0], [...a, C_HCP]]);
    }
    return e;
  }
  const e = [];
  for (const a of [0, 1]) for (const b of [0, 1]) e.push([[0, a, b], [1, a, b]], [[a, 0, b], [a, 1, b]], [[a, b, 0], [a, b, 1]]);
  return e;
}

// ---------- かく ----------
const plane = new Plane($('cell'), { xmin: -1.25, xmax: 1.25, ymin: -1.25, ymax: 1.25, pad: { l: 0, r: 0, t: 0, b: 0 } });
function project([x, y, z]) {
  const k = state.lat;
  const cx = k === 'hcp' ? 0 : 0.5, cy = k === 'hcp' ? 0 : 0.5, cz = k === 'hcp' ? C_HCP / 2 : 0.5;
  x -= cx; y -= cy; z -= cz;
  const c = Math.cos(state.yaw), s = Math.sin(state.yaw);
  const x1 = c * x - s * y, y1 = s * x + c * y;
  const cp = Math.cos(state.pitch), sp = Math.sin(state.pitch);
  return { X: x1, Y: z * cp + y1 * sp, depth: -y1 * cp + z * sp };
}
function ball(X, Y, r, color, alpha = 1) {
  const { ctx } = plane;
  const px = plane.X(X), py = plane.Y(Y), pr = Math.max(2, r * plane.sx);
  const g = ctx.createRadialGradient(px - pr * 0.35, py - pr * 0.35, pr * 0.1, px, py, pr);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.35, color);
  g.addColorStop(1, shade(color));
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(31,41,51,0.5)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}
function shade(hex) {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${((n >> 16) & 255) * 0.55 | 0},${((n >> 8) & 255) * 0.55 | 0},${(n & 255) * 0.55 | 0})`;
}

function draw() {
  const k = state.lat, L = LAT[k];
  const span = (k === 'hcp' ? 1.45 : 1.05) * (state.coord ? 1.35 : 1) * (state.size === 'real' && !state.coord ? 1.12 : 1);
  plane.setView({ xmin: -span, xmax: span, ymin: -span, ymax: span });
  plane.begin();
  const rr = (sp) => (state.size === 'real' ? L.r[sp] : (sp === 'Na' ? 0.08 : 0.11) * (k === 'hcp' ? 1.2 : 1));
  const items = [];
  if (state.coord) {
    const nb = neighbors(k);
    for (const a of cellAtoms(k)) items.push({ ...project(a.p), r: rr(a.sp), color: SPECIES[a.sp].color, alpha: 0.18 });
    for (const a of nb.list) items.push({ ...project(a.p), r: rr(a.sp), color: COLORS.warm, alpha: 1, bond: true });
    items.push({ ...project(nb.c), r: rr(nb.csp), color: COLORS.red, alpha: 1, center: true });
  } else {
    for (const a of cellAtoms(k)) items.push({ ...project(a.p), r: rr(a.sp), color: state.frac ? FRAC_COLOR[fracText(a.f)] : SPECIES[a.sp].color, alpha: state.size === 'real' ? 0.92 : 1 });
  }
  // 単位格子の辺（奥の辺はうすく）
  const E = edges(k).map(([a, b]) => { const p = project(a), q = project(b); return { p, q, depth: (p.depth + q.depth) / 2 }; });
  for (const e of E) plane.segment(e.p.X, e.p.Y, e.q.X, e.q.Y, { color: 'rgba(31,41,51,0.35)', width: 1.5 });
  if (state.coord) {
    const c = items.find((it) => it.center);
    for (const it of items) if (it.bond) plane.segment(c.X, c.Y, it.X, it.Y, { color: 'rgba(208,64,43,0.6)', width: 2 });
  }
  items.sort((a, b) => b.depth - a.depth);
  for (const it of items) ball(it.X, it.Y, it.r, it.color, it.alpha);
  // 手前の辺はこく
  const dmid = 0;
  for (const e of E) if (e.depth < dmid) plane.segment(e.p.X, e.p.Y, e.q.X, e.q.Y, { color: 'rgba(31,41,51,0.8)', width: 2 });
}
const redraw = redrawer(draw);

function update() {
  const s = state, k = s.lat, L = LAT[k], hidden = lesson.answer !== 'show';
  document.querySelectorAll('#latSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.k === k); b.disabled = !!lesson.latLock && b.dataset.k !== k; });
  document.querySelectorAll('#sizeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.s === s.size));
  $('fracChk').checked = s.frac; $('coordChk').checked = s.coord;
  $('spinBtn').textContent = s.spin ? '❚❚ 止める' : '↻ 回す';
  // 凡例
  const dot = (c, t) => `<span><b style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${c};vertical-align:middle;margin-right:4px"></b>${t}</span>`;
  const atoms = cellAtoms(k), cnt = countBy(atoms);
  if (s.coord) $('legend').innerHTML = dot(COLORS.red, 'まん中の原子') + dot(COLORS.warm, 'いちばん近い原子');
  else if (s.frac) $('legend').innerHTML = Object.keys(FRAC_COLOR).filter((f) => atoms.some((a) => fracText(a.f) === f)).map((f) => dot(FRAC_COLOR[f], `${f} 個分`)).join('');
  else $('legend').innerHTML = Object.keys(cnt).map((sp) => dot(SPECIES[sp].color, SPECIES[sp].label)).join('');
  // 数・配位数・充填率
  const lines = [];
  let nTotal = 0, vol = 0;
  for (const sp of Object.keys(cnt)) {
    const order = ['1/8', '1/6', '1/4', '1/2', '1'];
    const terms = order.filter((f) => cnt[sp][f]).map((f) => (f === '1' ? `${cnt[sp][f]}` : `${f} × ${cnt[sp][f]}`));
    const n = Object.entries(cnt[sp]).reduce((a, [f, c]) => a + (f === '1' ? 1 : 1 / Number(f.split('/')[1])) * c, 0);
    nTotal += n;
    vol += n * (4 / 3) * Math.PI * L.r[sp] ** 3;
    lines.push([`${Object.keys(cnt).length > 1 ? SPECIES[sp].label : '原子'}の数`, `${terms.join(' ＋ ')} ＝ ${fmt(n, 0)} 個`]);
  }
  const cellV = k === 'hcp' ? ((3 * S3) / 2) * C_HCP : 1;
  const ex = L.ex, aCm = ex.a * 1e-7, VexCm = (k === 'hcp' ? ((3 * S3) / 2) * C_HCP : 1) * aCm ** 3;
  const units = k === 'nacl' ? nTotal / 2 : nTotal;
  $('readout').innerHTML = `${L.name}${k === 'hcp' ? '（六角柱）' : ''}<br>`
    + lines.map(([a]) => `${a}：<b></b>`).join('<br>')
    + `<br>配位数（いちばん近い${k === 'nacl' ? 'イオン' : '原子'}の数）：<b></b><br>a と r：<b></b><br>充填率：<b></b><br>`
    + `例：${ex.name}（a ＝ ${ex.a} nm${k === 'hcp' ? '、c ≒ 1.63a' : ''}）の密度 ＝ <b></b>`;
  const bs = [...$('readout').querySelectorAll('b')];
  lines.forEach(([, v], i) => hideable(bs[i], v, hidden));
  const j = lines.length;
  hideable(bs[j], `${L.coord}`, hidden);
  hideable(bs[j + 1], L.rel, hidden);
  hideable(bs[j + 2], `${fmt((vol / cellV) * 100, 0)}％`, hidden);
  hideable(bs[j + 3], `${fmt((units * ex.M) / NA / VexCm, 2)} g/cm³`, hidden);
  $('hint').textContent = k === 'hcp'
    ? '六角柱の頂点の原子はとなりの 6 つの六角柱で分け合うので 1/6 個分。上下の面のまん中は 1/2 個分。'
    : '立方体の頂点の原子は 8 つの単位格子で分け合うので 1/8 個分、面のまん中は 1/2、辺のまん中は 1/4 個分。';
  redraw();
}

// ---------- 操作 ----------
let drag = null;
const cv = $('cell');
cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, yaw: state.yaw, pitch: state.pitch }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', (e) => {
  if (!drag) return;
  state.yaw = drag.yaw + (e.clientX - drag.x) * 0.01;
  state.pitch = Math.max(-1.4, Math.min(1.4, drag.pitch + (e.clientY - drag.y) * 0.01));
  redraw();
});
const end = () => { drag = null; };
cv.addEventListener('pointerup', end);
cv.addEventListener('pointercancel', end);
let last = performance.now();
function tick(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  if (state.spin && !drag) { state.yaw += dt * 0.5; draw(); }
  requestAnimationFrame(tick);
}
document.querySelectorAll('#latSeg button').forEach((b) => b.addEventListener('click', () => { state.lat = b.dataset.k; update(); }));
document.querySelectorAll('#sizeSeg button').forEach((b) => b.addEventListener('click', () => { state.size = b.dataset.s; update(); }));
$('fracChk').addEventListener('change', (e) => { state.frac = e.target.checked; update(); });
$('coordChk').addEventListener('change', (e) => { state.coord = e.target.checked; update(); });
$('spinBtn').addEventListener('click', () => { state.spin = !state.spin; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();
requestAnimationFrame(tick);

// ---------- 授業の流れ ----------
window.Steps.init('crystal-lattice', (v, { entered }) => {
  if (entered) {
    if (v.lat && LAT[v.lat]) state.lat = v.lat;
    if (v.size === 'small' || v.size === 'real') state.size = v.size;
    if (v.frac === 'on' || v.frac === 'off') state.frac = v.frac === 'on';
    if (v.coord === 'on' || v.coord === 'off') state.coord = v.coord === 'on';
  }
  lesson.latLock = !!v.latLock;
  lesson.answer = v.answer;
  update();
});
