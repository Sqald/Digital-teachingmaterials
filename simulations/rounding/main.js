'use strict';

/*
 * がい数と四捨五入（算数 小4）
 * 単位 u（十・百・千…、上から何けたのときは数の大きさから決める）で四捨五入。数直線は u の 2 つ分の幅を表示する。
 */

const { hideable, COLORS, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { n: 3482, place: '100' };
const lesson = { answer: 'show', lock: false };
function unit() { if (state.place.startsWith('top')) { const k = Number(state.place.slice(3)), len = String(Math.max(1, state.n)).length; return 10 ** Math.max(0, len - k); } return Number(state.place); }
const round = (n, u) => Math.floor(n / u + 0.5) * u;
const cv = $('plane'), ctx = cv.getContext('2d');
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, u = unit(), lo = Math.floor(state.n / u) * u - u * 0.6, hi = Math.floor(state.n / u) * u + u * 1.6, X = (v) => 20 + ((v - lo) / (hi - lo)) * (W - 40), y = H * 0.55, R = round(state.n, u); ctx.clearRect(0, 0, W, H);
  if (!hidden) { ctx.fillStyle = 'rgba(31,122,209,0.15)'; ctx.fillRect(X(R - u / 2), y - 22, X(R + u / 2) - X(R - u / 2), 44); }
  ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(10, y); ctx.lineTo(W - 10, y); ctx.stroke();
  const small = u / 10; for (let v = Math.ceil(lo / small) * small; v <= hi; v += small) { const big = Math.abs(v / u - Math.round(v / u)) < 1e-9, half = Math.abs(v / u - Math.round(v / u) - 0.5) < 1e-9 || Math.abs(v / u - Math.round(v / u) + 0.5) < 1e-9; ctx.lineWidth = big ? 2.5 : 1; ctx.beginPath(); ctx.moveTo(X(v), y - (big ? 14 : half ? 10 : 6)); ctx.lineTo(X(v), y + (big ? 14 : half ? 10 : 6)); ctx.stroke(); if (big) { ctx.fillStyle = '#1f2933'; ctx.font = `700 14px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(String(Math.round(v)), X(v), y + 34); } if (half && !hidden) { ctx.fillStyle = '#9aa5b1'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(`${Math.round(v)}`, X(v), y - 16); } }
  ctx.fillStyle = COLORS.red; ctx.beginPath(); ctx.moveTo(X(state.n), y - 4); ctx.lineTo(X(state.n) - 8, y - 22); ctx.lineTo(X(state.n) + 8, y - 22); ctx.closePath(); ctx.fill(); ctx.font = `700 14px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(String(state.n), X(state.n), y - 28);
  if (!hidden) { ctx.strokeStyle = COLORS.main; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X(state.n), y + 4); ctx.quadraticCurveTo((X(state.n) + X(R)) / 2, y + 50, X(R), y + 16); ctx.stroke(); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', u = unit(), R = round(state.n, u), digit = Math.floor((state.n % u) / (u / 10));
  $('nR').value = state.n; $('nV').textContent = state.n; $('placeSel').value = state.place; $('placeSel').disabled = lesson.lock;
  $('calc').innerHTML = `${u >= 10 ? `${['', '一', '十', '百', '千', '一万'][String(u / 10).length]}の位の数字は ${digit}` : ''} → <b></b><br>がい数：<span></span><br>${'四捨五入してこの数になる整数のはんい'}：<i></i>`;
  hideable($('calc').querySelector('b'), digit >= 5 ? '切り上げ' : '切りすて', hidden); hideable($('calc').querySelector('span'), `約 ${R}`, hidden);
  hideable($('calc').querySelector('i'), `${Math.max(0, R - u / 2)} 以上 ${R + u / 2} 未満（${Math.max(0, R - u / 2)}〜${R + u / 2 - 1}）`, hidden);
  redraw();
}
$('nR').addEventListener('input', (e) => { state.n = Math.round(Number(e.target.value)); update(); });
$('placeSel').addEventListener('change', (e) => { state.place = e.target.value; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('rounding', (v, { entered }) => {
  if (entered) { const x = Number(v.n); if (v.n !== null && v.n !== '' && v.n !== undefined && Number.isFinite(x)) state.n = Math.round(x); if (['10', '100', '1000', '10000', 'top1', 'top2'].includes(String(v.place))) state.place = String(v.place); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
