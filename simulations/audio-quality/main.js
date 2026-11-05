'use strict';

/*
 * 音質を聞きくらべる（情報Ⅰ (2)）。WebAudio で音を実際に鳴らす。元の音を、指定した標本化周波数で「その間は同じ値」にし（ゼロ次ホールド）、量子化する。
 */
const { $, canvas, range, rng, num } = window.Kit;
const { hideable, redrawer, COLORS, FONT } = window.Plot;
const SR = 44100, DUR = 3;
const FSL = [1000, 2000, 3000, 4000, 6000, 8000, 11025, 16000, 22050, 32000, 44100];
const state = { src: 'music', fs: 8000, bits: 8, orig: null, low: null, q: { x: 0 }, gain: 0.35 };
const lesson = { answer: 'show' };
const cv = $('cv');
let ctxA = null, node = null;
function make(kind) { const n = SR * DUR, a = new Float32Array(n), notes = [261.63, 329.63, 392, 523.25, 392, 329.63, 293.66, 349.23, 440, 587.33, 440, 349.23]; for (let i = 0; i < n; i++) { const t = i / SR; if (kind === 'sine') a[i] = Math.sin(2 * Math.PI * 261.63 * t) * 0.8; else if (kind === 'high') a[i] = Math.sin(2 * Math.PI * 5000 * t) * 0.6; else if (kind === 'sweep') a[i] = Math.sin(2 * Math.PI * (200 * t + (3000 / 3) * t * t)) * 0.7; else { const k = Math.floor(t / 0.25) % notes.length, f = notes[k], local = t % 0.25, env = Math.exp(-local * 6); let s = 0; for (let h = 1; h <= 8; h++) s += Math.sin(2 * Math.PI * f * h * t) / h ** 1.2; a[i] = (s * 0.32 * env) + Math.sin(2 * Math.PI * 130.81 * t) * 0.14; } } return a; }
function degrade(a, fs, bits) { const o = new Float32Array(a.length), hold = SR / fs, L = 2 ** bits; let next = 0, v = 0; for (let i = 0; i < a.length; i++) { if (i >= next) { v = Math.round(((Math.max(-1, Math.min(1, a[i])) + 1) / 2) * (L - 1)) / (L - 1) * 2 - 1; next += hold; } o[i] = v; } return o; }
function render() { state.low = degrade(state.orig, state.fs, state.bits); update(); }
function draw() {
  const { ctx, W, H } = canvas(cv), a = state.orig, b = state.low; if (!a || !b) return;
  const start = Math.floor(SR * 0.3), span = Math.floor(SR * 0.012), Y = (v, top, h) => top + h / 2 - v * (h / 2 - 4);
  const plot = (arr, col, w, top, h) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); for (let x = 0; x < W; x++) { const i = start + Math.floor((x / W) * span), y = Y(arr[i], top, h); if (x) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke(); ctx.lineWidth = 1; };
  ctx.strokeStyle = '#e6e9ed'; ctx.beginPath(); ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); ctx.stroke();
  plot(a, '#a9c8e6', 2, 0, H); plot(b, COLORS.warm, 2, 0, H);
  ctx.fillStyle = COLORS.soft; ctx.font = `11px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText('青：もとの音　橙：変えた音（12 ミリ秒分を拡大）', 6, 14);
}
const redraw = redrawer(draw);
const fsIdx = (fs) => { let b = 0; FSL.forEach((v, i) => { if (Math.abs(v - fs) < Math.abs(FSL[b] - fs)) b = i; }); return b; };
function update() {
  $('fsR').max = FSL.length - 1; $('fsR').value = fsIdx(state.fs); $('fsV').textContent = `${state.fs} Hz`; $('bR').value = state.bits; $('bV').textContent = `${state.bits} bit`;
  const r = state.fs * state.bits, hidden = lesson.answer !== 'show';
  $('rate').textContent = `${(r / 8 / 1000).toFixed(1)} KB/秒`; hideable($('minute'), `${((r * 60) / 8 / 1e6).toFixed(2)} MB`, hidden);
  hideable($('vs'), `${((44100 * 16) / r).toFixed(1)} 分の 1`, hidden); hideable($('ny'), `${state.fs / 2} Hz`, hidden);
  $('calc').innerHTML = `データ量 ＝ ${state.fs} 回/秒 × ${state.bits} ビット ＝ ${r.toLocaleString('ja-JP')} ビット/秒（モノラル）<br>段階の数 ＝ 2<sup>${state.bits}</sup> ＝ ${(2 ** state.bits).toLocaleString('ja-JP')} 段階`;
  redraw();
}
function play(arr) { stop(); ctxA = ctxA || new (window.AudioContext || window.webkitAudioContext)({ sampleRate: SR }); ctxA.resume?.(); const buf = ctxA.createBuffer(1, arr.length, SR); buf.copyToChannel(arr, 0); const s = ctxA.createBufferSource(), g = ctxA.createGain(); g.gain.value = state.gain; s.buffer = buf; s.connect(g).connect(ctxA.destination); s.start(); node = s; }
function stop() { try { node?.stop(); } catch { /* 止まっている */ } node = null; }
$('playOrig').addEventListener('click', () => play(state.orig)); $('playLow').addEventListener('click', () => play(state.low)); $('stopBtn').addEventListener('click', stop);
$('srcSel').addEventListener('change', (e) => { state.src = e.target.value; state.orig = make(state.src); render(); });
$('fsR').addEventListener('input', (e) => { state.fs = FSL[Math.round(Number(e.target.value))]; render(); });
document.querySelectorAll('[data-fs]').forEach((b) => b.addEventListener('click', () => { state.fs = Number(b.dataset.fs); render(); }));
range('bR', (v) => { state.bits = Math.round(v); render(); });
$('fileIn').addEventListener('change', async (e) => { const f = e.target.files[0]; if (!f) return; ctxA = ctxA || new (window.AudioContext || window.webkitAudioContext)({ sampleRate: SR }); try { const buf = await ctxA.decodeAudioData(await f.arrayBuffer()); state.orig = buf.getChannelData(0).slice(0, SR * 15); render(); } catch { $('calc').textContent = 'この音声は読めませんでした。'; } });
let R = rng(9);
const quiz = () => { state.q.x = R() < 0.5 ? 0 : 1; state.q.fs = R.pick([4000, 6000, 8000, 11025]); state.q.bits = R.pick([6, 8, 10]); state.q.low = degrade(state.orig, state.q.fs, state.q.bits); $('tRes').textContent = ''; };
$('tA').addEventListener('click', () => { if (!state.q.low) quiz(); play(state.q.x === 0 ? state.orig : state.q.low); });
$('tB').addEventListener('click', () => { if (!state.q.low) quiz(); play(state.q.x === 1 ? state.orig : state.q.low); });
const ans = (k) => { if (!state.q.low) quiz(); $('tRes').innerHTML = `${k === state.q.x ? '<span class="pill ok">正解！</span>' : '<span class="pill warn">はずれ</span>'} 変えた音は ${state.q.fs} Hz・${state.q.bits} ビットでした。`; };
$('ansA').addEventListener('click', () => ans(0)); $('ansB').addEventListener('click', () => ans(1)); $('tNew').addEventListener('click', quiz);
new ResizeObserver(redraw).observe(cv);
state.orig = make('music'); render();
window.Steps.init('audio-quality', (v, { entered }) => {
  if (entered) { if (v.src) { state.src = v.src; $('srcSel').value = v.src; state.orig = make(v.src); } if (num(v.fs)) state.fs = num(v.fs); if (num(v.bits)) state.bits = num(v.bits); render(); }
  lesson.answer = v.answer;
  update();
});
