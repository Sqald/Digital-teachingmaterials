'use strict';

/*
 * 恒星の等級と明るさ（地学 (4) 恒星の明るさ）
 * 明るさの比 ＝ 100^(Δm/5)。絶対等級 M ＝ m ＋ 5 − 5 log₁₀ d。星の値はおよその値。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const STARS = [['自由に', null, null], ['シリウス', -1.46, 2.64], ['ベガ', 0.03, 7.68], ['デネブ', 1.25, 800], ['北極星', 1.98, 133], ['ベテルギウス', 0.5, 168], ['太陽', -26.74, 4.85e-6]];
const state = { a: 0, b: 1, ld: 1, star: 0 };
const lesson = { answer: 'show', lock: false };
$('starSel').innerHTML = STARS.map(([n], i) => `<option value="${i}">${n}</option>`).join('');
const cv = $('plane'), ctx = cv.getContext('2d');
function star(x, y, m, label) { const L = Math.pow(100, -m / 5), rr = Math.max(1.5, Math.min(60, 9 * Math.pow(L, 0.25))); const g = ctx.createRadialGradient(x, y, 0, x, y, rr * 2); g.addColorStop(0, '#fff'); g.addColorStop(0.3, 'rgba(255,240,200,0.9)'); g.addColorStop(1, 'rgba(255,240,200,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rr * 2, 0, 7); ctx.fill(); ctx.fillStyle = '#ccc'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(label, x, y + 72); }
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height; ctx.fillStyle = '#0a1020'; ctx.fillRect(0, 0, W, H);
  star(W * 0.28, H * 0.42, Math.max(state.a, -2), `A：${fmt(state.a, 2)} 等`); star(W * 0.72, H * 0.42, state.b, `B：${fmt(state.b, 2)} 等`);
  ctx.fillStyle = '#9ab'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText('（見た目の大きさは明るさのめやす）', 8, H - 8);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', dm = state.b - state.a, ratio = Math.pow(100, dm / 5), d = 10 ** state.ld, M = state.a + 5 - 5 * state.ld;
  $('starSel').value = state.star; for (const [id, k, f] of [['aR', 'a', (x) => `${fmt(x, 2)} 等`], ['bR', 'b', (x) => `${fmt(x, 2)} 等`], ['dR', 'ld', (x) => `${fmt(10 ** x, 10 ** x < 10 ? 2 : 0)} pc`]]) { $(id).value = Math.max(Number($(id).min), Math.min(Number($(id).max), state[k])); $(id.replace(/R$/, 'V')).textContent = f(state[k]); }
  $('calc').innerHTML = `等級の差 ${fmt(dm, 2)} → A は B の <b></b><br>A の絶対等級：M ＝ ${fmt(state.a, 2)} ＋ 5 − 5 × log₁₀ ${fmt(d, d < 10 ? 2 : 0)} ＝ <span></span><br>A を 10 パーセクに置くと：<i></i>`;
  hideable($('calc').querySelector('b'), `100^(${fmt(dm, 2)}/5) ＝ ${ratio >= 100 ? fmt(ratio, 0) : fmt(ratio, 2)} 倍の明るさ`, hidden);
  hideable($('calc').querySelector('span'), `${fmt(M, 2)} 等`, hidden);
  hideable($('calc').querySelector('i'), Math.abs(M - state.a) < 0.005 ? '今と同じ明るさ（もともと 10 パーセクにある）' : M < state.a ? `今より明るく見える（${fmt(Math.pow(100, (state.a - M) / 5), 2)} 倍）` : `今より暗く見える（1/${fmt(Math.pow(100, (M - state.a) / 5), 2)}）`, hidden);
  redraw();
}
$('starSel').addEventListener('change', (e) => { state.star = Number(e.target.value); const s = STARS[state.star]; if (s[1] !== null) { state.a = s[1]; state.ld = Math.log10(s[2]); } update(); });
for (const [id, k] of [['aR', 'a'], ['bR', 'b'], ['dR', 'ld']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.star = 0; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('magnitude', (v, { entered }) => {
  if (entered) { for (const k of ['a', 'b']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } const s = STARS.findIndex((x) => x[0] === v.star); if (s > 0) { state.star = s; state.a = STARS[s][1]; state.ld = Math.log10(STARS[s][2]); } }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
