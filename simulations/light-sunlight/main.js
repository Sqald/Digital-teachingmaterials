'use strict';

/*
 * 光の性質（日光を集める）（小3 理科 光と音の性質）
 * 鏡：はね返した光が当たった所の温度（めやす）＝ 日かげ 15℃ ＋ 重なった光 1 つあたり 6℃（数分当てたとき）。
 * 虫めがね：しょう点きょり 15 cm。紙の上の明るい円の直径 ＝ 直径 D × |1 − きょり ÷ 15| ＋ 0.14 cm（太陽の大きさの分）。
 *   明るさ ＝ (D ÷ 明るい円の直径)² 倍。温度（めやす）＝ 21 ＋ 0.35 × (明るさ − 1)℃、約 300℃ をこえると紙がこげる。
 */

const { hideable, COLORS, FONT, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const cv = $('scene');
const fit = () => { const c = cv.getContext('2d'), r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, r.width, r.height); return [c, r.width, r.height]; };
const F = 15;
const state = { mode: 'mirror', n: 3, overlap: true, D: 5, d: 8, guess: null };
const lesson = { answer: 'show', lock: false };
const hidden = () => lesson.answer !== 'show' && !state.guess;
const spot = () => state.D * Math.abs(1 - state.d / F) + 0.14;
const gain = () => (state.D / spot()) ** 2;
const lensTemp = () => 21 + 0.35 * (gain() - 1);
const mirrorTemp = (k) => 15 + 6 * k;

function drawMirror(c, W, H) {
  c.fillStyle = '#e8f3fc'; c.fillRect(0, 0, W, H);
  const wx = W * 0.78, n = state.n, ov = state.overlap;
  c.fillStyle = '#3b4a5a'; c.fillRect(wx, H * 0.08, W * 0.12, H * 0.84);
  c.fillStyle = '#f2b51d'; c.beginPath(); c.arc(W * 0.07, H * 0.1, 22, 0, 7); c.fill();
  c.fillStyle = COLORS.soft; c.font = `12px ${FONT}`; c.textAlign = 'center'; c.fillText('太陽', W * 0.07, H * 0.1 + 36); c.fillText('かべ', wx + W * 0.06, H * 0.05);
  // 鏡と光
  const targets = [];
  for (let i = 0; i < n; i++) {
    const mx = W * 0.2 + i * W * 0.08, my = H * 0.9 - i * 6, ty = ov ? H * 0.5 : H * 0.18 + (i * H * 0.66) / Math.max(1, 4);
    targets.push(ty);
    c.strokeStyle = 'rgba(242,181,29,0.55)'; c.lineWidth = 6; c.beginPath(); c.moveTo(mx - W * 0.16, my - H * 0.9); c.lineTo(mx, my); c.lineTo(wx, ty); c.stroke();
    c.save(); c.translate(mx, my); c.rotate(Math.atan2(ty - my, wx - mx) / 2 + Math.atan2(-H * 0.9, -W * 0.16) / 2 + Math.PI / 2); c.fillStyle = '#bcd7ee'; c.strokeStyle = COLORS.ink; c.lineWidth = 1.5; c.fillRect(-16, -3, 32, 6); c.strokeRect(-16, -3, 32, 6); c.restore();
  }
  // かべの明るい所
  const counts = new Map(); targets.forEach((t) => counts.set(Math.round(t), (counts.get(Math.round(t)) || 0) + 1));
  for (const [t, k] of counts) { c.fillStyle = `rgba(255,236,150,${Math.min(1, 0.25 + 0.17 * k)})`; c.beginPath(); c.ellipse(wx + W * 0.06, t, W * 0.04, H * 0.07, 0, 0, 7); c.fill(); if (!hidden()) { c.fillStyle = '#fff'; c.font = `700 13px ${FONT}`; c.fillText(`${mirrorTemp(k)}℃`, wx + W * 0.06, t + 4); } }
  if (!hidden()) { c.fillStyle = '#cfd8e0'; c.font = `12px ${FONT}`; c.fillText(`日かげ ${mirrorTemp(0)}℃`, wx + W * 0.06, H * 0.9); }
}

function drawLens(c, W, H) {
  c.fillStyle = '#e8f3fc'; c.fillRect(0, 0, W * 0.62, H);
  const cx = W * 0.31, ly = H * 0.16, cmPx = (H * 0.74) / 30, r = (state.D / 2) * cmPx * 1.6, py = ly + state.d * cmPx;
  // 光線（上から平行に来て、しょう点に集まる）
  const fy = ly + F * cmPx;
  c.strokeStyle = 'rgba(226,170,20,0.75)'; c.lineWidth = 1.5;
  for (let k = -4; k <= 4; k++) { const x0 = cx + (k / 4) * r; c.beginPath(); c.moveTo(x0, 0); c.lineTo(x0, ly); const t = (py - ly) / (fy - ly); c.lineTo(x0 + (cx - x0) * t, py); c.stroke(); }
  c.fillStyle = 'rgba(190,225,250,0.8)'; c.strokeStyle = COLORS.ink; c.lineWidth = 1.5; c.beginPath(); c.ellipse(cx, ly, r, 7, 0, 0, 7); c.fill(); c.stroke();
  c.strokeStyle = '#7a5a2b'; c.lineWidth = 5; c.beginPath(); c.moveTo(cx + r, ly); c.lineTo(cx + r + 40, ly - 10); c.stroke();
  c.fillStyle = '#fffdf4'; c.fillRect(W * 0.05, py, W * 0.52, 8); c.strokeStyle = COLORS.soft; c.lineWidth = 1; c.strokeRect(W * 0.05, py, W * 0.52, 8);
  c.fillStyle = COLORS.soft; c.font = `12px ${FONT}`; c.textAlign = 'left'; c.fillText('虫めがね', cx + r + 44, ly - 8); c.fillText('紙', W * 0.05, py + 22);
  c.strokeStyle = COLORS.soft; c.setLineDash([3, 3]); c.beginPath(); c.moveTo(W * 0.02, fy); c.lineTo(W * 0.6, fy); c.stroke(); c.setLineDash([]); c.fillText('しょう点（15 cm）', W * 0.4, fy - 4);
  // 紙を上から見た図
  const ox = W * 0.81, oy = H * 0.45, R = Math.min(W * 0.17, H * 0.4), s = spot(), pr = Math.max(1.5, (s / 10) * R), g = gain();
  c.fillStyle = '#fffdf4'; c.strokeStyle = COLORS.ink; c.fillRect(ox - R, oy - R, 2 * R, 2 * R); c.strokeRect(ox - R, oy - R, 2 * R, 2 * R);
  c.fillStyle = `rgba(255,${Math.max(120, 236 - g / 6)},${Math.max(0, 150 - g / 4)},${Math.min(1, 0.35 + g / 300)})`; c.beginPath(); c.arc(ox, oy, Math.min(R, pr), 0, 7); c.fill();
  if (!hidden() && lensTemp() > 300) { c.fillStyle = '#4a3726'; c.beginPath(); c.arc(ox, oy, Math.max(3, pr * 0.8), 0, 7); c.fill(); c.fillStyle = 'rgba(120,120,120,0.5)'; for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(ox + k * 6 - 6, oy - 16 - k * 10, 6 + k * 2, 0, 7); c.fill(); } }
  c.fillStyle = COLORS.soft; c.font = `12px ${FONT}`; c.textAlign = 'center'; c.fillText('紙を上から見る（10 cm 四方）', ox, oy + R + 16);
}
function draw() { const [c, W, H] = fit(); if (state.mode === 'mirror') drawMirror(c, W, H); else drawLens(c, W, H); }
const redraw = redrawer(draw);

function answerKey() { return 'hot'; }
function update() {
  const m = state.mode;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === m); b.disabled = lesson.lock && b.dataset.m !== m; });
  $('mirrorCtl').hidden = $('mirrorRow').hidden = m !== 'mirror'; $('lensCtl').hidden = m !== 'lens';
  $('nR').value = state.n; $('nV').textContent = `${state.n} 枚`; $('overlapChk').checked = state.overlap;
  $('DR').value = state.D; $('DV').textContent = `${fmt(state.D, 1)} cm`; $('dR').value = state.d; $('dV').textContent = `${fmt(state.d, 1)} cm`;
  if ($('guess').dataset.m !== m) {
    const opts = m === 'mirror' ? [['hot', '高い'], ['same', '同じ'], ['cold', '低い']] : [['hot', '熱くなる'], ['same', '変わらない'], ['cold', 'ぬるくなる']];
    $('guess').innerHTML = opts.map(([k, n]) => `<button class="btn" type="button" data-g="${k}">${n}</button>`).join('') + '<span class="result" id="guessRes"></span>';
    $('guess').dataset.m = m; $('guess').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
  }
  $('guessLabel').textContent = m === 'mirror' ? '予想：光を重ねた所の温度は、1 枚の所とくらべて？' : '予想：明るい所を小さくすると？';
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  const key = answerKey();
  $('guessRes').textContent = state.guess ? (state.guess === key ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === key ? 'ok' : 'ng') : ''}`;
  if (m === 'mirror') {
    const k = state.overlap ? state.n : 1;
    $('calc').innerHTML = `いちばん明るい所：光 ${k} つ分<br>温度：<b></b>`;
    hideable($('calc').querySelector('b'), `15 ＋ 6 × ${k} ＝ ${mirrorTemp(k)}℃（日かげ 15℃、1 枚の所 21℃）`, hidden());
  } else {
    const s = spot(), g = gain(), T = lensTemp();
    $('calc').innerHTML = `明るい所の直径：${fmt(s, 2)} cm<br>明るさ：<b></b><br>温度：<span></span>`;
    hideable($('calc').querySelector('b'), `(${fmt(state.D, 1)} ÷ ${fmt(s, 2)})² ≒ ${fmt(g, g < 10 ? 1 : 0)} 倍`, hidden());
    hideable($('calc').querySelector('span'), T > 300 ? '300℃ 以上 → 紙がこげる' : `約 ${fmt(T, 0)}℃`, hidden());
  }
  redraw();
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.guess = null; update(); }));
$('nR').addEventListener('input', (e) => { state.n = Math.round(Number(e.target.value)); update(); });
$('overlapChk').addEventListener('change', (e) => { state.overlap = e.target.checked; update(); });
$('DR').addEventListener('input', (e) => { state.D = Number(e.target.value); update(); });
$('dR').addEventListener('input', (e) => { state.d = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('light-sunlight', (v, { entered }) => {
  if (entered) {
    if (['mirror', 'lens'].includes(v.mode)) state.mode = v.mode;
    if (num(v.n) !== null) state.n = Math.max(1, Math.min(5, Math.round(num(v.n))));
    if (typeof v.overlap === 'boolean') state.overlap = v.overlap;
    if (num(v.dist) !== null) state.d = Math.max(0, Math.min(30, num(v.dist)));
    state.guess = null;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
