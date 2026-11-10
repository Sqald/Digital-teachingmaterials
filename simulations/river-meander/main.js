'use strict';

/*
 * 川の蛇行と三日月湖。川の中心線を点の列（間かく ≒ 川はば）で表し、Howard & Knutson（1984）の考え方で動かす：
 *   各点の曲がり（曲率）c を求めて少しならし、岸のけずられる速さ R ＝ −c ＋ 2.5 × （上流側の曲率の重みつき平均、重み e^(−0.1k)）
 *   点を、流れに垂直な向きに E × R × Δt だけ動かす（外側へ動く）。点の間がひらいたら点を足し、つまったら消す。
 *   川はばの 1.2 倍より近づいた、流れにそって 12 はば以上はなれた 2 点があれば、その間を切りすてて三日月湖として残す。
 * 長さ 120 はばの谷。時間はモデルのくり返しの回数で、実際の年数ではない。
 */
const { $, canvas, loop, num, rng } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const LEN = 120;
const state = { E: 0.6, a0: 1, speed: 2, seed: 3 };
const lesson = { answer: 'show' };
const cv = $('cv');
let S = null;
function make() {
  const R = rng(state.seed), P = [];
  for (let x = 0; x <= LEN; x += 1) P.push([x, state.a0 * Math.sin((x / LEN) * 2 * Math.PI * 9) * (x > 2 && x < LEN - 2 ? 1 : 0) + (R() - 0.5) * 0.6 * (x > 0 && x < LEN ? 1 : 0)]);
  S = { P, ox: [], hist: [], t: 0, cut: 0 };
}
function curvature(P) {
  const n = P.length, c = new Array(n).fill(0);
  for (let i = 1; i < n - 1; i++) { const a = Math.atan2(P[i][1] - P[i - 1][1], P[i][0] - P[i - 1][0]), b = Math.atan2(P[i + 1][1] - P[i][1], P[i + 1][0] - P[i][0]); let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; const ds = (Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) + Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1])) / 2; c[i] = d / ds; }
  for (let r = 0; r < 6; r++) { const cc = c.slice(); for (let i = 1; i < n - 1; i++) c[i] = 0.25 * cc[i - 1] + 0.5 * cc[i] + 0.25 * cc[i + 1]; }
  return c;
}
function step() {
  const P = S.P, n = P.length, c = curvature(P), K = 30, al = 0.1, dt = 0.2; let ws = 0; for (let k = 0; k <= K; k++) ws += Math.exp(-al * k);
  const NP = P.map((p) => p.slice());
  for (let i = 1; i < n - 1; i++) {
    let s = 0; for (let k = 0; k <= K && i - k >= 0; k++) s += c[i - k] * Math.exp(-al * k);
    const Rv = -c[i] + (2.5 * s) / ws, tx = P[i + 1][0] - P[i - 1][0], ty = P[i + 1][1] - P[i - 1][1], l = Math.hypot(tx, ty) || 1;
    NP[i][0] += (-ty / l) * state.E * Rv * dt; NP[i][1] += (tx / l) * state.E * Rv * dt;
  }
  const out = [NP[0]];
  for (let i = 1; i < NP.length; i++) { const p = out[out.length - 1], q = NP[i], d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d > 1.5) { const m = Math.ceil(d); for (let k = 1; k < m; k++) out.push([p[0] + ((q[0] - p[0]) * k) / m, p[1] + ((q[1] - p[1]) * k) / m]); out.push(q); } else if (d < 0.5 && i < NP.length - 1) continue; else out.push(q); }
  for (let i = 0; i < out.length; i++) for (let j = i + 12; j < out.length; j++) if (Math.hypot(out[i][0] - out[j][0], out[i][1] - out[j][1]) < 1.2) { S.ox.push({ pts: out.slice(i, j + 1), t: S.t }); out.splice(i + 1, j - i - 1); S.cut++; break; }
  S.P = out; S.t++;
  if (S.t % 25 === 0) { S.hist.push(S.P.map((p) => p.slice())); if (S.hist.length > 12) S.hist.shift(); }
  if (S.ox.length > 25) S.ox.shift();
}
const pathLen = (P) => P.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - P[i][0], p[1] - P[i][1]), 0);

function draw() {
  const { ctx, W, H } = canvas(cv); if (W < 60 || H < 60) return;
  const hide = lesson.answer !== 'show', top = H * 0.68, sc = (W - 20) / LEN, cy = top / 2, X = (x) => 10 + x * sc, Y = (y) => cy - y * sc;
  ctx.fillStyle = '#cfe3b4'; ctx.fillRect(0, 0, W, top);
  const line = (P, col, w) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.beginPath(); P.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y)))); ctx.stroke(); };
  S.hist.forEach((P, i) => line(P, `rgba(190,160,110,${0.08 + (i / S.hist.length) * 0.18})`, sc * 0.7));
  S.ox.forEach((o) => { const age = Math.min(1, (S.t - o.t) / 300); line(o.pts, `rgba(${Math.round(60 + 80 * age)},${Math.round(140 + 40 * age)},${Math.round(200 - 90 * age)},${0.85 - 0.6 * age})`, sc * (0.8 - 0.4 * age)); }); // 古い三日月湖はうまってうすくなる
  // 内側の砂（曲がりの内側に点）
  const c = curvature(S.P);
  if (!hide) S.P.forEach((p, i) => { if (i === 0 || i === S.P.length - 1 || Math.abs(c[i]) < 0.12) return; const q = S.P[i + 1], r = S.P[i - 1], tx = q[0] - r[0], ty = q[1] - r[1], l = Math.hypot(tx, ty) || 1, s = Math.sign(c[i]); ctx.fillStyle = 'rgba(232,206,140,0.95)'; ctx.beginPath(); ctx.arc(X(p[0] + (-ty / l) * s * 0.9), Y(p[1] + (tx / l) * s * 0.9), sc * 0.55, 0, 7); ctx.fill(); });
  line(S.P, '#2f7fd0', Math.max(2, sc));
  ctx.fillStyle = '#1f2933'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText('流れ →', 8, 6);
  // 断面：真ん中あたりで一番よく曲がっている所
  let k = -1, best = 0; S.P.forEach((p, i) => { if (p[0] > LEN * 0.2 && p[0] < LEN * 0.8 && Math.abs(c[i]) > best) { best = Math.abs(c[i]); k = i; } });
  const y0 = top + 18, h = H - top - 24, w = Math.min(W * 0.6, 360), x0 = (W - w) / 2;
  ctx.fillStyle = '#f7f3ea'; ctx.fillRect(0, top, W, H - top);
  if (k > 0) {
    const p = S.P[k]; ctx.strokeStyle = '#d0402b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X(p[0]), Y(p[1]), sc * 1.6, 0, 7); ctx.stroke(); ctx.lineWidth = 1;
    const outerRight = c[k] > 0, depth = (u) => { const v = outerRight ? u : 1 - u; return h * (0.15 + 0.75 * Math.pow(v, 1.6)) * Math.sin(Math.PI * Math.min(1, Math.max(0, u))) ** 0.5; };
    ctx.fillStyle = '#c9a66b'; ctx.fillRect(x0 - 20, y0, w + 40, h); ctx.fillStyle = '#6fb0e6'; ctx.beginPath(); ctx.moveTo(x0, y0); for (let i = 0; i <= 40; i++) { const u = i / 40; ctx.lineTo(x0 + u * w, y0 + depth(u)); } ctx.lineTo(x0 + w, y0); ctx.fill();
    if (!hide) { ctx.fillStyle = '#1f2933'; for (let i = 1; i < 6; i++) { const u = i / 6, v = outerRight ? u : 1 - u, len = 6 + v * 26; ctx.beginPath(); ctx.arc(x0 + u * w, y0 + 10, Math.max(2, len / 6), 0, 7); ctx.fill(); } ctx.font = '11px sans-serif'; ctx.textAlign = outerRight ? 'right' : 'left'; ctx.fillText('外側：流れが速い・けずられる', outerRight ? x0 + w + 18 : x0 - 18, y0 + h - 14); ctx.textAlign = outerRight ? 'left' : 'right'; ctx.fillText('内側：おそい・砂がたまる', outerRight ? x0 - 18 : x0 + w + 18, y0 + h - 14); }
    ctx.fillStyle = '#1f2933'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.font = '11px sans-serif'; ctx.fillText(hide ? '赤い丸の所の断面。流れが速いのはどっち？' : '赤い丸の所の断面（下流を向いて見た。黒丸 ＝ 流れの速さ）', 6, top + 2);
  }
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', sin = pathLen(S.P) / LEN;
  $('eR').value = state.E; $('eV').textContent = state.E.toFixed(2); $('a0R').value = state.a0; $('a0V').textContent = `${state.a0.toFixed(2)} はば`; $('spR').value = state.speed; $('spV').textContent = `${state.speed} 回`;
  $('playBtn').textContent = anim.running ? '■ 止める' : '▶ 時間を進める';
  $('stats').innerHTML = [['くり返し', `${S.t} 回`], ['蛇行度', hide ? '？' : sin.toFixed(2)], ['三日月湖', hide ? '？' : `${S.cut} こ`], ['川の長さ', `${pathLen(S.P).toFixed(0)} はば`]].map(([k, v]) => `<div class="stat"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
  $('calc').innerHTML = hide ? '時間がたつと、川の形はどうなると思う？' : `蛇行度 ＝ 川にそった長さ ÷ まっすぐの長さ ＝ ${pathLen(S.P).toFixed(1)} ÷ ${LEN} ＝ ${sin.toFixed(2)}（1.5 をこえると「蛇行している」と言うことが多い）<br>三日月湖ができるたびに川は近道をして短くなり、また曲がりが育つ。`;
  redraw();
}
const anim = loop(() => { for (let i = 0; i < state.speed; i++) step(); render(); });
$('playBtn').addEventListener('click', () => { if (anim.running) anim.stop(); else anim.start(); render(); });
$('stepBtn').addEventListener('click', () => { for (let i = 0; i < 100; i++) step(); render(); });
$('newBtn').addEventListener('click', () => { state.seed++; make(); render(); });
$('eR').addEventListener('input', (e) => { state.E = Number(e.target.value); render(); });
$('a0R').addEventListener('input', (e) => { state.a0 = Number(e.target.value); if (S.t === 0) make(); render(); });
$('spR').addEventListener('input', (e) => { state.speed = Number(e.target.value); render(); });
new ResizeObserver(redraw).observe(cv);
make(); render();
window.Steps.init('river-meander', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    anim.stop();
    if (num(v.E) !== null) state.E = num(v.E);
    if (num(v.a0) !== null) state.a0 = num(v.a0);
    if (num(v.seed) !== null) state.seed = num(v.seed);
    if (num(v.run) !== null) { make(); for (let i = 0; i < num(v.run); i++) step(); }
    if (v.play) anim.start();
  }
  render();
});
