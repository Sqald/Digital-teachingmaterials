'use strict';

/*
 * フェーン現象（地学基礎 (3) 大気の運動）
 * 乾燥断熱減率 1℃/100 m、湿潤断熱減率 0.5℃/100 m（めやす）。露点は上昇で 0.2℃/100 m 下がるとして、雲のできる高さ ＝ 125 ×（気温 − 露点）m。
 * 雲の水はすべて風上で雨として落ちるとする。風下は山頂から乾燥断熱減率で下りる。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { T: 25, Td: 18, h: 2500, x: 0, playing: false };
const lesson = { answer: 'show', lock: false };
function calc() { const lcl = Math.max(0, 125 * (state.T - state.Td)), base = Math.min(lcl, state.h), Tb = state.T - base / 100, Ttop = Tb - (state.h - base) * 0.005, Tlee = Ttop + state.h / 100; return { lcl, base, Tb, Ttop, Tlee, cloud: lcl < state.h }; }
const cv = $('plane'), ctx = cv.getContext('2d');
function draw() {
  const hidden = lesson.answer !== 'show', C = calc();
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, gy = H * 0.88, sc = (H * 0.7) / 4200, Y = (m) => gy - m * sc, xL = W * 0.08, xT = W * 0.5, xR = W * 0.92; ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#e6f0f8'; ctx.fillRect(0, 0, W, gy);
  ctx.fillStyle = '#7a9a5a'; ctx.beginPath(); ctx.moveTo(xL - 40, gy); ctx.lineTo(xT, Y(state.h)); ctx.lineTo(xR + 40, gy); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#8a6b4a'; ctx.fillRect(0, gy, W, H - gy);
  const path = (s) => { if (s < 0.5) { const u = s / 0.5; return [xL + (xT - xL) * u, Y(state.h * u) - 14]; } const u = (s - 0.5) / 0.5; return [xT + (xR - xT) * u, Y(state.h * (1 - u)) - 14]; };
  // 雲
  if (C.cloud) { const u0 = C.base / state.h; ctx.fillStyle = 'rgba(255,255,255,0.95)'; for (let k = 0; k < 8; k++) { const u = u0 + (1 - u0) * (k / 7); const [x, y] = path(u * 0.5); ctx.beginPath(); ctx.arc(x, y - 6, 18, 0, 7); ctx.fill(); } ctx.strokeStyle = 'rgba(31,122,209,0.7)'; ctx.lineWidth = 1.5; for (let k = 0; k < 10; k++) { const u = u0 + (1 - u0) * Math.random(); const [x, y] = path(u * 0.5); ctx.beginPath(); ctx.moveTo(x, y + 12); ctx.lineTo(x - 3, y + 22); ctx.stroke(); } ctx.fillStyle = '#5b6672'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'right'; ctx.fillText(`雲のできる高さ ${fmt(C.base, 0)} m`, path(u0 * 0.5)[0] - 10, path(u0 * 0.5)[1] + 4); }
  // 空気のかたまり
  const [px, py] = path(state.x), temp = state.x <= 0.5 ? (() => { const m = state.h * (state.x / 0.5); return m <= C.base ? state.T - m / 100 : C.Tb - (m - C.base) * 0.005; })() : C.Ttop + (state.h * ((state.x - 0.5) / 0.5)) / 100;
  ctx.fillStyle = 'rgba(208,64,43,0.25)'; ctx.strokeStyle = COLORS.red; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px, py, 16, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#1f2933'; ctx.font = `700 11px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(hidden && state.x > 0.5 ? '？℃' : `${fmt(temp, 1)}℃`, px, py + 4);
  ctx.font = `12px ${Plot.FONT}`; ctx.fillText(`風上 ${fmt(state.T, 1)}℃`, xL, gy + 18); ctx.fillText(hidden ? '風下 ？℃' : `風下 ${fmt(C.Tlee, 1)}℃`, xR, gy + 18); ctx.fillText(hidden ? '山頂 ？℃' : `山頂 ${fmt(C.Ttop, 1)}℃`, xT, Y(state.h) - 40);
  ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(20, H * 0.12); ctx.lineTo(70, H * 0.12); ctx.lineTo(62, H * 0.12 - 5); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.textAlign = 'left'; ctx.fillText('風', 76, H * 0.12 + 4);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', C = calc();
  if (state.Td > state.T) state.Td = state.T;
  for (const [id, k, u, d] of [['tR', 'T', '℃', 1], ['dR', 'Td', '℃', 1], ['hR', 'h', ' m', 0]]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = `${fmt(state[k], d)}${u}`; }
  $('goBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 空気を動かす';
  $('calc').innerHTML = `雲のできる高さ ＝ 125 × (${fmt(state.T, 1)} − ${fmt(state.Td, 1)}) ＝ ${fmt(C.lcl, 0)} m${C.cloud ? '' : '（山より高いので雲はできない）'}<br>雲ができるまで：${fmt(state.T, 1)} − ${fmt(C.base / 100, 1)} ＝ ${fmt(C.Tb, 1)}℃<br>山頂：<b></b><br>風下のふもと：<span></span>`;
  hideable($('calc').querySelector('b'), C.cloud ? `${fmt(C.Tb, 1)} − 0.5 × ${fmt((state.h - C.base) / 100, 1)} ＝ ${fmt(C.Ttop, 1)}℃` : `${fmt(C.Ttop, 1)}℃`, hidden);
  hideable($('calc').querySelector('span'), `${fmt(C.Ttop, 1)} ＋ ${fmt(state.h / 100, 1)} ＝ ${fmt(C.Tlee, 1)}℃（風上より ${fmt(C.Tlee - state.T, 1)}℃ 高い）`, hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { state.x = Math.min(1, state.x + dt * 0.15); if (state.x >= 1) state.playing = false; update(); } requestAnimationFrame(loop); }
for (const [id, k] of [['tR', 'T'], ['dR', 'Td'], ['hR', 'h']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('goBtn').addEventListener('click', () => { if (state.x >= 1) state.x = 0; state.playing = !state.playing; update(); });
$('resetBtn').addEventListener('click', () => { state.x = 0; state.playing = false; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('foehn', (v, { entered }) => {
  if (entered) { for (const [k, key] of [['T', 'T'], ['Td', 'dew'], ['h', 'h']]) { const x = Number(v[key]); if (v[key] !== null && v[key] !== '' && v[key] !== undefined && Number.isFinite(x)) state[k] = x; } state.x = 0; state.playing = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
