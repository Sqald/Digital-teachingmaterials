'use strict';

/*
 * GPS で場所がわかるしくみ（通信）。平面の模型で、時間差 × 光速から距離を出し、ガウス・ニュートン法で位置（と時計のずれ）を本当に求める。単位は km とマイクロ秒。
 */
const { $, canvas, seg, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const C = 0.299792458; // km／マイクロ秒
const WX = 40, WY = 25;
const state = { sats: [[6, 21], [20, 23.5], [34, 21], [13, 15]], rx: [22, 6], n: 3, bias: 0, noise: 0, solve: true, seed: 1 };
const lesson = { answer: 'show' };
const cv = $('cv');
let view = null, drag = null;
// 測った値（マイクロ秒）
function measure() {
  const R = rng(state.seed);
  return state.sats.slice(0, state.n).map(([sx, sy]) => { const d = Math.hypot(sx - state.rx[0], sy - state.rx[1]); return { d, t: d / C + state.bias + (state.noise / 1000) * R.normal() }; });
}
// ガウス・ニュートン法（未知数 x, y と、求めるなら b＝時計のずれ×光速）
function solve(ms) {
  const S = state.sats.slice(0, state.n), useB = state.solve, k = useB ? 3 : 2;
  if (S.length < k) return null;
  let x = S.reduce((a, s) => a + s[0], 0) / S.length, y = 4, b = 0;
  for (let it = 0; it < 40; it++) {
    const A = Array.from({ length: k }, () => Array(k).fill(0)), g = Array(k).fill(0);
    S.forEach(([sx, sy], i) => { const d = Math.max(1e-9, Math.hypot(x - sx, y - sy)), r = d + b - C * ms[i].t, J = [(x - sx) / d, (y - sy) / d, 1].slice(0, k); for (let p = 0; p < k; p++) { g[p] += J[p] * r; for (let q = 0; q < k; q++) A[p][q] += J[p] * J[q]; } });
    const dx = gauss(A, g.map((v) => -v)); if (!dx) return null;
    x += dx[0]; y += dx[1]; if (useB) b += dx[2];
    if (Math.hypot(...dx) < 1e-12) break;
  }
  return { x, y, b };
}
function gauss(A, v) {
  const n = v.length, M = A.map((r, i) => [...r, v[i]]);
  for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; if (Math.abs(M[p][c]) < 1e-12) return null; [M[c], M[p]] = [M[p], M[c]]; for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; for (let q = c; q <= n; q++) M[r][q] -= f * M[c][q]; } }
  return M.map((r, i) => r[n] / r[i]);
}
// 2 つの円の交点（衛星 2 つのとき）
function inter2(ms) {
  const [[ax, ay], [bx, by]] = state.sats, ra = C * ms[0].t, rb = C * ms[1].t, d = Math.hypot(bx - ax, by - ay);
  if (d > ra + rb || d < Math.abs(ra - rb)) return [];
  const a = (ra * ra - rb * rb + d * d) / (2 * d), h = Math.sqrt(Math.max(0, ra * ra - a * a)), mx = ax + (a * (bx - ax)) / d, my = ay + (a * (by - ay)) / d;
  return [[mx + (h * (by - ay)) / d, my - (h * (bx - ax)) / d], [mx - (h * (by - ay)) / d, my + (h * (bx - ax)) / d]];
}
function draw() {
  const { ctx, W, H } = canvas(cv), s = Math.min(W / WX, H / WY), ox = (W - WX * s) / 2, oy = (H - WY * s) / 2;
  const X = (x) => ox + x * s, Y = (y) => oy + (WY - y) * s; view = { X, Y, s, ox, oy };
  const hide = lesson.answer !== 'show', ms = measure(), sol = solve(ms);
  ctx.fillStyle = '#eef6e9'; ctx.fillRect(X(0), Y(3), WX * s, 3 * s); ctx.fillStyle = '#f2f6fb'; ctx.fillRect(X(0), Y(WY), WX * s, (WY - 3) * s);
  ctx.strokeStyle = '#e6e9ed'; for (let g = 0; g <= WX; g += 5) { ctx.beginPath(); ctx.moveTo(X(g), Y(0)); ctx.lineTo(X(g), Y(WY)); ctx.stroke(); } for (let g = 0; g <= WY; g += 5) { ctx.beginPath(); ctx.moveTo(X(0), Y(g)); ctx.lineTo(X(WX), Y(g)); ctx.stroke(); }
  ctx.fillStyle = '#5b6672'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom'; ctx.fillText('目もり 5 km（模型）', X(0) + 4, Y(0) - 2);
  const cols = ['#1f7ad1', '#23885b', '#8e44ad', '#c0392b'];
  ctx.save(); ctx.beginPath(); ctx.rect(X(0), Y(WY), WX * s, WY * s); ctx.clip();
  ms.forEach((m, i) => { const [sx, sy] = state.sats[i]; ctx.strokeStyle = cols[i]; ctx.setLineDash([6, 4]); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(X(sx), Y(sy), Math.max(0, C * m.t * s), 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1; });
  ctx.restore();
  state.sats.slice(0, state.n).forEach(([sx, sy], i) => { ctx.fillStyle = cols[i]; ctx.fillRect(X(sx) - 9, Y(sy) - 5, 18, 10); ctx.fillRect(X(sx) - 20, Y(sy) - 3, 9, 6); ctx.fillRect(X(sx) + 11, Y(sy) - 3, 9, 6); ctx.fillStyle = COLORS.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText(`衛星 ${i + 1}`, X(sx), Y(sy) - 8); });
  // 本当の位置
  const [rx, ry] = state.rx; ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.arc(X(rx), Y(ry), 7, 0, 7); ctx.fill(); ctx.fillStyle = COLORS.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('本当の位置', X(rx) + 10, Y(ry) + 12);
  // 求めた位置
  if (!hide) {
    const pts = state.n === 2 && !state.solve ? inter2(ms) : sol ? [[sol.x, sol.y]] : [];
    pts.forEach(([px, py]) => { ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(X(px) - 8, Y(py) - 8); ctx.lineTo(X(px) + 8, Y(py) + 8); ctx.moveTo(X(px) + 8, Y(py) - 8); ctx.lineTo(X(px) - 8, Y(py) + 8); ctx.stroke(); ctx.lineWidth = 1; });
  }
}
const redraw = redrawer(draw);
const fmtM = (km) => (Math.abs(km) < 1 ? `${(km * 1000).toFixed(km * 1000 < 10 ? 2 : 0)} m` : `${km.toFixed(2)} km`);
function render() {
  const hide = lesson.answer !== 'show', ms = measure(), sol = solve(ms);
  $('bR').value = state.bias; $('bV').textContent = `${state.bias.toFixed(1)} μs`; $('nzR').value = state.noise; $('nzV').textContent = `${state.noise} ns`; $('solveC').checked = state.solve;
  const need = state.solve ? 3 : 2;
  let err = null;
  if (state.n === 2 && !state.solve) { const P = inter2(ms); err = P.length ? Math.min(...P.map(([x, y]) => Math.hypot(x - state.rx[0], y - state.rx[1]))) : null; }
  else if (sol) err = Math.hypot(sol.x - state.rx[0], sol.y - state.rx[1]);
  $('sErr').textContent = hide ? '？' : err === null ? '—' : fmtM(err);
  $('sErr').className = `v ${hide || err === null ? '' : err < 0.05 ? 'good' : 'bad'}`;
  $('sBias').textContent = hide ? '？' : state.solve && sol ? `${(sol.b / C).toFixed(2)} μs` : '求めない';
  $('calc').innerHTML = ms.map((m, i) => `衛星 ${i + 1}：届くまで ${m.t.toFixed(3)} μs → ${C.toFixed(3)} km/μs × ${m.t.toFixed(3)} ＝ <b>${(C * m.t).toFixed(3)} km</b>（本当は ${m.d.toFixed(3)} km）`).join('<br>') + `<br><span class="note">光の速さ ＝ 30 万 km/秒 ＝ 0.3 km/μs。1 μs のずれ → 約 300 m</span>`;
  $('msg').innerHTML = state.n < need ? (state.n === 2 && state.solve ? '時計のずれも求めるには、わからない数（x, y, ずれ）と同じ 3 つの衛星が必要。' : '') : state.n === 2 ? '円が 2 つだと、交わる点が 2 つあってどちらか決まらない。' : state.solve ? `わからない数は x・y・時計のずれの 3 つ。衛星 ${state.n} つの式から求めた。` : (Math.abs(state.bias) > 0.05 ? '時計がずれているので、円が 1 点で交わらない。いちばんそれらしい点を選んだ。' : '円がほぼ 1 点で交わる。');
  redraw();
}
function pick(e) { const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top, { X, Y } = view; const all = [['rx', state.rx], ...state.sats.slice(0, state.n).map((s, i) => [i, s])]; let best = null, bd = 24; all.forEach(([k, [x, y]]) => { const d = Math.hypot(X(x) - px, Y(y) - py); if (d < bd) { bd = d; best = k; } }); return best; }
function toWorld(e) { const r = cv.getBoundingClientRect(), { s, ox, oy } = view; return [Math.max(0, Math.min(WX, (e.clientX - r.left - ox) / s)), Math.max(0, Math.min(WY, WY - (e.clientY - r.top - oy) / s))]; }
cv.addEventListener('pointerdown', (e) => { if (!view) return; drag = pick(e); if (drag !== null) cv.setPointerCapture?.(e.pointerId); });
cv.addEventListener('pointermove', (e) => { if (drag === null || !view) return; const p = toWorld(e); if (drag === 'rx') state.rx = p; else state.sats[drag] = p; render(); });
['pointerup', 'pointercancel'].forEach((t) => cv.addEventListener(t, () => { drag = null; }));
cv.style.touchAction = 'none';
const setN = seg('nSeg', (v) => { state.n = Number(v); render(); });
$('bR').addEventListener('input', (e) => { state.bias = Number(e.target.value); render(); });
$('nzR').addEventListener('input', (e) => { state.noise = Math.round(Number(e.target.value)); render(); });
$('solveC').addEventListener('change', (e) => { state.solve = e.target.checked; render(); });
$('againBtn').addEventListener('click', () => { state.seed++; render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('gps-trilateration', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    if (v.n) { state.n = Number(v.n); setN(v.n); }
    if (num(v.bias) !== null) state.bias = num(v.bias);
    if (num(v.noise) !== null) state.noise = num(v.noise);
    if (v.solve) state.solve = v.solve === 'on';
  }
  render();
});
