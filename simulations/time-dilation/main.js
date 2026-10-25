'use strict';

/*
 * 動く乗り物の中の時間（物理 (4) 発展：特殊相対性理論）
 * 光時計（鏡の間かく L）。中から見た 1 往復 T₀ ＝ 2L/c。地上から見ると光はななめに進み、三平方の定理から
 *   (cT/2)² ＝ L² ＋ (vT/2)² → T ＝ T₀ ÷ √(1 − β²) ＝ γT₀（β ＝ v/c）。
 * 図は同じ時刻の 2 つの見え方。上はロケットに乗って見た図、下は地上から見た図（ロケットは右へ動き、画面の右はしで左にもどす）。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { b: 0.8, years: 10, t: 0, playing: true };
const lesson = { answer: 'show', lock: false };
const gamma = () => 1 / Math.sqrt(1 - state.b * state.b);
function setup(c) { const r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; c.width = Math.max(1, r.width * dpr); c.height = Math.max(1, r.height * dpr); const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, r.width, r.height); return { x, W: r.width, H: r.height }; }
const T0 = 1; // 中から見た 1 往復を 1 秒（アニメーションの時間）
function rocket(x, cx, top, bot, w) {
  x.strokeStyle = '#cfd8e3'; x.lineWidth = 2; x.beginPath(); x.roundRect(cx - w / 2, top - 10, w, bot - top + 20, 12); x.stroke();
  x.fillStyle = '#e8eef6'; x.fillRect(cx - 18, top - 4, 36, 4); x.fillRect(cx - 18, bot, 36, 4);
  x.fillStyle = 'rgba(207,216,227,0.4)'; x.beginPath(); x.moveTo(cx + w / 2, top - 10); x.lineTo(cx + w / 2 + 26, (top + bot) / 2); x.lineTo(cx + w / 2, bot + 10); x.fill();
}
function draw() {
  const g = gamma(), hidden = lesson.answer !== 'show';
  // 中から見た図：光は上下に往復（周期 T0）
  let { x, W, H } = setup($('inC'));
  const top = H * 0.18, bot = H * 0.82, cx = W / 2, ph = (state.t / T0) % 1, yIn = ph < 0.5 ? bot - (bot - top) * ph * 2 : top + (bot - top) * (ph - 0.5) * 2;
  rocket(x, cx, top, bot, 90);
  x.strokeStyle = 'rgba(255,216,74,0.5)'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx, bot); x.lineTo(cx, top); x.stroke();
  x.fillStyle = '#ffd84a'; x.beginPath(); x.arc(cx, yIn, 6, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#fff'; x.font = `13px ${Plot.FONT}`; x.fillText('🧑‍🚀 自分の時計はふつうに進む', 10, 18);
  // 地上から見た図：周期 γT0、ロケットは速さ b で右へ（画面の幅を「光が上下に 1 回進む時間に動く距離」にあわせて大きくかく）
  ({ x, W, H } = setup($('outC')));
  const top2 = H * 0.18, bot2 = H * 0.82, Lpx = bot2 - top2, Tg = g * T0;
  // 図での光の速さ cpx は、中から見た図で光が上下にかかる時間（T0/2）に Lpx 進む速さにそろえる
  const cpx = (2 * Lpx) / T0, speed = state.b * cpx, span = W + 120, xr = ((state.t * speed) % span) - 60;
  const ph2 = (state.t / Tg) % 1, y2 = ph2 < 0.5 ? bot2 - Lpx * ph2 * 2 : top2 + Lpx * (ph2 - 0.5) * 2;
  // 光の通り道（ななめ）
  const startT = Math.floor(state.t / Tg) * Tg, xs = ((startT * speed) % span) - 60;
  if (!hidden) { x.strokeStyle = 'rgba(255,216,74,0.45)'; x.lineWidth = 2; x.beginPath(); x.moveTo(xs, bot2); x.lineTo(xs + (speed * Tg) / 2, top2); x.lineTo(xs + speed * Tg, bot2); x.stroke(); }
  rocket(x, xr, top2, bot2, 90);
  x.fillStyle = '#ffd84a'; x.beginPath(); x.arc(xr, y2, 6, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#5b8a3a'; x.fillRect(0, H - 6, W, 6);
  x.fillStyle = '#fff'; x.fillText(`🧍 地上から見ると、ロケットは右へ ${fmt(state.b, 3)}c で進む`, 10, 18);
  $('cG').textContent = Math.floor(state.t / T0);
  $('cR').textContent = hidden ? '？' : Math.floor(state.t / Tg);
}
const redraw = redrawer(draw);
function update() {
  const g = gamma(), hidden = lesson.answer !== 'show';
  $('bR').value = state.b; $('bV').textContent = `${fmt(state.b, 3)}c`; $('yR').value = state.years; $('yV').textContent = `${state.years} 年`;
  $('bR').disabled = lesson.lock;
  $('playBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 動かす';
  $('calc').innerHTML = `γ ＝ 1 ÷ √(1 − ${fmt(state.b, 3)}²) ＝ <b></b><br>地上の時計が 1 回進む間に、ロケットの時計は <span></span> 回<br>地上で ${state.years} 年たつと、ロケットの中では <i></i><br><small>速さ ${fmt(state.b * 30, 2)} 万 km/s（光の速さ 30 万 km/s）</small>`;
  hideable($('calc').querySelector('b'), fmt(g, 4), hidden);
  hideable($('calc').querySelector('span'), fmt(1 / g, 4), hidden);
  hideable($('calc').querySelector('i'), `${fmt(state.years / g, 2)} 年しかたたない`, hidden);
  redraw();
}
let last = performance.now();
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { state.t += dt * 0.5; draw(); } requestAnimationFrame(loop); }
$('playBtn').addEventListener('click', () => { state.playing = !state.playing; update(); });
$('resetBtn').addEventListener('click', () => { state.t = 0; update(); });
$('bR').addEventListener('input', (e) => { state.b = Number(e.target.value); state.t = 0; update(); });
$('yR').addEventListener('input', (e) => { state.years = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();
requestAnimationFrame(loop);

window.Steps.init('time-dilation', (v, { entered }) => {
  if (entered) { const b = Number(v.beta); if (v.beta !== null && v.beta !== '' && Number.isFinite(b)) state.b = Math.max(0, Math.min(0.995, b)); state.t = 0; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
