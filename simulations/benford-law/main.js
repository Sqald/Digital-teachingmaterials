'use strict';

/*
 * 数字の先頭は 1 が多い（ベンフォードの法則）。2 のべき乗・フィボナッチ数（BigInt で本当に計算）、かけ算でふえる量のモデル、一様な乱数、身長のモデル、自分で入れた数の先頭（または 2 けた目）の数字を本当に数え、log₁₀(1＋1/d) とくらべて平均絶対偏差（MAD）を出す。
 */
const { $, canvas, seg, rng } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const DATA = {
  pow2: ['2 の 1 乗〜1000 乗', () => { const a = []; let x = 1n; for (let i = 1; i <= 1000; i++) { x *= 2n; a.push(x.toString()); } return a; }],
  fib: ['フィボナッチ数（1000 個）', () => { const a = []; let p = 1n, q = 1n; for (let i = 0; i < 1000; i++) { a.push(p.toString()); [p, q] = [q, p + q]; } return a; }],
  town: ['町の人口（モデル：かけ算でふえる・2000 町）', () => { const R = rng(3); return Array.from({ length: 2000 }, () => String(Math.round(Math.exp(Math.log(300) + R() * Math.log(3e6 / 300))))); }],
  price: ['お店の値段（モデル・1000 品）', () => { const R = rng(9); return Array.from({ length: 1000 }, () => String(Math.round(Math.exp(4 + 1.6 * R.normal())))).filter((s) => s !== '0'); }],
  uni: ['でたらめな整数 1〜9999（一様・2000 個）', () => { const R = rng(4); return Array.from({ length: 2000 }, () => String(1 + R.int(9999))); }],
  tall: ['中学生の身長 cm（モデル・1000 人）', () => { const R = rng(5); return Array.from({ length: 1000 }, () => String(Math.round(155 + 8 * R.normal()))); }],
  user: ['自分で入れた数', null],
};
const state = { data: 'pow2', pos: 1, user: [] };
const lesson = { answer: 'show' };
const cv = $('cv');
const law = (d, pos) => (pos === 1 ? Math.log10(1 + 1 / d) : Array.from({ length: 9 }, (_, k) => Math.log10(1 + 1 / (10 * (k + 1) + d))).reduce((a, b) => a + b, 0));
function nums() { return state.data === 'user' ? state.user : DATA[state.data][1](); }
function count() {
  const L = nums().map((s) => s.replace(/^[-0.]+/, '').replace(/\D/g, '')).filter((s) => s.length >= state.pos && s[0] !== '0');
  const lo = state.pos === 1 ? 1 : 0, c = Array(10).fill(0); L.forEach((s) => { c[Number(s[state.pos - 1])]++; });
  const n = L.length, ds = Array.from({ length: 10 - lo }, (_, i) => i + lo), p = ds.map((d) => (n ? c[d] / n : 0)), e = ds.map((d) => law(d, state.pos)), mad = ds.reduce((a, d, i) => a + Math.abs(p[i] - e[i]), 0) / ds.length;
  return { n, ds, p, e, mad, c };
}
let R = null;
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', L = 40, Rr = W - 10, T = 12, B = H - 24, mx = 0.4, bw = (Rr - L) / R.ds.length, Y = (v) => B - (Math.min(mx, v) / mx) * (B - T);
  ctx.strokeStyle = '#eef0f2'; ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; [0, 0.1, 0.2, 0.3, 0.4].forEach((v) => { ctx.beginPath(); ctx.moveTo(L, Y(v)); ctx.lineTo(Rr, Y(v)); ctx.stroke(); ctx.fillText(`${v * 100}%`, L - 4, Y(v) + 3); });
  R.ds.forEach((d, i) => { const x = L + i * bw; if (!hide) { ctx.fillStyle = COLORS.main; ctx.fillRect(x + bw * 0.15, Y(R.p[i]), bw * 0.7, B - Y(R.p[i])); } ctx.fillStyle = '#1f2933'; ctx.font = '700 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(d, x + bw / 2, H - 8); ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.arc(x + bw / 2, Y(R.e[i]), 4.5, 0, 7); ctx.fill(); });
  ctx.strokeStyle = COLORS.warm; ctx.beginPath(); R.ds.forEach((d, i) => { const x = L + (i + 0.5) * bw; if (i) ctx.lineTo(x, Y(R.e[i])); else ctx.moveTo(x, Y(R.e[i])); }); ctx.stroke();
  ctx.fillStyle = COLORS.warm; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; ctx.fillText('● ベンフォードの法則', Rr, T + 4);
}
const redraw = redrawer(draw);
function render() {
  R = count(); const hide = lesson.answer !== 'show';
  $('sN').textContent = `${R.n.toLocaleString()} 個`; const i1 = R.ds.indexOf(1);
  $('s1').textContent = hide ? '？' : `${(R.p[i1] * 100).toFixed(1)}%`; $('sM').textContent = hide ? '？' : R.n ? R.mad.toFixed(4) : '—';
  $('sM').className = `v ${hide || !R.n ? '' : R.mad < 0.012 ? 'good' : 'bad'}`;
  $('calc').innerHTML = hide ? '1〜9 のどれが多いと思う？ 予想してから開こう。' : !R.n ? '数がない。' : `${state.pos === 1 ? '先頭が 1 になる割合（法則）＝ log₁₀(1 ＋ 1 ÷ 1) ＝ log₁₀ 2 ＝ 0.301' : '2 けた目の法則は、先頭の 1〜9 それぞれの場合を足して計算'}<br>MAD ＝ |実際 − 法則| の平均 ＝ ${R.mad.toFixed(4)}<br><span class="note">めやす：0.012 より小さければ法則に近い（${R.mad < 0.012 ? '近い' : '法則に合わない'}）。数が少ないと、たまたまずれやすい</span>`;
  redraw();
}
$('dataSel').innerHTML = Object.entries(DATA).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('dataSel').addEventListener('change', (e) => { state.data = e.target.value; render(); });
const setPos = seg('digSeg', (v) => { state.pos = Number(v); render(); });
function useUser() { state.user = $('userIn').value.split(/[\s,、，]+/).map((s) => s.trim()).filter((s) => /\d/.test(s)); state.data = 'user'; $('dataSel').value = 'user'; render(); }
$('userBtn').addEventListener('click', useUser);
$('fakeBtn').addEventListener('click', () => { $('userIn').value = ''; $('userIn').focus(); $('userIn').placeholder = '頭の中で考えた「それらしい金額」を 30 個、自分で入れてみよう（例：4823 7150 …）'; });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('benford-law', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.data) { state.data = v.data; $('dataSel').value = v.data; } if (v.pos) { state.pos = Number(v.pos); setPos(v.pos); } if (v.nums) { $('userIn').value = v.nums; useUser(); } }
  render();
});
