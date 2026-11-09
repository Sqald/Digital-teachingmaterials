'use strict';

/*
 * ビデオ通話がとぎれる理由（ジッターバッファ）。20 ms ごとのパケットに、基本の遅れ 50 ms＋ゆらぎ（指数分布と、ときどきの大きな遅れ）を足して届く時刻を作り、「送った時刻＋50＋ためる時間」に再生できたかを本当に数える。音は、とぎれたパケットの所を無音にして作る。
 */
const { $, canvas, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const N = 150, P = 20, BASE = 50;
const state = { jit: 30, buf: 40, seed: 1, arr: [] };
const lesson = { answer: 'show' };
const cv = $('cv'), cv2 = $('cv2');
function gen() { const R = rng(state.seed); state.arr = Array.from({ length: N }, (_, i) => { let d = BASE - state.jit * Math.log(1 - R() * 0.999) * 0.6; if (R() < 0.04) d += state.jit * 2.5; return i * P + d; }); }
const lossAt = (b) => state.arr.filter((a, i) => a > i * P + BASE + b).length;
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', show = 40, span = show * P + BASE + 300, X = (t) => 10 + (t / span) * (W - 20), ys = H * 0.2, ya = H * 0.7;
  ctx.fillStyle = '#5b6672'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('送った', 10, ys - 12); ctx.fillText('届いた', 10, ya + 22);
  for (let i = 0; i < show; i++) { const s = i * P, a = state.arr[i], play = s + BASE + state.buf, late = a > play; ctx.fillStyle = COLORS.main; ctx.fillRect(X(s), ys, Math.max(2, X(P) - X(0) - 1), 10); ctx.strokeStyle = 'rgba(155,165,177,0.6)'; ctx.beginPath(); ctx.moveTo(X(s), ys + 10); ctx.lineTo(X(a), ya); ctx.stroke(); ctx.fillStyle = hide ? COLORS.warm : late ? '#c0392b' : COLORS.warm; ctx.fillRect(X(a), ya, Math.max(2, X(P) - X(0) - 1), 10); if (!hide) { ctx.strokeStyle = '#23885b'; ctx.beginPath(); ctx.moveTo(X(play), ya - 6); ctx.lineTo(X(play), ya + 16); ctx.stroke(); } }
  ctx.fillStyle = '#5b6672'; ctx.textAlign = 'right'; ctx.fillText('はじめの 40 パケット（0.8 秒）　緑の線＝再生する時刻', W - 10, H - 14);
  // 2 つ目の図
  const g = canvas(cv2), c2 = g.ctx, W2 = g.W, H2 = g.H, L = 40, B = H2 - 20, XB = (b) => L + (b / 300) * (W2 - L - 10), YL = (v) => B - v * (B - 10);
  c2.strokeStyle = '#5b6672'; c2.beginPath(); c2.moveTo(L, 10); c2.lineTo(L, B); c2.lineTo(W2 - 10, B); c2.stroke();
  c2.fillStyle = '#5b6672'; c2.font = '10px sans-serif'; c2.textAlign = 'center'; c2.textBaseline = 'top'; [0, 100, 200, 300].forEach((b) => c2.fillText(`${b} ms`, XB(b), B + 3)); c2.textAlign = 'right'; c2.textBaseline = 'middle'; c2.fillText('100%', L - 3, YL(1)); c2.fillText('0%', L - 3, YL(0));
  if (!hide) { c2.strokeStyle = '#c0392b'; c2.lineWidth = 2; c2.beginPath(); for (let b = 0; b <= 300; b += 5) { const y = YL(lossAt(b) / N); if (b) c2.lineTo(XB(b), y); else c2.moveTo(XB(b), y); } c2.stroke(); c2.lineWidth = 1; c2.fillStyle = '#c0392b'; c2.textAlign = 'right'; c2.textBaseline = 'top'; c2.fillText('とぎれる割合', W2 - 12, 12); }
  c2.strokeStyle = '#1f2933'; c2.setLineDash([3, 3]); c2.beginPath(); c2.moveTo(XB(state.buf), 10); c2.lineTo(XB(state.buf), B); c2.stroke(); c2.setLineDash([]);
}
const redraw = redrawer(draw);
function render() {
  gen(); const hide = lesson.answer !== 'show', loss = lossAt(state.buf), lat = BASE + state.buf + 30;
  $('jR').value = state.jit; $('jV').textContent = `${state.jit} ms`; $('bR').value = state.buf; $('bV').textContent = `${state.buf} ms`;
  $('sLoss').textContent = hide ? '？' : `${((loss / N) * 100).toFixed(1)}%`; $('sLoss').className = `v ${hide ? '' : loss / N < 0.02 ? 'good' : 'bad'}`;
  $('sLat').textContent = hide ? '？' : `${lat} ms`; $('sLat').className = `v ${hide ? '' : lat > 150 ? 'bad' : 'good'}`;
  const sorted = state.arr.map((a, i) => a - i * P - BASE).sort((a, b) => a - b), p98 = sorted[Math.floor(N * 0.98)];
  $('calc').innerHTML = hide ? '予想してから開こう。' : `再生する時刻 ＝ 送った時刻 ＋ 基本の遅れ ${BASE} ms ＋ ためる時間 ${state.buf} ms<br>これよりおそく届いたパケット：${loss} 個 ÷ 150 個 ＝ ${((loss / N) * 100).toFixed(1)}%<br>口から耳まで ＝ 録音と圧縮 30 ＋ ${BASE} ＋ ${state.buf} ＝ ${lat} ms（片道）<br><span class="note">98% のパケットが間に合うには、ためる時間 ${Math.ceil(p98 / 5) * 5} ms くらい</span>`;
  redraw();
}
let AC = null, nd = null;
function play(buf) { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)({ sampleRate: 16000 }); AC.resume?.(); nd?.stop(); const n = N * P * 16, b = AC.createBuffer(1, n, 16000), d = b.getChannelData(0); for (let i = 0; i < N; i++) { if (state.arr[i] > i * P + BASE + buf) continue; for (let k = 0; k < P * 16; k++) { const t = (i * P * 16 + k) / 16000, f = 180 + 60 * Math.sin(t * 3); d[i * P * 16 + k] = 0.2 * (Math.sin(2 * Math.PI * f * t) + 0.5 * Math.sin(4 * Math.PI * f * t)) * (0.6 + 0.4 * Math.sin(t * 9)); } } nd = AC.createBufferSource(); nd.buffer = b; nd.connect(AC.destination); nd.start(); } catch { /* 音が出せない */ } }
$('playRaw').addEventListener('click', () => play(0));
$('playBuf').addEventListener('click', () => play(state.buf));
$('newBtn').addEventListener('click', () => { state.seed++; render(); });
$('jR').addEventListener('input', (e) => { state.jit = Math.round(Number(e.target.value)); render(); });
$('bR').addEventListener('input', (e) => { state.buf = Math.round(Number(e.target.value)); render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('jitter-buffer', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (num(v.jit) !== null) state.jit = num(v.jit); if (num(v.buf) !== null) state.buf = num(v.buf); }
  render();
});
