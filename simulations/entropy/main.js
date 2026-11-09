'use strict';

/*
 * 情報量とエントロピー。記号の重み（または文章の文字の数）から確率を出し、情報量 log₂(1/p)、エントロピー H ＝ Σ p log₂(1/p)、ハフマン符号（本当に木を作る）の平均の長さ、同じ長さの符号のビット数（⌈log₂ n⌉）を計算してくらべる。
 */
const { $, canvas, num, esc } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const NAMES = ['晴れ', 'くもり', '雨', '雪', 'E', 'F', 'G', 'H'];
const PRE = [['コイン', 2, [50, 50], ['表', '裏']], ['いかさまコイン', 2, [90, 10], ['表', '裏']], ['サイコロ', 6, [1, 1, 1, 1, 1, 1], ['1', '2', '3', '4', '5', '6']], ['天気', 4, [50, 25, 12.5, 12.5], ['晴れ', 'くもり', '雨', '雪']], ['砂漠の天気', 4, [97, 1, 1, 1], ['晴れ', 'くもり', '雨', '雪']]];
const state = { n: 4, w: [50, 25, 12.5, 12.5, 10, 10, 10, 10], names: ['晴れ', 'くもり', '雨', '雪', 'E', 'F', 'G', 'H'], text: null };
const lesson = { answer: 'show' };
const cv = $('cv');
$('ws').innerHTML = Array.from({ length: 8 }, (_, i) => `<div class="slider" id="row${i}"><span class="name" id="wn${i}"></span><input type="range" id="w${i}" min="0" max="100" step="0.5" data-snap="10,25,50" aria-label="${i + 1} 番目の記号の起きやすさ"><span class="val" id="wv${i}"></span></div>`).join('');
function dist() {
  if (state.text) { const m = new Map(); [...state.text].forEach((c) => m.set(c, (m.get(c) || 0) + 1)); const tot = state.text.length; return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([c, k]) => ({ name: c === ' ' ? '空白' : c === '\n' ? '改行' : c, p: k / tot, k })); }
  const W = state.w.slice(0, state.n), s = W.reduce((a, b) => a + b, 0) || 1; return W.map((w, i) => ({ name: state.names[i], p: w / s }));
}
function huffman(D) {
  const L = D.filter((d) => d.p > 0); if (L.length === 1) return new Map([[L[0].name, '0']]);
  let q = L.map((d) => ({ p: d.p, sym: d.name })); const codes = new Map();
  while (q.length > 1) { q.sort((a, b) => a.p - b.p); const a = q.shift(), b = q.shift(); q.push({ p: a.p + b.p, l: a, r: b }); }
  const walk = (t, c) => { if (t.sym !== undefined) { codes.set(t.sym, c || '0'); return; } walk(t.l, c + '0'); walk(t.r, c + '1'); }; walk(q[0], ''); return codes;
}
let R = null;
function compute() { const D = dist(), H = D.reduce((a, d) => a + (d.p > 0 ? d.p * Math.log2(1 / d.p) : 0), 0), C = huffman(D), avg = D.reduce((a, d) => a + (d.p > 0 ? d.p * C.get(d.name).length : 0), 0), k = D.filter((d) => d.p > 0).length; return { D, H, C, avg, fixed: Math.max(1, Math.ceil(Math.log2(Math.max(2, k)))), k }; }
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', D = R.D.slice(0, 24), w1 = W * 0.62, L = 34, B = H - 34, T = 14, bw = (w1 - L) / D.length, mxI = Math.max(4, ...D.map((d) => (d.p > 0 ? Math.log2(1 / d.p) : 0)));
  ctx.strokeStyle = '#eef0f2'; ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; [0, 0.25, 0.5, 0.75, 1].forEach((v) => { const y = B - v * (B - T); ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(w1, y); ctx.stroke(); ctx.fillText(`${v * 100}%`, L - 3, y + 3); });
  D.forEach((d, i) => { const x = L + i * bw; ctx.fillStyle = COLORS.main; ctx.fillRect(x + bw * 0.12, B - d.p * (B - T), bw * 0.38, d.p * (B - T)); if (!hide && d.p > 0) { const I = Math.log2(1 / d.p); ctx.fillStyle = COLORS.warm; ctx.fillRect(x + bw * 0.5, B - (I / mxI) * (B - T), bw * 0.38, (I / mxI) * (B - T)); if (bw > 26) { ctx.fillStyle = COLORS.warm; ctx.textAlign = 'center'; ctx.fillText(I.toFixed(2), x + bw * 0.69, B - (I / mxI) * (B - T) - 3); } } ctx.fillStyle = '#1f2933'; ctx.textAlign = 'center'; ctx.font = `${Math.min(12, bw * 0.6)}px sans-serif`; ctx.fillText(d.name, x + bw / 2, B + 13); ctx.font = '10px sans-serif'; });
  ctx.textAlign = 'left'; ctx.fillStyle = COLORS.main; ctx.fillText('■ 確率', L + 4, H - 4); ctx.fillStyle = COLORS.warm; ctx.fillText(`■ 情報量（ビット、上が ${mxI.toFixed(1)}）`, L + 50, H - 4);
  // 右：2 記号の H(p)
  const L2 = w1 + 34, R2 = W - 10, X = (p) => L2 + p * (R2 - L2), Y = (h) => B - h * (B - T);
  ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(L2, T); ctx.lineTo(L2, B); ctx.lineTo(R2, B); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.textAlign = 'right'; ctx.fillText('1', L2 - 3, Y(1) + 3); ctx.fillText('0', L2 - 3, B); ctx.textAlign = 'center'; ctx.fillText('0', X(0), B + 12); ctx.fillText('0.5', X(0.5), B + 12); ctx.fillText('1', X(1), B + 12); ctx.fillText('2 つの記号の H（横は 1 つ目の確率）', (L2 + R2) / 2, H - 4);
  ctx.strokeStyle = COLORS.main; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i <= 100; i++) { const p = i / 100, h = p > 0 && p < 1 ? -p * Math.log2(p) - (1 - p) * Math.log2(1 - p) : 0; if (i) ctx.lineTo(X(p), Y(h)); else ctx.moveTo(X(p), Y(h)); } ctx.stroke(); ctx.lineWidth = 1;
  if (R.D.length === 2 && !hide) { ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.arc(X(R.D[0].p), Y(R.H), 5, 0, 7); ctx.fill(); }
}
const redraw = redrawer(draw);
function render() {
  R = compute(); const hide = lesson.answer !== 'show', tx = !!state.text;
  $('nR').value = state.n; $('nV').textContent = tx ? `${R.k}（文章）` : state.n; $('nR').disabled = tx;
  for (let i = 0; i < 8; i++) { $(`row${i}`).style.display = !tx && i < state.n ? '' : 'none'; $(`w${i}`).value = state.w[i]; $(`wn${i}`).textContent = state.names[i]; $(`wv${i}`).textContent = i < state.n ? `${(R.D[i]?.p * 100 || 0).toFixed(1)}%` : ''; }
  $('wLabel').textContent = tx ? `文章の文字ごとの出やすさ（${state.text.length} 文字・${R.k} 種類）　スライダーにもどすにはお手本を押す` : '起きやすさ（割合は自動で計算）';
  $('sH').textContent = hide ? '？' : `${R.H.toFixed(3)} ビット`; $('sHf').textContent = hide ? '？' : `${R.avg.toFixed(3)} ビット`; $('sF').textContent = `${R.fixed} ビット`;
  const terms = R.D.filter((d) => d.p > 0).slice(0, 8).map((d) => `${d.p.toFixed(3)}×${Math.log2(1 / d.p).toFixed(2)}`);
  $('calc').innerHTML = hide ? '平均で何ビットまで短くできる？ 予想してから開こう。' : `H ＝ Σ p × log₂(1÷p) ＝ ${terms.join(' ＋ ')}${R.D.length > 8 ? ' ＋ …' : ''} ＝ ${R.H.toFixed(3)}<br>ハフマン符号：${R.D.filter((d) => d.p > 0).slice(0, 8).map((d) => `${esc(d.name)}＝${R.C.get(d.name)}`).join('、')}${R.D.length > 8 ? '、…' : ''}<br>平均の長さ ${R.avg.toFixed(3)} ≧ H ${R.H.toFixed(3)}（H より短くはできない）${tx ? `<br>この文章：同じ長さの符号なら ${state.text.length * R.fixed} ビット → ハフマンで ${Math.round(state.text.length * R.avg)} ビット（限界 ${Math.ceil(state.text.length * R.H)} ビット）` : ''}`;
  redraw();
}
for (let i = 0; i < 8; i++) $(`w${i}`).addEventListener('input', (e) => { state.w[i] = Number(e.target.value); render(); });
$('nR').addEventListener('input', (e) => { state.n = Math.round(Number(e.target.value)); render(); });
function usePre(i) { const [, n, w, names] = PRE[i]; state.text = null; state.n = n; w.forEach((x, k) => { state.w[k] = x; }); state.names = [...names, ...NAMES.slice(names.length)]; }
$('pre').innerHTML = PRE.map(([n], i) => `<button class="btn" data-p="${i}">${n}</button>`).join('');
$('pre').addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (b) { usePre(Number(b.dataset.p)); render(); } });
$('txtBtn').addEventListener('click', () => { const t = $('txt').value; state.text = t.length ? t : null; render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('entropy', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (num(v.pre)) usePre(Math.max(0, Math.min(PRE.length - 1, Math.round(num(v.pre)) - 1))); if (v.text) { $('txt').value = v.text; state.text = v.text; } }
  render();
});
