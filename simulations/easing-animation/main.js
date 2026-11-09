'use strict';

/*
 * アニメーションの動き（イージング）。3 次ベジェ曲線（制御点 2 つ、ドラッグ可）の x(s) ＝ t を二分法で本当に解いて y を求めるほか、はずむ動き（バウンド）の式も使う。等しい時間ごとのボールの位置、一番速いとき（傾きの最大）、行きすぎの割合を計算する。
 */
const { $, canvas, loop, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const PRE = [['一定（リニア）', [0, 0, 1, 1]], ['だんだん速く', [0.42, 0, 1, 1]], ['だんだんゆっくり', [0, 0, 0.58, 1]], ['ゆっくり・速く・ゆっくり', [0.42, 0, 0.58, 1]], ['行きすぎてもどる', [0.34, 1.56, 0.64, 1]], ['はずむ', 'bounce']];
const state = { p: [0.42, 0, 0.58, 1], bounce: false, t: 0.5, dur: 1, cmp: true, drag: -1 };
const lesson = { answer: 'show' };
const cv = $('cv');
const bz = (a, b, s) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3;
function ease(t) {
  if (state.bounce) { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) { t -= 1.5 / d; return n * t * t + 0.75; } if (t < 2.5 / d) { t -= 2.25 / d; return n * t * t + 0.9375; } t -= 2.625 / d; return n * t * t + 0.984375; }
  const [x1, y1, x2, y2] = state.p; let lo = 0, hi = 1; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (bz(x1, x2, m) < t) lo = m; else hi = m; } return bz(y1, y2, (lo + hi) / 2);
}
function stats() { let mv = 0, at = 0, mx = 0; const N = 400; for (let i = 0; i < N; i++) { const a = ease(i / N), b = ease((i + 1) / N), v = (b - a) * N; if (Math.abs(v) > mv) { mv = Math.abs(v); at = i / N; } mx = Math.max(mx, b); } return { mv, at, over: Math.max(0, mx - 1) }; }
let G = null;
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', sz = Math.min(W * 0.48, H) - 40, L = 34, T = 20 + sz * 0.25, X = (t) => L + t * sz, Y = (y) => T + sz * 0.75 - y * sz * 0.75; G = { X, Y, L, T, sz };
  ctx.strokeStyle = '#eef0f2'; for (let i = 0; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(X(i / 4), Y(-0.3)); ctx.lineTo(X(i / 4), Y(1.6)); ctx.stroke(); }
  ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(1), Y(0)); ctx.moveTo(X(0), Y(-0.3)); ctx.lineTo(X(0), Y(1.6)); ctx.stroke(); ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(X(0), Y(1)); ctx.lineTo(X(1), Y(1)); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; ctx.fillText('1', X(0) - 4, Y(1) + 3); ctx.fillText('0', X(0) - 4, Y(0) + 3); ctx.textAlign = 'center'; ctx.fillText('時刻 →', X(0.5), Y(-0.3) + 12); ctx.save(); ctx.translate(10, Y(0.5)); ctx.rotate(-Math.PI / 2); ctx.fillText('進んだ割合', 0, 0); ctx.restore();
  if (state.cmp) { ctx.strokeStyle = '#c4ccd4'; ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(1), Y(1)); ctx.stroke(); }
  ctx.strokeStyle = COLORS.main; ctx.lineWidth = 2.5; ctx.beginPath(); for (let i = 0; i <= 200; i++) { const t = i / 200; if (i) ctx.lineTo(X(t), Y(ease(t))); else ctx.moveTo(X(t), Y(ease(t))); } ctx.stroke(); ctx.lineWidth = 1;
  if (!state.bounce) { const [x1, y1, x2, y2] = state.p; ctx.strokeStyle = COLORS.warm; ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(x1), Y(y1)); ctx.moveTo(X(1), Y(1)); ctx.lineTo(X(x2), Y(y2)); ctx.stroke(); ctx.fillStyle = COLORS.warm; [[x1, y1], [x2, y2]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(X(x), Y(y), 7, 0, 7); ctx.fill(); }); }
  ctx.fillStyle = '#1f2933'; ctx.beginPath(); ctx.arc(X(state.t), Y(ease(state.t)), 4, 0, 7); ctx.fill();
  // 右：レーン
  const RL = W * 0.55, RR = W - 20, lane = (y, f, col, lbl) => { ctx.strokeStyle = '#c4ccd4'; ctx.beginPath(); ctx.moveTo(RL, y); ctx.lineTo(RR, y); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'left'; ctx.fillText(lbl, RL, y - 16); if (!hide) for (let i = 0; i <= 10; i++) { ctx.fillStyle = 'rgba(31,41,51,0.18)'; ctx.beginPath(); ctx.arc(RL + f(i / 10) * (RR - RL), y, 4, 0, 7); ctx.fill(); } ctx.fillStyle = col; ctx.beginPath(); ctx.arc(RL + f(state.t) * (RR - RL), y, 11, 0, 7); ctx.fill(); };
  lane(H * 0.35, ease, COLORS.main, 'この動き（うすい点は 0.1 ごとの位置）'); if (state.cmp) lane(H * 0.72, (t) => t, '#9aa5b1', '一定の速さ');
}
const redraw = redrawer(draw);
let t0 = 0;
const anim = loop((dt) => { state.t = Math.min(1, state.t + dt / 1000 / state.dur); render(); if (state.t >= 1) { $('playBtn').textContent = '動かす'; return false; } });
function render() {
  const hide = lesson.answer !== 'show', S = stats(), [x1, y1, x2, y2] = state.p;
  $('tR').value = state.t; $('tV').textContent = `${(state.t * state.dur).toFixed(2)} 秒`; $('dR').value = state.dur; $('dV').textContent = `${state.dur.toFixed(2)} 秒`; $('cmpC').checked = state.cmp;
  $('sV').textContent = hide ? '？' : `一定の ${S.mv.toFixed(2)} 倍`; $('sO').textContent = hide ? '？' : `${(S.over * 100).toFixed(0)}%`;
  $('calc').innerHTML = hide ? 'どんな動きになる？ 予想してから開こう。' : `${state.bounce ? 'はずむ動き：t の区間ごとに、放物線（7.5625 × t²）を 4 つつなげた式' : `CSS で書くと<br>transition-timing-function:<br>　cubic-bezier(${[x1, y1, x2, y2].map((v) => +v.toFixed(2)).join(', ')});`}<br>時刻 ${state.t.toFixed(2)} → 進んだ割合 ${ease(state.t).toFixed(3)}<br>一番速いのは時刻 ${S.at.toFixed(2)} のあたり（グラフのかたむきが一番急）`;
  redraw();
}
$('pre').innerHTML = PRE.map(([n], i) => `<button class="btn" data-p="${i}">${n}</button>`).join('');
function usePre(i) { const p = PRE[i][1]; if (p === 'bounce') state.bounce = true; else { state.bounce = false; state.p = p.slice(); } }
$('pre').addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (!b) return; usePre(Number(b.dataset.p)); state.t = 0; anim.start(); $('playBtn').textContent = '止める'; render(); });
$('playBtn').addEventListener('click', () => { if (anim.running) { anim.stop(); $('playBtn').textContent = '動かす'; return; } if (state.t >= 1) state.t = 0; anim.start(); $('playBtn').textContent = '止める'; });
$('tR').addEventListener('input', (e) => { anim.stop(); $('playBtn').textContent = '動かす'; state.t = Number(e.target.value); render(); });
$('dR').addEventListener('input', (e) => { state.dur = Number(e.target.value); render(); });
$('cmpC').addEventListener('change', (e) => { state.cmp = e.target.checked; render(); });
const pt = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left - G.L) / G.sz, (G.T + G.sz * 0.75 - (e.clientY - r.top)) / (G.sz * 0.75)]; };
cv.addEventListener('pointerdown', (e) => { if (!G || state.bounce) return; const [x, y] = pt(e), d = [0, 1].map((k) => Math.hypot((x - state.p[k * 2]) * G.sz, (y - state.p[k * 2 + 1]) * G.sz * 0.75)); const k = d[0] < d[1] ? 0 : 1; if (d[k] < 24) { state.drag = k; cv.setPointerCapture(e.pointerId); } });
cv.addEventListener('pointermove', (e) => { if (state.drag < 0) return; const [x, y] = pt(e); state.p[state.drag * 2] = Math.max(0, Math.min(1, +x.toFixed(2))); state.p[state.drag * 2 + 1] = Math.max(-0.3, Math.min(1.6, +y.toFixed(2))); render(); });
cv.addEventListener('pointerup', () => { state.drag = -1; });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('easing-animation', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { anim.stop(); $('playBtn').textContent = '動かす'; if (num(v.pre)) usePre(Math.max(0, Math.min(PRE.length - 1, Math.round(num(v.pre)) - 1))); if (num(v.dur)) state.dur = num(v.dur); if (num(v.t) !== null) state.t = Math.max(0, Math.min(1, num(v.t))); }
  render();
});
