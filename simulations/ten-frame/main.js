'use strict';

/*
 * 10 のまとまりとくり上がり（算数 小1）
 * たしざん a ＋ b（0〜10）：b のうち 10 − a 個を 1 つ目のわくへうつす（さくらんぼ計算）。
 * ひきざん a − b（a は 10〜20、b は 0〜10）：10 のまとまりから b をとる（減加法）。b が ばらの数以下なら、ばらからとる。
 */

const { hideable, COLORS, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { op: 'add', a: 8, b: 5, t: 0, playing: false };
const lesson = { answer: 'show', lock: false };
const cv = $('plane'), ctx = cv.getContext('2d');
function frame(x, y, s, label) { ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; for (let i = 0; i < 10; i++) ctx.strokeRect(x + (i % 5) * s, y + Math.floor(i / 5) * s, s, s); ctx.fillStyle = '#5b6672'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText(label, x, y - 8); }
const cell = (x, y, s, i) => [x + (i % 5) * s + s / 2, y + Math.floor(i / 5) * s + s / 2];
function dot(x, y, s, col, alpha = 1) { ctx.globalAlpha = alpha; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, s * 0.36, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.stroke(); ctx.globalAlpha = 1; }
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, s = Math.min(W / 12, H / 3.2), x1 = W * 0.06, x2 = W * 0.54, y = H * 0.3, t = state.t; ctx.clearRect(0, 0, W, H);
  frame(x1, y, s, '10 のわく ①'); frame(x2, y, s, '10 のわく ②');
  if (state.op === 'add') {
    const need = Math.max(0, 10 - state.a), move = Math.min(need, state.b);
    for (let i = 0; i < state.a; i++) dot(...cell(x1, y, s, i), s, '#d0402b');
    for (let j = 0; j < state.b; j++) { const moving = j < move, from = cell(x2, y, s, j), to = moving ? cell(x1, y, s, state.a + j) : cell(x2, y, s, j - move); const [fx, fy] = from, [tx, ty] = to, u = Math.min(1, t); dot(fx + (tx - fx) * u, fy + (ty - fy) * u - Math.sin(u * Math.PI) * 30, s, '#e8b830'); }
  } else {
    const tens = Math.min(10, state.a), ones = Math.max(0, state.a - 10), fromTen = state.b > ones || ones === 0 ? state.b : 0, fromOnes = state.b - fromTen;
    for (let i = 0; i < tens; i++) dot(...cell(x1, y, s, i), s, '#d0402b', i >= tens - fromTen ? 1 - 0.85 * Math.min(1, t) : 1);
    for (let j = 0; j < ones; j++) dot(...cell(x2, y, s, j), s, '#d0402b', j >= ones - fromOnes ? 1 - 0.85 * Math.min(1, t) : 1);
    if (t > 0.5 && fromTen) { ctx.strokeStyle = COLORS.red; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.strokeRect(x1 - 4, y - 4, 5 * s + 8, 2 * s + 8); ctx.setLineDash([]); ctx.fillStyle = COLORS.red; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText(`10 から ${fromTen} を とる`, x1, y + 2 * s + 22); }
  }
  ctx.fillStyle = '#1f2933'; ctx.font = `700 ${Math.round(s * 0.55)}px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(state.op === 'add' ? `${state.a} ＋ ${state.b}` : `${state.a} − ${state.b}`, W / 2, H * 0.14);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show' && state.t < 1, add = state.op === 'add';
  document.querySelectorAll('#opSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.o === state.op); b.disabled = lesson.lock && b.dataset.o !== state.op; });
  $('aR').min = add ? 0 : 10; $('aR').max = add ? 10 : 20; if (!add && state.a < 10) state.a = 10; if (!add && state.b > state.a) state.b = state.a;
  $('aR').value = state.a; $('aV').textContent = state.a; $('bR').value = state.b; $('bV').textContent = state.b; $('aR').disabled = $('bR').disabled = lesson.lock;
  $('aName').textContent = add ? 'たされる' : 'ひかれる'; $('bName').textContent = add ? 'たす' : 'ひく';
  $('aName').style.fontSize = $('bName').style.fontSize = '0.8rem';
  $('goBtn').textContent = state.playing ? '❚❚ とめる' : '▶ うごかす';
  let way = '';
  if (add) { const need = 10 - state.a; way = state.a + state.b >= 10 && state.b > 0 && need > 0 ? `${state.b} を ${need} と ${state.b - need} に わける。<br>${state.a} と ${need} で 10。10 と ${state.b - need} で ${state.a + state.b}。` : state.a + state.b < 10 ? `10 に ならない（くりあがりなし）` : `${state.a} は もう 10。10 と ${state.b} で ${state.a + state.b}。`; }
  else { const ones = state.a - 10; way = state.b > ones ? `${state.a} を 10 と ${ones} に わける。<br>10 − ${state.b} ＝ ${10 - state.b}。${10 - state.b} と ${ones} で ${state.a - state.b}。` : `ばらの ${ones} から ${state.b} を ひける（くりさがりなし）。`; }
  $('calc').innerHTML = `こたえ：<b></b><br><span></span>`;
  hideable($('calc').querySelector('b'), `${add ? state.a + state.b : state.a - state.b}`, hidden);
  hideable($('calc').querySelector('span'), way, hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { state.t = Math.min(1, state.t + dt * 0.6); if (state.t >= 1) state.playing = false; update(); } requestAnimationFrame(loop); }
document.querySelectorAll('#opSeg button').forEach((b) => b.addEventListener('click', () => { state.op = b.dataset.o; if (state.op === 'sub') { state.a = 13; state.b = 8; } else { state.a = 8; state.b = 5; } state.t = 0; update(); }));
for (const [id, k] of [['aR', 'a'], ['bR', 'b']]) $(id).addEventListener('input', (e) => { state[k] = Math.round(Number(e.target.value)); state.t = 0; update(); });
$('goBtn').addEventListener('click', () => { if (state.t >= 1) state.t = 0; state.playing = !state.playing; update(); });
$('resetBtn').addEventListener('click', () => { state.t = 0; state.playing = false; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('ten-frame', (v, { entered }) => {
  if (entered) { if (v.op === 'add' || v.op === 'sub') state.op = v.op; for (const k of ['a', 'b']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = Math.round(x); } state.t = 0; state.playing = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
