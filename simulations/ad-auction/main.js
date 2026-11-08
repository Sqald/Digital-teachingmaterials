'use strict';

/*
 * ネット広告のオークション（1 位価格と 2 位価格の封印入札）。相手 3 社の入札（乱数）に対して、あなたの入札額ごとのもうけ（価値−支払い、負けたら 0）を本当に計算してグラフにし、1,000 回の平均で入札の割合ともうけの関係を調べる。会社と金額は架空。
 */
const { $, canvas, seg, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const OTH = ['ゲーム会社', '塾', '飲み物の会社'];
const state = { type: 'second', v: 60, b: 60, f: 1, seed: 3, others: [] };
const lesson = { answer: 'show' };
const cv = $('cv');
function newOthers() { const R = rng(state.seed); state.others = OTH.map(() => Math.round(10 + R() * 80)); }
function result(bid, others) { const all = [bid, ...others], mx = Math.max(...all), win = bid >= mx && bid > 0, second = Math.max(...others); const price = !win ? 0 : state.type === 'second' ? second : bid; return { win, price, gain: win ? state.v - price : 0 }; }
function sim(f, type) {
  const R = rng(99); let sum = 0;
  for (let i = 0; i < 1000; i++) { const v = 10 + R() * 90, o = [0, 1, 2].map(() => { const ov = 10 + R() * 90; return type === 'second' ? ov : ov * 0.75; }), bid = v * f, mx = Math.max(...o); if (bid > mx) sum += v - (type === 'second' ? mx : bid); }
  return sum / 1000;
}
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', L = 46, R = W - 10, T = 18, B = H - 28, X = (b) => L + (b / 120) * (R - L), vals = Array.from({ length: 121 }, (_, b) => result(b, state.others).gain), lo = Math.min(-20, ...vals), hi = Math.max(20, ...vals), Y = (g) => B - ((g - lo) / (hi - lo)) * (B - T);
  ctx.strokeStyle = '#9aa5b1'; ctx.beginPath(); ctx.moveTo(L, Y(0)); ctx.lineTo(R, Y(0)); ctx.stroke();
  ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; [0, 20, 40, 60, 80, 100, 120].forEach((b) => ctx.fillText(`${b} 円`, X(b), B + 4)); ctx.fillText('あなたの入札額', (L + R) / 2, B + 15);
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; [lo, 0, hi].forEach((g) => ctx.fillText(`${Math.round(g)}`, L - 4, Y(g)));
  ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText('もうけ（円）', L + 4, 2);
  if (!hide) { ctx.strokeStyle = COLORS.main; ctx.lineWidth = 2.5; ctx.beginPath(); vals.forEach((g, b) => { if (b) ctx.lineTo(X(b), Y(g)); else ctx.moveTo(X(b), Y(g)); }); ctx.stroke(); ctx.lineWidth = 1; }
  ctx.strokeStyle = '#23885b'; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(X(state.v), T); ctx.lineTo(X(state.v), B); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#23885b'; ctx.textAlign = 'center'; ctx.fillText('本当の価値', X(state.v), T);
  ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.arc(X(state.b), Y(result(state.b, state.others).gain), 6, 0, 7); ctx.fill();
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', r = result(state.b, state.others), all = [['あなた', state.b], ...OTH.map((n, i) => [n, state.others[i]])].sort((a, b) => b[1] - a[1]);
  $('vR').value = state.v; $('vV').textContent = `${state.v} 円`; $('bR').value = state.b; $('bV').textContent = `${state.b} 円`; $('fR').value = state.f; $('fV').textContent = `${state.f.toFixed(2)} 倍`;
  $('tb').innerHTML = `<tr><th>順位</th><th>会社</th><th class="num">入札額</th></tr>${all.map(([n, b], i) => `<tr class="${n === 'あなた' ? 'on' : ''}"><td>${i + 1}</td><td>${n}</td><td class="num">${b} 円</td></tr>`).join('')}`;
  $('msg').innerHTML = hide ? '結果は？' : r.win ? `<span class="pill ok">落札</span> 支払い ${r.price} 円（${state.type === 'second' ? '2 番目の入札額' : '自分の入札額'}）→ もうけ ＝ ${state.v} − ${r.price} ＝ <b>${r.gain} 円</b>` : `<span class="pill warn">負け</span> 広告は出ない。もうけ 0 円。`;
  const fs = [0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.2].map((f) => [f, sim(f, state.type)]), bestF = fs.reduce((a, b) => (b[1] > a[1] ? b : a));
  $('calc').innerHTML = hide ? '？' : `入札の割合 ${state.f.toFixed(2)} 倍のとき、1 回あたりの平均のもうけ ＝ <b>${sim(state.f, state.type).toFixed(2)} 円</b><br>${fs.map(([f, g]) => `${f.toFixed(1)} 倍：${g.toFixed(2)}`).join('　')}<br>一番得なのは <b>${bestF[0].toFixed(1)} 倍</b>${state.type === 'second' ? '（正直に入札）' : '（少し安く入札）'}<br><span class="note">相手 3 社の価値もでたらめに決め、${state.type === 'second' ? '正直に' : '価値の 0.75 倍で'}入札するとした</span>`;
  redraw();
}
const setType = seg('typeSeg', (v) => { state.type = v; render(); });
$('newBtn').addEventListener('click', () => { state.seed++; newOthers(); render(); });
$('vR').addEventListener('input', (e) => { state.v = Math.round(Number(e.target.value)); render(); });
$('bR').addEventListener('input', (e) => { state.b = Math.round(Number(e.target.value)); render(); });
$('fR').addEventListener('input', (e) => { state.f = Number(e.target.value); render(); });
new ResizeObserver(redraw).observe(cv);
newOthers(); render();
window.Steps.init('ad-auction', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.type) { state.type = v.type; setType(v.type); } if (num(v.v)) state.v = num(v.v); if (num(v.b) !== null) state.b = num(v.b); }
  render();
});
