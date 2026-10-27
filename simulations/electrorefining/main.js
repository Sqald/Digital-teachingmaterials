'use strict';

/*
 * 銅の電解精錬と溶融塩電解（化学 (2) 電気分解）
 * 粗銅の組成（めやす）：Cu 99.0％、Zn 0.4％、Fe 0.3％、Ag 0.2％、Au 0.1％（質量）。陽極では Zn・Fe・Cu がとけ（物質量の比で電子を使う）、Ag・Au は陽極泥。
 * 簡単のため、陰極に出る Cu の物質量 ＝ It/(2F) とし、陽極でとける粗銅の質量はそれに合わせて組成から求めた。Al は It/(3F)。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const FA = 96500;
const state = { mode: 'cu', I: 5, t: 60, playing: false, anim: 0 };
const lesson = { answer: 'show', lock: false };
function amounts() {
  const Q = state.I * state.t * 60, ne = Q / FA;
  if (state.mode === 'al') return { Q, ne, Al: (ne / 3) * 27 };
  const cu = (ne / 2) * 63.5, crude = cu / 0.99, mud = crude * 0.003, dissolvedImp = crude * 0.007;
  return { Q, ne, cu, crude, mud, dissolvedImp };
}
const cv = $('plane'), ctx = cv.getContext('2d');
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, A = amounts(), prog = Math.min(1, state.t / 600);
  ctx.clearRect(0, 0, W, H);
  const tx0 = W * 0.15, tx1 = W * 0.85, ty0 = H * 0.25, ty1 = H * 0.9;
  ctx.fillStyle = state.mode === 'cu' ? 'rgba(80,150,220,0.35)' : 'rgba(255,150,60,0.35)'; ctx.fillRect(tx0, ty0 + 20, tx1 - tx0, ty1 - ty0 - 20);
  ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 3; ctx.strokeRect(tx0, ty0, tx1 - tx0, ty1 - ty0);
  ctx.fillStyle = '#1f2933'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(state.mode === 'cu' ? '硫酸銅(Ⅱ)水溶液（CuSO₄）' : '融けた酸化アルミニウム（約 1000℃）', W / 2, ty1 + 18);
  if (state.mode === 'cu') {
    const aw = 30 * (1 - 0.6 * prog), cw = 10 + 30 * prog, ax = W * 0.3, cx = W * 0.7;
    ctx.fillStyle = '#b87333'; ctx.fillRect(ax - aw / 2, ty0 - 20, aw, ty1 - ty0 - 30); ctx.fillStyle = '#d98b4a'; ctx.fillRect(cx - cw / 2, ty0 - 20, cw, ty1 - ty0 - 30);
    ctx.fillStyle = '#1f2933'; ctx.fillText('陽極（粗銅）', ax, ty0 - 28); ctx.fillText('陰極（純銅）', cx, ty0 - 28);
    if (!hidden || state.t > 0) { ctx.fillStyle = '#c8a640'; const mh = 4 + 14 * prog; ctx.beginPath(); ctx.ellipse(ax, ty1 - mh / 2 - 2, 26, mh / 2, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#5b6672'; ctx.font = `11px ${Plot.FONT}`; ctx.fillText(hidden ? '陽極の下にたまる物：？' : '陽極泥（Ag・Au）', ax, ty1 - mh - 6); }
    for (let k = 0; k < 14; k++) { const ph = (k * 0.137 + state.anim * 0.3) % 1, y = ty0 + 40 + ((k * 53) % 100) / 100 * (ty1 - ty0 - 80); ctx.fillStyle = '#1f7ad1'; ctx.beginPath(); ctx.arc(ax + 20 + ph * (cx - ax - 40), y, 4, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#1f7ad1'; ctx.font = `11px ${Plot.FONT}`; ctx.fillText('Cu²⁺ →', W / 2, ty0 + 34);
    if (!hidden) { ctx.fillStyle = '#7a8a9a'; for (let k = 0; k < 5; k++) { ctx.beginPath(); ctx.arc(ax + 30 + k * 18, ty1 - 40 - (k % 2) * 30, 3, 0, 7); ctx.fill(); } ctx.font = `10px ${Plot.FONT}`; ctx.fillText('Zn²⁺・Fe²⁺ は水溶液に残る', W / 2, ty1 - 14); }
  } else {
    ctx.fillStyle = '#3a3f46'; ctx.fillRect(W * 0.3, ty0 - 30, W * 0.4, 40); ctx.fillStyle = '#fff'; ctx.fillText('陽極（炭素）', W / 2, ty0 - 6);
    const alh = 4 + 30 * prog; ctx.fillStyle = '#c3cad2'; ctx.fillRect(tx0 + 3, ty1 - alh - 3, tx1 - tx0 - 6, alh); ctx.fillStyle = '#1f2933'; ctx.fillText(hidden ? '底にたまる物：？' : '融けたアルミニウム', W / 2, ty1 - alh - 8);
    ctx.fillStyle = '#3a3f46'; ctx.fillRect(tx0, ty1, tx1 - tx0, 8); ctx.fillText('陰極（炭素の底）', W / 2, ty1 + 34);
    if (!hidden) { ctx.fillStyle = '#5b6672'; ctx.font = `11px ${Plot.FONT}`; ctx.fillText('陽極：O²⁻ が炭素と反応して CO・CO₂ に（炭素がへる）', W / 2, ty0 + 30); }
  }
  ctx.fillStyle = '#1f2933'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText(`電流 ${state.I} A × ${state.t} 分`, 10, 18);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', A = amounts();
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('iR').value = state.I; $('iV').textContent = `${fmt(state.I, 1)} A`; $('tR').value = state.t; $('tV').textContent = `${state.t} 分`;
  $('goBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 電流を流す';
  if (state.mode === 'cu') {
    $('calc').innerHTML = `電気量 Q ＝ It ＝ ${fmt(state.I, 1)} × ${state.t * 60} ＝ ${fmt(A.Q, 0)} C<br>電子 ${fmt(A.ne, 4)} mol（Q ÷ F）<br>陰極に出る Cu：<b></b><br>陽極泥：<span></span>`;
    hideable($('calc').querySelector('b'), `${fmt(A.ne / 2, 4)} mol ＝ ${fmt(A.cu, 3)} g（Cu²⁺ ＋ 2e⁻ → Cu）`, hidden);
    hideable($('calc').querySelector('span'), `約 ${fmt(A.mud, 3)} g（Ag・Au。粗銅の組成をめやすとして計算）`, hidden);
  } else {
    $('calc').innerHTML = `電気量 Q ＝ It ＝ ${fmt(A.Q, 0)} C、電子 ${fmt(A.ne, 4)} mol<br>出てくる Al：<b></b>`;
    hideable($('calc').querySelector('b'), `${fmt(A.ne / 3, 4)} mol ＝ ${fmt(A.Al, 3)} g（Al³⁺ ＋ 3e⁻ → Al）`, hidden);
  }
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { state.anim += dt; state.t = Math.min(600, state.t + dt * 60); if (state.t >= 600) state.playing = false; update(); } requestAnimationFrame(loop); }
$('goBtn').addEventListener('click', () => { state.playing = !state.playing; update(); });
$('resetBtn').addEventListener('click', () => { state.playing = false; state.t = 0; update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
for (const [id, k] of [['iR', 'I'], ['tR', 't']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('electrorefining', (v, { entered }) => {
  if (entered) { if (v.mode === 'cu' || v.mode === 'al') state.mode = v.mode; for (const k of ['I', 't']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } state.playing = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
