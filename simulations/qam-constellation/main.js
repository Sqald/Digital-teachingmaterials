'use strict';

/*
 * Wi-Fi が速いわけ（QAM）。グレイ符号で割り当てた BPSK・QPSK・M-QAM の点に、平均電力 1 にそろえてガウス雑音を足し、一番近い点で判定する。ビット誤り率は 2,000 個の記号で本当に数える。理論値は近似式。
 */
const { $, canvas, seg, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const SYM = 20e6, NS = 2000;
const state = { M: 16, snr: 20, tx: 'Hello, Wi-Fi!', seed: 1, res: null, rx: null };
const lesson = { answer: 'show' };
const cv = $('cv');
const gray = (n) => n ^ (n >> 1);
// 点の一覧：index（ビットの値）→ [x, y]
function points(M) {
  if (M === 2) return [[-1, 0], [1, 0]];
  const k = Math.sqrt(M), b = Math.log2(k), lv = (i) => 2 * i - (k - 1), s = Math.sqrt((2 * (M - 1)) / 3), P = [];
  for (let v = 0; v < M; v++) { const hi = v >> b, lo = v & (k - 1); let ix = 0, iy = 0; for (let i = 0; i < k; i++) { if (gray(i) === hi) ix = i; if (gray(i) === lo) iy = i; } P[v] = [lv(ix) / s, lv(iy) / s]; }
  return P;
}
const Q = (x) => 0.5 * erfc(x / Math.SQRT2);
function erfc(x) { const t = 1 / (1 + 0.5 * Math.abs(x)), y = t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))))); return x >= 0 ? y : 2 - y; }
function berTheory(M, snrDb) { const g = 10 ** (snrDb / 10); if (M === 2) return Q(Math.sqrt(2 * g)); if (M === 4) return Q(Math.sqrt(g)); const k = Math.log2(M); return Math.min(0.5, (4 / k) * (1 - 1 / Math.sqrt(M)) * Q(Math.sqrt((3 * g) / (M - 1)))); }
function sim(M, snrDb, symbols, seed) {
  const P = points(M), R = rng(seed), sig = Math.sqrt(1 / (2 * 10 ** (snrDb / 10))), out = [];
  for (const v of symbols) { const [x, y] = P[v], rx = x + sig * R.normal(), ry = (M === 2 ? 0 : y) + sig * R.normal(); let best = 0, bd = Infinity; P.forEach(([px, py], i) => { const d = (px - rx) ** 2 + (py - ry) ** 2; if (d < bd) { bd = d; best = i; } }); out.push({ v, rx, ry, got: best }); }
  return out;
}
const popcount = (x) => { let c = 0; while (x) { c += x & 1; x >>= 1; } return c; };
function run() {
  const R = rng(1000 + state.seed), k = Math.log2(state.M), syms = Array.from({ length: NS }, () => R.int(state.M));
  const res = sim(state.M, state.snr, syms, state.seed); let be = 0, se = 0; res.forEach((r) => { if (r.got !== r.v) { se++; be += popcount(r.got ^ r.v); } });
  state.res = { pts: res, ber: be / (NS * k), ser: se / NS };
  // 文を送る
  const bytes = [...new TextEncoder().encode(state.tx)], bits = bytes.flatMap((b) => Array.from({ length: 8 }, (_, i) => (b >> (7 - i)) & 1));
  while (bits.length % k) bits.push(0);
  const tsyms = []; for (let i = 0; i < bits.length; i += k) tsyms.push(bits.slice(i, i + k).reduce((a, b) => a * 2 + b, 0));
  const got = sim(state.M, state.snr, tsyms, state.seed + 77).map((r) => r.got), gb = got.flatMap((v) => Array.from({ length: k }, (_, i) => (v >> (k - 1 - i)) & 1));
  const rb = bytes.map((_, j) => gb.slice(j * 8, j * 8 + 8).reduce((a, b) => a * 2 + b, 0));
  state.rx = { bytes, rb };
}
function draw() {
  const { ctx, W, H } = canvas(cv), S = Math.min(W, H), ox = (W - S) / 2, oy = (H - S) / 2, lim = 1.75, X = (x) => ox + ((x + lim) / (2 * lim)) * S, Y = (y) => oy + ((lim - y) / (2 * lim)) * S;
  ctx.fillStyle = '#fbfcfd'; ctx.fillRect(ox, oy, S, S);
  const P = points(state.M);
  ctx.strokeStyle = '#e6e9ed'; const xs = [...new Set(P.map((p) => p[0]))].sort((a, b) => a - b), ys = [...new Set(P.map((p) => p[1]))].sort((a, b) => a - b);
  for (let i = 1; i < xs.length; i++) { const m = (xs[i - 1] + xs[i]) / 2; ctx.beginPath(); ctx.moveTo(X(m), oy); ctx.lineTo(X(m), oy + S); ctx.stroke(); }
  for (let i = 1; i < ys.length; i++) { const m = (ys[i - 1] + ys[i]) / 2; ctx.beginPath(); ctx.moveTo(ox, Y(m)); ctx.lineTo(ox + S, Y(m)); ctx.stroke(); }
  ctx.strokeStyle = '#9aa5b1'; ctx.beginPath(); ctx.moveTo(X(0), oy); ctx.lineTo(X(0), oy + S); ctx.moveTo(ox, Y(0)); ctx.lineTo(ox + S, Y(0)); ctx.stroke();
  const pts = state.res.pts.slice(0, state.M >= 64 ? 2000 : 800);
  pts.forEach((r) => { ctx.fillStyle = r.got === r.v ? 'rgba(31,122,209,0.35)' : 'rgba(226,112,58,0.9)'; ctx.fillRect(X(r.rx) - 1.5, Y(r.ry) - 1.5, 3, 3); });
  ctx.fillStyle = COLORS.ink; P.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(X(x), Y(y), state.M >= 64 ? 2.2 : 4, 0, 7); ctx.fill(); });
  if (state.M <= 16) { ctx.font = '10px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; const k = Math.log2(state.M); P.forEach(([x, y], v) => ctx.fillText(v.toString(2).padStart(k, '0'), X(x), Y(y) - 5)); }
  ctx.fillStyle = '#5b6672'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText('青＝正しく判定　オレンジ＝となりの点とまちがえた', ox + 4, oy + 4);
}
const redraw = redrawer(draw);
const NAME = { 2: 'BPSK', 4: 'QPSK', 16: '16QAM', 64: '64QAM', 256: '256QAM' };
function render() {
  run();
  const hide = lesson.answer !== 'show', k = Math.log2(state.M), r = state.res;
  $('snrR').value = state.snr; $('snrV').textContent = `${state.snr} dB`;
  $('snrNote').textContent = `信号の強さは雑音の ${Number((10 ** (state.snr / 10)).toPrecision(3)).toLocaleString()} 倍（10 dB ごとに 10 倍）。ルーターから遠い・かべが多いと小さくなる。`;
  $('sBits').textContent = `${k} ビット`;
  $('sBer').textContent = hide ? '？' : r.ber === 0 ? '0%' : `${(r.ber * 100).toFixed(r.ber < 0.001 ? 3 : 2)}%`;
  $('sBer').className = `v ${hide ? '' : r.ber < 0.001 ? 'good' : 'bad'}`;
  $('sRate').textContent = `${(SYM * k) / 1e6} Mbps`;
  $('calc').innerHTML = `速さ ＝ 1 秒の回数 2,000 万回 × ${k} ビット ＝ <b>${(SYM * k) / 1e6} Mbps</b><br>${hide ? '' : `${NS.toLocaleString()} 回送って、点をまちがえた ${Math.round(r.ser * NS)} 回、ビットのまちがい ${Math.round(r.ber * NS * k)} 個 ／ ${(NS * k).toLocaleString()} 個<br>理論の誤り率（近似）：${(berTheory(state.M, state.snr) * 100).toPrecision(2)}%`}`;
  const { bytes, rb } = state.rx, dec = new TextDecoder('utf-8', { fatal: false });
  $('rx').innerHTML = hide ? '？' : rb.map((b, i) => { const c = b >= 32 && b < 127 ? String.fromCharCode(b) : '□'; return b === bytes[i] ? Kit.esc(c) : `<span class="e">${Kit.esc(c)}</span>`; }).join('');
  const ok = [2, 4, 16, 64, 256].filter((M) => berTheory(M, state.snr) < 1e-5), pick = ok.length ? ok[ok.length - 1] : null;
  $('auto').innerHTML = pick ? `SN 比 ${state.snr} dB なら、誤り率が 0.001% より小さい中で一番速い <b>${NAME[pick]}</b>（${(SYM * Math.log2(pick)) / 1e6} Mbps）を選ぶ。` : `SN 比 ${state.snr} dB では、どの方式もまちがいが多い。電波が弱すぎる。`;
  redraw();
}
const Kit = window.Kit;
const setM = seg('mSeg', (v) => { state.M = Number(v); render(); });
$('snrR').addEventListener('input', (e) => { state.snr = Number(e.target.value); render(); });
$('txIn').addEventListener('input', (e) => { state.tx = e.target.value.slice(0, 80); });
$('sendBtn').addEventListener('click', () => { state.seed++; render(); });
new ResizeObserver(redraw).observe(cv);
$('txIn').value = state.tx;
render();
window.Steps.init('qam-constellation', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.M) { state.M = Number(v.M); setM(v.M); } if (num(v.snr) !== null) state.snr = num(v.snr); if (v.tx) { state.tx = v.tx; $('txIn').value = v.tx; } }
  render();
});
