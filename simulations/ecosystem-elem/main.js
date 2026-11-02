'use strict';

/*
 * 生物と環境（小6 理科 生物と環境）
 * 食物連鎖：草 P・バッタ H・カエル C の数（めやす）
 *   P' ＝ 0.8P(1 − P/100) − 0.01PH、H' ＝ 0.01PH − 0.3H − 0.02HC、C' ＝ 0.005HC − 0.2C
 *   つり合い（P, H, C）＝（50, 40, 10）。できごとで数を変えると、ゆれながらつり合いにもどる。
 * 空気：植物を入れたふくろに息をふきこむ（はじめ 酸素 17%・二酸化炭素 4%）。
 *   1 時間あたりの二酸化炭素の変化 ＝ −0.9 × 日光/10（光合成）＋ 0.1（植物の呼吸）＋ 動物 0.3、酸素はその逆。
 */

const { Plane, hideable, COLORS, FONT, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const cv = $('scene');
const fit = () => { const c = cv.getContext('2d'), r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, r.width, r.height); return [c, r.width, r.height]; };
const EQ = [50, 40, 10];
const state = { mode: 'chain', pop: [...EQ], t: 0, hist: [[0, ...EQ]], play: false, ev: 'frog', light: 10, hours: 1, animal: false, guess: null };
const lesson = { answer: 'show', lock: false };
const hidden = () => lesson.answer !== 'show' && !state.guess;
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 60, ymin: 0, ymax: 110, xLabel: '時間', yLabel: '数', pad: { l: 32, r: 10, t: 12, b: 24 } });
function deriv([P, H, C]) { return [0.8 * P * (1 - P / 100) - 0.01 * P * H, 0.01 * P * H - 0.3 * H - 0.02 * H * C, 0.005 * H * C - 0.2 * C]; }
function stepPop(p, dt) { const k1 = deriv(p), k2 = deriv(p.map((v, i) => v + (dt / 2) * k1[i])), k3 = deriv(p.map((v, i) => v + (dt / 2) * k2[i])), k4 = deriv(p.map((v, i) => v + dt * k3[i])); return p.map((v, i) => Math.max(0, v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]))); }
const EV = { frog: [2, 0.5, 1, 'バッタ'], bug: [1, 0.5, 2, 'カエル'], grass: [0, 0.5, 1, 'バッタ'], frogAdd: [2, 2, 1, 'バッタ'] };
// できごとのあと、たずねる生物がまずふえるかへるか
function evKey(ev) { const [i, f, ask] = EV[ev]; let p = [...state.pop]; p[i] *= f; const p0 = p[ask]; for (let k = 0; k < 40; k++) p = stepPop(p, 0.05); return p[ask] > p0 + 0.05 ? 'up' : p[ask] < p0 - 0.05 ? 'down' : 'same'; }
// 空気
function bag() { const rate = -0.9 * (state.light / 10) + 0.1 + (state.animal ? 0.3 : 0), co2 = Math.max(0.03, 4 + rate * state.hours), o2 = 17 + (4 - co2); return { co2, o2, rate }; }

const ICON = [['🌿', '草', '#3a9a4a'], ['🦗', 'バッタ', '#9aa53a'], ['🐸', 'カエル', '#2e7d5b']];
function drawChain(c, W, H) {
  const p = state.pop;
  ICON.forEach(([e, n, col], i) => {
    const y = H * (0.85 - i * 0.32), w = Math.min(W * 0.9, (W * 0.9 * p[i]) / 100 + 20);
    c.fillStyle = col; c.globalAlpha = 0.25; c.fillRect((W - w) / 2, y - 22, w, 44); c.globalAlpha = 1;
    c.font = `28px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(e, W / 2, y - 2);
    c.fillStyle = COLORS.ink; c.font = `700 12px ${FONT}`; c.fillText(`${n}  ${fmt(p[i], 0)}`, W / 2, y + 30);
    if (i < 2) { c.strokeStyle = COLORS.soft; c.lineWidth = 2; c.beginPath(); c.moveTo(W * 0.85, y - 26); c.lineTo(W * 0.85, y - H * 0.32 + 26); c.stroke(); c.fillStyle = COLORS.soft; c.beginPath(); c.moveTo(W * 0.85, y - H * 0.32 + 20); c.lineTo(W * 0.85 - 6, y - H * 0.32 + 32); c.lineTo(W * 0.85 + 6, y - H * 0.32 + 32); c.fill(); c.font = `10px ${FONT}`; c.fillText('食べられる', W * 0.85, y - H * 0.16 + 4); }
  });
  c.textBaseline = 'alphabetic'; c.fillStyle = '#f2b51d'; c.beginPath(); c.arc(W * 0.12, H * 0.06, 14, 0, 7); c.fill(); c.fillStyle = COLORS.soft; c.font = `10px ${FONT}`; c.textAlign = 'left'; c.fillText('日光 → 草', W * 0.04, H * 0.13);
}
function drawAir(c, W, H) {
  const b = bag(), show = !hidden();
  c.fillStyle = state.light > 0 ? `rgba(255,236,150,${0.2 + state.light / 20})` : '#2a3242'; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(230,240,250,0.55)'; c.strokeStyle = COLORS.soft; c.lineWidth = 2; c.beginPath(); c.ellipse(W / 2, H * 0.48, W * 0.36, H * 0.34, 0, 0, 7); c.fill(); c.stroke();
  c.fillStyle = '#b5652d'; c.fillRect(W * 0.38, H * 0.7, W * 0.24, H * 0.12);
  c.strokeStyle = '#3a9a4a'; c.lineWidth = 4; c.beginPath(); c.moveTo(W / 2, H * 0.7); c.lineTo(W / 2, H * 0.3); c.stroke();
  c.fillStyle = '#3a9a4a'; [[-1, 0.4], [1, 0.48], [-1, 0.56], [1, 0.34]].forEach(([s, y]) => { c.beginPath(); c.ellipse(W / 2 + s * 18, H * y, 18, 8, s * 0.4, 0, 7); c.fill(); });
  if (state.animal) { c.font = `22px ${FONT}`; c.textAlign = 'center'; c.fillText('🐛', W * 0.3, H * 0.62); }
  if (show && state.hours > 0) { c.fillStyle = b.rate < 0 ? COLORS.second : COLORS.warm; c.font = `700 12px ${FONT}`; c.textAlign = 'center'; c.fillText(b.rate < 0 ? '二酸化炭素を取り入れ、酸素を出す' : '呼吸で酸素を使い、二酸化炭素を出す', W / 2, H * 0.92); }
  c.fillStyle = state.light > 0 ? COLORS.ink : '#e8eef7'; c.font = `12px ${FONT}`; c.textAlign = 'left'; c.fillText(state.light > 0 ? `日光 ${fmt(state.light, 0)}` : '暗い所', 8, 18);
}
function drawGraph() {
  if (state.mode === 'chain') {
    const t0 = Math.max(0, state.t - 60); plane.setView({ xmin: t0, xmax: t0 + 60, ymin: 0, ymax: 110 }); plane.yLabel = '数';
    plane.begin(); plane.grid(); plane.axes({ ox: t0, oy: 0, xFormat: (v) => `${Math.round(v)}` });
    if (!hidden()) [COLORS.second, '#9aa53a', COLORS.main].forEach((col, i) => plane.poly(state.hist.map((h) => [h[0], h[i + 1]]), { color: col, width: 2.5 }));
  } else {
    plane.setView({ xmin: 0, xmax: 3, ymin: 0, ymax: 25 }); plane.yLabel = '%';
    plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0 });
    if (!hidden()) { const pts = (f) => Array.from({ length: 61 }, (_, k) => { const h = (k / 60) * state.hours, r = -0.9 * (state.light / 10) + 0.1 + (state.animal ? 0.3 : 0), co2 = Math.max(0.03, 4 + r * h); return [h, f(co2)]; }); plane.poly(pts((c) => 21 - c + 0), { color: COLORS.main, width: 2.5 }); plane.poly(pts((c) => c), { color: COLORS.warm, width: 2.5 }); }
  }
}
const redraw = redrawer(() => { const [c, W, H] = fit(); c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, H); if (state.mode === 'chain') drawChain(c, W, H); else drawAir(c, W, H); drawGraph(); });

function update() {
  const m = state.mode;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === m); b.disabled = lesson.lock && b.dataset.m !== m; });
  $('chainRow').hidden = m !== 'chain'; $('airCtl').hidden = m !== 'air'; $('evSel').value = state.ev; $('evSel').disabled = lesson.lock;
  $('playBtn').textContent = state.play ? '⏸ 止める' : '▶ 時間を進める';
  $('lR').value = state.light; $('lV').textContent = fmt(state.light, 0); $('hR').value = state.hours; $('hV').textContent = `${fmt(state.hours, 2)} 時間`; $('animalChk').checked = state.animal;
  $('graphLabel').textContent = m === 'chain' ? '数の変わり方（緑：草、黄緑：バッタ、青：カエル）' : 'ふくろの中の気体（青：酸素、オレンジ：二酸化炭素）';
  const opts = m === 'chain' ? [['up', 'ふえる'], ['down', 'へる'], ['same', '変わらない']] : [['down', 'へる'], ['up', 'ふえる'], ['same', '変わらない']];
  if ($('guess').dataset.m !== m) { $('guess').innerHTML = opts.map(([k, t]) => `<button class="btn" type="button" data-g="${k}">${t}</button>`).join('') + '<span class="result" id="guessRes"></span>'; $('guess').dataset.m = m; $('guess').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); })); }
  let key;
  if (m === 'chain') { $('guessLabel').textContent = `予想：「${$('evSel').selectedOptions[0].textContent}」と、${EV[state.ev][3]}の数はまず？`; key = evKey(state.ev); }
  else { const b = bag(); $('guessLabel').textContent = '予想：ふくろの中の二酸化炭素は？'; key = Math.abs(b.rate) < 0.05 ? 'same' : b.rate < 0 ? 'down' : 'up'; }
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = state.guess ? (state.guess === key ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === key ? 'ok' : 'ng') : ''}`;
  if (m === 'chain') { $('calc').innerHTML = `草 ${fmt(state.pop[0], 0)}　バッタ ${fmt(state.pop[1], 0)}　カエル ${fmt(state.pop[2], 0)}<br>つり合い：草 50・バッタ 40・カエル 10`; }
  else { const b = bag(); $('calc').innerHTML = 'ふくろの中：<b></b>'; hideable($('calc').querySelector('b'), `酸素 ${fmt(b.o2, 1)}%、二酸化炭素 ${fmt(b.co2, 1)}%（はじめ 17%・4%）`, hidden()); }
  redraw();
}
let last = performance.now();
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (state.play && state.mode === 'chain') { for (let k = 0; k < 4; k++) { state.pop = stepPop(state.pop, dt * 2); state.t += dt * 2; } state.hist.push([state.t, ...state.pop]); if (state.hist.length > 1500) state.hist.shift(); update(); }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
const resetChain = () => { state.pop = [...EQ]; state.t = 0; state.hist = [[0, ...EQ]]; };
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.play = false; state.guess = null; update(); }));
$('playBtn').addEventListener('click', () => { state.play = !state.play; update(); });
$('evSel').addEventListener('change', (e) => { state.ev = e.target.value; state.guess = null; update(); });
$('evBtn').addEventListener('click', () => { const [i, f] = EV[state.ev]; state.pop[i] *= f; state.hist.push([state.t, ...state.pop]); state.play = true; update(); });
$('resetBtn').addEventListener('click', () => { resetChain(); state.play = false; state.guess = null; update(); });
$('lR').addEventListener('input', (e) => { state.light = Number(e.target.value); state.guess = null; update(); });
$('hR').addEventListener('input', (e) => { state.hours = Number(e.target.value); update(); });
$('animalChk').addEventListener('change', (e) => { state.animal = e.target.checked; state.guess = null; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('ecosystem-elem', (v, { entered }) => {
  if (entered) {
    if (['chain', 'air'].includes(v.mode)) state.mode = v.mode;
    if (EV[v.event]) state.ev = v.event;
    if (num(v.light) !== null) state.light = Math.max(0, Math.min(10, num(v.light)));
    if (num(v.hours) !== null) state.hours = Math.max(0, Math.min(3, num(v.hours)));
    if (typeof v.animal === 'boolean') state.animal = v.animal;
    if (v.reset) resetChain();
    state.play = false; state.guess = null;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
