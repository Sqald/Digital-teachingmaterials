'use strict';

/*
 * アイソスタシー（地学基礎 (1) 地球の内部）
 * マントルの密度 3.3 g/cm³、氷 0.9。マントルにしずむ深さ ＝ (地殻の密度 × 厚さ ＋ 0.9 × 氷の厚さ) ÷ 3.3。
 * 地表の高さ ＝ 地殻の厚さ − しずむ深さ（マントルの面を基準）。とけるときは、だんだんにもどる（マントルが流れるのに時間がかかる）。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const RM = 3.3, RI = 0.9;
const state = { c: 35, ice: 3, d: 2.7, melt: 0, playing: false, rebound: 0 };
const lesson = { answer: 'show', lock: false };
const iceNow = () => state.ice * (1 - state.melt);
const sinkEq = (ice) => (state.d * state.c + RI * ice) / RM;
const sinkNow = () => sinkEq(state.ice) + (sinkEq(iceNow()) - sinkEq(state.ice)) * state.rebound;
const cv = $('plane'), ctx = cv.getContext('2d');
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, base = H * 0.38, s = (H * 0.55) / 75, Y = (km) => base + km * s; ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#e6f0f8'; ctx.fillRect(0, 0, W, base); ctx.fillStyle = '#d88a50'; ctx.fillRect(0, base, W, H - base);
  ctx.fillStyle = '#fff'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText('マントル（3.3 g/cm³）', 8, H - 10);
  // 比べるための海洋地殻（左）
  const oc = 7, os = (3.0 * oc + 1.03 * 4) / RM; ctx.fillStyle = '#7a8a9a'; ctx.fillRect(W * 0.02, Y(os - oc), W * 0.2, oc * s); ctx.fillStyle = 'rgba(60,130,210,0.5)'; ctx.fillRect(W * 0.02, Y(os - oc - 4), W * 0.2, 4 * s);
  ctx.fillStyle = '#1f2933'; ctx.font = `11px ${Plot.FONT}`; ctx.fillText('海洋地殻＋海', W * 0.03, Y(os - oc - 4) - 6);
  // 大陸地殻
  const sk = sinkNow(), top = sk - state.c, x0 = W * 0.36, w = W * 0.4;
  ctx.fillStyle = '#b89a70'; ctx.fillRect(x0, Y(top), w, state.c * s); ctx.strokeStyle = '#7a5a3a'; ctx.strokeRect(x0, Y(top), w, state.c * s);
  const ic = iceNow(); if (ic > 0.01) { ctx.fillStyle = '#e8f4ff'; ctx.strokeStyle = '#9ac'; ctx.beginPath(); ctx.moveTo(x0 + 10, Y(top)); ctx.quadraticCurveTo(x0 + w / 2, Y(top - ic * 3), x0 + w - 10, Y(top)); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#1f2933'; ctx.fillText(`氷床 ${fmt(ic, 2)} km（たては 3 倍）`, x0 + w / 2 - 50, Y(top - ic * 3) - 6); }
  ctx.fillStyle = '#1f2933'; ctx.font = `700 12px ${Plot.FONT}`; ctx.fillText('大陸地殻', x0 + 8, Y(top) + 18);
  // 目もり
  ctx.strokeStyle = '#1f2933'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(x0 + w + 6, Y(top)); ctx.lineTo(W - 10, Y(top)); ctx.moveTo(x0 + w + 6, Y(0)); ctx.lineTo(W - 10, Y(0)); ctx.stroke(); ctx.setLineDash([]);
  if (!hidden) { ctx.fillStyle = COLORS.red; ctx.font = `700 12px ${Plot.FONT}`; ctx.fillText(`地表 ${fmt(-top, 2)} km`, x0 + w + 10, Y(top) - 4); ctx.fillText(`根 ${fmt(sk, 1)} km`, x0 + w + 10, Y(sk) + 14); }
  ctx.strokeStyle = COLORS.red; ctx.beginPath(); ctx.moveTo(x0 + w + 4, Y(sk)); ctx.lineTo(W - 10, Y(sk)); ctx.stroke();
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', s0 = sinkEq(state.ice), s1 = sinkEq(0);
  for (const [id, k, d, u] of [['cR', 'c', 1, ' km'], ['iR', 'ice', 2, ' km'], ['dR', 'd', 2, '']]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = `${fmt(state[k], d)}${u}`; }
  $('meltBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 氷床をとかす';
  $('calc').innerHTML = `しずむ深さ ＝ (${fmt(state.d, 2)} × ${fmt(state.c, 1)} ＋ 0.9 × ${fmt(state.ice, 2)}) ÷ 3.3<br>＝ <b></b><br>氷床がすべてとけると地表は：<span></span>`;
  hideable($('calc').querySelector('b'), `${fmt(s0, 2)} km（マントルの面からの地表の高さ ${fmt(state.c - s0, 2)} km）`, hidden);
  hideable($('calc').querySelector('span'), `${fmt((s0 - s1) * 1000, 0)} m 上がる（氷の厚さの ${fmt(RI / RM * 100, 0)}% ぶん）`, hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { state.melt = Math.min(1, state.melt + dt * 0.4); state.rebound = Math.min(1, state.rebound + dt * 0.15); if (state.rebound >= 1) state.playing = false; update(); } requestAnimationFrame(loop); }
for (const [id, k] of [['cR', 'c'], ['iR', 'ice'], ['dR', 'd']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.melt = 0; state.rebound = 0; update(); });
$('meltBtn').addEventListener('click', () => { if (state.rebound >= 1) { state.melt = 0; state.rebound = 0; } state.playing = !state.playing; update(); });
$('resetBtn').addEventListener('click', () => { state.melt = 0; state.rebound = 0; state.playing = false; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('isostasy', (v, { entered }) => {
  if (entered) { for (const [k, key] of [['c', 'crust'], ['ice', 'ice'], ['d', 'density']]) { const x = Number(v[key]); if (v[key] !== null && v[key] !== '' && v[key] !== undefined && Number.isFinite(x)) state[k] = x; } state.melt = 0; state.rebound = 0; state.playing = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
