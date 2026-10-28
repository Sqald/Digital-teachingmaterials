'use strict';

/*
 * 会合周期（地学 (4) 惑星の運動）
 * 円軌道、半径 ＝ P^(2/3) AU（ケプラーの第 3 法則）。S ＝ 1/|1/P − 1/E|。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const PL = [['自由に', null], ['水星', 0.241], ['金星', 0.615], ['火星', 1.881], ['木星', 11.86], ['土星', 29.46]];
const state = { lp: Math.log10(1.881), t: 0, playing: false, pl: 3, meets: [] };
const lesson = { answer: 'show', lock: false };
const P = () => 10 ** state.lp;
const S = () => (Math.abs(1 / P() - 1) < 1e-6 ? Infinity : 1 / Math.abs(1 / P() - 1));
$('plSel').innerHTML = PL.map(([n], i) => `<option value="${i}">${n}</option>`).join('');
const cv = $('plane'), ctx = cv.getContext('2d');
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, cx = W / 2, cy = H / 2, ap = Math.pow(P(), 2 / 3), maxR = Math.max(1, ap), k = (Math.min(W, H) * 0.44) / maxR; ctx.fillStyle = '#0a1020'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; [1, ap].forEach((rr) => { ctx.beginPath(); ctx.arc(cx, cy, rr * k, 0, 7); ctx.stroke(); });
  ctx.fillStyle = '#ffd040'; ctx.beginPath(); ctx.arc(cx, cy, 7, 0, 7); ctx.fill();
  const ae = 2 * Math.PI * state.t, apA = (2 * Math.PI * state.t) / P(), E = [cx + k * Math.cos(ae), cy - k * Math.sin(ae)], Q = [cx + ap * k * Math.cos(apA), cy - ap * k * Math.sin(apA)];
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(...E); ctx.moveTo(cx, cy); ctx.lineTo(...Q); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#4a8ad0'; ctx.beginPath(); ctx.arc(...E, 6, 0, 7); ctx.fill(); ctx.fillStyle = '#e06040'; ctx.beginPath(); ctx.arc(...Q, 6, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText('地球', E[0], E[1] + 18); ctx.fillText(PL[state.pl][0] === '自由に' ? '惑星' : PL[state.pl][0], Q[0], Q[1] - 10);
  ctx.textAlign = 'left'; ctx.fillText(`${fmt(state.t, 2)} 年`, 8, 16); if (!hidden && state.meets.length) ctx.fillText(`一直線になった：${state.meets.map((m) => fmt(m, 2)).join('、')} 年`, 8, H - 8);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', inner = P() < 1;
  $('plSel').value = state.pl; $('plSel').disabled = lesson.lock; $('pR').value = state.lp; $('pV').textContent = `${fmt(P(), P() < 1 ? 3 : 2)} 年`; $('pR').disabled = lesson.lock;
  $('goBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 時間を進める';
  $('calc').innerHTML = `${inner ? '内惑星' : '外惑星'}：1/S ＝ ${inner ? `1/${fmt(P(), 3)} − 1/1` : `1/1 − 1/${fmt(P(), 3)}`}<br>会合周期 S：<b></b>`;
  hideable($('calc').querySelector('b'), Number.isFinite(S()) ? `${fmt(S(), 3)} 年（${fmt(S() * 365.25, 0)} 日）` : '地球と同じ周期なので、ならび方は変わらない', hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { const before = state.t; state.t += dt * 0.6; const S0 = S(); if (Number.isFinite(S0) && Math.floor(state.t / S0) > Math.floor(before / S0)) { state.meets.push(Math.floor(state.t / S0) * S0); if (state.meets.length > 4) state.meets.shift(); } update(); } requestAnimationFrame(loop); }
$('plSel').addEventListener('change', (e) => { state.pl = Number(e.target.value); const p = PL[state.pl][1]; if (p) state.lp = Math.log10(p); state.t = 0; state.meets = []; update(); });
$('pR').addEventListener('input', (e) => { state.lp = Number(e.target.value); state.pl = 0; state.t = 0; state.meets = []; update(); });
$('goBtn').addEventListener('click', () => { state.playing = !state.playing; update(); });
$('resetBtn').addEventListener('click', () => { state.t = 0; state.meets = []; state.playing = false; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('synodic-period', (v, { entered }) => {
  if (entered) { const i = PL.findIndex((x) => x[0] === v.planet); if (i > 0) { state.pl = i; state.lp = Math.log10(PL[i][1]); } const p = Number(v.P); if (v.P !== null && v.P !== '' && v.P !== undefined && Number.isFinite(p) && p > 0) { state.lp = Math.log10(p); state.pl = 0; } state.t = 0; state.meets = []; state.playing = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
