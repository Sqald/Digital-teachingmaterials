'use strict';

/*
 * 音でデータを送る（FSK モデム、ベル 202 の周波数）。文字を UART の形（スタート 0・8 ビット下位から・ストップ 1）にし、48 kHz で正弦波を作り、雑音を足して、1 ビットごとに Goertzel 法で 2 つの周波数の強さをくらべて本当に復調する。
 */
const { $, canvas, seg, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const FS = 48000, MARK = 1200, SPACE = 2200;
const state = { tx: 'HELLO', baud: 300, noise: 0, seed: 1, res: null };
const lesson = { answer: 'show' };
const cv = $('cv');
function frame(text) { const bytes = [...new TextEncoder().encode(text)].filter((b) => b < 128), bits = []; bytes.forEach((b) => { bits.push(0); for (let i = 0; i < 8; i++) bits.push((b >> i) & 1); bits.push(1); }); return { bytes, bits }; }
function goertzel(x, a, n, f) { const w = 2 * Math.cos((2 * Math.PI * f) / FS); let s1 = 0, s2 = 0; for (let i = a; i < a + n; i++) { const s = x[i] + w * s1 - s2; s2 = s1; s1 = s; } return Math.sqrt(Math.max(0, s1 * s1 + s2 * s2 - w * s1 * s2)) / (n / 2); }
function run() {
  const { bytes, bits } = frame(state.tx), spb = Math.round(FS / state.baud), N = bits.length * spb, x = new Float32Array(N), R = rng(100 + state.seed);
  let ph = 0; bits.forEach((b, k) => { const f = b ? MARK : SPACE; for (let i = 0; i < spb; i++) { ph += (2 * Math.PI * f) / FS; x[k * spb + i] = Math.sin(ph); } });
  const clean = x.slice(); for (let i = 0; i < N; i++) x[i] += state.noise * R.normal();
  const pw = bits.map((_, k) => [goertzel(x, k * spb, spb, MARK), goertzel(x, k * spb, spb, SPACE)]), got = pw.map(([m, s]) => (m > s ? 1 : 0));
  const rb = bytes.map((_, j) => { let v = 0; for (let i = 0; i < 8; i++) v |= got[j * 10 + 1 + i] << i; return v; });
  let be = 0; got.forEach((g, k) => { if (g !== bits[k]) be++; });
  state.res = { bytes, bits, x, clean, spb, pw, got, rb, be };
}
function draw() {
  const { ctx, W, H } = canvas(cv), R = state.res, hide = lesson.answer !== 'show'; if (!R.bits.length) return;
  const nb = Math.min(12, R.bits.length), L = 8, X = (i) => L + (i / (nb * R.spb)) * (W - 2 * L), mid = H * 0.25, amp = H * 0.18;
  ctx.font = '11px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  for (let k = 0; k <= nb; k++) { ctx.strokeStyle = '#e6e9ed'; ctx.beginPath(); ctx.moveTo(X(k * R.spb), 4); ctx.lineTo(X(k * R.spb), mid + amp + 4); ctx.stroke(); if (k < nb) { ctx.fillStyle = R.bits[k] ? COLORS.main : COLORS.warm; ctx.fillText(`${R.bits[k]}`, X((k + 0.5) * R.spb), 2); } }
  let mx = 1; for (let i = 0; i < nb * R.spb; i++) mx = Math.max(mx, Math.abs(R.x[i]));
  ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 1; ctx.beginPath(); const step = Math.max(1, Math.floor((nb * R.spb) / (W * 2))); for (let i = 0; i < nb * R.spb; i += step) { const y = mid + 8 - (R.x[i] / mx) * amp; if (i) ctx.lineTo(X(i), y); else ctx.moveTo(X(i), y); } ctx.stroke();
  // 強さの棒
  const top = H * 0.55, bot = H - 18, n2 = Math.min(R.bits.length, 60), bw = (W - 2 * L) / n2, ym = Math.max(0.6, ...R.pw.slice(0, n2).flat());
  ctx.fillStyle = '#5b6672'; ctx.textAlign = 'left'; ctx.fillText(`1 ビットごとの強さ（青＝${MARK} Hz → 1、オレンジ＝${SPACE} Hz → 0）`, L, top - 16);
  if (!hide) R.pw.slice(0, n2).forEach(([m, s], k) => { const x0 = L + k * bw; ctx.fillStyle = COLORS.main; ctx.fillRect(x0 + 1, bot - (m / ym) * (bot - top), bw / 2 - 1, (m / ym) * (bot - top)); ctx.fillStyle = COLORS.warm; ctx.fillRect(x0 + bw / 2, bot - (s / ym) * (bot - top), bw / 2 - 1, (s / ym) * (bot - top)); if (R.got[k] !== R.bits[k]) { ctx.fillStyle = '#c0392b'; ctx.fillText('×', x0, bot + 2); } });
}
const redraw = redrawer(draw);
function render() {
  run();
  const hide = lesson.answer !== 'show', R = state.res;
  $('nR').value = state.noise; $('nV').textContent = state.noise.toFixed(2);
  $('rx').innerHTML = hide ? '？' : R.rb.map((b, i) => { const c = b >= 32 && b < 127 ? String.fromCharCode(b) : '□'; return b === R.bytes[i] ? Kit.esc(c) : `<span class="bad">${Kit.esc(c)}</span>`; }).join('') || '（英数字を書こう）';
  $('sBer').textContent = hide ? '？' : `${R.be} ／ ${R.bits.length}`; $('sBer').className = `v ${hide ? '' : R.be ? 'bad' : 'good'}`;
  const sec = R.bits.length / state.baud; $('sTime').textContent = `${sec.toFixed(3)} 秒`;
  $('calc').innerHTML = `1 ビットの時間 ＝ 1 ÷ ${state.baud} ＝ ${(1000 / state.baud).toFixed(2)} ミリ秒<br>この間に ${MARK} Hz の音は ${(MARK / state.baud).toFixed(1)} 回、${SPACE} Hz は ${(SPACE / state.baud).toFixed(1)} 回ふるえる<br>${R.bytes.length} 文字 × 10 ビット ＝ ${R.bits.length} ビット → ${R.bits.length} ÷ ${state.baud} ＝ <b>${sec.toFixed(3)} 秒</b><br><span class="note">写真 1 枚（3 MB）なら ${Kit.duration((3e6 * 10) / state.baud)}</span>`;
  redraw();
}
const Kit = window.Kit;
let AC = null, src = null;
$('playBtn').addEventListener('click', () => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)({ sampleRate: FS }); AC.resume?.(); src?.stop(); const R = state.res, buf = AC.createBuffer(1, R.x.length, FS), d = buf.getChannelData(0); const mx = Math.max(1, state.noise * 3 + 1); for (let i = 0; i < R.x.length; i++) d[i] = (R.x[i] / mx) * 0.25; src = AC.createBufferSource(); src.buffer = buf; src.connect(AC.destination); src.start(); } catch { /* 音が出せない */ } });
$('txIn').addEventListener('input', (e) => { state.tx = e.target.value.slice(0, 40); render(); });
const setBaud = seg('baudSeg', (v) => { state.baud = Number(v); render(); });
$('nR').addEventListener('input', (e) => { state.noise = Number(e.target.value); render(); });
new ResizeObserver(redraw).observe(cv);
$('txIn').value = state.tx;
render();
window.Steps.init('fsk-modem', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.tx) { state.tx = v.tx; $('txIn').value = v.tx; } if (v.baud) { state.baud = Number(v.baud); setBaud(v.baud); } if (num(v.noise) !== null) state.noise = num(v.noise); }
  render();
});
