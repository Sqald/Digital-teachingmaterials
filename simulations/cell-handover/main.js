'use strict';

/*
 * スマホの基地局の切りかえ（ハンドオーバー）。距離による弱まり＋場所ごとのゆらぎ（正弦波の和）で各基地局の強さを作り、「となりが今より H dB 以上強い状態が T 秒続いたら切りかえる」ルールを 0.1 秒ごとに本当にシミュレーションする。
 */
const { $, canvas, rng, loop, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const BS = [[0.12, 0.3], [0.35, 0.72], [0.58, 0.28], [0.82, 0.7]], COL = ['#1f7ad1', '#e2703a', '#23885b', '#8e44ad'], DT = 0.1, T = 60;
const state = { h: 3, w: 0.5, sig: 4, t: 20, seed: 1, res: null };
const lesson = { answer: 'show' };
const cv = $('cv');
const pos = (t) => [0.04 + (0.92 * t) / T, 0.5 + 0.06 * Math.sin(t / 7)];
function run() {
  const R = rng(state.seed), ph = BS.map(() => Array.from({ length: 4 }, () => [R() * 6.28, 3 + R() * 8])), N = Math.round(T / DT), rs = BS.map(() => new Float32Array(N));
  for (let i = 0; i < N; i++) { const t = i * DT, [x, y] = pos(t); BS.forEach(([bx, by], k) => { const d = Math.max(0.03, Math.hypot(x - bx, y - by)) * 10; let sh = 0; ph[k].forEach(([p, f]) => { sh += Math.sin(f * x * 6.28 + p); }); rs[k][i] = -40 - 35 * Math.log10(d) + (state.sig * sh) / 2; }); }
  const serv = new Int8Array(N); let cur = 0, cand = -1, since = 0, ho = [], weak = 0;
  for (let k = 1; k < BS.length; k++) if (rs[k][0] > rs[cur][0]) cur = k;
  for (let i = 0; i < N; i++) {
    let best = -1; BS.forEach((_, k) => { if (k !== cur && rs[k][i] > rs[cur][i] + state.h && (best < 0 || rs[k][i] > rs[best][i])) best = k; });
    if (best >= 0) { if (best !== cand) { cand = best; since = 0; } since += DT; if (since >= state.w - 1e-9) { ho.push([i * DT, cur, best]); cur = best; cand = -1; since = 0; } } else { cand = -1; since = 0; }
    serv[i] = cur; if (rs[cur][i] < -95) weak += DT;
  }
  const pp = ho.filter((h, j) => j > 0 && h[2] === ho[j - 1][1] && h[0] - ho[j - 1][0] < 5).length;
  return { rs, serv, ho, pp, weak };
}
function draw() {
  const { ctx, W, H } = canvas(cv), R = state.res, hide = lesson.answer !== 'show', mh = H * 0.42, X = (x) => 10 + x * (W - 20), Y = (y) => 6 + y * (mh - 12);
  ctx.fillStyle = '#eef4ea'; ctx.fillRect(10, 6, W - 20, mh - 12);
  ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 3; ctx.beginPath(); for (let t = 0; t <= T; t += 0.5) { const [x, y] = pos(t); if (t) ctx.lineTo(X(x), Y(y)); else ctx.moveTo(X(x), Y(y)); } ctx.stroke(); ctx.lineWidth = 1;
  const i = Math.min(R.serv.length - 1, Math.round(state.t / DT)), [px, py] = pos(state.t);
  BS.forEach(([bx, by], k) => { ctx.fillStyle = COL[k]; ctx.beginPath(); ctx.moveTo(X(bx), Y(by) - 12); ctx.lineTo(X(bx) + 7, Y(by) + 6); ctx.lineTo(X(bx) - 7, Y(by) + 6); ctx.fill(); ctx.font = '700 11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(`基地局 ${k + 1}`, X(bx), Y(by) + 18); });
  if (!hide) { const k = R.serv[i]; ctx.strokeStyle = COL[k]; ctx.lineWidth = 2.5; ctx.setLineDash([5, 3]); ctx.beginPath(); ctx.moveTo(X(BS[k][0]), Y(BS[k][1])); ctx.lineTo(X(px), Y(py)); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1; }
  ctx.fillStyle = COLORS.warm; ctx.fillRect(X(px) - 12, Y(py) - 6, 24, 12);
  // グラフ
  const top = mh + 14, bot = H - 18, lo = -110, hi = -40, GX = (t) => 58 + (t / T) * (W - 68), GY = (v) => bot - ((Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * (bot - top), N = R.serv.length;
  ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; [-100, -80, -60].forEach((v) => { ctx.strokeStyle = '#eef0f2'; ctx.beginPath(); ctx.moveTo(58, GY(v)); ctx.lineTo(W - 10, GY(v)); ctx.stroke(); ctx.fillText(`${v} dBm`, 56, GY(v)); });
  R.rs.forEach((r, k) => { ctx.strokeStyle = COL[k]; ctx.globalAlpha = 0.45; ctx.beginPath(); for (let j = 0; j < N; j += 2) { if (j) ctx.lineTo(GX(j * DT), GY(r[j])); else ctx.moveTo(GX(0), GY(r[0])); } ctx.stroke(); });
  ctx.globalAlpha = 1;
  if (!hide) { ctx.lineWidth = 3; for (let j = 1; j < N; j++) { ctx.strokeStyle = COL[R.serv[j]]; ctx.beginPath(); ctx.moveTo(GX((j - 1) * DT), GY(R.rs[R.serv[j - 1]][j - 1])); ctx.lineTo(GX(j * DT), GY(R.rs[R.serv[j]][j])); ctx.stroke(); } ctx.lineWidth = 1; R.ho.forEach(([t]) => { ctx.strokeStyle = '#1f2933'; ctx.beginPath(); ctx.moveTo(GX(t), bot); ctx.lineTo(GX(t), bot - 8); ctx.stroke(); }); }
  ctx.strokeStyle = '#1f2933'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(GX(state.t), top); ctx.lineTo(GX(state.t), bot); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#5b6672'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText('太い線＝つないでいる基地局の強さ　｜＝切りかえ', W / 2, bot + 3);
}
const redraw = redrawer(draw);
const anim = loop((dt) => { state.t = Math.min(T, state.t + dt / 1000 * 4); renderLite(); if (state.t >= T) { $('playBtn').textContent = '走らせる'; return false; } });
function renderLite() { $('tR').value = state.t; $('tV').textContent = `${state.t.toFixed(1)} 秒`; redraw(); }
function render() {
  state.res = run(); const R = state.res, hide = lesson.answer !== 'show';
  [['h', 'hR', 'hV', 'dB'], ['w', 'wR', 'wV', '秒'], ['sig', 'sR', 'sV', 'dB']].forEach(([k, r, v, u]) => { $(r).value = state[k]; $(v).textContent = `${state[k]} ${u}`; });
  $('sHo').textContent = hide ? '？' : `${R.ho.length} 回`; $('sPp').textContent = hide ? '？' : `${R.pp} 回`; $('sPp').className = `v ${hide ? '' : R.pp ? 'bad' : 'good'}`; $('sWeak').textContent = hide ? '？' : `${R.weak.toFixed(1)} 秒`;
  $('calc').innerHTML = hide ? '予想してから開こう。' : `ルール：となりが ${state.h} dB 以上強い状態が ${state.w} 秒続いたら切りかえる<br>${R.ho.slice(0, 6).map(([t, a, b]) => `${t.toFixed(1)} 秒：基地局 ${a + 1} → ${b + 1}`).join('<br>')}${R.ho.length > 6 ? '<br>…' : ''}<br><span class="note">行ったり来たり＝5 秒以内に元の基地局にもどった回数。弱いまま＝−95 dBm より弱かった時間</span>`;
  renderLite();
}
$('tR').addEventListener('input', (e) => { state.t = Number(e.target.value); renderLite(); });
$('playBtn').addEventListener('click', () => { if (anim.running) { anim.stop(); $('playBtn').textContent = '走らせる'; return; } if (state.t >= T) state.t = 0; anim.start(); $('playBtn').textContent = '止める'; });
$('seedBtn').addEventListener('click', () => { state.seed++; render(); });
[['h', 'hR'], ['w', 'wR'], ['sig', 'sR']].forEach(([k, r]) => $(r).addEventListener('input', (e) => { state[k] = Number(e.target.value); render(); }));
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('cell-handover', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { ['h', 'w', 'sig'].forEach((k) => { if (num(v[k]) !== null) state[k] = num(v[k]); }); }
  render();
});
