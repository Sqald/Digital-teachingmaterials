'use strict';

/*
 * 3DCG のしくみ。頂点を y 軸・x 軸のまわりに回転し、カメラ距離 d で透視投影する。面は平均の奥行きで並べかえ（画家のアルゴリズム）、法線と光の内積で明るさ（ランバート）、法線が向こうを向く面は省く（背面カリング）。
 */
const { $, canvas, seg, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const OBJ = {
  cube: ['立方体', [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [2, 3, 7, 6], [1, 2, 6, 5], [0, 4, 7, 3]]],
  pyr: ['四角すい', [[-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1], [0, -1.2, 0]], [[0, 1, 2, 3], [0, 4, 1], [1, 4, 2], [2, 4, 3], [3, 4, 0]]],
  house: ['家', [[-1, 1, -1], [1, 1, -1], [1, 1, 1], [-1, 1, 1], [-1, -0.2, -1], [1, -0.2, -1], [1, -0.2, 1], [-1, -0.2, 1], [0, -1.2, -1], [0, -1.2, 1]], [[0, 1, 2, 3], [4, 8, 5, 1, 0], [6, 9, 7, 3, 2], [1, 5, 6, 2], [0, 3, 7, 4], [4, 7, 9, 8], [5, 8, 9, 6]]],
};
const state = { obj: 'cube', mode: 'lit', yaw: 30, pitch: 20, d: 6, light: -40, sort: true, cull: true };
const lesson = { answer: 'show' };
const cv = $('cv');
const rad = (a) => (a * Math.PI) / 180;
function xf(p) { const cy = Math.cos(rad(state.yaw)), sy = Math.sin(rad(state.yaw)), cx = Math.cos(rad(state.pitch)), sx = Math.sin(rad(state.pitch)); const x1 = cy * p[0] + sy * p[2], z1 = -sy * p[0] + cy * p[2], y2 = cx * p[1] - sx * z1, z2 = sx * p[1] + cx * z1; return [x1, y2, z2]; }
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], nrm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
function faceList() { const [, , F] = OBJ[state.obj], T = OBJ[state.obj][1].map(xf); let faces = F.map((fc) => { const n = nrm(cross(sub(T[fc[1]], T[fc[0]]), sub(T[fc[2]], T[fc[0]]))), c = fc.reduce((a, i) => [a[0] + T[i][0], a[1] + T[i][1], a[2] + T[i][2]], [0, 0, 0]).map((v) => v / fc.length), toCam = nrm([-c[0], -c[1], -state.d - c[2]]); return { fc, n, z: c[2], front: n[0] * toCam[0] + n[1] * toCam[1] + n[2] * toCam[2] > 0 }; }); return faces; }
function draw() {
  const { ctx, W, H } = canvas(cv), [, V, F] = OBJ[state.obj], f = Math.min(W, H) * 0.9, T = V.map(xf), P = T.map(([x, y, z]) => [W / 2 + (f * x) / (z + state.d), H / 2 + (f * y) / (z + state.d)]);
  const L = nrm([Math.sin(rad(state.light)), -0.6, -Math.cos(rad(state.light))]);
  if (state.mode === 'pts') { P.forEach(([x, y], i) => { ctx.fillStyle = i === 0 ? COLORS.warm : '#1f2933'; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); }); return; }
  let faces = faceList();
  if (state.mode === 'wire') { faces.forEach(({ fc, front }) => { ctx.strokeStyle = front ? '#1f2933' : '#c4ccd4'; ctx.setLineDash(front ? [] : [4, 3]); ctx.beginPath(); fc.forEach((i, k) => (k ? ctx.lineTo(...P[i]) : ctx.moveTo(...P[i]))); ctx.closePath(); ctx.stroke(); }); ctx.setLineDash([]); return; }
  if (state.cull) faces = faces.filter((x) => x.front);
  if (state.sort) faces.sort((a, b) => b.z - a.z);
  faces.forEach(({ fc, n }, k) => { const lam = Math.max(0, -(n[0] * L[0] + n[1] * L[1] + n[2] * L[2])), b = state.mode === 'lit' ? 0.25 + 0.75 * lam : 0.7; ctx.fillStyle = state.mode === 'lit' ? `rgb(${Math.round(40 + 150 * b)},${Math.round(90 + 130 * b)},${Math.round(150 + 100 * b)})` : ['#9fc5ea', '#f6b8a0', '#cde8b5', '#f7e29c', '#d7c4ea', '#f4b183', '#a7d8d0'][F.indexOf(fc) % 7]; ctx.strokeStyle = '#1f2933'; ctx.beginPath(); fc.forEach((i, j) => (j ? ctx.lineTo(...P[i]) : ctx.moveTo(...P[i]))); ctx.closePath(); ctx.fill(); ctx.stroke(); });
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show';
  [['yaw', 'yR', 'yV', '°'], ['pitch', 'xR', 'xV', '°'], ['d', 'dR', 'dV', ''], ['light', 'lR', 'lV', '°']].forEach(([k, r, v, u]) => { $(r).value = state[k]; $(v).textContent = `${state[k]}${u}`; });
  $('sortC').checked = state.sort; $('cullC').checked = state.cull;
  redraw();
  const p = OBJ[state.obj][1][0], [x, y, z] = xf(p), { width } = cv.getBoundingClientRect(), f = Math.min(width, cv.getBoundingClientRect().height) * 0.9;
  $('calc').innerHTML = hide ? '予想してから開こう。' : `オレンジの頂点 (${p.join(', ')})<br>回したあと (${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)})<br>画面の x ＝ f × x ÷ (z ＋ d) ＝ ${f.toFixed(0)} × ${x.toFixed(2)} ÷ ${(z + state.d).toFixed(2)} ＝ <b>${((f * x) / (z + state.d)).toFixed(1)}</b><br>画面の y ＝ ${f.toFixed(0)} × ${y.toFixed(2)} ÷ ${(z + state.d).toFixed(2)} ＝ <b>${((f * y) / (z + state.d)).toFixed(1)}</b>（中心から）`;
  $('sF').textContent = state.mode === 'flat' || state.mode === 'lit' ? `${state.cull ? faceList().filter((x) => x.front).length : OBJ[state.obj][2].length} ／ ${OBJ[state.obj][2].length} 面` : '—';
}
$('objSel').innerHTML = Object.entries(OBJ).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('objSel').addEventListener('change', (e) => { state.obj = e.target.value; render(); });
const setMode = seg('modeSeg', (v) => { state.mode = v; render(); });
[['yaw', 'yR'], ['pitch', 'xR'], ['d', 'dR'], ['light', 'lR']].forEach(([k, r]) => $(r).addEventListener('input', (e) => { state[k] = Number(e.target.value); render(); }));
$('sortC').addEventListener('change', (e) => { state.sort = e.target.checked; render(); });
$('cullC').addEventListener('change', (e) => { state.cull = e.target.checked; render(); });
let dragP = null;
cv.addEventListener('pointerdown', (e) => { dragP = [e.clientX, e.clientY, state.yaw, state.pitch]; cv.setPointerCapture?.(e.pointerId); });
cv.addEventListener('pointermove', (e) => { if (!dragP) return; state.yaw = Math.round(((dragP[2] + (e.clientX - dragP[0]) * 0.6 + 540) % 360) - 180); state.pitch = Math.round(Math.max(-90, Math.min(90, dragP[3] - (e.clientY - dragP[1]) * 0.6))); render(); });
['pointerup', 'pointercancel'].forEach((t) => cv.addEventListener(t, () => { dragP = null; }));
cv.style.touchAction = 'none';
new ResizeObserver(() => render()).observe(cv);
render();
window.Steps.init('3d-render', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.obj) { state.obj = v.obj; $('objSel').value = v.obj; } if (v.mode) { state.mode = v.mode; setMode(v.mode); } ['yaw', 'pitch', 'd', 'light'].forEach((k) => { if (num(v[k]) !== null) state[k] = num(v[k]); }); if (v.sort) state.sort = v.sort === 'on'; if (v.cull) state.cull = v.cull === 'on'; }
  render();
});
