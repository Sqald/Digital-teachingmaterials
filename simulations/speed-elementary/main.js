'use strict';

const { hideable, COLORS, FONT, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const cv = $('plane'), ctx = cv.getContext('2d');
const setup = () => { const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, r.width, r.height); return [r.width, r.height]; };
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const slider = (id, key, state, upd, f = Number) => $(id).addEventListener('input', (e) => { state[key] = f(Number(e.target.value)); upd(); });
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const lcm = (a, b) => (a / gcd(a, b)) * b;
const fr = (n, d) => { if (d < 0) { n = -n; d = -d; } return d === 1 ? String(n) : `${n}/${d}`; };
const red = (n, d) => { const g = gcd(n, d); return [n / g, d / g]; };

/*
 * 速さ（道のり・時間）（算数 小5）
 * 上：道を歩く人（アニメーション、経過時間 e 分）。下：道のりと時間の 2 本の数直線（0・1 分・t 分）。
 * mode：d（速さと時間から道のり）、v（道のりと時間から速さ）、t（道のりと速さから時間）。
 */

const state = { mode: 'd', v: 80, t: 15, d: 1200, e: 0, playing: false };
const lesson = { answer: 'show', lock: false };
const f2 = (x) => String(Math.round(x * 100) / 100);
const vals = () => { const { mode, v, t, d } = state; return mode === 'd' ? { v, t, d: v * t } : mode === 'v' ? { v: d / t, t, d } : { v, t: d / v, d }; };
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), { v, t, d } = vals(), unk = state.mode, X0 = 50, X1 = W - 40, Xd = (x) => X0 + (x / d) * (X1 - X0), yr = H * 0.22;
  // 道
  ctx.fillStyle = '#e9e2cf'; ctx.fillRect(X0 - 10, yr - 8, X1 - X0 + 20, 16); ctx.fillStyle = '#1f2933'; ctx.font = `12px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('家', X0, yr + 26); ctx.fillText('駅', X1, yr + 26);
  const pos = Math.min(d, v * state.e); ctx.fillStyle = COLORS.red; ctx.beginPath(); ctx.arc(Xd(pos), yr - 18, 7, 0, 7); ctx.fill(); ctx.strokeStyle = COLORS.red; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(Xd(pos), yr - 11); ctx.lineTo(Xd(pos), yr + 2); ctx.stroke();
  ctx.fillStyle = '#5b6672'; ctx.textAlign = 'left'; ctx.fillText(`${f2(state.e)} 分　${f2(pos)} m`, 10, 16);
  for (let k = 1; k <= Math.min(Math.floor(t + 1e-9), 40); k++) { ctx.fillStyle = 'rgba(31,122,209,0.6)'; ctx.fillRect(Xd(v * k) - 1, yr - 8, 2, 16); }
  // 数直線図
  const yD = H * 0.55, yT = H * 0.78; ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; for (const y of [yD, yT]) { ctx.beginPath(); ctx.moveTo(X0 - 10, y); ctx.lineTo(X1 + 20, y); ctx.stroke(); }
  ctx.fillStyle = '#1f2933'; ctx.font = `13px ${FONT}`; ctx.textAlign = 'right'; ctx.fillText('道のり', X0 - 12, yD + 4); ctx.fillText('時間', X0 - 12, yT + 4);
  const mark = (x, top, bot, hT, hB) => { ctx.strokeStyle = '#9aa5b1'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, yD - 8); ctx.lineTo(x, yT + 8); ctx.stroke(); ctx.setLineDash([]); ctx.font = `700 14px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = hT ? COLORS.red : '#1f2933'; ctx.fillText(hT && hidden ? '□ m' : top, x, yD - 14); ctx.fillStyle = hB ? COLORS.red : '#1f2933'; ctx.fillText(hB && hidden ? '□ 分' : bot, x, yT + 24); };
  mark(Xd(0), '0', '0'); if (t > 1.05) mark(Xd(v), `${f2(v)} m`, '1 分', unk === 'v', false); mark(Xd(d), `${f2(d)} m`, `${f2(t)} 分`, unk === 'd', unk === 't');
  if (t <= 1.05) { ctx.fillStyle = '#5b6672'; ctx.font = `12px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText(`（1 分より短い）`, X0, yT + 40); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', { mode } = state, { v, t, d } = vals();
  $('modeSel').value = mode; $('modeSel').disabled = lesson.lock; $('vRow').hidden = mode === 'v'; $('tRow').hidden = mode === 't'; $('dRow').hidden = mode === 'd';
  $('vR').value = state.v; $('vV').textContent = `${state.v} m`; $('tR').value = state.t; $('tV').textContent = `${f2(state.t)} 分`; $('dR').value = state.d; $('dV').textContent = `${state.d} m`;
  $('goBtn').textContent = state.playing ? '❚❚ とめる' : '▶ 歩く';
  const q = mode === 'd' ? `分速 ${f2(v)} m で ${f2(t)} 分歩くと、道のりは？` : mode === 'v' ? `${f2(d)} m を ${f2(t)} 分で歩いた。分速は？` : `${f2(d)} m を分速 ${f2(v)} m で歩くと、何分かかる？`;
  const a = mode === 'd' ? `速さ × 時間 ＝ ${f2(v)} × ${f2(t)} ＝ ${f2(d)} m` : mode === 'v' ? `道のり ÷ 時間 ＝ ${f2(d)} ÷ ${f2(t)} ＝ 分速 ${f2(v)} m（時速 ${f2(v * 60 / 1000)} km）` : `道のり ÷ 速さ ＝ ${f2(d)} ÷ ${f2(v)} ＝ ${f2(t)} 分`;
  $('calc').innerHTML = `${q}<br><b></b>`; hideable($('calc').querySelector('b'), a, hidden && state.e < t - 1e-9);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { const { t } = vals(); state.e = Math.min(t, state.e + dt * Math.max(1, t / 6)); if (state.e >= t) state.playing = false; update(); } requestAnimationFrame(loop); }
slider('vR', 'v', state, () => { state.e = 0; update(); }, Math.round); slider('tR', 't', state, () => { state.e = 0; update(); }, (x) => Math.round(x * 10) / 10); slider('dR', 'd', state, () => { state.e = 0; update(); }, Math.round);
$('modeSel').addEventListener('change', (e) => { state.mode = e.target.value; state.e = 0; update(); });
$('goBtn').addEventListener('click', () => { const { t } = vals(); if (!state.playing && state.e >= t) state.e = 0; state.playing = !state.playing; update(); });
$('resetBtn').addEventListener('click', () => { state.e = 0; state.playing = false; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('speed-elementary', (v, { entered }) => {
  if (entered) { if (['d', 'v', 't'].includes(v.mode)) state.mode = v.mode; for (const k of ['v', 't', 'd']) if (num(v[k]) !== null) state[k] = num(v[k]); state.e = 0; state.playing = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
