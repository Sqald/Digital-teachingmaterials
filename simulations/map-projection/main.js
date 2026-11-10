'use strict';

/*
 * 地図の図法とゆがみ。陸地は経度・緯度のおおまかな多角形（島などは省いた）。辺は 2° ごとに点を足してから投影する。
 *   メルカトル：x ＝ λ、y ＝ ln tan(π/4 ＋ φ/2)（緯度 ±85° で切る）／正距円筒：x ＝ λ、y ＝ φ／正積円筒（ランベルト）：x ＝ λ、y ＝ sin φ
 *   モルワイデ：2θ ＋ sin 2θ ＝ π sin φ をニュートン法でとき、x ＝ (2√2/π)λ cos θ、y ＝ √2 sin θ
 *   正距方位（東京中心）：中心からの角距離 c と方位で x ＝ c·sin(方位)、y ＝ c·cos(方位)
 * 本当の面積は球面上の多角形の面積 |Σ(λ₂ − λ₁)(2 ＋ sin φ₁ ＋ sin φ₂)| ÷ 2 × R²（R ＝ 6371 km）。地図の上の面積は投影した多角形の面積（座標の公式）。
 * ドラッグは、つかんだ点を指の位置へ運ぶ回転（ロドリゲスの回転公式）で陸地全体を回すので、本当の形と大きさは変わらない。
 * 2 点の間は大円（球面線形補間）と、メルカトルで直線になる等角航路をかく。
 */
const { $, canvas, seg, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const R_E = 6371, D2R = Math.PI / 180;
const LAND = {
  africa: ['アフリカ', '#d9a441', [[-17, 21], [-16, 28], [-10, 30], [-6, 36], [10, 37], [11, 33], [20, 31], [32, 31], [34, 28], [39, 20], [43, 12], [51, 12], [51, 10], [48, 5], [40, -3], [40, -11], [35, -20], [33, -26], [28, -33], [20, -35], [18, -33], [15, -27], [12, -17], [13, -12], [9, -1], [9, 4], [6, 4], [-4, 5], [-8, 4], [-13, 8], [-17, 14]]],
  greenland: ['グリーンランド', '#7fb3d5', [[-73, 78], [-60, 82], [-30, 83.5], [-20, 81], [-18, 77], [-22, 72], [-22, 70], [-32, 68], [-40, 65], [-43, 60], [-48, 61], [-52, 64], [-54, 67], [-55, 70], [-58, 75], [-68, 76]]],
  namerica: ['北アメリカ', '#8fbf7f', [[-168, 66], [-162, 70], [-141, 70], [-128, 70], [-115, 68], [-95, 72], [-82, 69], [-80, 63], [-94, 59], [-82, 53], [-78, 58], [-77, 62], [-64, 60], [-56, 52], [-66, 45], [-70, 42], [-76, 38], [-81, 31], [-80, 25], [-83, 29], [-90, 30], [-97, 27], [-97, 21], [-90, 21], [-87, 15], [-83, 10], [-77, 8], [-80, 9], [-86, 12], [-92, 15], [-105, 20], [-110, 24], [-115, 30], [-117, 33], [-123, 38], [-124, 43], [-124, 48], [-130, 55], [-137, 58], [-146, 61], [-152, 59], [-158, 57], [-165, 55], [-162, 60], [-166, 62]]],
  samerica: ['南アメリカ', '#a3c47a', [[-77, 8], [-72, 12], [-62, 11], [-52, 5], [-50, 0], [-44, -2], [-35, -5], [-39, -13], [-41, -22], [-48, -26], [-53, -34], [-58, -38], [-65, -41], [-67, -46], [-69, -51], [-68, -55], [-74, -52], [-75, -46], [-73, -37], [-71, -30], [-70, -18], [-76, -14], [-81, -6], [-80, 0]]],
  eurasia: ['ユーラシア', '#c9b18a', [[-10, 36], [-9, 43], [-2, 44], [-5, 48], [2, 51], [8, 54], [10, 57], [5, 60], [5, 62], [14, 67], [20, 70], [28, 71], [40, 67], [44, 68], [60, 69], [70, 73], [80, 73], [100, 77], [112, 74], [130, 71], [140, 72], [160, 70], [170, 70], [180, 69], [178, 65], [165, 60], [162, 57], [156, 51], [160, 61], [150, 59], [142, 59], [136, 54], [141, 48], [135, 43], [130, 42], [127, 40], [129, 35], [126, 35], [125, 38], [122, 40], [118, 38], [122, 30], [117, 24], [110, 21], [106, 20], [109, 12], [104, 9], [100, 13], [100, 8], [104, 1], [99, 7], [98, 16], [94, 17], [91, 22], [86, 20], [80, 15], [77, 8], [73, 17], [70, 22], [66, 25], [57, 26], [56, 24], [59, 22], [52, 16], [43, 13], [39, 21], [35, 28], [33, 31], [35, 36], [27, 37], [26, 40], [23, 40], [22, 37], [19, 40], [13, 45], [12, 44], [16, 40], [16, 38], [10, 44], [3, 43], [-1, 37], [-6, 36]]],
  australia: ['オーストラリア', '#e08e6d', [[114, -22], [114, -34], [118, -35], [124, -34], [131, -31], [138, -35], [140, -38], [147, -38], [150, -37], [153, -31], [153, -25], [146, -19], [142, -11], [141, -17], [136, -12], [131, -11], [126, -14], [122, -18]]],
  japan: ['日本', '#d0402b', [[130, 31], [131, 34], [133, 34], [135, 34], [137, 34.6], [139, 35], [140.9, 36], [141, 38], [142, 40], [141.5, 41.5], [140, 41.5], [141, 43], [141.5, 45.4], [145.5, 43.3], [143, 42], [140, 42.3], [140, 40], [139.8, 38], [137, 37], [133, 35.5], [130.9, 34], [129.7, 33]]],
};
const TOKYO = [139.69, 35.68];
const state = { proj: 'merc', tis: true, sel: 'greenland', shapes: {}, route: [] };
const lesson = { answer: 'show' };
const cv = $('cv');
const resetShapes = () => { for (const k in LAND) state.shapes[k] = LAND[k][2].map((p) => p.slice()); };
resetShapes();
// 3 次元のベクトル
const toV = ([lo, la]) => [Math.cos(la * D2R) * Math.cos(lo * D2R), Math.cos(la * D2R) * Math.sin(lo * D2R), Math.sin(la * D2R)];
const toLL = ([x, y, z]) => [Math.atan2(y, x) / D2R, Math.asin(Math.max(-1, Math.min(1, z))) / D2R];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
function rotate(v, k, th) { const c = Math.cos(th), s = Math.sin(th), kv = cross(k, v), kd = dot(k, v); return [0, 1, 2].map((i) => v[i] * c + kv[i] * s + k[i] * kd * (1 - c)); }
function rotFromTo(a, b) { const ax = cross(a, b), l = Math.hypot(...ax); return l < 1e-12 ? null : [ax.map((x) => x / l), Math.atan2(l, dot(a, b))]; }
const centroid = (pts) => toLL(norm(pts.map(toV).reduce((s, v) => [s[0] + v[0], s[1] + v[1], s[2] + v[2]], [0, 0, 0])));
function moveTo(key, target) { const c = toV(centroid(state.shapes[key])), r = rotFromTo(c, toV(target)); if (r) state.shapes[key] = state.shapes[key].map((p) => toLL(rotate(toV(p), r[0], r[1]))); }
// 投影
const AZ = toV(TOKYO);
function mollTheta(phi) { let t = phi; for (let i = 0; i < 30; i++) { const f = 2 * t + Math.sin(2 * t) - Math.PI * Math.sin(phi), d = 2 + 2 * Math.cos(2 * t); if (Math.abs(d) < 1e-9) break; t -= f / d; } return t; }
function project(lo, la) {
  const l = lo * D2R, p = Math.max(-89.999, Math.min(89.999, la)) * D2R;
  switch (state.proj) {
    case 'merc': { const pp = Math.max(-85, Math.min(85, la)) * D2R; return [l, Math.log(Math.tan(Math.PI / 4 + pp / 2))]; }
    case 'eqc': return [l, p];
    case 'lam': return [l, Math.sin(p)];
    case 'moll': { const t = mollTheta(p); return [((2 * Math.SQRT2) / Math.PI) * l * Math.cos(t), Math.SQRT2 * Math.sin(t)]; }
    default: { // 正距方位（東京中心）
      const v = toV([lo, la]), c = Math.acos(Math.max(-1, Math.min(1, dot(AZ, v)))), north = [0, 0, 1], east = norm(cross(north, AZ)), nloc = cross(AZ, east);
      const e = dot(v, east), n = dot(v, nloc), h = Math.hypot(e, n) || 1; return [(c * e) / h, (c * n) / h];
    }
  }
}
function unproject(x, y) {
  switch (state.proj) {
    case 'merc': return [x / D2R, (2 * Math.atan(Math.exp(y)) - Math.PI / 2) / D2R];
    case 'eqc': return [x / D2R, y / D2R];
    case 'lam': return Math.abs(y) > 1 ? null : [x / D2R, Math.asin(y) / D2R];
    case 'moll': { if (Math.abs(y) > Math.SQRT2) return null; const t = Math.asin(y / Math.SQRT2), lam = (Math.PI * x) / (2 * Math.SQRT2 * Math.cos(t)); if (Math.abs(lam) > Math.PI) return null; return [lam / D2R, Math.asin((2 * t + Math.sin(2 * t)) / Math.PI) / D2R]; }
    default: { const c = Math.hypot(x, y); if (c > Math.PI) return null; if (c < 1e-9) return TOKYO.slice(); const east = norm(cross([0, 0, 1], AZ)), nloc = cross(AZ, east), dir = [0, 1, 2].map((i) => (east[i] * x + nloc[i] * y) / c); return toLL([0, 1, 2].map((i) => AZ[i] * Math.cos(c) + dir[i] * Math.sin(c))); }
  }
}
const BOUND = { merc: [Math.PI, 3.13], eqc: [Math.PI, Math.PI / 2], lam: [Math.PI, 1], moll: [2 * Math.SQRT2, Math.SQRT2], azi: [Math.PI, Math.PI] };
let view = null;
function frame(W, H) { const [bx, by] = BOUND[state.proj], s = Math.min((W - 12) / (2 * bx), (H - 12) / (2 * by)); return { s, cx: W / 2, cy: H / 2, X: (x) => W / 2 + x * s, Y: (y) => H / 2 - y * s }; }
function outline(ctx, f) {
  const [bx, by] = BOUND[state.proj]; ctx.beginPath();
  if (state.proj === 'moll') ctx.ellipse(f.cx, f.cy, bx * f.s, by * f.s, 0, 0, 7);
  else if (state.proj === 'azi') ctx.arc(f.cx, f.cy, Math.PI * f.s, 0, 7);
  else ctx.rect(f.X(-bx), f.Y(by), 2 * bx * f.s, 2 * by * f.s);
}
// 辺を細かくして、経度を前の点に続くようにする
function dense(pts, closed = true) {
  const out = [], n = pts.length;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = pts[i], b = pts[(i + 1) % n], va = toV(a), vb = toV(b), ang = Math.acos(Math.max(-1, Math.min(1, dot(va, vb)))), k = Math.max(1, Math.ceil(ang / D2R / 2));
    for (let j = 0; j < k; j++) { const t = j / k, s = Math.sin(ang) || 1, w1 = ang ? Math.sin((1 - t) * ang) / s : 1 - t, w2 = ang ? Math.sin(t * ang) / s : t; out.push(toLL(norm([0, 1, 2].map((q) => va[q] * w1 + vb[q] * w2)))); }
  }
  if (!closed) out.push(pts[n - 1].slice());
  for (let i = 1; i < out.length; i++) { while (out[i][0] - out[i - 1][0] > 180) out[i][0] -= 360; while (out[i][0] - out[i - 1][0] < -180) out[i][0] += 360; }
  return out;
}
function trueArea(pts) { let s = 0; const n = pts.length; for (let i = 0; i < n; i++) { const [l1, p1] = pts[i], [l2, p2] = pts[(i + 1) % n]; let dl = (l2 - l1) * D2R; while (dl > Math.PI) dl -= 2 * Math.PI; while (dl < -Math.PI) dl += 2 * Math.PI; s += dl * (2 + Math.sin(p1 * D2R) + Math.sin(p2 * D2R)); } return (Math.abs(s) / 2) * R_E * R_E; }
function mapArea(pts) { const P = dense(pts).map(([lo, la]) => project(lo, la)); let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; }
const shifts = () => (state.proj === 'azi' ? [0] : [0, -360, 360]);
function tissot(lo, la, km) { const c = toV([lo, la]), east = norm(cross([0, 0, 1], c)), nl = cross(c, east), d = km / R_E, pts = []; for (let i = 0; i < 40; i++) { const a = (i / 40) * 2 * Math.PI, dir = [0, 1, 2].map((q) => east[q] * Math.sin(a) + nl[q] * Math.cos(a)); pts.push(toLL([0, 1, 2].map((q) => c[q] * Math.cos(d) + dir[q] * Math.sin(d)))); } return pts; }
function routePts() { if (state.route.length < 2) return null; const [a, b] = state.route, va = toV(a), vb = toV(b), ang = Math.acos(Math.max(-1, Math.min(1, dot(va, vb)))), gc = []; for (let i = 0; i <= 120; i++) { const t = i / 120, s = Math.sin(ang) || 1; gc.push(toLL(norm([0, 1, 2].map((q) => va[q] * Math.sin((1 - t) * ang) / s + vb[q] * Math.sin(t * ang) / s)))); } return { gc, ang }; }
function rhumb() {
  if (state.route.length < 2) return null; const [[l1, p1], [l2, p2]] = state.route.map(([lo, la]) => [lo * D2R, la * D2R]);
  let dl = l2 - l1; if (dl > Math.PI) dl -= 2 * Math.PI; if (dl < -Math.PI) dl += 2 * Math.PI;
  const psi = (p) => Math.log(Math.tan(Math.PI / 4 + p / 2)), dpsi = psi(p2) - psi(p1), q = Math.abs(dpsi) > 1e-12 ? (p2 - p1) / dpsi : Math.cos(p1), dist = Math.hypot(p2 - p1, q * dl) * R_E, pts = [];
  for (let i = 0; i <= 120; i++) { const t = i / 120, ps = psi(p1) + dpsi * t; pts.push([(l1 + dl * t) / D2R, (2 * Math.atan(Math.exp(ps)) - Math.PI / 2) / D2R]); }
  return { dist, pts };
}

function draw() {
  const { ctx, W, H } = canvas(cv); if (W < 40 || H < 40) return; const f = frame(W, H); view = { f, paths: {} };
  ctx.save(); outline(ctx, f); ctx.fillStyle = '#e8f1fa'; ctx.fill(); ctx.clip();
  const line = (pts, style, w = 1, dash = []) => { for (const sh of shifts()) { ctx.beginPath(); let pen = false, last = null; for (const [lo, la] of pts) { const [x, y] = project(lo + sh, la), X = f.X(x), Y = f.Y(y); if (pen && last && Math.hypot(X - last[0], Y - last[1]) > W * 0.4) pen = false; if (pen) ctx.lineTo(X, Y); else ctx.moveTo(X, Y); pen = true; last = [X, Y]; } ctx.strokeStyle = style; ctx.lineWidth = w; ctx.setLineDash(dash); ctx.stroke(); } ctx.setLineDash([]); ctx.lineWidth = 1; };
  // 経線・緯線
  for (let la = -60; la <= 60; la += 30) line(Array.from({ length: 73 }, (_, i) => [-180 + i * 5, la]), la === 0 ? '#9fb3c8' : '#cbd7e3');
  for (let lo = -180; lo < 180; lo += 30) line(Array.from({ length: 35 }, (_, i) => [lo, -85 + i * 5]), '#cbd7e3');
  // 陸地
  for (const k of Object.keys(LAND)) {
    const P = dense(state.shapes[k]), path = new Path2D();
    for (const sh of shifts()) { P.forEach(([lo, la], i) => { const [x, y] = project(lo + sh, la); if (i) path.lineTo(f.X(x), f.Y(y)); else path.moveTo(f.X(x), f.Y(y)); }); path.closePath(); }
    ctx.fillStyle = LAND[k][1]; ctx.globalAlpha = k === state.sel ? 0.95 : 0.75; ctx.fill(path, 'evenodd'); ctx.globalAlpha = 1;
    ctx.strokeStyle = k === state.sel ? '#1f2933' : 'rgba(31,41,51,0.35)'; ctx.lineWidth = k === state.sel ? 2 : 1; ctx.stroke(path); ctx.lineWidth = 1;
    view.paths[k] = path;
  }
  if (state.tis) for (let la = -60; la <= 60; la += 30) for (let lo = -150; lo <= 150; lo += 60) { const pts = tissot(lo, la, 700); for (const sh of shifts()) { ctx.beginPath(); pts.forEach(([a, b], i) => { const [x, y] = project(a + sh, b); if (i) ctx.lineTo(f.X(x), f.Y(y)); else ctx.moveTo(f.X(x), f.Y(y)); }); ctx.closePath(); ctx.fillStyle = 'rgba(142,68,173,0.25)'; ctx.fill(); ctx.strokeStyle = 'rgba(142,68,173,0.7)'; ctx.stroke(); } }
  const g = routePts(), rh = rhumb();
  if (g) { line(g.gc, COLORS.red, 2.5); line(rh.pts, '#1f2933', 1.5, [6, 4]); }
  state.route.forEach(([lo, la]) => { const [x, y] = project(lo, la); ctx.fillStyle = COLORS.red; ctx.beginPath(); ctx.arc(f.X(x), f.Y(y), 5, 0, 7); ctx.fill(); });
  if (state.proj === 'azi') { ctx.fillStyle = '#1f2933'; ctx.beginPath(); ctx.arc(f.cx, f.cy, 3, 0, 7); ctx.fill(); }
  ctx.restore(); outline(ctx, f); ctx.strokeStyle = '#5b6672'; ctx.stroke();
  // ラベル
  ctx.font = '700 11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const k of Object.keys(LAND)) { const [lo, la] = centroid(state.shapes[k]), [x, y] = project(lo, la); ctx.fillStyle = '#1f2933'; ctx.fillText(LAND[k][0], f.X(x), f.Y(y)); }
}
const redraw = redrawer(draw);

function render() {
  const hide = lesson.answer !== 'show', k = state.sel, ta = trueArea(state.shapes[k]), tAf = trueArea(state.shapes.africa), ma = mapArea(state.shapes[k]), mAf = mapArea(state.shapes.africa), [lo, la] = centroid(state.shapes[k]);
  $('tisBtn').setAttribute('aria-pressed', String(state.tis));
  $('stats').innerHTML = [['陸地', LAND[k][0]], ['本当の面積', hide ? '？' : `${Math.round(ta / 1e4).toLocaleString('ja-JP')} 万 km²`], ['地図の上で アフリカの', `${(ma / mAf).toFixed(2)} 倍`], ['本当は アフリカの', hide ? '？' : `${(ta / tAf).toFixed(2)} 倍`]].map(([a, b]) => `<div class="stat"><span class="k">${a}</span><span class="v">${b}</span></div>`).join('');
  const c = Math.cos(la * D2R);
  $('calc').innerHTML = `中心はおよそ ${la >= 0 ? '北緯' : '南緯'} ${Math.abs(la).toFixed(1)}°・${lo >= 0 ? '東経' : '西経'} ${Math.abs(lo).toFixed(1)}°<br>メルカトル図法では、この緯度で 長さが 1 ÷ cos ${Math.abs(la).toFixed(1)}° ＝ ${(1 / c).toFixed(2)} 倍、面積が ${(1 / (c * c)).toFixed(2)} 倍に見える${hide ? '' : `<br>本当の面積は、球面の上の多角形として計算（陸地の形がおおまかなので、本当の値と少しちがう）`}`;
  const g = routePts(), rh = rhumb();
  $('route').innerHTML = g ? `大円（赤い線、一番近い道）：${Math.round(g.ang * R_E).toLocaleString('ja-JP')} km<br>メルカトル図法で直線になる道（点線、方位が一定）：${Math.round(rh.dist).toLocaleString('ja-JP')} km（${((rh.dist / (g.ang * R_E) - 1) * 100).toFixed(1)}% 長い）<br>大円の距離 ＝ 6371 km × 2 点の間の中心角 ${(g.ang / D2R).toFixed(1)}° × π ÷ 180` : state.route.length ? 'もう 1 点、海を押そう。' : '海を 2 回押すと、2 点の間の道をくらべられる。';
  redraw();
}

// 操作
let drag = null;
function local(e) { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
function llAt(px, py) { if (!view) return null; const { f } = view; return unproject((px - f.cx) / f.s, (f.cy - py) / f.s); }
cv.addEventListener('pointerdown', (e) => {
  const [px, py] = local(e), ctx = cv.getContext('2d'), dpr = window.devicePixelRatio || 1;
  ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const hit = view && Object.keys(view.paths).reverse().find((k) => ctx.isPointInPath(view.paths[k], px, py, 'evenodd')); ctx.restore();
  const ll = llAt(px, py); if (!ll) return;
  if (hit) { state.sel = hit; drag = { key: hit, from: toV(ll), orig: state.shapes[hit].map((p) => p.slice()) }; cv.setPointerCapture(e.pointerId); render(); return; }
  if (state.route.length >= 2) state.route = []; state.route.push(ll); render();
});
cv.addEventListener('pointermove', (e) => { if (!drag) return; const ll = llAt(...local(e)); if (!ll) return; const r = rotFromTo(drag.from, toV(ll)); if (r) { state.shapes[drag.key] = drag.orig.map((p) => toLL(rotate(toV(p), r[0], r[1]))); render(); } });
window.addEventListener('pointerup', () => { drag = null; });
const setProj = seg('projSeg', (v) => { state.proj = v; render(); });
$('tisBtn').addEventListener('click', () => { state.tis = !state.tis; render(); });
$('resetBtn').addEventListener('click', () => { resetShapes(); render(); });
$('routeBtn').addEventListener('click', () => { state.route = []; render(); });
new ResizeObserver(redraw).observe(cv);
render();
const ROUTES = { 'tokyo-ny': [TOKYO, [-74.0, 40.7]], 'tokyo-london': [TOKYO, [-0.13, 51.5]], 'tokyo-sydney': [TOKYO, [151.2, -33.9]] };
window.Steps.init('map-projection', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    if (BOUND[v.proj]) { state.proj = v.proj; setProj(v.proj); }
    if (v.tis === 'on' || v.tis === 'off') state.tis = v.tis === 'on';
    if (LAND[v.sel]) state.sel = v.sel;
    if (v.move === 'reset') resetShapes();
    if (v.move === 'greenland-eq') { resetShapes(); moveTo('greenland', [-28, 2]); state.sel = 'greenland'; }
    if (v.route === 'none') state.route = []; else if (ROUTES[v.route]) state.route = ROUTES[v.route].map((p) => p.slice());
  }
  render();
});
