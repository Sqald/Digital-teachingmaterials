'use strict';

/*
 * かけ算とアレイ図（算数 小2〜小3）
 * よこ a 個 × たて b れつ のドット。まわすと a と b を入れかえてかく（アニメーション）。線でわけると a を c と a − c に分ける。
 */

const { hideable, COLORS, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { a: 7, b: 6, c: 5, cut: false, rot: 0, anim: 0 };
const lesson = { answer: 'show', lock: false };
const cv = $('plane'), ctx = cv.getContext('2d');
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, cols = state.a, rows = state.b, g = Math.min((W - 60) / 10.5, (H - 60) / 10.5), cx = W / 2, cy = H / 2, ang = ((state.rot + state.anim) * Math.PI) / 2; ctx.clearRect(0, 0, W, H);
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
  const x0 = (-cols * g) / 2, y0 = (-rows * g) / 2, c = Math.min(state.c, cols - 1);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { ctx.fillStyle = state.cut && i >= c ? '#1f7ad1' : '#d0402b'; ctx.beginPath(); ctx.arc(x0 + (i + 0.5) * g, y0 + (j + 0.5) * g, g * 0.32, 0, 7); ctx.fill(); }
  if (state.cut && cols > 1) { ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 3; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(x0 + c * g, y0 - 10); ctx.lineTo(x0 + c * g, y0 + rows * g + 10); ctx.stroke(); ctx.setLineDash([]); }
  ctx.restore();
  ctx.fillStyle = '#1f2933'; ctx.font = `700 16px ${Plot.FONT}`; ctx.textAlign = 'center';
  if (state.anim === 0) { const sw = state.rot % 2 === 1, A = sw ? rows : cols, B = sw ? cols : rows; ctx.fillText(`よこに ${A} こ、たてに ${B} れつ`, cx, 22); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', sw = state.rot % 2 === 1, A = sw ? state.b : state.a, B = sw ? state.a : state.b, c = Math.min(state.c, state.a - 1);
  for (const [id, k] of [['aR', 'a'], ['bR', 'b'], ['cR', 'c']]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = state[k]; }
  $('cR').max = Math.max(1, state.a - 1); $('cRow').hidden = !state.cut; $('cutChk').checked = state.cut; $('aR').disabled = $('bR').disabled = lesson.lock;
  $('calc').innerHTML = `しき：${A} × ${B}<br>ぜんぶで：<b></b>${state.cut && state.a > 1 ? `<br>わけると：<span></span>` : ''}${state.rot % 2 === 1 ? `<br>まわすまえ：${state.a} × ${state.b}` : ''}`;
  hideable($('calc').querySelector('b'), `${state.a * state.b} こ`, hidden);
  if (state.cut && state.a > 1) hideable($('calc').querySelector('span'), `${c} × ${state.b} ＋ ${state.a - c} × ${state.b} ＝ ${c * state.b} ＋ ${(state.a - c) * state.b} ＝ ${state.a * state.b}`, hidden);
  redraw();
}
let last = 0, rotating = false;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (rotating) { state.anim = Math.min(1, state.anim + dt * 1.5); if (state.anim >= 1) { state.anim = 0; state.rot = (state.rot + 1) % 4; rotating = false; update(); } else draw(); } requestAnimationFrame(loop); }
for (const [id, k] of [['aR', 'a'], ['bR', 'b'], ['cR', 'c']]) $(id).addEventListener('input', (e) => { state[k] = Math.round(Number(e.target.value)); update(); });
$('cutChk').addEventListener('change', (e) => { state.cut = e.target.checked; update(); });
$('rotBtn').addEventListener('click', () => { if (!rotating) rotating = true; });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('multiplication-array', (v, { entered }) => {
  if (entered) { for (const k of ['a', 'b', 'c']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = Math.round(x); } if (v.cut !== undefined) state.cut = !!v.cut; state.rot = 0; state.anim = 0; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
