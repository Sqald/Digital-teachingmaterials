'use strict';

/*
 * ノイズキャンセリング。周りの音（エンジン・話し声風・ざわざわ）を作り、遅れ τ・大きさ g の反対の波を足した結果を本当に計算する。周波数 f の音の残り方は |1 − g e^{−i2πfτ}|。Web Audio で両方を聞きくらべられる。
 */
const { $, canvas, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const FS = 16000;
const SRC = { engine: ['エンジン（低いゴー）', [[80, 1], [160, 0.6], [240, 0.3]], 0.05], voice: ['人の声のような音', [[220, 0.6], [440, 0.5], [880, 0.4], [1760, 0.25]], 0.05], hiss: ['ざわざわ（高い音も多い）', [[120, 0.4], [600, 0.3], [2400, 0.3]], 0.35] };
const state = { src: 'engine', d: 0.3, g: 1 };
const lesson = { answer: 'show' };
const cv = $('cv');
function gen(sec) { const n = Math.round(sec * FS), x = new Float32Array(n), R = rng(9), S = SRC[state.src]; let lp = 0; for (let i = 0; i < n; i++) { let v = 0; S[1].forEach(([f, a]) => { v += a * Math.sin((2 * Math.PI * f * i) / FS); }); lp = 0.7 * lp + 0.3 * R.normal(); v += S[2] * (R.normal() * 0.6 + lp); x[i] = v * 0.3; } return x; }
function cancel(x) { const k = (state.d / 1000) * FS, k0 = Math.floor(k), fr = k - k0, y = new Float32Array(x.length); for (let i = 0; i < x.length; i++) { const a = x[i - k0] ?? 0, b = x[i - k0 - 1] ?? 0, del = a * (1 - fr) + b * fr; y[i] = x[i] - state.g * del; } return y; }
const resid = (f) => Math.hypot(1 - state.g * Math.cos(2 * Math.PI * f * state.d / 1000), state.g * Math.sin(2 * Math.PI * f * state.d / 1000));
const dB = (r) => (r < 1e-6 ? '−∞ dB' : `${(20 * Math.log10(r)).toFixed(1)} dB`);
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', x = gen(0.03), y = cancel(x), n = x.length, X = (i) => 10 + (i / n) * (W - 20);
  const lane = (y0, h, arr, label) => { ctx.strokeStyle = '#eef0f2'; ctx.beginPath(); ctx.moveTo(10, y0 + h / 2); ctx.lineTo(W - 10, y0 + h / 2); ctx.stroke(); arr.forEach(([a, c]) => { ctx.strokeStyle = c; ctx.lineWidth = 1.6; ctx.beginPath(); a.forEach((v, i) => { const yy = y0 + h / 2 - v * h * 0.9; if (i) ctx.lineTo(X(i), yy); else ctx.moveTo(X(i), yy); }); ctx.stroke(); }); ctx.lineWidth = 1; ctx.fillStyle = '#5b6672'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText(label, 12, y0); };
  const h1 = H * 0.28;
  lane(4, h1, [[x, COLORS.main], [x.map((_, i) => y[i] - x[i]), 'rgba(226,112,58,0.8)']], '青＝周りの音　オレンジ＝イヤホンが出す反対の音（30 ミリ秒分）');
  lane(h1 + 10, h1, hide ? [] : [[y, '#23885b']], '緑＝耳に届く音（足し算の結果）');
  const top = 2 * h1 + 34, bot = H - 18, F = (f) => 46 + ((Math.log10(f) - 1.7) / (Math.log10(4000) - 1.7)) * (W - 56), Yd = (d) => top + ((10 - Math.max(-40, Math.min(10, d))) / 50) * (bot - top);
  ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; [0, -20, -40].forEach((d) => { ctx.strokeStyle = '#eef0f2'; ctx.beginPath(); ctx.moveTo(46, Yd(d)); ctx.lineTo(W - 10, Yd(d)); ctx.stroke(); ctx.fillText(`${d} dB`, 44, Yd(d)); });
  ctx.textAlign = 'center'; ctx.textBaseline = 'top'; [100, 300, 1000, 3000].forEach((f) => ctx.fillText(`${f} Hz`, F(f), bot + 2));
  if (!hide) { ctx.strokeStyle = COLORS.warm; ctx.lineWidth = 2; ctx.beginPath(); for (let k = 0; k <= 200; k++) { const f = 10 ** (1.7 + (k / 200) * (Math.log10(4000) - 1.7)), r = resid(f), d = 20 * Math.log10(Math.max(1e-3, r)); if (k) ctx.lineTo(F(f), Yd(d)); else ctx.moveTo(F(f), Yd(d)); } ctx.stroke(); ctx.lineWidth = 1; }
  ctx.fillStyle = '#5b6672'; ctx.textAlign = 'left'; ctx.fillText('高さごとの残り方（0 dB＝そのまま、下ほどよく消える、上はかえって大きい）', 48, top - 14);
}
const redraw = redrawer(draw);
const rms = (a) => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length);
function render() {
  const hide = lesson.answer !== 'show', x = gen(0.5), y = cancel(x), r = rms(y.slice(400)) / rms(x.slice(400));
  $('dR').value = state.d; $('dV').textContent = `${state.d.toFixed(2)} ms`; $('gR').value = state.g; $('gV').textContent = state.g.toFixed(2);
  $('sAll').textContent = hide ? '？' : dB(r); $('s100').textContent = hide ? '？' : dB(resid(100)); $('s1k').textContent = hide ? '？' : dB(resid(1000));
  const p = (f) => (360 * f * state.d / 1000).toFixed(1);
  $('calc').innerHTML = hide ? '予想してから開こう。' : `遅れ ${state.d.toFixed(2)} ms で、波のずれ ＝ 360° × 周波数 × 遅れ<br>100 Hz：${p(100)}° のずれ → 残り ${dB(resid(100))}<br>1000 Hz：${p(1000)}° のずれ → 残り ${dB(resid(1000))}<br><span class="note">ずれが 60° をこえると、消すどころか大きくなる（1 ＝ 0 dB をこえる）</span>`;
  redraw();
}
let AC = null, nd = null;
function play(a) { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)({ sampleRate: FS }); AC.resume?.(); nd?.stop(); const b = AC.createBuffer(1, a.length, FS); b.copyToChannel(a, 0); nd = AC.createBufferSource(); nd.buffer = b; nd.connect(AC.destination); nd.start(); } catch { /* 音が出せない */ } }
$('playN').addEventListener('click', () => play(gen(2)));
$('playR').addEventListener('click', () => play(cancel(gen(2))));
$('srcSel').innerHTML = Object.entries(SRC).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('srcSel').addEventListener('change', (e) => { state.src = e.target.value; render(); });
$('dR').addEventListener('input', (e) => { state.d = Number(e.target.value); render(); });
$('gR').addEventListener('input', (e) => { state.g = Number(e.target.value); render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('noise-cancel', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.src) { state.src = v.src; $('srcSel').value = v.src; } if (num(v.d) !== null) state.d = num(v.d); if (num(v.g)) state.g = num(v.g); }
  render();
});
