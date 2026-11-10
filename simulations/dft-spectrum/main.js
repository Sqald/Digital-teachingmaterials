'use strict';

/*
 * 音を周波数に分ける（離散フーリエ変換）。1 周期を N ＝ 128 点で表す。
 *   k 番目の成分：a_k ＝ (2/N)Σ x_n cos(2πkn/N)、b_k ＝ (2/N)Σ x_n sin(2πkn/N)、大きさ ＝ √(a_k² ＋ b_k²)（k ＝ 1〜63、k ＝ 0 は平均）
 *   作り直し：大きさが大きい順に K 個の成分だけで x_n ＝ a₀/2 ＋ Σ (a_k cos ＋ b_k sin)
 * 鳴らす音は、1 周期の波を Web Audio の PeriodicWave（成分の係数）で作る。音量は小さめ。
 */
const { $, canvas, seg, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const N = 128, KMAX = 63;
const state = { wave: 'mix', a: { 1: 1, 2: 0, 3: 0.33, 5: 0.2 }, K: 3, sel: 3, f: 220, drawn: new Array(N).fill(0) };
const lesson = { answer: 'show' };
const cv = $('cv');
function signal() {
  const x = new Array(N);
  for (let n = 0; n < N; n++) {
    const t = n / N;
    if (state.wave === 'mix') x[n] = [1, 2, 3, 5].reduce((s, k) => s + state.a[k] * Math.sin(2 * Math.PI * k * t), 0);
    else if (state.wave === 'square') x[n] = t < 0.5 ? 1 : -1;
    else if (state.wave === 'saw') x[n] = 1 - 2 * t;
    else if (state.wave === 'tri') x[n] = t < 0.25 ? 4 * t : t < 0.75 ? 2 - 4 * t : 4 * t - 4;
    else x[n] = state.drawn[n];
  }
  return x;
}
function dft(x) { const a = [], b = []; for (let k = 0; k <= KMAX; k++) { let s = 0, c = 0; for (let n = 0; n < N; n++) { s += x[n] * Math.cos((2 * Math.PI * k * n) / N); c += x[n] * Math.sin((2 * Math.PI * k * n) / N); } a.push((2 / N) * s); b.push((2 / N) * c); } return { a, b, mag: a.map((v, k) => (k ? Math.hypot(v, b[k]) : Math.abs(v / 2))) }; }
function rebuild(F, K) { const order = F.mag.map((m, k) => [m, k]).filter(([, k]) => k > 0).sort((p, q) => q[0] - p[0]).slice(0, K).map(([, k]) => k), keep = new Set(order); const y = new Array(N).fill(F.a[0] / 2); for (let n = 0; n < N; n++) for (const k of keep) y[n] += F.a[k] * Math.cos((2 * Math.PI * k * n) / N) + F.b[k] * Math.sin((2 * Math.PI * k * n) / N); return { y, keep }; }
let geo = null;
function draw() {
  const { ctx, W, H } = canvas(cv); if (W < 40) return;
  const hide = lesson.answer !== 'show', x = signal(), F = dft(x), Rb = rebuild(F, state.K), top = H * 0.48, L = 36, R = W - 10, X = (n) => L + (n / N) * (R - L), Y = (v) => top / 2 - v * (top / 2 - 14) / 1.6;
  geo = { L, R, top, X, Y };
  ctx.strokeStyle = '#e6e9ed'; ctx.beginPath(); ctx.moveTo(L, Y(0)); ctx.lineTo(R, Y(0)); ctx.stroke(); ctx.strokeStyle = '#5b6672'; ctx.strokeRect(L, 4, R - L, top - 8);
  const line = (arr, col, w) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); arr.forEach((v, n) => (n ? ctx.lineTo(X(n), Y(v)) : ctx.moveTo(X(n), Y(v)))); ctx.lineTo(X(N), Y(arr[0])); ctx.stroke(); ctx.lineWidth = 1; };
  line(x, '#9aa5b1', 2.5); if (!hide) line(Rb.y, COLORS.red, 1.8);
  // 調べている成分の波
  if (!hide) { const k = state.sel; ctx.setLineDash([3, 3]); line(Array.from({ length: N }, (_, n) => F.a[k] * Math.cos((2 * Math.PI * k * n) / N) + F.b[k] * Math.sin((2 * Math.PI * k * n) / N)), COLORS.second, 1.2); ctx.setLineDash([]); }
  ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'left'; ctx.fillText(state.wave === 'draw' ? 'ここをなぞって波をかこう' : '1 周期', L + 4, 16);
  // スペクトル
  const kshow = 32, mx = Math.max(0.1, ...F.mag.slice(1, kshow + 1));
  const ch = window.Kit.chart(ctx, { x: 0, y: top, w: W, h: H - top }, { x: [0.5, kshow + 0.5], y: [0, mx * 1.15], xLabel: '何倍音か', yLabel: '成分の大きさ', xTicks: 4, padL: 36 });
  for (let k = 1; k <= kshow; k++) { const bw = ((ch.x1 - ch.x0) / kshow) * 0.7; ctx.fillStyle = hide ? '#c9ced6' : Rb.keep.has(k) ? COLORS.red : k === state.sel ? COLORS.second : COLORS.main; if (hide && k !== state.sel) continue; ctx.fillRect(ch.X(k) - bw / 2, ch.Y(F.mag[k]), bw, ch.y0 - ch.Y(F.mag[k])); }
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', x = signal(), F = dft(x), Rb = rebuild(F, state.K), k = state.sel;
  [1, 2, 3, 5].forEach((h) => { $(`a${h}R`).value = state.a[h]; $(`a${h}V`).textContent = state.a[h].toFixed(2); });
  $('kR').value = state.K; $('kV').textContent = `${state.K} こ`; $('selR').value = k; $('selV').textContent = `${k} 倍音`; $('fR').value = state.f; $('fV').textContent = `${state.f} Hz`;
  const err = Math.sqrt(x.reduce((s, v, n) => s + (v - Rb.y[n]) ** 2, 0) / N), pow = Math.sqrt(x.reduce((s, v) => s + v * v, 0) / N) || 1;
  const big = F.mag.map((m, i) => [m, i]).filter(([m, i]) => i > 0 && m > 0.02).sort((p, q) => q[0] - p[0]).slice(0, 5).map(([m, i]) => `${i} 倍音 ${m.toFixed(2)}`).join('、');
  $('stats').innerHTML = [['大きい成分', hide ? '？' : big || 'なし'], ['使った成分', `${state.K} こ`], ['作り直しのずれ', hide ? '？' : `${((err / pow) * 100).toFixed(1)}%`]].map(([a, b]) => `<div class="stat"><span class="k">${a}</span><span class="v" style="font-size:0.95rem">${b}</span></div>`).join('');
  const terms = [0, 1, 2].map((n) => `${x[n].toFixed(2)}×sin(2π·${k}·${n}/128)`).join(' ＋ ');
  $('calc').innerHTML = hide ? 'この波には、どの高さの成分がふくまれていると思う？' : `${k} 倍音の成分：b ＝ (2/128) × (${terms} ＋ …) ＝ ${F.b[k].toFixed(3)}、a（cos のほう）＝ ${F.a[k].toFixed(3)} → 大きさ ${F.mag[k].toFixed(3)}<br>${state.wave === 'square' ? '矩形波は奇数倍音だけで、n 倍音の大きさは 1/n に比例（4/π × 1/n）。' : state.wave === 'saw' ? 'のこぎり波は全部の倍音をふくみ、大きさは 1/n に比例。' : state.wave === 'tri' ? '三角波は奇数倍音だけで、大きさは 1/n² に比例（早く小さくなるので、やわらかい音）。' : 'となりの点ごとに、波の値とその速さで回る波をかけて足していく。'}<br>大きい順に ${state.K} こだけで作り直すと、ずれは ${((err / pow) * 100).toFixed(1)}%`;
  redraw();
}
// 音
let ac = null, osc = null, gain = null;
function play(useK) {
  try {
    stop(); ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
    const F = dft(signal()), keep = useK ? rebuild(F, state.K).keep : null, re = new Float32Array(KMAX + 1), im = new Float32Array(KMAX + 1);
    for (let k = 1; k <= KMAX; k++) if (!keep || keep.has(k)) { re[k] = F.a[k]; im[k] = F.b[k]; }
    osc = ac.createOscillator(); osc.setPeriodicWave(ac.createPeriodicWave(re, im)); osc.frequency.value = state.f; gain = ac.createGain(); gain.gain.setValueAtTime(0, ac.currentTime); gain.gain.linearRampToValueAtTime(0.08, ac.currentTime + 0.05); gain.gain.setValueAtTime(0.08, ac.currentTime + 1.4); gain.gain.linearRampToValueAtTime(0, ac.currentTime + 1.6);
    osc.connect(gain).connect(ac.destination); osc.start(); osc.stop(ac.currentTime + 1.65);
  } catch (e) { /* 音が出ない環境 */ }
}
function stop() { try { if (osc) osc.stop(); } catch (e) { /* もう止まっている */ } osc = null; }
const setWave = seg('waveSeg', (v) => { state.wave = v; if (v === 'draw' && state.drawn.every((d) => d === 0)) state.drawn = Array.from({ length: N }, (_, n) => Math.sin((2 * Math.PI * n) / N)); render(); });
[1, 2, 3, 5].forEach((h) => $(`a${h}R`).addEventListener('input', (e) => { state.a[h] = Number(e.target.value); if (state.wave !== 'mix') { state.wave = 'mix'; setWave('mix'); } render(); }));
[['K', 'kR'], ['sel', 'selR'], ['f', 'fR']].forEach(([k, id]) => $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); render(); }));
$('playBtn').addEventListener('click', () => play(false)); $('play2Btn').addEventListener('click', () => play(true)); $('stopBtn').addEventListener('click', stop);
let drawing = false, lastN = null;
function pen(e) {
  if (!geo) return; const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top; if (py > geo.top) return;
  const n = Math.max(0, Math.min(N - 1, Math.round(((px - geo.L) / (geo.R - geo.L)) * N))), v = Math.max(-1.5, Math.min(1.5, ((geo.top / 2 - py) * 1.6) / (geo.top / 2 - 14)));
  if (state.wave !== 'draw') { state.wave = 'draw'; setWave('draw'); }
  if (lastN === null) state.drawn[n] = v; else { const [a, b] = lastN < n ? [lastN, n] : [n, lastN]; for (let i = a; i <= b; i++) state.drawn[i] = v; }
  lastN = n; render();
}
cv.addEventListener('pointerdown', (e) => { drawing = true; lastN = null; pen(e); });
cv.addEventListener('pointermove', (e) => { if (drawing) pen(e); });
window.addEventListener('pointerup', () => { drawing = false; lastN = null; });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('dft-spectrum', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    if (['mix', 'square', 'saw', 'tri', 'draw'].includes(v.wave)) { state.wave = v.wave; setWave(v.wave); if (v.wave === 'draw' && state.drawn.every((d) => d === 0)) state.drawn = Array.from({ length: N }, (_, n) => Math.sin((2 * Math.PI * n) / N)); }
    if (num(v.K) !== null) state.K = num(v.K);
    if (num(v.sel) !== null) state.sel = num(v.sel);
  }
  render();
});
