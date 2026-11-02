'use strict';

/*
 * 温度と物の体積（小4 理科 金属、水、空気と温度）
 * 空気：フラスコ 200 mL の口に石けんの膜。体積 ＝ 200 × (273 ＋ t) ÷ 293 mL（圧力が同じとき）。
 * 水：フラスコ 200 mL にガラス管（断面積 0.3 cm²）。体積 ≒ 200 × (1 ＋ 0.000207(t − 20) ＋ 0.0000045(t − 20)²) mL。
 * 金属：黄銅の玉（20℃ で直径 2.500 cm）と輪（あな 2.502 cm）。直径 ＝ 2.5 × (1 ＋ 0.000019(t − 20)) cm。
 */

const { hideable, COLORS, FONT, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const cv = $('scene');
const fit = () => { const c = cv.getContext('2d'), r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, r.width, r.height); return [c, r.width, r.height]; };
const state = { mat: 'air', T: 60, guess: null };
const lesson = { answer: 'show', lock: false };
const hidden = () => lesson.answer !== 'show' && !state.guess;
const airV = (t) => (200 * (273 + t)) / 293;
const waterV = (t) => 200 * (1 + 0.000207 * (t - 20) + 0.0000045 * (t - 20) ** 2);
const ballD = (t) => 2.5 * (1 + 0.000019 * (t - 20));
const ballV = (t) => (Math.PI / 6) * ballD(t) ** 3;
const RING = 2.502;
const dV = (m, t) => (m === 'air' ? airV(t) - 200 : m === 'water' ? waterV(t) - 200 : ballV(t) - ballV(20));

function bath(c, x, y, w, h, T) {
  const hot = (T - 20) / 80, col = hot >= 0 ? `rgba(208,64,43,${0.12 + hot * 0.35})` : `rgba(31,122,209,${0.15 - hot * 0.6})`;
  c.fillStyle = col; c.fillRect(x, y, w, h); c.strokeStyle = COLORS.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y - 10); c.lineTo(x, y + h); c.lineTo(x + w, y + h); c.lineTo(x + w, y - 10); c.stroke();
  c.fillStyle = COLORS.soft; c.font = `12px ${FONT}`; c.textAlign = 'center'; c.fillText(T > 25 ? '湯' : T < 15 ? '氷水' : '水', x + w - 18, y + h - 8);
}
function flask(c, cx, by, r, neck, fillCol) {
  c.fillStyle = fillCol; c.strokeStyle = COLORS.ink; c.lineWidth = 2; const s = Math.sqrt(r * r - neck * neck); c.beginPath(); c.moveTo(cx - neck, by - r * 2.6); c.lineTo(cx - neck, by - r - s); c.arc(cx, by - r, r, Math.atan2(-s, -neck), Math.atan2(-s, neck), true); c.lineTo(cx + neck, by - r * 2.6); c.fill(); c.stroke();
}
function draw() {
  const [c, W, H] = fit(), T = hidden() ? 20 : state.T, m = state.mat;
  c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, H);
  const cx = W * 0.4, by = H * 0.92, r = H * 0.2;
  bath(c, cx - r * 1.8, by - r * 1.3, r * 3.6, r * 1.3, state.T);
  if (m === 'air') {
    flask(c, cx, by - 6, r, r * 0.22, 'rgba(230,240,250,0.7)');
    // 石けんの膜（体積のふえた分だけふくらむ・へこむ）
    const d = dV('air', T), y0 = by - 6 - r * 2.6, k = Math.sign(d) * Math.min(r * 1.6, Math.sqrt(Math.abs(d)) * r * 0.16);
    c.strokeStyle = 'rgba(138,79,209,0.9)'; c.fillStyle = 'rgba(200,170,255,0.25)'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx - r * 0.22, y0); c.bezierCurveTo(cx - r * 0.22 - Math.max(0, k) * 0.4, y0 - k, cx + r * 0.22 + Math.max(0, k) * 0.4, y0 - k, cx + r * 0.22, y0); c.fill(); c.stroke();
    c.fillStyle = COLORS.soft; c.font = `12px ${FONT}`; c.textAlign = 'left'; c.fillText('石けんの膜', cx + r * 0.4, y0 - Math.max(0, k) - 4);
  } else if (m === 'water') {
    flask(c, cx, by - 6, r, r * 0.1, 'rgba(31,122,209,0.35)');
    const y0 = by - 6 - r * 2.6, tubeTop = y0 - r * 1.3, base = y0 - r * 0.5, h = (dV('water', T) / 0.3) * ((r * 0.8) / 10);
    c.fillStyle = 'rgba(31,122,209,0.6)'; c.fillRect(cx - 3, Math.max(tubeTop, base - h), 6, by - 6 - r * 1.8 - Math.max(tubeTop, base - h));
    c.strokeStyle = COLORS.ink; c.lineWidth = 1.2; c.strokeRect(cx - 4, tubeTop, 8, y0 - tubeTop + r * 0.3);
    c.strokeStyle = COLORS.red; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(cx - 24, base); c.lineTo(cx + 24, base); c.stroke(); c.setLineDash([]);
    c.fillStyle = COLORS.soft; c.font = `12px ${FONT}`; c.textAlign = 'left'; c.fillText('20℃ の水面', cx + 28, base + 4); c.fillText('ガラス管', cx + 12, tubeTop + 10);
  } else {
    // 輪（上）と玉（湯につけたあと）
    const ringY = H * 0.22, scaleUp = 400, R0 = r * 0.55, ballR = R0 * (1 + ((ballD(T) - 2.5) / 2.5) * scaleUp), ringR = R0 * (1 + ((RING - 2.5) / 2.5) * scaleUp);
    c.strokeStyle = '#8d6a2b'; c.lineWidth = 10; c.beginPath(); c.ellipse(cx, ringY, ringR + 5, (ringR + 5) * 0.3, 0, 0, 7); c.stroke();
    c.strokeStyle = '#8d6a2b'; c.lineWidth = 4; c.beginPath(); c.moveTo(cx + ringR + 10, ringY); c.lineTo(cx + ringR + 80, ringY - 20); c.stroke();
    const pass = ballD(T) < RING, ballY = pass ? ringY + ringR * 0.3 + ballR + 4 : ringY - ballR * 0.6;
    const g = c.createRadialGradient(cx - ballR * 0.3, ballY - ballR * 0.3, 2, cx, ballY, ballR); g.addColorStop(0, '#f6e7a8'); g.addColorStop(1, '#b8902b'); c.fillStyle = g; c.beginPath(); c.arc(cx, ballY, ballR, 0, 7); c.fill();
    c.strokeStyle = COLORS.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(cx, ballY - ballR); c.lineTo(cx, 6); c.stroke();
    c.fillStyle = pass ? COLORS.second : COLORS.red; c.font = `700 15px ${FONT}`; c.textAlign = 'left'; c.fillText(pass ? '輪を通りぬける' : '輪を通りぬけない', cx + ringR + 30, ringY + 30);
    c.fillStyle = COLORS.soft; c.font = `11px ${FONT}`; c.fillText('（大きさの変化を 400 倍にしてかいている）', W * 0.02, 16);
  }
  // 温度計
  const tx = W * 0.85, tt = H * 0.1, tb = H * 0.85, th = tt + (tb - tt) * (1 - state.T / 100);
  c.fillStyle = '#fff'; c.strokeStyle = COLORS.ink; c.lineWidth = 1.5; c.fillRect(tx - 6, tt, 12, tb - tt); c.strokeRect(tx - 6, tt, 12, tb - tt); c.fillStyle = COLORS.red; c.fillRect(tx - 3, th, 6, tb - th); c.beginPath(); c.arc(tx, tb + 8, 10, 0, 7); c.fill();
  c.fillStyle = COLORS.ink; c.font = `700 13px ${FONT}`; c.textAlign = 'left'; c.fillText(`${fmt(state.T, 0)}℃`, tx + 12, th);
}
const redraw = redrawer(draw);

function update() {
  const m = state.mat, T = state.T, d = dV(m, T);
  document.querySelectorAll('#matSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === m); b.disabled = lesson.lock && b.dataset.m !== m; });
  $('tR').value = T; $('tV').textContent = `${fmt(T, 0)}℃`;
  const key = Math.abs(T - 20) < 0.5 ? 'same' : T > 20 ? 'big' : 'small';
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = state.guess ? (state.guess === key ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === key ? 'ok' : 'ng') : ''}`;
  let txt;
  if (m === 'air') txt = `200 × (273 ＋ ${fmt(T, 0)}) ÷ 293 ≒ ${fmt(airV(T), 1)} mL（${d >= 0 ? '＋' : '−'}${fmt(Math.abs(d), 1)} mL）`;
  else if (m === 'water') txt = `約 ${fmt(waterV(T), 2)} mL（${d >= 0 ? '＋' : '−'}${fmt(Math.abs(d), 2)} mL、ガラス管の水面が ${fmt(Math.abs(d) / 0.3, 1)} cm ${d >= 0 ? '上がる' : '下がる'}）`;
  else txt = `玉の直径 ${fmt(ballD(T), 4)} cm（輪のあな ${RING} cm）、体積 ${d >= 0 ? '＋' : '−'}${fmt(Math.abs(d), 4)} cm³`;
  $('calc').innerHTML = `${m === 'metal' ? '金属の玉' : m === 'air' ? '空気' : '水'}（20℃ で ${m === 'metal' ? `${fmt(ballV(20), 2)} cm³` : '200 mL'}）：<b></b>`;
  hideable($('calc').querySelector('b'), txt, hidden()); $('calc').querySelector('b').style.fontSize = '1rem';
  hideable($('cmp'), `空気 ＋${fmt(dV('air', 60), 1)} mL ／ 水 ＋${fmt(dV('water', 60), 1)} mL（200 mL あたり）／ 金属 ＋${fmt((dV('metal', 60) / ballV(20)) * 200, 2)} mL（200 mL あたり）`, lesson.answer !== 'show');
  redraw();
}
document.querySelectorAll('#matSeg button').forEach((b) => b.addEventListener('click', () => { state.mat = b.dataset.m; state.guess = null; update(); }));
$('tR').addEventListener('input', (e) => { const t = Number(e.target.value); if (Math.sign(Math.round(t) - 20) !== Math.sign(Math.round(state.T) - 20)) state.guess = null; state.T = t; update(); });
document.querySelectorAll('#guess button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('thermal-expansion', (v, { entered }) => {
  if (entered) {
    if (['air', 'water', 'metal'].includes(v.mat)) state.mat = v.mat;
    if (num(v.temp) !== null) state.T = Math.max(0, Math.min(100, num(v.temp)));
    state.guess = null;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
