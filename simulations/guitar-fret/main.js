'use strict';

/*
 * ギターのフレットと音階。弦の振動数 f ＝ √(T/μ) ÷ (2L)。
 *   μ（1 m あたりの重さ）は、弦の長さ 648 mm・張る力 70 N でふつうの音（E2 82.41・A2 110・D3 146.83・G3 196・B3 246.94・E4 329.63 Hz）になる値にした。
 *   n 番目のフレットの位置（ナットから）d ＝ L × (1 − 2^(−n/12))。音の高さは開放弦 × 2^(n/12)。
 *   いちばん近い音名と、そこからのずれ（セント ＝ 1200 × log₂(f ÷ 平均律の音)）を出す。
 * 音は Web Audio で、倍音を少しふくむ波を、だんだん小さくして鳴らす（音量は小さめに制限）。
 */
const { $, canvas, seg, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const OPEN = [82.407, 110, 146.832, 195.998, 246.942, 329.628];
const NAMES = ['ド', 'ド#', 'レ', 'レ#', 'ミ', 'ファ', 'ファ#', 'ソ', 'ソ#', 'ラ', 'ラ#', 'シ'];
const EN = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const L0 = 0.648, T0 = 70, MU = OPEN.map((f) => T0 / (2 * L0 * f) ** 2);
const state = { s: 5, f: 0, L: 648, T: 70 };
const lesson = { answer: 'show' };
const cv = $('cv');
const freq = (s = state.s, n = state.f) => (Math.sqrt(state.T / MU[s]) / (2 * (state.L / 1000))) * Math.pow(2, n / 12);
const pos = (n) => state.L * (1 - Math.pow(2, -n / 12));
function noteOf(f) { const m = 69 + 12 * Math.log2(f / 440), k = Math.round(m), c = (m - k) * 100; return { name: NAMES[((k % 12) + 12) % 12], en: `${EN[((k % 12) + 12) % 12]}${Math.floor(k / 12) - 1}`, cents: c, k }; }
let geo = null;
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', wide = W > 520, nh = wide ? H * 0.42 : H * 0.36, L = 16, R = W - 16, X = (mm) => L + (mm / state.L) * (R - L), y0 = 18, y1 = nh;
  geo = { X, y0, y1, L, R };
  ctx.fillStyle = '#c99a66'; ctx.fillRect(L, y0, R - L, y1 - y0);
  for (let n = 1; n <= 22; n++) { const x = X(pos(n)); ctx.fillStyle = '#d8d8d8'; ctx.fillRect(x - 1.5, y0, 3, y1 - y0); if ([3, 5, 7, 9, 15, 17, 19, 21].includes(n) || n === 12) { const xm = (X(pos(n)) + X(pos(n - 1))) / 2; ctx.fillStyle = '#f3ead8'; if (n === 12) { ctx.beginPath(); ctx.arc(xm, y0 + (y1 - y0) * 0.3, 4, 0, 7); ctx.arc(xm, y0 + (y1 - y0) * 0.7, 4, 0, 7); ctx.fill(); } else { ctx.beginPath(); ctx.arc(xm, (y0 + y1) / 2, 4, 0, 7); ctx.fill(); } } }
  ctx.fillStyle = '#f3ead8'; ctx.fillRect(L - 4, y0, 6, y1 - y0);
  for (let s = 0; s < 6; s++) { const y = y1 - ((s + 0.5) / 6) * (y1 - y0); ctx.strokeStyle = s === state.s ? '#1f2933' : '#7b8794'; ctx.lineWidth = 1 + (5 - s) * 0.35 + (s === state.s ? 1 : 0); ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(R, y); ctx.stroke(); }
  ctx.lineWidth = 1;
  // 押さえた所
  const yS = y1 - ((state.s + 0.5) / 6) * (y1 - y0), xp = state.f ? (X(pos(state.f)) + X(pos(state.f - 1))) / 2 : L - 1;
  ctx.fillStyle = COLORS.red; ctx.beginPath(); ctx.arc(xp, yS, 7, 0, 7); ctx.fill();
  ctx.strokeStyle = COLORS.warm; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X(pos(state.f)), yS); ctx.lineTo(R, yS); ctx.stroke(); ctx.lineWidth = 1;
  ctx.font = '10px sans-serif'; ctx.fillStyle = '#5b6672'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; [1, 3, 5, 7, 9, 12, 15, 17, 19, 22].forEach((n) => ctx.fillText(n, X(pos(n)), y0 - 2));
  // グラフ：フレットと振動数
  const gy = nh + 8;
  const ch = window.Kit.chart(ctx, { x: 0, y: gy, w: W, h: H - gy }, { x: [0, 22], y: [0, Math.max(400, freq(state.s, 22) * 1.08)], xLabel: 'フレット', yLabel: '振動数（Hz）', xTicks: 2, padL: 46, series: hide ? [] : [{ data: Array.from({ length: 221 }, (_, i) => [i / 10, freq(state.s, i / 10)]), color: COLORS.main, width: 2 }, { data: Array.from({ length: 23 }, (_, n) => [n, freq(state.s, n)]), color: COLORS.main, noLine: true, dots: 3 }] });
  if (!hide) { ctx.fillStyle = COLORS.red; ctx.beginPath(); ctx.arc(ch.X(state.f), ch.Y(freq()), 5, 0, 7); ctx.fill(); }
}
const redraw = redrawer(draw);

function render() {
  const hide = lesson.answer !== 'show', f = freq(), nt = noteOf(f), q = (s) => (hide ? '？' : s), len = state.L - pos(state.f);
  $('fR').value = state.f; $('fV').textContent = state.f ? `${state.f} フレット` : '開放弦'; $('lR').value = state.L; $('lV').textContent = `${state.L} mm`; $('tR').value = state.T; $('tV').textContent = `${state.T.toFixed(1)} N`;
  $('stats').innerHTML = [['ふるえる弦の長さ', `${len.toFixed(1)} mm`], ['振動数', q(`${f.toFixed(2)} Hz`)], ['音の名前', q(`${nt.name}（${nt.en}）`)], ['ずれ', q(`${nt.cents >= 0 ? '＋' : '−'}${Math.abs(nt.cents).toFixed(1)} セント`)]].map(([k, v]) => `<div class="stat"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
  const w1 = pos(1), w12 = pos(12) - pos(11);
  $('calc').innerHTML = `${state.f} フレットの位置 ＝ ${state.L} × (1 − 2^(−${state.f}/12)) ＝ ${pos(state.f).toFixed(1)} mm（ナットから）<br>ふるえる長さ ＝ ${state.L} − ${pos(state.f).toFixed(1)} ＝ ${len.toFixed(1)} mm${hide ? '' : `<br>振動数 ＝ √(${state.T.toFixed(1)} ÷ ${MU[state.s].toExponential(2)}) ÷ (2 × ${(len / 1000).toFixed(4)}) ＝ ${f.toFixed(2)} Hz`}<br>1 フレットのはば ${w1.toFixed(1)} mm、12 フレットのはば ${w12.toFixed(1)} mm（${(w12 / w1).toFixed(3)} 倍 ＝ 2^(−11/12)）`;
  const n = Number($('myN').value), d = Number($('myD').value);
  if ($('myN').value && $('myD').value && Number.isFinite(n) && Number.isFinite(d) && n > 0) { const Lg = d / (1 - Math.pow(2, -n / 12)); $('myOut').innerHTML = `計算では ${pos(n).toFixed(1)} mm（ちがい ${(d - pos(n)).toFixed(1)} mm）。<br>測った値から、弦の長さは ${d} ÷ (1 − 2^(−${n}/12)) ＝ ${Lg.toFixed(0)} mm と考えられる。`; } else $('myOut').textContent = '';
  redraw();
}
// 音
let ac = null;
function pluck(f, when = 0, dur = 1.6) {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime + when, g = ac.createGain(), o = ac.createOscillator(), real = new Float32Array([0, 1, 0.5, 0.3, 0.18, 0.1, 0.05]), wave = ac.createPeriodicWave(real, new Float32Array(real.length));
    o.setPeriodicWave(wave); o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + 0.05);
  } catch (e) { /* 音が出せない環境 */ }
}
$('playBtn').addEventListener('click', () => pluck(freq()));
$('scaleBtn').addEventListener('click', () => { const base = freq(); [0, 2, 4, 5, 7, 9, 11, 12].forEach((k, i) => pluck(base * Math.pow(2, k / 12), i * 0.35, 0.6)); });
$('cmpBtn').addEventListener('click', () => { const b = freq(); [1, Math.pow(2, 4 / 12), Math.pow(2, 7 / 12)].forEach((r) => pluck(b * r, 0, 2.2)); [1, 5 / 4, 3 / 2].forEach((r) => pluck(b * r, 2.6, 2.2)); });
cv.addEventListener('click', (e) => {
  if (!geo) return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (y < geo.y0 || y > geo.y1) return;
  const mm = ((x - geo.L) / (geo.R - geo.L)) * state.L; let n = 0; while (n < 22 && pos(n + 1) < mm) n++; if (mm < 0) n = 0;
  state.s = Math.max(0, Math.min(5, Math.floor(((geo.y1 - y) / (geo.y1 - geo.y0)) * 6))); setStr(String(state.s)); state.f = mm <= 0 ? 0 : Math.min(22, n + 1); if (mm < pos(1) * 0.15) state.f = 0; render(); pluck(freq());
});
const setStr = seg('strSeg', (v) => { state.s = Number(v); render(); });
[['f', 'fR'], ['L', 'lR'], ['T', 'tR']].forEach(([k, id]) => $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); render(); }));
['myN', 'myD'].forEach((id) => $(id).addEventListener('input', render));
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('guitar-fret', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    if (num(v.str) !== null) { state.s = num(v.str); setStr(String(state.s)); }
    ['f', 'L', 'T'].forEach((k) => { if (num(v[k]) !== null) state[k] = num(v[k]); });
  }
  render();
});
