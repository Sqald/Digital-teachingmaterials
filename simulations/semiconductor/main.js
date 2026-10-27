'use strict';

/*
 * 半導体とダイオード（物理 (4) 半導体）
 * ダイオードの電流 I ＝ I₀(e^(V/(nV_T)) − 1)（V_T ＝ 0.026 V、n ＝ 2、しきい値 0.6 V ほどになるよう I₀ を決めた）を mA で表示（上限 100 mA）。
 * LED：しきい値 V₀（赤外 1.3、赤 1.8、緑 2.2、青 3.0 V）をこえると流れ、光の波長 ≒ 1240/V₀ nm。値は目安。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const LED = { ir: { n: '赤外線', v: 1.3 }, red: { n: '赤', v: 1.8 }, green: { n: '緑', v: 2.2 }, blue: { n: '青', v: 3.0 } };
const state = { mode: 'diode', dop: 'n', V: 0.7, led: 'red', t: 0 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: -3, xmax: 4, ymin: -10, ymax: 100, pad: { l: 44, r: 10, t: 8, b: 24 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
function I(V) { const v0 = state.mode === 'led' ? LED[state.led].v : 0.6, I0 = 1e-3 * Math.exp(-v0 / 0.052) * 20; return Math.min(100, I0 * (Math.exp((V) / 0.052) - 1) * 1000); }
const cv = $('scene'), ctx = cv.getContext('2d');
function atom(x, y, col, label) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `700 10px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(label, x, y + 4); }
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, t = state.t; ctx.clearRect(0, 0, W, H);
  if (state.mode === 'dope') {
    const n = 5, gx = W / (n + 1), gy = H / (n + 1);
    ctx.strokeStyle = '#9aa5b1'; ctx.lineWidth = 2; for (let i = 1; i <= n; i++) { ctx.beginPath(); ctx.moveTo(gx, gy * i); ctx.lineTo(gx * n, gy * i); ctx.stroke(); ctx.beginPath(); ctx.moveTo(gx * i, gy); ctx.lineTo(gx * i, gy * n); ctx.stroke(); }
    for (let i = 1; i <= n; i++) for (let j = 1; j <= n; j++) { const imp = i === 3 && j === 3; atom(gx * i, gy * j, imp ? (state.dop === 'n' ? '#d0402b' : '#1f7ad1') : '#6b7684', imp ? (state.dop === 'n' ? 'P' : 'B') : 'Si'); }
    if (state.dop === 'n') { const a = t * 2, x = gx * 3 + Math.cos(a) * gx * 0.9 + ((state.V * 30 * t) % (W * 0.6)) * 0, y = gy * 3 + Math.sin(a) * gy * 0.6; ctx.fillStyle = '#1f7ad1'; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); ctx.fillStyle = '#1f2933'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText('あまった電子（自由に動く）', 8, 16); }
    else { const x = gx * 3.5, y = gy * 3; ctx.strokeStyle = '#d0402b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.stroke(); ctx.fillStyle = '#1f2933'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText('電子が足りない所（ホール、＋ のようにふるまう）', 8, 16); }
  } else {
    const mid = W / 2, top = H * 0.25, bot = H * 0.75, Vb = state.V, dep = Math.max(4, 24 - Vb * 12);
    ctx.fillStyle = 'rgba(208,64,43,0.12)'; ctx.fillRect(W * 0.12, top, mid - W * 0.12, bot - top); ctx.fillStyle = 'rgba(31,122,209,0.12)'; ctx.fillRect(mid, top, W * 0.88 - mid, bot - top);
    ctx.fillStyle = '#e6e9ed'; ctx.fillRect(mid - dep, top, dep * 2, bot - top);
    ctx.fillStyle = '#1f2933'; ctx.font = `700 13px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText('p 型', W * 0.3, top - 8); ctx.fillText('n 型', W * 0.7, top - 8); ctx.font = `11px ${Plot.FONT}`; ctx.fillText('空乏層', mid, bot + 14);
    const cur = I(Vb), flow = cur > 1 ? Math.min(1, cur / 60) : 0;
    for (let k = 0; k < 14; k++) { const ph = ((k * 37) % 100) / 100, yy = top + ((k * 53) % 90) / 100 * (bot - top) + 6; const hx = W * 0.14 + ((ph + t * flow * 0.4) % 1) * (mid - W * 0.14 - (flow ? 0 : dep)); ctx.strokeStyle = '#d0402b'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(Math.min(hx, mid + (flow ? (W * 0.88 - mid) : -dep)), yy, 4, 0, 7); ctx.stroke(); const ex = W * 0.86 - ((ph + t * flow * 0.4) % 1) * (W * 0.86 - mid - (flow ? 0 : dep)); ctx.fillStyle = '#1f7ad1'; ctx.beginPath(); ctx.arc(ex, bot - (yy - top) + 2, 3.5, 0, 7); ctx.fill(); }
    if (state.mode === 'led' && cur > 1 && !hidden) { const l = 1240 / LED[state.led].v; const g = ctx.createRadialGradient(mid, top - 30, 2, mid, top - 30, 40); g.addColorStop(0, l > 760 ? 'rgba(160,40,40,0.6)' : Color.css(l, 0.95)); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(mid, top - 30, 40, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#5b6672'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText(Vb >= 0 ? `p 側に ＋${fmt(Vb, 2)} V（順方向）` : `n 側に ＋${fmt(-Vb, 2)} V（逆方向）`, 8, H - 8);
  }
  plane.setView({ xmin: -3, xmax: 4, ymin: -10, ymax: 100 }); plane.begin(); plane.grid(); plane.axes({ xFormat: (v) => `${v} V`, yFormat: (v) => `${v} mA` });
  sketch.draw();
  if (!hidden && state.mode !== 'dope') plane.func(I, { color: COLORS.main, width: 2.5, from: -3, to: 4 });
  if (state.mode !== 'dope') plane.point(state.V, hidden ? 0 : I(state.V), { r: 6, color: COLORS.warm });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', cur = I(state.V);
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  document.querySelectorAll('#dopSeg button').forEach((b) => b.classList.toggle('active', b.dataset.d === state.dop));
  document.querySelectorAll('#ledSeg button').forEach((b) => b.classList.toggle('active', b.dataset.l === state.led));
  $('dopeRow').hidden = state.mode !== 'dope'; $('ledSeg').hidden = state.mode !== 'led'; $('vR').parentElement.hidden = state.mode === 'dope';
  $('vR').value = state.V; $('vV').textContent = `${fmt(state.V, 2)} V`;
  if (state.mode === 'dope') { $('calc').innerHTML = `電気を運ぶもの：<b></b>`; hideable($('calc').querySelector('b'), state.dop === 'n' ? '電子（− の電気）→ n 型（negative）' : 'ホール（＋ のようにふるまう）→ p 型（positive）', hidden); }
  else if (state.mode === 'diode') { $('calc').innerHTML = `電流：<b></b><br>このダイオードは：<span></span>`; hideable($('calc').querySelector('b'), `${fmt(Math.max(cur, 0), 2)} mA${state.V < 0 ? '（逆方向なのでほとんど流れない）' : state.V < 0.5 ? '（まだ小さい）' : ''}`, hidden); hideable($('calc').querySelector('span'), '約 0.6 V をこえると急に流れる（整流作用）', hidden); }
  else { const L = LED[state.led], lam = 1240 / L.v; $('calc').innerHTML = `${L.n}の LED：光りはじめる電圧 約 ${L.v} V<br>電流：${hidden ? '？' : `${fmt(Math.max(cur, 0), 2)} mA`}<br>出る光の波長 ≒ 1240 ÷ ${L.v} ＝ <b></b>`; hideable($('calc').querySelector('b'), `${fmt(lam, 0)} nm`, hidden); }
  $('gLabel').textContent = state.mode === 'led' ? `${LED[state.led].n}の LED の電流と電圧` : '電流と電圧のグラフ';
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; state.t += dt; draw(); requestAnimationFrame(loop); }
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; sketch.clear(); update(); }));
document.querySelectorAll('#dopSeg button').forEach((b) => b.addEventListener('click', () => { state.dop = b.dataset.d; update(); }));
document.querySelectorAll('#ledSeg button').forEach((b) => b.addEventListener('click', () => { state.led = b.dataset.l; update(); }));
$('vR').addEventListener('input', (e) => { state.V = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('semiconductor', (v, { entered }) => {
  if (entered) { if (['dope', 'diode', 'led'].includes(v.mode)) state.mode = v.mode; if (LED[v.led]) state.led = v.led; if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});
