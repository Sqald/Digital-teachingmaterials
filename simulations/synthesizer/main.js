'use strict';

/*
 * シンセサイザーで音をつくる（身近な技術）。Web Audio の発振器・フィルタ・音量の時間変化で本当に音を出す。図は、波形ごとの倍音の理論の強さに、2 次ローパスの周波数特性をかけて描く。
 */
const { $, canvas, seg, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const PRESETS = { custom: ['自分で作る'], piano: ['ピアノ風', 'triangle', 0.005, 0.6, 0.15, 0.6, 3000, 0.7], organ: ['オルガン風', 'sine', 0.02, 0.05, 1, 0.08, 6000, 0.7], bass: ['ベース', 'sawtooth', 0.01, 0.3, 0.4, 0.15, 400, 6], chip: ['ゲーム機の音（8 ビット風）', 'square', 0, 0.1, 0.7, 0.05, 12000, 0.7], strings: ['ストリングス風', 'sawtooth', 0.4, 0.3, 0.8, 0.8, 2500, 1], flute: ['ふえ風', 'sine', 0.08, 0.1, 0.8, 0.2, 2000, 0.7] };
const state = { wave: 'sawtooth', a: 0.01, d: 0.3, s: 0.6, r: 0.4, fc: 3000, q: 1, oct: 0, last: 69, down: new Map() };
const lesson = { answer: 'show' };
const cv = $('cv');
const KEYS = 'awsedftgyhujk';
const NOTES = ['ド', 'ド#', 'レ', 'レ#', 'ミ', 'ファ', 'ファ#', 'ソ', 'ソ#', 'ラ', 'ラ#', 'シ'];
const freq = (n) => 440 * 2 ** ((n - 69) / 12);
// 倍音 k（1, 2, 3…）の強さ
function harm(wave, k) { if (wave === 'sine') return k === 1 ? 1 : 0; if (wave === 'square') return k % 2 ? 1 / k : 0; if (wave === 'sawtooth') return 1 / k; return k % 2 ? 1 / (k * k) : 0; }
const lp = (f) => 1 / Math.sqrt((1 - (f / state.fc) ** 2) ** 2 + (f / (state.fc * state.q)) ** 2);
let AC = null;
function ac() { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume?.(); return AC; } catch { return null; } }
function noteOn(n) {
  state.last = n; const a = ac(); highlight(); render();
  if (!a || state.down.has(n)) return;
  const o = a.createOscillator(), f = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime;
  o.type = state.wave; o.frequency.value = freq(n); f.type = 'lowpass'; f.frequency.value = state.fc; f.Q.value = state.q;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.25, t + Math.max(0.003, state.a)); g.gain.linearRampToValueAtTime(0.25 * state.s, t + Math.max(0.003, state.a) + Math.max(0.003, state.d));
  o.connect(f).connect(g).connect(a.destination); o.start();
  state.down.set(n, { o, g });
}
function noteOff(n) {
  const v = state.down.get(n); if (!v) return; state.down.delete(n); highlight();
  const a = ac(), t = a.currentTime; v.g.gain.cancelScheduledValues(t); v.g.gain.setValueAtTime(v.g.gain.value, t); v.g.gain.linearRampToValueAtTime(0, t + Math.max(0.01, state.r)); v.o.stop(t + Math.max(0.01, state.r) + 0.05);
}
function highlight() { $('kb').querySelectorAll('[data-n]').forEach((k) => k.classList.toggle('on', state.down.has(Number(k.dataset.n)) || (!state.down.size && Number(k.dataset.n) === state.last))); }
function buildKb() {
  const base = 60 + 12 * state.oct, whites = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16], blacks = [1, 3, 6, 8, 10, 13, 15], ww = 100 / whites.length;
  $('kb').innerHTML = whites.map((s, i) => `<div class="w" data-n="${base + s}" style="left:${i * ww}%;width:${ww}%">${NOTES[s % 12]}${s === 12 ? '' : ''}</div>`).join('') + blacks.map((s) => { const i = whites.indexOf(s - 1); return `<div class="b" data-n="${base + s}" style="left:${(i + 0.65) * ww}%;width:${ww * 0.7}%"></div>`; }).join('');
  highlight();
}
function draw() {
  const { ctx, W, H } = canvas(cv), f0 = freq(state.last), w3 = W / 3 - 8;
  ctx.font = '11px sans-serif'; ctx.fillStyle = COLORS.ink; ctx.textBaseline = 'top'; ctx.textAlign = 'left';
  // 波形：倍音を 40 個まで足す
  ctx.fillText('波の形（フィルタのあと、2 周期）', 4, 2);
  const amps = Array.from({ length: 40 }, (_, i) => harm(state.wave, i + 1) * lp(f0 * (i + 1)));
  const ph = (k) => (state.wave === 'triangle' ? ((k - 1) / 2) % 2 ? Math.PI : 0 : 0);
  const ys = []; let mx = 0.001; for (let p = 0; p <= 200; p++) { const t = (p / 200) * 4 * Math.PI; let v = 0; amps.forEach((a, i) => { v += a * Math.sin((i + 1) * t + ph(i + 1)); }); ys.push(v); mx = Math.max(mx, Math.abs(v)); }
  const m = H / 2 + 6; ctx.strokeStyle = '#e6e9ed'; ctx.beginPath(); ctx.moveTo(4, m); ctx.lineTo(4 + w3, m); ctx.stroke();
  ctx.strokeStyle = COLORS.main; ctx.lineWidth = 2; ctx.beginPath(); ys.forEach((v, p) => { const x = 4 + (p / 200) * w3, y = m - (v / mx) * (H / 2 - 22); if (p) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.stroke(); ctx.lineWidth = 1;
  // 倍音
  const x2 = W / 3 + 4; ctx.fillText('倍音の強さ（1〜16 倍）', x2, 2);
  const bw = w3 / 16, top = 20, bot = H - 16; amps.slice(0, 16).forEach((a, i) => { const raw = harm(state.wave, i + 1), h = Math.min(1, a) * (bot - top), h0 = Math.min(1, raw) * (bot - top); ctx.strokeStyle = '#c4ccd4'; ctx.strokeRect(x2 + i * bw + 2, bot - h0, bw - 4, h0); ctx.fillStyle = COLORS.warm; ctx.fillRect(x2 + i * bw + 2, bot - h, bw - 4, h); });
  ctx.fillStyle = '#5b6672'; ctx.fillText('わく＝もとの波、色＝フィルタのあと', x2, bot + 2);
  // ADSR
  const x3 = (2 * W) / 3 + 4; ctx.fillStyle = COLORS.ink; ctx.fillText('音の大きさ（ADSR）', x3, 2);
  const hold = 0.5, T = state.a + state.d + hold + state.r || 1, X = (t) => x3 + (t / T) * w3, Y = (v) => bot - v * (bot - top);
  ctx.strokeStyle = '#23885b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X(0), Y(0)); ctx.lineTo(X(state.a), Y(1)); ctx.lineTo(X(state.a + state.d), Y(state.s)); ctx.lineTo(X(state.a + state.d + hold), Y(state.s)); ctx.lineTo(X(T), Y(0)); ctx.stroke(); ctx.lineWidth = 1;
  ctx.fillStyle = '#5b6672'; ctx.textAlign = 'center'; [['A', state.a / 2], ['D', state.a + state.d / 2], ['S', state.a + state.d + hold / 2], ['R', state.a + state.d + hold + state.r / 2]].forEach(([n, t]) => ctx.fillText(n, X(t), bot + 2));
}
const redraw = redrawer(draw);
function render() {
  [['a', 'aR', 'aV', (v) => `${v.toFixed(2)} 秒`], ['d', 'dR', 'dV', (v) => `${v.toFixed(2)} 秒`], ['s', 'sR', 'sV', (v) => v.toFixed(2)], ['r', 'rR', 'rV', (v) => `${v.toFixed(2)} 秒`], ['fc', 'fR', 'fV', (v) => `${Math.round(v)} Hz`], ['q', 'qR', 'qV', (v) => v.toFixed(1)]].forEach(([k, r, vv, f]) => { $(r).value = state[k]; $(vv).textContent = f(state[k]); });
  const n = state.last, f0 = freq(n), name = `${NOTES[n % 12]}（${['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'][n % 12]}${Math.floor(n / 12) - 1}）`;
  const hs = [1, 2, 3, 4, 5].map((k) => `${k} 倍 ${Math.round(f0 * k)} Hz：${(harm(state.wave, k) * lp(f0 * k)).toFixed(2)}`);
  $('calc').innerHTML = `${name}：440 × 2<sup>(${n} − 69) ÷ 12</sup> ＝ <b>${f0.toFixed(2)} Hz</b><br>倍音（強さ）<br>${hs.join('<br>')}<br><span class="note">境目 ${Math.round(state.fc)} Hz より高い倍音は小さくなる</span>`;
  redraw();
}
$('preSel').innerHTML = Object.entries(PRESETS).map(([k, p]) => `<option value="${k}">${p[0]}</option>`).join('');
function preset(k) { const p = PRESETS[k]; if (!p || p.length < 2) return; [, state.wave, state.a, state.d, state.s, state.r, state.fc, state.q] = p; setWave(state.wave); render(); }
$('preSel').addEventListener('change', (e) => preset(e.target.value));
const setWave = seg('waveSeg', (v) => { state.wave = v; $('preSel').value = 'custom'; render(); });
[['a', 'aR'], ['d', 'dR'], ['s', 'sR'], ['r', 'rR'], ['fc', 'fR'], ['q', 'qR']].forEach(([k, r]) => $(r).addEventListener('input', (e) => { state[k] = Number(e.target.value); $('preSel').value = 'custom'; state.down.forEach((v) => { /* 鳴っている音には次から反映 */ }); render(); }));
const kb = $('kb');
kb.addEventListener('pointerdown', (e) => { const k = e.target.closest('[data-n]'); if (!k) return; e.preventDefault(); kb.setPointerCapture?.(e.pointerId); kb._cur = Number(k.dataset.n); noteOn(kb._cur); });
kb.addEventListener('pointermove', (e) => { if (kb._cur === undefined || !e.buttons) return; const el = document.elementFromPoint(e.clientX, e.clientY), k = el && el.closest && el.closest('[data-n]'); if (k && Number(k.dataset.n) !== kb._cur) { noteOff(kb._cur); kb._cur = Number(k.dataset.n); noteOn(kb._cur); } });
['pointerup', 'pointercancel'].forEach((t) => kb.addEventListener(t, () => { if (kb._cur !== undefined) noteOff(kb._cur); kb._cur = undefined; }));
kb.addEventListener('click', (e) => { const k = e.target.closest('[data-n]'); if (k && e.detail === 0) { state.last = Number(k.dataset.n); highlight(); render(); } });
document.addEventListener('keydown', (e) => { if (e.repeat || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) return; const i = KEYS.indexOf(e.key.toLowerCase()); if (i >= 0) noteOn(60 + 12 * state.oct + i); if (e.key === 'z') { state.oct = Math.max(-2, state.oct - 1); buildKb(); } if (e.key === 'x') { state.oct = Math.min(2, state.oct + 1); buildKb(); } });
document.addEventListener('keyup', (e) => { const i = KEYS.indexOf(e.key.toLowerCase()); if (i >= 0) noteOff(60 + 12 * state.oct + i); });
new ResizeObserver(redraw).observe(cv);
buildKb(); render();
window.Steps.init('synthesizer', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.preset) { $('preSel').value = v.preset; preset(v.preset); } if (v.wave) { state.wave = v.wave; setWave(v.wave); } if (num(v.fc)) state.fc = num(v.fc); }
  render();
});
