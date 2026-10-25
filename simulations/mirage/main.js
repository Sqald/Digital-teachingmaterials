'use strict';

/*
 * 逃げ水と蜃気楼（中1 理1-(1) 光の屈折／物理 光の屈折）
 * 空気の屈折率は n − 1 ≈ 0.0786 ÷ T（T：絶対温度、1 気圧）。地面からの高さ h での気温を T(h) ＝ Ta ＋ ΔT e^(−h/h₀) とする
 * （ΔT：地面・海面と空気の温度の差。道路は h₀ ＝ 0.3 m、海は h₀ ＝ 8 m）。
 * 目から逆向きに光をたどる。傾きが小さいとき、光の道すじ y(x) は y'' ＝ dn/dh ＝ 0.0786 ΔT e^(−h/h₀) ÷ (h₀ T²) を満たす（光は n の大きい＝冷たい方へ曲がる）。
 * 海の場面は地球が丸いことも入れる（地面の高さ −x² ÷ 2R）。見え方は、たどった光が空・地面・物のどれに着くかで色をぬる。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const SC = {
  road: { X: 1000, Y: 3, h0: 0.3, R: Infinity, Ta: 30, eye: [1.5, 0.5, 2.5, 0.1], dist: [600, 100, 990, 10], Ho: 1.4, dt: 20, unitX: 'm', objW: 0.18, ground: [110, 110, 115], label: '車' },
  sea: { X: 20000, Y: 50, h0: 8, R: 6.371e6, Ta: 15, eye: [8, 2, 40, 1], dist: [12000, 3000, 19000, 500], Ho: 25, dt: -10, unitX: 'km', objW: 0.4, ground: [52, 98, 140], label: '島' },
};
const state = { scene: 'road', dt: 15, eye: 1.5, dist: 200, revealed: false };
const lesson = { answer: 'show', lock: false };
const S = () => SC[state.scene];
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 300, ymin: 0, ymax: 3, pad: { l: 40, r: 10, t: 8, b: 22 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

const yg = (x) => (S().R === Infinity ? 0 : -(x * x) / (2 * S().R));
const temp = (h) => S().Ta + 273.15 + state.dt * Math.exp(-Math.max(0, h) / S().h0);
const dndh = (h) => (0.0786 * state.dt * Math.exp(-Math.max(0, h) / S().h0)) / (S().h0 * temp(h) ** 2);
// 目から傾き a で光をたどる。withObj なら物に当たるかも調べる
function trace(a, withObj, keep) {
  const sc = S(), N = 700, dx = sc.X / N;
  let x = 0, y = state.eye, s = a;
  const pts = keep ? [[0, y]] : null;
  for (let k = 0; k < N; k++) {
    const h = y - yg(x);
    s += dndh(h) * dx; const ny = y + s * dx, nx = x + dx;
    if (withObj && x < state.dist && nx >= state.dist) {
      const yy = y + ((state.dist - x) / dx) * (ny - y), hh = yy - yg(state.dist);
      if (hh >= 0 && hh <= sc.Ho) { if (keep) pts.push([state.dist, yy]); return { hit: 'obj', f: hh / sc.Ho, pts }; }
    }
    x = nx; y = ny;
    if (keep) pts.push([x, y]);
    if (y - yg(x) <= 0) return { hit: 'ground', pts };
    if (y > sc.Y * 3) return { hit: 'sky', slope: s, pts };
  }
  return { hit: 'sky', slope: s, pts };
}
function angleRange() {
  const sc = S(), base = (yg(state.dist) - state.eye) / state.dist;
  const span = (2.6 * (sc.Ho + state.eye)) / state.dist;
  return { lo: base - span * 0.45, hi: base + span * 0.55 };
}

function draw() {
  const sc = S(), hidden = lesson.answer !== 'show' && !state.revealed;
  const ymin = Math.min(0, yg(sc.X)) - sc.Y * 0.04;
  plane.setView({ xmin: 0, xmax: sc.X, ymin, ymax: sc.Y });
  plane.begin();
  const { ctx } = plane;
  // 気温の色（地面の近く）
  for (let k = 0; k < 40; k++) {
    const h = (sc.Y * k) / 40, d = temp(h) - (sc.Ta + 273.15), a = Math.min(0.35, Math.abs(d) / 40);
    ctx.fillStyle = d > 0 ? `rgba(226,112,58,${a})` : `rgba(31,122,209,${a})`;
    const pts = []; for (let i = 0; i <= 40; i++) { const x = (sc.X * i) / 40; pts.push([x, yg(x) + h]); }
    for (let i = 0; i <= 40; i++) { const x = (sc.X * (40 - i)) / 40; pts.push([x, yg(x) + h + sc.Y / 40]); }
    plane.poly(pts, { close: true, fill: ctx.fillStyle });
  }
  // 地面
  const gp = []; for (let i = 0; i <= 80; i++) { const x = (sc.X * i) / 80; gp.push([x, yg(x)]); }
  plane.poly([...gp, [sc.X, ymin], [0, ymin]], { close: true, fill: `rgb(${sc.ground.join(',')})` });
  // 物
  const b = yg(state.dist), w = sc.X * 0.012;
  plane.rect(state.dist - w, b + sc.Ho / 2, state.dist + w, b + sc.Ho, { fill: '#e2703a' });
  plane.rect(state.dist - w, b, state.dist + w, b + sc.Ho / 2, { fill: '#2f6b3a' });
  plane.text(sc.label, state.dist, b + sc.Ho, { dy: -10, align: 'center', size: 13, bold: true });
  // 光の道すじ
  // 横から見た図の光は、遠くの地面〜向こうの空の向きに広げる
  const lo = -state.eye / (0.22 * sc.X), hi = Math.max(angleRange().hi, (sc.Y * 0.9 - state.eye) / sc.X);
  for (let k = 0; k <= 36; k++) {
    const a = lo + ((hi - lo) * k) / 36, r = trace(a, true, true);
    const col = r.hit === 'obj' ? 'rgba(226,112,58,0.95)' : r.hit === 'ground' ? 'rgba(90,90,95,0.7)' : 'rgba(31,122,209,0.75)';
    plane.poly(r.pts, { color: hidden ? 'rgba(90,90,95,0.25)' : col, width: r.hit === 'obj' ? 2 : 1.3, clip: true });
    if (hidden && k > 3) break;
  }
  plane.point(0, state.eye, { r: 5, color: COLORS.ink });
  plane.text('👁', 0, state.eye, { dx: 4, dy: -12, size: 16, bg: false });
  // 目もり
  ctx.save(); ctx.font = `10px ${Plot.FONT}`; ctx.fillStyle = '#5b6672'; ctx.textAlign = 'center';
  const xs = Plot.niceStep(sc.X, 6);
  for (let x = 0; x <= sc.X; x += xs) ctx.fillText(sc.unitX === 'km' ? `${fmt(x / 1000, 1)} km` : `${x} m`, plane.X(x), plane.h - 6);
  ctx.textAlign = 'right';
  const ys = Plot.niceStep(sc.Y, 4);
  for (let y = 0; y <= sc.Y; y += ys) ctx.fillText(`${fmt(y, 1)} m`, plane.pad.l - 4, plane.Y(y) + 3);
  ctx.restore();
  sketch.draw();
  drawView(hidden);
  drawProf();
}
const redraw = redrawer(draw);

function setup(c) { const r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; c.width = Math.max(1, r.width * dpr); c.height = Math.max(1, r.height * dpr); const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); return { x, W: r.width, H: r.height }; }
let images = 0;
function drawView(hidden) {
  const { x, W, H } = setup($('view')), sc = S(), { lo, hi } = angleRange();
  const colOf = (r, a) => {
    if (r.hit === 'obj') return r.f > 0.5 ? [226, 112, 58] : [47, 107, 58];
    if (r.hit === 'ground') return sc.ground;
    const t = Math.max(0, Math.min(1, (r.slope - lo) / (hi - lo)));
    void a;
    return [Math.round(200 - 90 * t), Math.round(220 - 70 * t), Math.round(245 - 25 * t)];
  };
  const rows = Math.round(H), ox0 = W * (0.5 - sc.objW / 2), ox1 = W * (0.5 + sc.objW / 2);
  let seq = [];
  for (let j = 0; j < rows; j++) {
    const a = hi - ((hi - lo) * (j + 0.5)) / rows;
    const rb = trace(a, false, false), ro = trace(a, true, false);
    x.fillStyle = `rgb(${colOf(rb, a).join(',')})`; x.fillRect(0, j, W, 1.2);
    x.fillStyle = `rgb(${colOf(ro, a).join(',')})`; x.fillRect(ox0, j, ox1 - ox0, 1.2);
    seq.push(ro.hit === 'obj' ? ro.f : null);
  }
  // 像の数：物に当たる行のまとまりごとに数え、まとまりの中で上下の向きが入れかわる（折り返す）ごとに 1 つ増やす
  images = 0; let prev = null, dir = 0;
  for (const f of seq) {
    if (f === null) { prev = null; dir = 0; continue; }
    if (prev === null) images++;
    else { const d = Math.sign(f - prev); if (d && dir && d !== dir) images++; if (d) dir = d; }
    prev = f;
  }
  if (hidden) { x.fillStyle = '#eef1f4'; x.fillRect(0, 0, W, H); x.fillStyle = '#5b6672'; x.font = `700 15px ${Plot.FONT}`; x.textAlign = 'center'; x.fillText('？　目にはどう見える？', W / 2, H / 2); }
}
function drawProf() {
  const { x, W, H } = setup($('prof')), sc = S();
  const tmin = Math.min(sc.Ta, sc.Ta + state.dt) - 2, tmax = Math.max(sc.Ta, sc.Ta + state.dt) + 2, L = 42, B = 22, T = 8, R = 10;
  const X = (t) => L + ((t - tmin) / (tmax - tmin)) * (W - L - R), Y = (h) => H - B - (h / sc.Y) * (H - B - T);
  x.clearRect(0, 0, W, H); x.font = `10px ${Plot.FONT}`; x.fillStyle = '#5b6672'; x.strokeStyle = '#e6e9ed';
  const ts = Plot.niceStep(tmax - tmin, 5);
  for (let t = Math.ceil(tmin / ts) * ts; t <= tmax; t += ts) { x.beginPath(); x.moveTo(X(t), Y(0)); x.lineTo(X(t), Y(sc.Y)); x.stroke(); x.textAlign = 'center'; x.fillText(`${fmt(t, 0)}℃`, X(t), H - 8); }
  for (let k = 0; k <= 3; k++) { const h = (sc.Y * k) / 3; x.textAlign = 'right'; x.fillText(`${fmt(h, 1)} m`, L - 4, Y(h) + 3); }
  x.strokeStyle = '#d0402b'; x.lineWidth = 2.5; x.beginPath();
  for (let k = 0; k <= 60; k++) { const h = (sc.Y * k) / 60, t = temp(h) - 273.15; if (k === 0) x.moveTo(X(t), Y(h)); else x.lineTo(X(t), Y(h)); }
  x.stroke();
}

function update() {
  const sc = S(), hidden = lesson.answer !== 'show' && !state.revealed;
  document.querySelectorAll('#sceneSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.s === state.scene); b.disabled = lesson.lock && b.dataset.s !== state.scene; });
  const er = $('eyeR'), dr = $('distR');
  if (er.dataset.s !== state.scene) { [, er.min, er.max, er.step] = sc.eye; [, dr.min, dr.max, dr.step] = sc.dist; er.dataset.s = dr.dataset.s = state.scene; }
  $('dtR').value = state.dt; er.value = state.eye; dr.value = state.dist;
  for (const el of [$('dtR'), er, dr]) el.disabled = lesson.lock;
  $('dtV').textContent = `${state.dt > 0 ? '+' : ''}${fmt(state.dt, 1)}℃`;
  $('eyeV').textContent = `${fmt(state.eye, 1)} m`;
  $('distV').textContent = sc.unitX === 'km' ? `${fmt(state.dist / 1000, 1)} km` : `${fmt(state.dist, 0)} m`;
  $('revealBtn').hidden = !hidden;
  const Tg = sc.Ta + state.dt, Ta = sc.Ta;
  const n = (t) => 0.0786 / (t + 273.15);
  draw();
  $('calc').innerHTML = `空気 ${fmt(Ta, 0)}℃：n − 1 ＝ 0.0786 ÷ ${fmt(Ta + 273.15, 0)} ＝ ${fmt(n(Ta) * 1e6, 1)}×10⁻⁶<br>${state.scene === 'road' ? '道路' : '海面'}のすぐ上 ${fmt(Tg, 0)}℃：n − 1 ＝ ${fmt(n(Tg) * 1e6, 1)}×10⁻⁶<br>光が曲がる向き：<b></b><br>${sc.label}の像の数：<span></span>`;
  hideable($('calc').querySelector('b'), state.dt > 0 ? '上へ（地面から離れる向き）' : state.dt < 0 ? '下へ（地面・海面の方へ）' : '曲がらない', hidden);
  hideable($('calc').querySelector('span'), images >= 2 ? `${images}（下の像はさかさま）` : images === 1 ? '1' : '0（見えない）', hidden);
}
function setScene(s) { state.scene = s; const sc = SC[s]; state.dt = sc.dt; state.eye = sc.eye[0]; state.dist = sc.dist[0]; update(); }

document.querySelectorAll('#sceneSeg button').forEach((b) => b.addEventListener('click', () => setScene(b.dataset.s)));
$('dtR').addEventListener('input', (e) => { state.dt = Number(e.target.value); update(); });
$('eyeR').addEventListener('input', (e) => { state.eye = Number(e.target.value); update(); });
$('distR').addEventListener('input', (e) => { state.dist = Number(e.target.value); update(); });
$('revealBtn').addEventListener('click', () => { state.revealed = true; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
setScene('road');

window.Steps.init('mirage', (v, { entered }) => {
  if (entered) {
    if (v.scene && SC[v.scene]) setScene(v.scene);
    const d = Number(v.dt);
    if (v.dt !== null && v.dt !== '' && Number.isFinite(d)) state.dt = Math.max(-20, Math.min(30, d));
    state.revealed = false;
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});
