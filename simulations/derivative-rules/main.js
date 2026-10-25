'use strict';

/*
 * 積・合成関数の微分（数Ⅲ (3) 微分法）
 * 積：f(x) ＝ x ＋ 1、g(x) ＝ x² で (fg)′ ＝ g ＋ 2x(x ＋ 1)。長方形の増えた部分（たて・横・角）を色分け。
 * 合成：u ＝ x² ＋ 1、y ＝ u³。dy/dx ＝ 3u² × 2x。3 つの歯車の回る速さの比で見せる。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { mode: 'prod', x: 1.2, h: 0.3, rot: 0, playing: false };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -0.5, xmax: 8, ymin: -0.5, ymax: 6 });
const f = (x) => x + 1, g = (x) => x * x;
const cv = $('plane'), ctx = cv.getContext('2d');
function gear(cx, cy, R, teeth, ang, col, label) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
  ctx.fillStyle = col; ctx.beginPath();
  for (let i = 0; i < teeth * 2; i++) { const a = (i * Math.PI) / teeth, r = i % 2 ? R : R * 1.14; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(R * 0.8, 0); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#1f2933'; ctx.font = `700 15px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(label, cx, cy + R + 26);
}
function draw() {
  const { x, h } = state, hidden = lesson.answer !== 'show';
  if (state.mode === 'prod') {
    const W = g(x + h), H = f(x + h);
    plane.setView({ xmin: -0.5, xmax: Math.max(3, W) + 1.5, ymin: -0.6, ymax: Math.max(3, H) + 0.8 });
    plane.begin(); plane.grid();
    plane.rect(0, 0, g(x), f(x), { fill: 'rgba(31,122,209,0.35)', stroke: COLORS.main, width: 2 });
    plane.rect(g(x), 0, W, f(x), { fill: 'rgba(35,136,91,0.45)' });
    plane.rect(0, f(x), g(x), H, { fill: 'rgba(226,112,58,0.45)' });
    plane.rect(g(x), f(x), W, H, { fill: 'rgba(208,64,43,0.6)' });
    plane.text(`f ＝ x ＋ 1 ＝ ${fmt(f(x), 2)}`, 0, f(x) / 2, { dx: -4, align: 'right', size: 12, bold: true });
    plane.text(`g ＝ x² ＝ ${fmt(g(x), 2)}`, g(x) / 2, 0, { dy: 14, align: 'center', size: 12, bold: true });
    if (!hidden) { plane.text('f × Δg', (g(x) + W) / 2, f(x) / 2, { align: 'center', size: 12, bold: true, color: '#1a6b46' }); plane.text('g × Δf', g(x) / 2, (f(x) + H) / 2, { align: 'center', size: 12, bold: true, color: '#b4471a' }); }
  } else {
    plane.setView({ xmin: 0, xmax: 1, ymin: 0, ymax: 1 }); plane.begin();
    const r = cv.getBoundingClientRect(), W = r.width, H = r.height, R = Math.min(W / 8, H / 4);
    const u = x * x + 1, du = 2 * x, dy = 3 * u * u;
    gear(W * 0.18, H * 0.45, R, 12, state.rot, '#1f7ad1', 'x');
    gear(W * 0.5, H * 0.45, R, 12, state.rot * du, '#23885b', `u ＝ x² ＋ 1 ＝ ${fmt(u, 2)}`);
    gear(W * 0.82, H * 0.45, R, 12, state.rot * du * dy / 20, '#d0402b', `y ＝ u³`);
    ctx.fillStyle = '#5b6672'; ctx.font = `13px ${Plot.FONT}`; ctx.textAlign = 'center';
    ctx.fillText(`× ${hidden ? '？' : fmt(du, 2)}（du/dx ＝ 2x）`, W * 0.34, H * 0.15);
    ctx.fillText(`× ${hidden ? '？' : fmt(dy, 2)}（dy/du ＝ 3u²）`, W * 0.66, H * 0.15);
    ctx.fillText('（y の歯車は速すぎるので 1/20 の速さでかいている）', W / 2, H - 10);
  }
}
const redraw = redrawer(draw);
function update() {
  const { x, h } = state, hidden = lesson.answer !== 'show';
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('hRow').hidden = state.mode !== 'prod'; $('playRow').hidden = state.mode !== 'chain';
  $('xR').value = x; $('xV').textContent = fmt(x, 2); $('hR').value = h; $('hV').textContent = fmt(h, 2);
  $('playBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 回す';
  if (state.mode === 'prod') {
    const dA = f(x + h) * g(x + h) - f(x) * g(x), df = h, dg = g(x + h) - g(x);
    $('calc').innerHTML = `面積の増え方 ΔA ＝ ${fmt(dA, 4)}<br>＝ fΔg ${fmt(f(x) * dg, 4)} ＋ gΔf ${fmt(g(x) * df, 4)} ＋ ΔfΔg ${fmt(df * dg, 4)}<br>ΔA ÷ Δx ＝ ${fmt(dA / h, 4)}<br>Δx → 0 の極限：(fg)′ ＝ f′g ＋ fg′ ＝ <b></b>`;
    hideable($('calc').querySelector('b'), `1 × ${fmt(g(x), 3)} ＋ ${fmt(f(x), 3)} × ${fmt(2 * x, 3)} ＝ ${fmt(g(x) + f(x) * 2 * x, 4)}`, hidden);
  } else {
    const u = x * x + 1;
    $('calc').innerHTML = `u ＝ x² ＋ 1 ＝ ${fmt(u, 3)}<br>du/dx ＝ 2x ＝ ${fmt(2 * x, 3)}、dy/du ＝ 3u² ＝ ${fmt(3 * u * u, 3)}<br>dy/dx ＝ <b></b>`;
    hideable($('calc').querySelector('b'), `${fmt(3 * u * u, 3)} × ${fmt(2 * x, 3)} ＝ ${fmt(6 * x * u * u, 4)}`, hidden);
  }
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing && state.mode === 'chain') { state.rot += dt * 0.6; draw(); } requestAnimationFrame(loop); }
$('playBtn').addEventListener('click', () => { state.playing = !state.playing; update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
$('xR').addEventListener('input', (e) => { state.x = Number(e.target.value); update(); });
$('hR').addEventListener('input', (e) => { state.h = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('derivative-rules', (v, { entered }) => {
  if (entered && (v.mode === 'prod' || v.mode === 'chain')) state.mode = v.mode;
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
