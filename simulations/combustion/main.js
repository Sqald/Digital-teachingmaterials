'use strict';

/*
 * 物の燃え方と空気（小6 理科 燃焼の仕組み）
 * びんの中の酸素の割合 x、二酸化炭素の割合 y。燃え方 r ＝ (x − 0.16) ÷ 0.05（0.15 より小さくなると火が消える、上限 8）。
 *   1 秒あたり x は 0.01r へり、y は 0.0075r ふえる（使われた酸素の一部が二酸化炭素に）。
 *   すき間からの入れかわり（1 秒あたり、外の空気に近づく割合）：上と下 1.5（燃えていると空気が流れる）、上だけ 0.15、下だけ・なし 0。
 * 上だけのときは、弱い炎のまま燃え続けるつり合いになる（実際はびんの大きさで消えることもある）。
 */

const { hideable, COLORS, FONT, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const cv = $('scene');
const fit = () => { const c = cv.getContext('2d'), r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, r.width, r.height); return [c, r.width, r.height]; };
const GAS = { air: [0.21, 0.0004, '空気'], o2: [0.95, 0, '酸素'], n2: [0, 0, 'ちっ素'], co2: [0, 1, '二酸化炭素'] };
const EX = { none: 0, top: 0.15, bottom: 0, both: 1.5 };
const state = { gap: 'none', gas: 'air', mix: 21, x: 0.21, y: 0.0004, lit: false, burnT: 0, out: false, lime: false, smoke: true, guess: null, parts: [] };
const lesson = { answer: 'show', lock: false };
const hidden = () => lesson.answer !== 'show' && !state.guess;
const MIN = 0.15; // これより弱くなると火が消える
const rate = (x) => Math.max(0, Math.min(8, (x - 0.16) / 0.05));
function initGas() { if (state.gas === 'mix') { state.x = state.mix / 100; state.y = 0.0004; } else { state.x = GAS[state.gas][0]; state.y = GAS[state.gas][1]; } }
function reset() { initGas(); state.lit = false; state.out = false; state.burnT = 0; state.lime = false; state.parts = Array.from({ length: 40 }, () => [Math.random(), Math.random()]); }
// 結果を先に計算する（予想の答え）
function predictOutcome() {
  let x = state.gas === 'mix' ? state.mix / 100 : GAS[state.gas][0];
  for (let t = 0; t < 120; t += 0.05) { const r = rate(x); if (r < MIN) return 'out'; x += (-0.01 * r + EX[state.gap] * (0.21 - x)) * 0.05; }
  return 'keep';
}
function draw() {
  const [c, W, H] = fit(), cx = W * 0.42, bw = W * 0.3, top = H * 0.12, bot = H * 0.88, show = !hidden();
  c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, H);
  // ねんどの台とびん
  c.fillStyle = '#b8a07a'; c.fillRect(cx - bw / 2 - 20, bot, bw + 40, 18);
  if (state.gap === 'bottom' || state.gap === 'both') { c.fillStyle = '#fbfcfd'; c.fillRect(cx - bw / 2 - 6, bot, 14, 8); c.fillRect(cx + bw / 2 - 8, bot, 14, 8); }
  c.fillStyle = 'rgba(210,230,245,0.35)'; c.fillRect(cx - bw / 2, top, bw, bot - top);
  c.strokeStyle = COLORS.ink; c.lineWidth = 2.5; c.beginPath(); c.moveTo(cx - bw / 2, bot); c.lineTo(cx - bw / 2, top + 30); c.quadraticCurveTo(cx - bw / 2, top, cx - bw / 4, top); c.moveTo(cx + bw / 4, top); c.quadraticCurveTo(cx + bw / 2, top, cx + bw / 2, top + 30); c.lineTo(cx + bw / 2, bot); c.stroke();
  // ふた
  c.fillStyle = '#7fa6c9'; const lidX = state.gap === 'top' || state.gap === 'both' ? cx - bw / 4 + 18 : cx - bw / 4 - 10; c.fillRect(lidX, top - 8, bw / 2 + 20, 6);
  // ろうそく
  c.fillStyle = '#f4efe1'; c.fillRect(cx - 9, bot - 70, 18, 70); c.strokeStyle = COLORS.soft; c.lineWidth = 1; c.strokeRect(cx - 9, bot - 70, 18, 70); c.strokeStyle = COLORS.ink; c.beginPath(); c.moveTo(cx, bot - 70); c.lineTo(cx, bot - 78); c.stroke();
  if (state.lit && show) {
    const r = rate(state.x), s = Math.min(2.6, 0.5 + Math.sqrt(r) * 0.55), fl = 1 + Math.sin(performance.now() / 70) * 0.06 * (state.gap === 'top' ? 3 : 1);
    if (r >= MIN) { const g = c.createRadialGradient(cx, bot - 88 * s * 0.6 - 70, 2, cx, bot - 80, 26 * s); g.addColorStop(0, 'rgba(255,240,170,1)'); g.addColorStop(0.6, 'rgba(255,150,40,0.9)'); g.addColorStop(1, 'rgba(255,120,30,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(cx, bot - 78 - 14 * s * fl, 7 * s, 18 * s * fl, 0, 0, 7); c.fill(); }
  }
  if (state.out && show) { c.strokeStyle = 'rgba(120,120,120,0.6)'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx, bot - 80); c.bezierCurveTo(cx + 10, bot - 100, cx - 10, bot - 115, cx + 4, bot - 135); c.stroke(); c.fillStyle = COLORS.red; c.font = `700 15px ${FONT}`; c.textAlign = 'center'; c.fillText('火が消えた', cx, top + 40); }
  // けむり（流れ）
  if (state.smoke && state.lit && show) { c.fillStyle = 'rgba(110,110,110,0.45)'; state.parts.forEach(([u, v]) => { c.beginPath(); c.arc(cx - bw / 2 + 10 + u * (bw - 20), top + 10 + v * (bot - top - 20), 3, 0, 7); c.fill(); }); }
  // 石灰水
  if (state.lime) { const milky = state.y > 0.01; c.fillStyle = milky ? 'rgba(235,235,235,0.95)' : 'rgba(210,230,245,0.8)'; c.fillRect(cx - bw / 2 + 2, bot - 26, bw - 4, 24); c.fillStyle = COLORS.ink; c.font = `700 13px ${FONT}`; c.textAlign = 'center'; c.fillText(milky ? '石灰水が白くにごった' : '石灰水はにごらない', cx, bot - 32); }
  // 気体のメーター
  const mx = W * 0.8, mh = H * 0.6, my = H * 0.15;
  [['酸素', state.x, COLORS.main], ['二酸化炭素', state.y, COLORS.warm]].forEach(([n, v, col], i) => { const x = mx + i * 44; c.fillStyle = '#eef1f4'; c.fillRect(x - 12, my, 24, mh); c.fillStyle = col; const vv = show ? Math.min(1, v) : 0; c.fillRect(x - 12, my + mh * (1 - vv), 24, mh * vv); c.strokeStyle = COLORS.ink; c.lineWidth = 1; c.strokeRect(x - 12, my, 24, mh); c.fillStyle = COLORS.ink; c.font = `11px ${FONT}`; c.textAlign = 'center'; c.fillText(n, x, my + mh + 14); c.fillText(show ? `${fmt(v * 100, 1)}%` : '？', x, my - 6); });
  c.strokeStyle = 'rgba(31,122,209,0.5)'; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(mx - 16, my + mh * 0.79); c.lineTo(mx + 16, my + mh * 0.79); c.stroke(); c.setLineDash([]);
}
const redraw = redrawer(draw);

function update() {
  document.querySelectorAll('#gapSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.g === state.gap); b.disabled = lesson.lock && b.dataset.g !== state.gap; });
  $('gasSel').value = state.gas; $('gasSel').disabled = lesson.lock; $('mixRow').hidden = state.gas !== 'mix'; $('xR').value = state.mix; $('xV').textContent = `${fmt(state.mix, 0)}%`; $('xR').disabled = lesson.lock;
  $('smokeChk').checked = state.smoke; $('fireBtn').textContent = state.lit ? '↺ やり直す' : '🔥 火をつけてびんをかぶせる';
  const key = predictOutcome();
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = state.guess ? (state.guess === key ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === key ? 'ok' : 'ng') : ''}`;
  const r = rate(state.x);
  const why = key === 'out' ? (state.x < 0.16 && !state.lit ? 'はじめから酸素が少なく、すぐ消える' : state.gap === 'bottom' ? '燃えたあとの空気が上から出られず、新しい空気も入らない → 酸素がへって消える' : '新しい空気が入らず、酸素がへって消える') : state.gap === 'both' ? '下から新しい空気が入り、上から出ていく → 燃え続ける' : state.gap === 'top' ? '上のすき間で少し入れかわり、弱い炎で燃え続ける' : '酸素が多いので燃え続ける';
  $('calc').innerHTML = `燃え方：<b></b><br><span></span>`;
  hideable($('calc').querySelector('b'), !state.lit ? 'まだ火をつけていない' : state.out ? '消えた' : r > 3 ? '激しく燃える' : r > 1.5 ? 'よく燃える' : '弱く燃える', hidden());
  hideable($('calc').querySelector('span'), why, hidden());
  redraw();
}
let last = performance.now(), acc = 0;
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (state.lit && !state.out) {
    const r = rate(state.x), ex = EX[state.gap];
    state.x += (-0.01 * r + ex * (0.21 - state.x)) * dt; state.y += (0.0075 * r + ex * (0.0004 - state.y)) * dt; state.burnT += dt;
    if (r < MIN) state.out = true;
    // けむりの動き：上と下ならのぼって入れかわる、上だけなら上の方でうずまく
    state.parts.forEach((p) => { if (state.gap === 'both') { p[1] -= dt * 0.4; if (p[1] < 0) { p[1] = 1; p[0] = Math.random() < 0.5 ? 0.02 : 0.95; } p[0] += (0.5 - p[0]) * dt * 0.6; } else if (state.gap === 'top') { if (p[1] < 0.35) { p[0] += Math.sin(now / 400 + p[1] * 9) * dt * 0.2; p[1] += Math.cos(now / 500 + p[0] * 7) * dt * 0.1; } } });
    acc += dt; if (acc > 0.15) { acc = 0; update(); } else redraw();
    if (state.out) update();
  } else if (state.lit) redraw();
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
document.querySelectorAll('#gapSeg button').forEach((b) => b.addEventListener('click', () => { state.gap = b.dataset.g; state.guess = null; reset(); update(); }));
$('gasSel').addEventListener('change', (e) => { state.gas = e.target.value; state.guess = null; reset(); update(); });
$('xR').addEventListener('input', (e) => { state.mix = Number(e.target.value); state.guess = null; reset(); update(); });
$('fireBtn').addEventListener('click', () => { const was = state.lit; reset(); state.lit = !was; if (state.lit) state.parts.forEach((p) => { p[1] = state.gap === 'top' ? Math.random() * 0.35 : Math.random(); }); update(); });
$('limeBtn').addEventListener('click', () => { state.lime = true; update(); });
$('smokeChk').addEventListener('change', (e) => { state.smoke = e.target.checked; update(); });
document.querySelectorAll('#guess button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
reset();
update();

window.Steps.init('combustion', (v, { entered }) => {
  if (entered) {
    if (EX[v.gap] !== undefined) state.gap = v.gap;
    if (['air', 'o2', 'n2', 'co2', 'mix'].includes(v.gas)) state.gas = v.gas;
    if (num(v.o2) !== null) { state.gas = 'mix'; state.mix = Math.max(0, Math.min(100, num(v.o2))); }
    state.guess = null; reset();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
