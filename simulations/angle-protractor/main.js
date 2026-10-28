'use strict';

const { hideable, COLORS, FONT, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const cv = $('plane'), ctx = cv.getContext('2d');
const setup = () => { const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, r.width, r.height); return [r.width, r.height]; };
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const slider = (id, key, state, upd, f = Number) => $(id).addEventListener('input', (e) => { state[key] = f(Number(e.target.value)); upd(); });

/*
 * 角の大きさと分度器（算数 小4）
 * 頂点を中心に、もとの辺（右または左向き）から反時計まわりに角 a°。辺の先のドラッグは 1° ごと、はなすと 5° ごとにそろう。
 */

const state = { a: 50, base: 'right', prot: true };
const lesson = { answer: 'show', lock: false };
let geo = null;
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), cx = W / 2, cy = H * 0.56, R = Math.min(W * 0.4, H * 0.46), dir = state.base === 'right' ? 1 : -1;
  geo = { cx, cy, R, dir };
  const P = (deg, r) => [cx + dir * r * Math.cos((deg * Math.PI) / 180), cy - r * Math.sin((deg * Math.PI) / 180) * 1];
  if (state.prot) {
    ctx.fillStyle = 'rgba(200,225,250,0.45)'; ctx.strokeStyle = '#5b8bbd'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.3, Math.PI, 0); ctx.stroke();
    for (let d = 0; d <= 180; d++) { const l = d % 10 === 0 ? 14 : d % 5 === 0 ? 9 : 5, a = Math.PI - (d * Math.PI) / 180; ctx.lineWidth = d % 10 ? 0.8 : 1.4; ctx.beginPath(); ctx.moveTo(cx + R * Math.cos(a), cy - R * Math.sin(a)); ctx.lineTo(cx + (R - l) * Math.cos(a), cy - (R - l) * Math.sin(a)); ctx.stroke();
      if (d % 10 === 0) { ctx.fillStyle = '#1f2933'; ctx.font = `${Math.max(9, R * 0.045)}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(180 - d), cx + (R - 24) * Math.cos(a), cy - (R - 24) * Math.sin(a)); ctx.fillStyle = '#5b6672'; ctx.fillText(String(d), cx + (R - 42) * Math.cos(a), cy - (R - 42) * Math.sin(a)); } }
    ctx.textBaseline = 'alphabetic'; ctx.beginPath(); ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy); ctx.stroke(); ctx.fillStyle = '#5b8bbd'; ctx.beginPath(); ctx.arc(cx, cy, 3, 0, 7); ctx.fill();
  }
  // 角のしるし
  ctx.fillStyle = 'rgba(232,184,48,0.35)'; ctx.beginPath(); ctx.moveTo(cx, cy); if (dir > 0) ctx.arc(cx, cy, R * 0.18, 0, -(state.a * Math.PI) / 180, true); else ctx.arc(cx, cy, R * 0.18, Math.PI, Math.PI + (state.a * Math.PI) / 180); ctx.closePath(); ctx.fill();
  ctx.lineCap = 'round'; ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(...P(0, R * 1.08)); ctx.stroke();
  ctx.strokeStyle = COLORS.red; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(...P(state.a, R * 1.08)); ctx.stroke(); ctx.fillStyle = COLORS.red; ctx.beginPath(); ctx.arc(...P(state.a, R * 1.08), 8, 0, 7); ctx.fill(); ctx.lineCap = 'butt';
  ctx.fillStyle = '#1f2933'; ctx.font = `700 18px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText(hidden ? '？°' : `${fmtA(state.a)}°`, 12, 26);
}
const fmtA = (a) => (Math.abs(a - Math.round(a)) < 0.05 ? String(Math.round(a)) : a.toFixed(1));
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', a = state.a;
  $('aR').value = a; $('aV').textContent = hidden ? '？' : `${fmtA(a)}°`; $('aR').disabled = lesson.lock; $('protChk').checked = state.prot; $('baseSel').value = state.base;
  const kind = a < 0.05 ? '' : a < 90 - 0.05 ? '（鋭角：直角より小さい）' : Math.abs(a - 90) < 0.05 ? '（直角）' : a < 180 - 0.05 ? '（鈍角：直角より大きく 180° より小さい）' : Math.abs(a - 180) < 0.05 ? '（一直線）' : a < 360 - 0.05 ? '（180° より大きい角）' : '（1 回転）';
  $('calc').innerHTML = `角の大きさ：<b></b>${a > 180.05 && a < 359.95 ? '<br>もとめ方：<span></span>' : ''}`;
  hideable($('calc').querySelector('b'), `${fmtA(a)}° ${kind}`, hidden);
  if ($('calc').querySelector('span')) hideable($('calc').querySelector('span'), `180° ＋ ${fmtA(a - 180)}° ＝ ${fmtA(a)}°、または 360° − ${fmtA(360 - a)}° ＝ ${fmtA(a)}°`, hidden);
  redraw();
}
let drag = false;
const angAt = (e) => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left - geo.cx) * geo.dir, y = geo.cy - (e.clientY - r.top); let d = (Math.atan2(y, x) * 180) / Math.PI; if (d < 0) d += 360; return d; };
cv.addEventListener('pointerdown', (e) => { if (!geo || lesson.lock) return; const d = angAt(e); const diff = Math.abs(((d - state.a + 540) % 360) - 180); if (diff > 25) return; drag = true; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', (e) => { if (!drag) return; let d = Math.round(angAt(e)); if (state.a > 300 && d < 60) d = 360; if (state.a < 60 && d > 300) d = 0; state.a = d; update(); });
const end = () => { if (drag) { drag = false; state.a = Math.round(state.a / 5) * 5; update(); } };
cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
slider('aR', 'a', state, update);
$('protChk').addEventListener('change', (e) => { state.prot = e.target.checked; update(); });
$('baseSel').addEventListener('change', (e) => { state.base = e.target.value; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('angle-protractor', (v, { entered }) => {
  if (entered) { if (num(v.angle) !== null) state.a = Math.max(0, Math.min(360, num(v.angle))); if (v.base === 'left' || v.base === 'right') state.base = v.base; if (v.prot !== undefined && v.prot !== null) state.prot = !!v.prot; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
