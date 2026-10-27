'use strict';

/*
 * 仕事と運動エネルギーの関係（物理基礎 (1) エネルギー）
 * 台車に水平な力 F を距離 x の間かける。摩擦 μ′mg。½mv² ＝ ½mv₀² ＋ (F − μ′mg)x。
 * とちゅうで止まる場合（運動エネルギーが 0 になる）は、止まった位置を出す（止まったあとは静止摩擦で動かないとする）。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const g = 9.8;
const state = { m: 2, v0: 0, F: 10, x: 4, mu: 0, p: 0, playing: false };
const lesson = { answer: 'show', lock: false };
function result() {
  const { m, v0, F, x, mu } = state, fr = mu * m * g, net = F - fr, K0 = 0.5 * m * v0 * v0;
  let K1 = K0 + net * x, xs = x;
  if (K1 < 0) { xs = K0 / -net; K1 = 0; }
  return { K0, K1, Wf: F * xs, Wr: -fr * xs, xs, v: Math.sqrt(2 * Math.max(0, K1) / m), stopped: xs < x - 1e-9 };
}
const cv = $('scene'), ctx = cv.getContext('2d'), bv = $('bars'), bctx = bv.getContext('2d');
function size(c) { const r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; c.width = Math.max(1, r.width * dpr); c.height = Math.max(1, r.height * dpr); c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0); return [r.width, r.height]; }
function draw() {
  const hidden = lesson.answer !== 'show', R = result();
  const [W, H] = size(cv); ctx.clearRect(0, 0, W, H);
  const x0 = 40, sc = (W - 100) / 10, gy = H * 0.72;
  ctx.fillStyle = state.mu > 0 ? '#d9c6a5' : '#e6e9ed'; ctx.fillRect(0, gy, W, 6);
  ctx.fillStyle = 'rgba(226,112,58,0.15)'; ctx.fillRect(x0, gy - 60, state.x * sc, 60);
  ctx.fillStyle = '#5b6672'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'center';
  for (let k = 0; k <= 10; k++) { ctx.fillRect(x0 + k * sc, gy + 6, 1, 4); ctx.fillText(`${k}`, x0 + k * sc, gy + 20); }
  ctx.fillText('m', x0 + 10.4 * sc, gy + 20); ctx.fillText(`力をかける区間 ${fmt(state.x, 1)} m`, x0 + (state.x * sc) / 2, gy - 64);
  const pos = state.p * R.xs, cx = x0 + pos * sc;
  ctx.fillStyle = '#1f7ad1'; ctx.fillRect(cx - 24, gy - 30, 48, 24); ctx.fillStyle = '#1f2933'; ctx.beginPath(); ctx.arc(cx - 14, gy - 4, 5, 0, 7); ctx.arc(cx + 14, gy - 4, 5, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = `700 11px ${Plot.FONT}`; ctx.fillText(`${fmt(state.m, 1)} kg`, cx, gy - 14);
  if (state.p < 1 && Math.abs(state.F) > 0.01) { const L = state.F * 2.2; const ax = state.F > 0 ? cx - 26 - L : cx + 26 - L; ctx.strokeStyle = COLORS.red; ctx.fillStyle = COLORS.red; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(ax, gy - 18); ctx.lineTo(ax + L, gy - 18); ctx.stroke(); ctx.font = `700 12px ${Plot.FONT}`; ctx.fillText(`F ${fmt(state.F, 1)} N`, ax + L / 2, gy - 38); }
  const vNow = Math.sqrt(Math.max(0, 2 * (R.K0 + ((state.F - state.mu * state.m * g) * pos)) / state.m));
  ctx.fillStyle = '#1f2933'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText(`速さ ${hidden && state.p >= 1 ? '？' : fmt(vNow, 2)} m/s`, 10, 18);
  // 棒グラフ
  const [BW, BH] = size(bv); bctx.clearRect(0, 0, BW, BH);
  const items = [['はじめの K', R.K0, '#8a97a8'], ['F の仕事', R.Wf, COLORS.red], ['摩擦の仕事', R.Wr, '#b4471a'], ['あとの K', R.K1, COLORS.main]];
  const mx = Math.max(1, ...items.map((i) => Math.abs(i[1])), R.K0 + Math.max(0, R.Wf)), base = BH * 0.62, s = (BH * 0.5) / mx, bw = BW / 6;
  bctx.fillStyle = '#9aa5b1'; bctx.fillRect(10, base, BW - 20, 1);
  items.forEach(([n, v, c], i) => { const x = bw * (0.6 + i * 1.3); const hideIt = hidden && i === 3; bctx.fillStyle = hideIt ? '#e6e9ed' : c; const h = (hideIt ? 0.3 * mx : v) * s; bctx.fillRect(x, v >= 0 || hideIt ? base - h : base, bw * 0.8, Math.abs(h)); bctx.fillStyle = '#1f2933'; bctx.font = `12px ${Plot.FONT}`; bctx.textAlign = 'center'; bctx.fillText(n, x + bw * 0.4, BH - 8); bctx.font = `700 12px ${Plot.FONT}`; bctx.fillText(hideIt ? '？' : `${fmt(v, 1)} J`, x + bw * 0.4, v >= 0 || hideIt ? base - h - 6 : base - h + 14); });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', R = result(), { m, v0, F, x, mu } = state;
  for (const [id, k, u, d] of [['mR', 'm', ' kg', 1], ['v0R', 'v0', ' m/s', 1], ['fR', 'F', ' N', 1], ['xR', 'x', ' m', 1], ['muR', 'mu', '', 2]]) { $(id).value = state[k]; $(id.replace('R', 'V')).textContent = fmt(state[k], d) + u; $(id).disabled = state.playing || (lesson.lock && id !== 'fR'); }
  $('goBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 押す';
  $('calc').innerHTML = `はじめの K ＝ ½ × ${fmt(m, 1)} × ${fmt(v0, 1)}² ＝ ${fmt(R.K0, 2)} J<br>F の仕事 ＝ ${fmt(F, 1)} × ${fmt(R.xs, 2)} ＝ ${fmt(R.Wf, 2)} J${mu > 0 ? `<br>摩擦の仕事 ＝ −${fmt(mu, 2)} × ${fmt(m, 1)} × 9.8 × ${fmt(R.xs, 2)} ＝ ${fmt(R.Wr, 2)} J` : ''}<br>あとの K ＝ <b></b><br>あとの速さ v ＝ <span></span>`;
  hideable($('calc').querySelector('b'), `${fmt(R.K0, 2)} ＋ ${fmt(R.Wf + R.Wr, 2)} ＝ ${fmt(R.K1, 2)} J${R.stopped ? `（${fmt(R.xs, 2)} m で止まる）` : ''}`, hidden);
  hideable($('calc').querySelector('span'), `√(2 × ${fmt(R.K1, 2)} ÷ ${fmt(m, 1)}) ＝ ${fmt(R.v, 3)} m/s`, hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { state.p += dt / 2; if (state.p >= 1) { state.p = 1; state.playing = false; } update(); } requestAnimationFrame(loop); }
$('goBtn').addEventListener('click', () => { if (!state.playing && state.p >= 1) state.p = 0; state.playing = !state.playing; update(); });
$('resetBtn').addEventListener('click', () => { state.playing = false; state.p = 0; update(); });
for (const [id, k] of [['mR', 'm'], ['v0R', 'v0'], ['fR', 'F'], ['xR', 'x'], ['muR', 'mu']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.p = 0; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('work-energy', (v, { entered }) => {
  if (entered) { for (const [k, key] of [['m', 'm'], ['v0', 'v0'], ['F', 'F'], ['x', 'x'], ['mu', 'mu']]) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[key] = x; } state.p = 0; state.playing = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
