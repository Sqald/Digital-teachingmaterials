'use strict';

const { hideable, COLORS, FONT, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const cv = $('plane'), ctx = cv.getContext('2d');
const setup = () => { const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, r.width, r.height); return [r.width, r.height]; };
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const slider = (id, key, state, upd, f = Number) => $(id).addEventListener('input', (e) => { state[key] = f(Number(e.target.value)); upd(); });

/*
 * 小数のしくみ（算数 小3〜小4）
 * 数直線の表示はば 10・1・0.1（拡大レベル 0〜2）。赤の数を中心にして、目もりは表示はばの 1/10 と 1/100。
 */

const state = { x: 2.37, y: 2.4, zoom: 0, cmp: false };
const lesson = { answer: 'show', lock: false };
const WID = [10, 1, 0.1];
const r3 = (v) => Math.round(v * 1000) / 1000;
const f3 = (v) => String(r3(v));
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), w = WID[state.zoom], lo = state.zoom === 0 ? 0 : Math.min(10 - w, Math.max(0, Math.floor(state.x / w) * w)), hi = lo + w, X = (v) => 30 + ((v - lo) / w) * (W - 60), y = H * 0.5;
  ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(15, y); ctx.lineTo(W - 15, y); ctx.stroke();
  const step = w / 100;
  for (let k = 0; k <= 100; k++) { const v = lo + k * step, big = k % 10 === 0, mid = k % 5 === 0; ctx.lineWidth = big ? 2.2 : 1; ctx.beginPath(); ctx.moveTo(X(v), y - (big ? 16 : mid ? 10 : 5)); ctx.lineTo(X(v), y + (big ? 16 : mid ? 10 : 5)); ctx.stroke();
    if (big) { ctx.fillStyle = '#1f2933'; ctx.font = `${k % 50 === 0 ? 700 : 400} 13px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(f3(v), X(v), y + 34); } }
  const mark = (v, col, up) => { if (v < lo - 1e-9 || v > hi + 1e-9) { ctx.fillStyle = col; ctx.font = `12px ${FONT}`; ctx.textAlign = v < lo ? 'left' : 'right'; ctx.fillText(v < lo ? `◀ ${hidden ? '' : f3(v)}` : `${hidden ? '' : f3(v)} ▶`, v < lo ? 18 : W - 18, up ? y - 40 : y + 60); return; } ctx.fillStyle = col; ctx.beginPath(); if (up) { ctx.moveTo(X(v), y - 3); ctx.lineTo(X(v) - 8, y - 22); ctx.lineTo(X(v) + 8, y - 22); } else { ctx.moveTo(X(v), y + 3); ctx.lineTo(X(v) - 8, y + 22); ctx.lineTo(X(v) + 8, y + 22); } ctx.closePath(); ctx.fill(); ctx.font = `700 15px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(hidden ? '？' : f3(v), X(v), up ? y - 28 : y + 58); };
  mark(state.x, COLORS.red, true); if (state.cmp) mark(state.y, COLORS.main, false);
  ctx.fillStyle = '#5b6672'; ctx.font = `13px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText(`1 目もり ＝ ${f3(step)}`, 12, 20);
}
const redraw = redrawer(draw);
const parts = (v) => { const n = Math.round(v * 1000), a = Math.floor(n / 1000), b = Math.floor(n / 100) % 10, c = Math.floor(n / 10) % 10, d = n % 10; return [a, b, c, d]; };
function update() {
  const hidden = lesson.answer !== 'show', [a, b, c, d] = parts(state.x), cm = r3(state.x) > r3(state.y) ? '＞' : r3(state.x) < r3(state.y) ? '＜' : '＝';
  $('xR').value = state.x; $('xV').textContent = f3(state.x); $('yR').value = state.y; $('yV').textContent = f3(state.y); $('cmpChk').checked = state.cmp; $('yR').disabled = !state.cmp;
  $('zoomLbl').textContent = `はば ${WID[state.zoom]}`; $('zoomIn').disabled = state.zoom >= 2; $('zoomOut').disabled = state.zoom <= 0;
  $('calc').innerHTML = `赤の数：<b></b>${state.cmp ? '<br>くらべると：<span></span>' : ''}`;
  hideable($('calc').querySelector('b'), `${f3(state.x)} は 1 が ${a} こ、0.1 が ${b} こ、0.01 が ${c} こ${d ? `、0.001 が ${d} こ` : ''}<br>（0.01 が ${Math.round(state.x * 100)} こ分${d ? ' ＋ 0.001 が ' + d + ' こ' : ''}）`, hidden);
  if (state.cmp) hideable($('calc').querySelector('span'), `${f3(state.x)} ${cm} ${f3(state.y)}`, hidden);
  redraw();
}
slider('xR', 'x', state, update, r3); slider('yR', 'y', state, update, r3);
$('cmpChk').addEventListener('change', (e) => { state.cmp = e.target.checked; update(); });
$('zoomIn').addEventListener('click', () => { state.zoom = Math.min(2, state.zoom + 1); update(); });
$('zoomOut').addEventListener('click', () => { state.zoom = Math.max(0, state.zoom - 1); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('decimal-structure', (v, { entered }) => {
  if (entered) { if (num(v.x) !== null) state.x = r3(num(v.x)); if (num(v.y) !== null) state.y = r3(num(v.y)); if (num(v.zoom) !== null) state.zoom = Math.max(0, Math.min(2, Math.round(num(v.zoom)))); if (v.cmp !== undefined && v.cmp !== null) state.cmp = !!v.cmp; }
  lesson.lock = !!v.lock; $('xR').disabled = lesson.lock;
  lesson.answer = v.answer;
  update();
});
