'use strict';

/*
 * 雪の結晶の形。
 * 左の図（中谷ダイヤグラム）：横が気温、たてが「氷に対して余っている水蒸気の量」Δρ（g/m³）。水のほう和の線は
 *   水・氷の飽和水蒸気圧（マグヌスの式）e_w ＝ 6.112·exp(17.62T/(243.12＋T))、e_i ＝ 6.112·exp(22.46T/(272.62＋T)) [hPa]
 *   Δρ ＝ (e_w − e_i)·100 ÷ (461.5·(T＋273.15))·1000 で計算する。
 * 右の結晶：板の形の気温では、ライター（Reiter, 2005）の六角形の格子のセルオートマトンで本当に育てる。
 *   各セルの水の量 s。凍ったセルととなりのセルは「受け取る」セルで、水蒸気は拡散（拡散の強さ α）し、受け取るセルに γ ずつ足される。s ≧ 1 で凍る。
 *   まわりの水蒸気 β が大きいほど枝分かれする。気温と Δρ から「枝分かれのしやすさ」を決め、α ＝ 0.15 〜 1、β ＝ 0.35 〜 0.70、γ ＝ 0.031 〜 0.001 にうつす（この対応は教材用に決めた）。
 * 柱の形の気温では、横から見た六角柱を、たて・横の育つ速さの比で描く。
 */
const { $, canvas, seg, loop, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const N = 141, C = (N - 1) / 2, OFF = [-N, N, -1, 1, -N + 1, N - 1];
const state = { T: -15, s: 0.2, trip: '', running: false };
const lesson = { answer: 'show' };
const cv = $('cv');
const TRIPS = {
  plate2dend: [[0, -15, 0.04], [0.4, -15, 0.25]],
  dend2plate: [[0, -15, 0.25], [0.55, -15, 0.04]],
  zigzag: [[0, -14, 0.06], [0.25, -15, 0.26], [0.5, -15, 0.05], [0.7, -15, 0.26]],
};
const TRIPNAME = { plate2dend: 'はじめは水蒸気が少なく、とちゅうから多い雲へ（板のまわりに枝）', dend2plate: 'はじめは水蒸気が多く、とちゅうから少ない雲へ（枝の先に板）', zigzag: '水蒸気の少ない所と多い所を行ったり来たり' };
const sat = (T, ice) => (ice ? 6.112 * Math.exp((22.46 * T) / (272.62 + T)) : 6.112 * Math.exp((17.62 * T) / (243.12 + T)));
const wsat = (T) => ((sat(T, false) - sat(T, true)) * 100) / (461.5 * (T + 273.15)) * 1000;
function regime(T) { return T > -4 ? 'plate' : T > -10 ? 'column' : T > -22 ? 'plate' : 'mix'; }
function nameOf(T, s) {
  if (T > -4) return s < 0.08 ? '厚い角板' : '角板';
  if (T > -6) return s > 0.12 ? '針' : '角柱';
  if (T > -10) return s > 0.15 ? 'さや（中があいた角柱）' : '角柱';
  if (T > -12) return s > 0.15 ? '扇形' : '角板';
  if (T > -16) return s > 0.19 ? '樹枝状' : s > 0.1 ? '扇形' : '角板';
  if (T > -22) return s > 0.15 ? '扇形' : '角板';
  return '角柱と板の組み合わせ';
}
function tendency(T, s) {
  const w = T <= -12 && T >= -16 ? 1 : T < -10 && T > -20 ? 0.75 : 0.5;
  return Math.max(0, Math.min(1, (s / 0.28) * w));
}
// ---- 板：ライターのセルオートマトン ----
const sArr = new Float32Array(N * N), vArr = new Float32Array(N * N), rec = new Uint8Array(N * N), fz = new Int32Array(N * N), inside = new Uint8Array(N * N);
for (let i = 1; i < N - 1; i++) for (let j = 1; j < N - 1; j++) inside[i * N + j] = 1;
let step = 0, radius = 0, col = { L: 2, Wd: 2 }, kind = 'plate';
function reset() {
  kind = regime(state.T) === 'column' ? 'column' : 'plate';
  const { beta } = params(); sArr.fill(beta); fz.fill(0); sArr[C * N + C] = 1; fz[C * N + C] = 1; step = 0; radius = 0; col = { L: 2, Wd: 2 };
}
function params() { const t = tendency(state.T, state.s); return { alpha: 0.15 + 0.85 * t, beta: 0.35 + 0.35 * t, gamma: 0.001 + 0.03 * (1 - t) ** 2 }; }
function caStep() {
  const { alpha, beta, gamma } = params(), a = alpha / 12;
  for (let k = 0; k < N * N; k++) { if (!inside[k]) { sArr[k] = beta; vArr[k] = beta; continue; } let r = fz[k] > 0; if (!r) for (let q = 0; q < 6; q++) if (fz[k + OFF[q]] > 0) { r = true; break; } rec[k] = r ? 1 : 0; vArr[k] = r ? 0 : sArr[k]; }
  for (let k = 0; k < N * N; k++) { if (!inside[k]) continue; const sum = vArr[k - N] + vArr[k + N] + vArr[k - 1] + vArr[k + 1] + vArr[k - N + 1] + vArr[k + N - 1]; const nv = vArr[k] + a * (sum - 6 * vArr[k]); sArr[k] = rec[k] ? sArr[k] + gamma + nv : nv; }
  step++;
  for (let k = 0; k < N * N; k++) if (!fz[k] && sArr[k] >= 1) { fz[k] = step; const i = (k / N) | 0, j = k % N, di = i - C, dj = j - C, d = Math.max(Math.abs(di), Math.abs(dj), Math.abs(di + dj)); if (d > radius) radius = d; }
}
const done = () => (kind === 'plate' ? radius >= C - 4 : col.L >= 1);
const progress = () => (kind === 'plate' ? radius / (C - 4) : col.L);
function colStep() {
  const T = state.T, s = state.s, needle = T > -6 && T <= -4;
  const ratio = T <= -22 ? 1.8 : needle ? 3 + 30 * s : 2 + 8 * s; // たてと横の育つ速さの比
  col.L += 0.004 * (0.5 + s * 3); col.Wd = Math.max(col.Wd, 0); col.ratio = ratio; col.hollow = T <= -6 && T > -10 && s > 0.15;
  col.L = Math.min(1, col.L);
}
function applyTrip() {
  const tr = TRIPS[state.trip]; if (!tr) return;
  let cur = tr[0]; for (const t of tr) if (progress() >= t[0]) cur = t;
  if (state.T !== cur[1] || state.s !== cur[2]) { state.T = cur[1]; state.s = cur[2]; }
}
const anim = loop(() => {
  for (let i = 0; i < (kind === 'plate' ? 12 : 1); i++) { applyTrip(); if (kind === 'plate') caStep(); else colStep(); if (done()) break; }
  render();
  if (done()) { state.running = false; render(); return false; }
});

// ---- 描く ----
function draw() {
  const { ctx, W, H } = canvas(cv), wide = W > 520, hide = lesson.answer !== 'show';
  const gw = wide ? W * 0.5 : W, gh = wide ? H : H * 0.45;
  const L = 46, R = gw - 10, T = 22, B = gh - 30, X = (t) => L + ((-t) / 30) * (R - L), Y = (s) => B - (s / 0.35) * (B - T);
  // 区分の色
  [[0, -4, '#fde9e3'], [-4, -10, '#e3eefc'], [-10, -22, '#fde9e3'], [-22, -30, '#ece6f6']].forEach(([a, b, c]) => { ctx.fillStyle = c; ctx.fillRect(X(a), T, X(b) - X(a), B - T); });
  ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  for (let t = 0; t >= -30; t -= 5) ctx.fillText(`${t}℃`, X(t), B + 4);
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; for (let s = 0; s <= 0.35; s += 0.1) ctx.fillText(s.toFixed(1), L - 4, Y(s));
  ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = '#1f2933'; ctx.font = '11px sans-serif'; ctx.fillText('余っている水蒸気（g/m³）', 2, 4);
  ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillText('気温', R, gh - 2);
  ctx.strokeStyle = '#5b6672'; ctx.strokeRect(L, T, R - L, B - T);
  ctx.strokeStyle = COLORS.main; ctx.lineWidth = 2; ctx.beginPath(); for (let t = 0; t >= -30; t -= 0.5) { const y = Y(Math.min(0.35, wsat(t))); if (t === 0) ctx.moveTo(X(t), y); else ctx.lineTo(X(t), y); } ctx.stroke(); ctx.lineWidth = 1;
  ctx.fillStyle = COLORS.main; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom'; ctx.fillText('水のほう和', X(-22), Y(wsat(-22)) - 2);
  ctx.fillStyle = '#5b6672'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.font = '700 11px sans-serif';
  [[-2, '板'], [-7, '柱・針'], [-16, '板・枝'], [-26, '柱＋板']].forEach(([t, n]) => ctx.fillText(n, X(t), T + 3));
  ctx.fillStyle = COLORS.red; ctx.beginPath(); ctx.arc(X(state.T), Y(state.s), 6, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); ctx.lineWidth = 1;
  // 結晶
  const cx = wide ? gw + (W - gw) / 2 : W / 2, cy = wide ? H / 2 + 8 : gh + (H - gh) / 2 + 6, rad = Math.max(20, Math.min(wide ? (W - gw) / 2 - 12 : W / 2 - 12, wide ? H / 2 - 22 : (H - gh) / 2 - 18));
  ctx.fillStyle = '#16233f'; ctx.fillRect(wide ? gw + 4 : 0, wide ? 0 : gh + 2, wide ? W - gw - 4 : W, wide ? H : H - gh - 2);
  if (kind === 'plate') {
    const u = rad / (C - 2);
    for (let i = 1; i < N - 1; i++) for (let j = 1; j < N - 1; j++) {
      const f = fz[i * N + j]; if (!f) continue;
      const x = cx + (j - C + (i - C) / 2) * u, y = cy + (i - C) * u * 0.866, age = step ? f / step : 0;
      ctx.fillStyle = `hsl(200, ${60 - age * 30}%, ${92 - age * 22}%)`; ctx.fillRect(x - u * 0.55, y - u * 0.55, u * 1.1 + 0.3, u * 1.1 + 0.3);
    }
  } else {
    const len = rad * 1.7 * col.L, wd = Math.max(4, len / (col.ratio || 2)), x0 = cx - wd / 2, y0 = cy - len / 2;
    const g = ctx.createLinearGradient(x0, 0, x0 + wd, 0); g.addColorStop(0, '#9fc3e6'); g.addColorStop(0.5, '#eaf4ff'); g.addColorStop(1, '#8db3da');
    ctx.fillStyle = g; ctx.fillRect(x0, y0, wd, len); ctx.strokeStyle = '#cfe3fa'; ctx.strokeRect(x0, y0, wd, len);
    ctx.beginPath(); ctx.moveTo(cx - wd / 6, y0); ctx.lineTo(cx - wd / 6, y0 + len); ctx.moveTo(cx + wd / 6, y0); ctx.lineTo(cx + wd / 6, y0 + len); ctx.stroke();
    if (col.hollow) { ctx.fillStyle = '#16233f'; [y0, y0 + len].forEach((yy, i) => { ctx.beginPath(); ctx.moveTo(cx - wd * 0.3, yy); ctx.lineTo(cx, yy + (i ? -1 : 1) * len * 0.22); ctx.lineTo(cx + wd * 0.3, yy); ctx.fill(); }); }
    ctx.fillStyle = '#c9d2e3'; ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText('横から見た柱（実際はとても小さい）', cx, cy + rad + 4);
  }
  ctx.fillStyle = '#e6ecf5'; ctx.font = '700 12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.fillText(hide ? 'どんな形になる？' : `${nameOf(state.T, state.s)}`, cx, wide ? 6 : gh + 6);
}
const redraw = redrawer(draw);

function render() {
  const hide = lesson.answer !== 'show', ws = wsat(state.T), { alpha, beta, gamma } = params();
  $('tR').value = state.T; $('tV').textContent = `${state.T.toFixed(1)}℃`; $('sR').value = state.s; $('sV').textContent = `${state.s.toFixed(3)} g/m³`;
  $('growBtn').textContent = done() ? '育ちきった（もう一度）' : anim.running ? '■ 止める' : '▶ 育てる';
  $('stats').innerHTML = [['できる形', hide ? '？' : nameOf(state.T, state.s)], ['育ち方', hide ? '？' : { plate: '横（板）', column: 'たて（柱）', mix: '柱と板' }[regime(state.T)]], ['水のほう和まで', `${ws.toFixed(3)} g/m³`], ['育った大きさ', `${Math.round(progress() * 100)}%`]].map(([k, v]) => `<div class="stat"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
  $('calc').innerHTML = `${state.T.toFixed(1)}℃ の飽和水蒸気圧：水 ${sat(state.T, false).toFixed(3)} hPa、氷 ${sat(state.T, true).toFixed(3)} hPa<br>水のほう和のときに氷に対して余る水蒸気 ＝ ${ws.toFixed(3)} g/m³（氷のほうが水より早くほう和するので、雲の中では氷の粒が水蒸気をうばって育つ）<br>${state.s > ws ? '水のほう和より多い（雲の水滴もできる）' : `水のほう和の ${Math.round((state.s / ws) * 100)}%`}${kind === 'plate' ? `<br>結晶のモデル：拡散 α ＝ ${alpha.toFixed(2)}、まわりの水蒸気 β ＝ ${beta.toFixed(3)}、くっつく量 γ ＝ ${gamma.toFixed(4)}、${step} 回くり返した` : ''}`;
  $('trip').textContent = state.trip ? `雲の中の旅：${TRIPNAME[state.trip]}` : '図を押すか、スライダーで条件を選んで「育てる」。育てているとちゅうで条件を変えると、形も変わる。';
  redraw();
}
function pick(e) {
  const r = cv.getBoundingClientRect(), W = r.width, H = r.height, wide = W > 520, gw = wide ? W * 0.5 : W, gh = wide ? H : H * 0.45, L = 46, R = gw - 10, T = 22, B = gh - 30;
  const x = e.clientX - r.left, y = e.clientY - r.top; if (x < L || x > R || y < T || y > B) return false;
  state.T = Math.round(-((x - L) / (R - L)) * 300) / 10; state.s = Math.round(((B - y) / (B - T)) * 0.35 * 200) / 200; return true;
}
let dragging = false;
cv.addEventListener('pointerdown', (e) => { if (pick(e)) { dragging = true; setTrip(''); state.trip = ''; if (!anim.running) reset(); render(); } });
cv.addEventListener('pointermove', (e) => { if (dragging && pick(e)) { if (!anim.running) reset(); render(); } });
window.addEventListener('pointerup', () => { dragging = false; });
$('tR').addEventListener('input', (e) => { state.T = Number(e.target.value); state.trip = ''; setTrip(''); if (!anim.running) reset(); render(); });
$('sR').addEventListener('input', (e) => { state.s = Number(e.target.value); state.trip = ''; setTrip(''); if (!anim.running) reset(); render(); });
$('wsBtn').addEventListener('click', () => { state.s = Math.round(wsat(state.T) * 200) / 200; if (!anim.running) reset(); render(); });
$('growBtn').addEventListener('click', () => { if (anim.running) { anim.stop(); render(); return; } if (done()) reset(); anim.start(); render(); });
$('resetBtn').addEventListener('click', () => { anim.stop(); applyTrip(); reset(); render(); });
const setTrip = seg('tripSeg', (v) => { state.trip = v; anim.stop(); applyTrip(); reset(); render(); });
new ResizeObserver(redraw).observe(cv);
reset(); render();
window.Steps.init('snowflake-growth', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    anim.stop();
    if (num(v.temp) !== null) state.T = num(v.temp);
    if (num(v.sup) !== null) state.s = num(v.sup);
    if (v.trip !== undefined && v.trip !== 'keep') { state.trip = TRIPS[v.trip] ? v.trip : ''; setTrip(state.trip); }
    applyTrip(); reset();
    if (v.grow) anim.start();
  }
  render();
});
