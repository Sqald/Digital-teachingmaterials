'use strict';

/*
 * 立体の展開図・投影図・回転体（中1 B(2) 空間図形）
 * 展開図：立体の面を辺のところで開いていく（面のつながりは木の形で、根は底面）。
 *   円柱・円すいは側面を細い長方形・三角形の集まりで近似し、開くと長方形・おうぎ形になる。
 * 回転体：平面図形を軸のまわりに回すと、通ったあとが立体になる。
 * 投影図：正面から見た図（立面図）と真上から見た図（平面図）。
 */

const { COLORS, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);

// ---------- 3次元のベクトル ----------
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a) || 1; return mul(a, 1 / l); };
// 点 p を、点 a を通る向き d（単位ベクトル）の軸のまわりに th 回す
function rotAround(p, a, d, th) {
  const v = sub(p, a);
  const c = Math.cos(th), s = Math.sin(th);
  return add(a, add(add(mul(v, c), mul(cross(d, v), s)), mul(d, dot(d, v) * (1 - c))));
}

// ---------- 立体 ----------

const ngon = (n, r) => Array.from({ length: n }, (_, i) => [r * Math.cos(-Math.PI / 2 + (2 * Math.PI * i) / n), r * Math.sin(-Math.PI / 2 + (2 * Math.PI * i) / n)]);

// 側面を左右にたどる親（なめらかな面：円柱・円すい）
function chainParents(n, sideIndex) {
  const parent = [];
  for (let i = 0; i < n; i++) {
    if (i === 0) parent.push(0);
    else if (i <= n / 2) parent.push(sideIndex(i - 1));
    else parent.push(sideIndex((i + 1) % n));
  }
  return parent;
}

function prism(base, h, smooth) {
  const n = base.length;
  const V = [...base.map(([x, y]) => [x, y, 0]), ...base.map(([x, y]) => [x, y, h])];
  const F = [{ v: [...Array(n).keys()].reverse(), parent: -1, kind: 'base' }];
  const par = smooth ? chainParents(n, (i) => 1 + i) : Array(n).fill(0);
  for (let i = 0; i < n; i++) F.push({ v: [i, (i + 1) % n, n + (i + 1) % n, n + i], parent: par[i], kind: 'side', smooth });
  F.push({ v: [...Array(n).keys()].map((i) => n + i), parent: 1, kind: 'base' });
  return { V, F };
}
function pyramid(base, h, smooth) {
  const n = base.length;
  const V = [...base.map(([x, y]) => [x, y, 0]), [0, 0, h]];
  const F = [{ v: [...Array(n).keys()].reverse(), parent: -1, kind: 'base' }];
  const par = smooth ? chainParents(n, (i) => 1 + i) : Array(n).fill(0);
  for (let i = 0; i < n; i++) F.push({ v: [i, (i + 1) % n, n], parent: par[i], kind: 'side', smooth });
  return { V, F };
}

const SOLIDS = {
  cube: { name: '立方体', make: () => prism([[-1, -1], [1, -1], [1, 1], [-1, 1]], 2), count: [6, 12, 8] },
  cuboid: { name: '直方体', make: () => prism([[-1.5, -0.9], [1.5, -0.9], [1.5, 0.9], [-1.5, 0.9]], 1.4), count: [6, 12, 8] },
  triprism: { name: '三角柱', make: () => prism([[-1.1, -0.64], [1.1, -0.64], [0, 1.27]], 2.2), count: [5, 9, 6] },
  pyramid: { name: '正四角すい', make: () => pyramid([[-1.1, -1.1], [1.1, -1.1], [1.1, 1.1], [-1.1, 1.1]], 2), count: [5, 8, 5] },
  cylinder: { name: '円柱', make: () => prism(ngon(24, 1), 2.4, true), note: '平面（底面）2つと曲面1つ。展開図の側面は長方形で、横の長さは底面の円周と同じ' },
  cone: { name: '円すい', make: () => pyramid(ngon(24, 1.2), 2.4, true), note: '平面（底面）1つと曲面1つ。展開図の側面はおうぎ形で、弧の長さは底面の円周と同じ' },
};

// 回転体のもとの図形（r：軸からの距離、z：高さ）
const semi = Array.from({ length: 17 }, (_, i) => { const t = (Math.PI * i) / 16; return [1.4 * Math.sin(t), 1.4 - 1.4 * Math.cos(t)]; });
const FIGURES = {
  rect: { name: '長方形', profile: [[0, 0], [1.2, 0], [1.2, 2.4], [0, 2.4]], solid: '円柱' },
  tri: { name: '直角三角形', profile: [[0, 0], [1.4, 0], [0, 2.4]], solid: '円すい' },
  semi: { name: '半円', profile: semi, solid: '球' },
  trap: { name: '台形', profile: [[0, 0], [1.5, 0], [0.8, 2.2], [0, 2.2]], solid: '円すい台（円すいの上を切りとった形）' },
  ring: { name: '軸からはなれた長方形', profile: [[0.6, 0], [1.4, 0], [1.4, 2], [0.6, 2]], solid: '中があいた円柱（つつ）' },
};

const state = { mode: 'net', solid: 'cube', figure: 'rect', t: 1, yaw: -0.6, pitch: 0.45, playing: false, dir: -1 };
const lesson = { solidView: 'show', counts: 'show', proj: 'show' };

// ---------- 展開のしくみ ----------

let model = null;
function prepare() {
  const { V, F } = SOLIDS[state.solid].make();
  const cen = mul(V.reduce((s, p) => add(s, p), [0, 0, 0]), 1 / V.length);
  const faces = F.map((f) => {
    const pts = f.v.map((i) => V[i]);
    let n = unit(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])));
    const fc = mul(pts.reduce((s, p) => add(s, p), [0, 0, 0]), 1 / pts.length);
    if (dot(n, sub(fc, cen)) < 0) n = mul(n, -1);
    return { ...f, pts, n };
  });
  for (const f of faces) {
    if (f.parent < 0) continue;
    const p = faces[f.parent];
    const shared = f.v.filter((i) => p.v.includes(i));
    const a = V[shared[0]], d = unit(sub(V[shared[1]], a));
    const phi = Math.acos(Math.max(-1, Math.min(1, dot(f.n, p.n))));
    const plus = dot(rotAround(f.n, [0, 0, 0], d, phi), p.n);
    const minus = dot(rotAround(f.n, [0, 0, 0], d, -phi), p.n);
    f.hinge = { a, d, phi: plus >= minus ? phi : -phi, key: [...shared].sort((x, y) => x - y).join('-') };
  }
  // 辺ごとにとなりの面
  const edgeFaces = {};
  faces.forEach((f, fi) => f.v.forEach((v, i) => {
    const w = f.v[(i + 1) % f.v.length];
    const key = [v, w].sort((x, y) => x - y).join('-');
    (edgeFaces[key] = edgeFaces[key] || []).push(fi);
  }));
  const hingeKeys = new Set(faces.filter((f) => f.hinge).map((f) => f.hinge.key));
  model = { faces, edgeFaces, hingeKeys };
  const c0 = bboxCenter(meshAt(0)), c1 = bboxCenter(meshAt(1));
  const radius = (u, c) => Math.max(...meshAt(u).flatMap((f) => f.pts.map((p) => Math.hypot(...sub(p, c)))));
  model.c0 = c0; model.c1 = c1; model.R0 = radius(0, c0); model.R1 = radius(1, c1);
}

function meshAt(u) {
  const { faces, edgeFaces, hingeKeys } = model;
  return faces.map((f) => {
    let pts = f.pts, n = f.n;
    for (let g = f; g.parent >= 0; g = faces[g.parent]) {
      const th = g.hinge.phi * (1 - u);
      pts = pts.map((p) => rotAround(p, g.hinge.a, g.hinge.d, th));
      n = rotAround(n, [0, 0, 0], g.hinge.d, th);
    }
    const draw = f.v.map((v, i) => {
      const key = [v, f.v[(i + 1) % f.v.length]].sort((x, y) => x - y).join('-');
      const adj = edgeFaces[key] || [];
      const bothSmooth = adj.length === 2 && adj.every((k) => faces[k].smooth);
      return !(bothSmooth && (hingeKeys.has(key) || u > 0.999));
    });
    return { pts, n, kind: f.kind, smooth: f.smooth, draw };
  });
}

function bboxCenter(mesh) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const f of mesh) for (const p of f.pts) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); }
  return mul(add(lo, hi), 0.5);
}

// ---------- 回転体 ----------

function revMesh(theta, withFigure = true) {
  const fig = FIGURES[state.figure];
  const prof = fig.profile;
  const P = (r, z, a) => [r * Math.cos(a), r * Math.sin(a), z];
  const mesh = [];
  const steps = Math.max(1, Math.ceil(theta / (Math.PI / 18)));
  const n = prof.length;
  for (let i = 0; i < n; i++) {
    const [r1, z1] = prof[i], [r2, z2] = prof[(i + 1) % n];
    if (r1 < 1e-9 && r2 < 1e-9) continue; // 軸の上の辺
    if (state.figure === 'semi' && i === n - 1) continue;
    for (let k = 0; k < steps; k++) {
      const a0 = (theta * k) / steps, a1 = (theta * (k + 1)) / steps;
      const pts = [P(r1, z1, a0), P(r2, z2, a0), P(r2, z2, a1), P(r1, z1, a1)];
      const n0 = unit(cross(sub(pts[1], pts[0]), sub(pts[3], pts[0])));
      mesh.push({ pts, n: Number.isFinite(n0[0]) ? n0 : [1, 0, 0], kind: 'rev', smooth: true, draw: [false, false, false, false] });
    }
  }
  // もとの図形（0° と、いまの角度）
  const flat = (a, kind) => ({ pts: prof.map(([r, z]) => P(r, z, a)), n: [-Math.sin(a), Math.cos(a), 0], kind, draw: prof.map(() => true) });
  if (!withFigure) return mesh;
  if (theta < 2 * Math.PI - 1e-6) mesh.push(flat(0, 'fig0'));
  mesh.push(flat(theta, 'fig'));
  return mesh;
}

// ---------- 描画 ----------

const FILL = {
  base: [93, 160, 222], side: [235, 150, 100], rev: [140, 110, 210], fig: [226, 112, 58], fig0: [200, 200, 200],
};

function render(canvas, mesh, yaw, pitch, center, R, opts = {}) {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, rect.width, rect.height);
  const scale = (Math.min(rect.width, rect.height) * (opts.fill || 0.44)) / R;
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const view = (p) => {
    const q = sub(p, center);
    const x1 = q[0] * cy - q[1] * sy, y1 = q[0] * sy + q[1] * cy, z1 = q[2];
    return [x1, y1 * cp - z1 * sp, y1 * sp + z1 * cp];
  };
  const scr = (v) => [rect.width / 2 + v[0] * scale, rect.height / 2 - v[2] * scale];
  const items = mesh.map((f) => {
    const vs = f.pts.map(view);
    const depth = vs.reduce((s, v) => s + v[1], 0) / vs.length;
    return { f, vs, depth };
  }).sort((a, b) => b.depth - a.depth);
  const L = unit([-0.35, -0.8, 0.5]);
  const nview = (q) => { const x1 = q[0] * cy - q[1] * sy, y1 = q[0] * sy + q[1] * cy; return [x1, y1 * cp - q[2] * sp, y1 * sp + q[2] * cp]; };
  // 輪郭線：となりの面と向き（こちら向き・向こう向き）がちがう辺、となりがない曲面の辺はかく
  const keyOf = (p) => p.map((v) => v.toFixed(3)).join(',');
  const edgeKey = (a, b) => { const ka = keyOf(a), kb = keyOf(b); return ka < kb ? ka + '|' + kb : kb + '|' + ka; };
  const facing = (f) => { const d = nview(f.n)[1]; return d < -1e-6 ? -1 : d > 1e-6 ? 1 : 0; };
  const adj = {};
  mesh.forEach((f) => f.pts.forEach((p, i) => { const k = edgeKey(p, f.pts[(i + 1) % f.pts.length]); (adj[k] = adj[k] || []).push(f); }));
  const showEdge = (f, i) => {
    if (f.draw[i]) return true;
    const list = adj[edgeKey(f.pts[i], f.pts[(i + 1) % f.pts.length])] || [];
    if (list.length < 2) return !!f.smooth;
    return list.some((g) => g !== f && facing(g) !== facing(f));
  };
  for (const { f, vs } of items) {
    const nv = nview(f.n);
    const k = 0.68 + 0.32 * Math.abs(dot(nv, L));
    const s = vs.map(scr);
    ctx.beginPath();
    s.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    if (opts.line) ctx.fillStyle = '#fff';
    else {
      const c = FILL[f.kind] || FILL.side;
      ctx.fillStyle = `rgb(${Math.round(c[0] * k)},${Math.round(c[1] * k)},${Math.round(c[2] * k)})`;
    }
    ctx.fill();
    // なめらかな面どうしのすきまが見えないように、同じ色で細くなぞる
    if (f.smooth && !opts.line) { ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 1; ctx.stroke(); }
    ctx.strokeStyle = COLORS.ink;
    ctx.lineWidth = opts.line ? 1.8 : 2;
    ctx.lineJoin = 'round';
    for (let i = 0; i < s.length; i++) {
      if (!showEdge(f, i)) continue;
      const a = s[i], b = s[(i + 1) % s.length];
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }
  }
  if (opts.axis) {
    const top = opts.axis;
    const a = scr(view([0, 0, -0.5])), b = scr(view([0, 0, top + 0.5]));
    ctx.save();
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = COLORS.red;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    ctx.restore();
    ctx.fillStyle = COLORS.red;
    ctx.font = `bold 14px ${FONT}`;
    ctx.fillText('軸', b[0] + 6, b[1] + 4);
  }
}

function currentMesh(u) {
  if (state.mode === 'net') return meshAt(u);
  return revMesh(u * 2 * Math.PI);
}

function draw() {
  const u = state.t;
  let center, R, axis = 0;
  if (state.mode === 'net') {
    center = add(mul(model.c0, 1 - u), mul(model.c1, u));
    R = model.R0 * (1 - u) + model.R1 * u;
  } else {
    const prof = FIGURES[state.figure].profile;
    const top = Math.max(...prof.map((p) => p[1]));
    center = [0, 0, top / 2];
    R = Math.hypot(1.5, top / 2) + 0.3;
    axis = top;
  }
  render($('main'), currentMesh(u), state.yaw, state.pitch, center, R, { axis });
  // 投影図（できあがった立体で）
  if (lesson.proj === 'show') {
    const full = state.mode === 'net' ? meshAt(1) : revMesh(2 * Math.PI, false);
    const c = state.mode === 'net' ? model.c1 : center;
    const r = state.mode === 'net' ? model.R1 : R;
    render($('front'), full, 0, 0, c, r, { line: true, fill: 0.4 });
    render($('top'), full, 0, Math.PI / 2, c, r, { line: true, fill: 0.4 });
  }
}
let queued = false;
function redraw() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; draw(); });
}

function update() {
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.mode === state.mode));
  const net = state.mode === 'net';
  $('shapeLabel').textContent = net ? '立体' : '回転させる平面図形';
  const sel = $('shapeSel');
  const list = net ? SOLIDS : FIGURES;
  if (sel.dataset.mode !== state.mode) {
    sel.innerHTML = '';
    for (const [id, s] of Object.entries(list)) {
      const o = document.createElement('option');
      o.value = id;
      o.textContent = s.name;
      sel.append(o);
    }
    sel.dataset.mode = state.mode;
  }
  sel.value = net ? state.solid : state.figure;
  $('tName').textContent = net ? '組み立て' : '回す角度';
  $('tRange').value = state.t;
  $('tVal').textContent = net ? `${Math.round(state.t * 100)}%` : `${Math.round(state.t * 360)}°`;
  $('playBtn').textContent = state.playing ? '❚❚ 止める' : net ? (state.t > 0.5 ? '▶ 展開図に開く' : '▶ 組み立てる') : (state.t > 0.99 ? '▶ もう一度回す' : '▶ 回す');
  $('mainStage').classList.toggle('covered', lesson.solidView === 'hide');
  $('projBox').hidden = lesson.proj !== 'show';
  const hidden = lesson.counts !== 'show';
  if (net) {
    const s = SOLIDS[state.solid];
    if (s.count) {
      $('readout').innerHTML = `${s.name}　面 <b></b>　辺 <b></b>　頂点 <b></b>`;
      [...$('readout').querySelectorAll('b')].forEach((b, i) => window.Plot.hideable(b, `${s.count[i]}`, hidden));
    } else {
      $('readout').innerHTML = `${s.name}：<span></span>`;
      window.Plot.hideable($('readout').querySelector('span'), s.note, hidden);
    }
  } else {
    const f = FIGURES[state.figure];
    $('readout').innerHTML = `${f.name}を軸のまわりに1回転させると　<b></b>`;
    window.Plot.hideable($('readout').querySelector('b'), f.solid, hidden);
  }
  redraw();
}

// ---------- 操作 ----------

document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => {
  state.mode = b.dataset.mode;
  state.t = state.mode === 'net' ? 1 : 0;
  state.playing = false;
  update();
}));
$('shapeSel').addEventListener('change', (e) => {
  if (state.mode === 'net') { state.solid = e.target.value; prepare(); } else { state.figure = e.target.value; state.t = 0; }
  update();
});
$('tRange').addEventListener('input', (e) => { state.t = Number(e.target.value); state.playing = false; update(); });
const VIEWS = { iso: [-0.6, 0.45], front: [0, 0], top: [0, Math.PI / 2] };
document.querySelectorAll('#viewSeg button').forEach((b) => b.addEventListener('click', () => { [state.yaw, state.pitch] = VIEWS[b.dataset.view]; update(); }));

let last = 0;
function loop(now) {
  if (!state.playing) return;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  const speed = state.mode === 'net' ? 0.4 : 0.22;
  state.t = Math.max(0, Math.min(1, state.t + state.dir * dt * speed));
  if (state.t <= 0 || state.t >= 1) state.playing = false;
  update();
  if (state.playing) requestAnimationFrame(loop);
}
$('playBtn').addEventListener('click', () => {
  if (state.playing) { state.playing = false; update(); return; }
  if (state.mode === 'net') state.dir = state.t > 0.5 ? -1 : 1;
  else { if (state.t >= 0.99) state.t = 0; state.dir = 1; }
  state.playing = true;
  last = performance.now();
  requestAnimationFrame(loop);
  update();
});

// ドラッグで回す
(() => {
  const c = $('main');
  let drag = null;
  c.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, yaw: state.yaw, pitch: state.pitch }; c.setPointerCapture(e.pointerId); });
  c.addEventListener('pointermove', (e) => {
    if (!drag) return;
    state.yaw = drag.yaw - (e.clientX - drag.x) * 0.01;
    state.pitch = Math.max(-0.2, Math.min(Math.PI / 2, drag.pitch + (e.clientY - drag.y) * 0.01));
    redraw();
  });
  const end = () => { drag = null; };
  c.addEventListener('pointerup', end);
  c.addEventListener('pointercancel', end);
})();

prepare();
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('solids-nets', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    if (v.solid && SOLIDS[v.solid]) { state.solid = v.solid; prepare(); }
    if (v.figure && FIGURES[v.figure]) state.figure = v.figure;
    // net：はじめは立体（展開図から始めるなら open）／rev：はじめは回す前（回し終えた立体なら done）
    state.t = state.mode === 'net' ? (v.start === 'open' ? 0 : 1) : (v.start === 'done' ? 1 : 0);
    state.playing = false;
    [state.yaw, state.pitch] = VIEWS.iso;
  }
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.mode && !!v.lock && b.dataset.mode !== v.mode; });
  $('shapeSel').disabled = !!v.lock;
  lesson.solidView = v.solidView;
  lesson.counts = v.counts;
  lesson.proj = v.proj;
  update();
});
