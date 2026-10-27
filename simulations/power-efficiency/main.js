'use strict';

/*
 * 仕事率と効率（物理基礎 (1) エネルギー）
 * おもりを一定の速さで h 持ち上げる（時間 t）。役に立つ仕事 mgh、仕事率 mgh/t、入った電気エネルギー VIt、効率 mgh/(VIt)。
 * 効率が 100％ をこえる設定は「ありえない」と表示する。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const g = 9.8;
const state = { m: 1, h: 1, t: 2, V: 6, I: 2, p: 0, playing: false };
const lesson = { answer: 'show', lock: false };
const cv = $('plane'), ctx = cv.getContext('2d');
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, hidden = lesson.answer !== 'show', gy = H * 0.9, top = H * 0.14, sc = (gy - top - 60) / 2;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#7a9a5a'; ctx.fillRect(0, gy, W, H - gy);
  // 台とモーター
  ctx.fillStyle = '#9aa5b1'; ctx.fillRect(W * 0.3, top - 10, W * 0.4, 10); ctx.fillRect(W * 0.66, top, 8, gy - top);
  ctx.fillStyle = '#5b6672'; ctx.beginPath(); ctx.arc(W * 0.5, top + 18, 18, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `700 11px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText('M', W * 0.5, top + 22);
  // 回る線
  const ang = state.p * state.h * 20; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(W * 0.5, top + 18); ctx.lineTo(W * 0.5 + 14 * Math.cos(ang), top + 18 + 14 * Math.sin(ang)); ctx.stroke();
  // 電池と導線
  ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(W * 0.5 - 18, top + 18); ctx.lineTo(W * 0.12, top + 18); ctx.lineTo(W * 0.12, H * 0.5); ctx.stroke();
  ctx.fillStyle = '#1f2933'; ctx.fillRect(W * 0.12 - 14, H * 0.5, 28, 4); ctx.fillRect(W * 0.12 - 8, H * 0.5 + 8, 16, 6);
  ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText(`${fmt(state.V, 1)} V`, W * 0.12 + 18, H * 0.5 + 10); ctx.fillText(`${fmt(state.I, 2)} A`, W * 0.12 + 18, H * 0.5 + 26);
  // おもり
  const y = gy - 30 - state.p * state.h * sc, bs = 24 + state.m * 5;
  ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(W * 0.5, top + 36); ctx.lineTo(W * 0.5, y - bs); ctx.stroke();
  ctx.fillStyle = '#6b7684'; ctx.fillRect(W * 0.5 - bs / 2, y - bs, bs, bs); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = `700 11px ${Plot.FONT}`; ctx.fillText(`${fmt(state.m, 1)} kg`, W * 0.5, y - bs / 2 + 4);
  // 高さの目もり
  ctx.fillStyle = '#5b6672'; ctx.font = `10px ${Plot.FONT}`; ctx.textAlign = 'right';
  for (let k = 0; k <= 4; k++) { const yy = gy - 30 - k * 0.5 * sc; ctx.fillRect(W * 0.66 - 6, yy, 6, 1); ctx.fillText(`${fmt(k * 0.5, 1)} m`, W * 0.66 - 8, yy + 3); }
  ctx.strokeStyle = COLORS.red; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(W * 0.4, gy - 30 - state.h * sc); ctx.lineTo(W * 0.66, gy - 30 - state.h * sc); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#1f2933'; ctx.textAlign = 'left'; ctx.font = `12px ${Plot.FONT}`; ctx.fillText(`時間 ${fmt(state.p * state.t, 2)} s`, 10, 18);
  // エネルギーの帯
  const Ein = state.V * state.I * state.t, Wu = state.m * g * state.h, eff = Wu / Ein;
  if (!hidden && eff <= 1) { const bw = W * 0.24, bx = W * 0.74, by = H * 0.3; ctx.fillStyle = '#e6e9ed'; ctx.fillRect(bx, by, bw, 18); ctx.fillStyle = COLORS.second; ctx.fillRect(bx, by, bw * eff, 18); ctx.fillStyle = '#1f2933'; ctx.font = `11px ${Plot.FONT}`; ctx.fillText('入ったエネルギー', bx, by - 6); ctx.fillText(`役に立った ${fmt(eff * 100, 1)}％`, bx, by + 32); ctx.fillText('残りは熱・音', bx, by + 48); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', { m, h, t, V, I } = state, Wu = m * g * h, Ein = V * I * t, eff = Wu / Ein;
  for (const [id, key, u, d] of [['mR', 'm', ' kg', 1], ['hR', 'h', ' m', 2], ['tR', 't', ' s', 1], ['vR', 'V', ' V', 1], ['iR', 'I', ' A', 2]]) { $(id).value = state[key]; $(id.replace('R', 'V')).textContent = fmt(state[key], d) + u; $(id).disabled = state.playing || (lesson.lock && !['tR'].includes(id)); }
  $('goBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 持ち上げる';
  $('calc').innerHTML = `仕事 W ＝ mgh ＝ ${fmt(m, 1)} × 9.8 × ${fmt(h, 2)} ＝ ${fmt(Wu, 3)} J<br>仕事率 P ＝ W/t ＝ <b></b><br>入った電気エネルギー VIt ＝ ${fmt(V, 1)} × ${fmt(I, 2)} × ${fmt(t, 1)} ＝ ${fmt(Ein, 2)} J<br>効率 ＝ <span></span>`;
  hideable($('calc').querySelector('b'), `${fmt(Wu, 3)} ÷ ${fmt(t, 1)} ＝ ${fmt(Wu / t, 3)} W`, hidden);
  hideable($('calc').querySelector('span'), eff > 1 ? `${fmt(eff * 100, 1)}％ → 100％ をこえることはありえない（電流か時間が足りない）` : `${fmt(Wu, 3)} ÷ ${fmt(Ein, 2)} ＝ ${fmt(eff * 100, 1)}％`, hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { state.p += dt / state.t; if (state.p >= 1) { state.p = 1; state.playing = false; } update(); } requestAnimationFrame(loop); }
$('goBtn').addEventListener('click', () => { if (!state.playing && state.p >= 1) state.p = 0; state.playing = !state.playing; update(); });
$('resetBtn').addEventListener('click', () => { state.playing = false; state.p = 0; update(); });
for (const [id, key] of [['mR', 'm'], ['hR', 'h'], ['tR', 't'], ['vR', 'V'], ['iR', 'I']]) $(id).addEventListener('input', (e) => { state[key] = Number(e.target.value); state.p = 0; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('power-efficiency', (v, { entered }) => {
  if (entered) { for (const key of ['m', 'h', 't', 'V', 'I']) { const x = Number(v[key]); if (v[key] !== null && v[key] !== '' && v[key] !== undefined && Number.isFinite(x)) state[key] = x; } state.p = 0; state.playing = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
