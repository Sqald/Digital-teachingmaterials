'use strict';

/*
 * 音のふるえ（小3 理科 光と音の性質）
 * たたく：ふるえの大きさ ＝ たたく強さ。時間とともに小さくなる（たいこ 1.2 秒、輪ゴム 0.8 秒、トライアングル 3 秒ほど）。
 *   「手でおさえる」とすぐ止まる。音の大きさのメーターはふるえの大きさに比例させた。
 * 糸電話：声のふるえが糸を伝わる。糸がたるんでいる、またはとちゅうをつまむと、その先へ伝わらない。
 */

const { hideable, COLORS, FONT, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const cv = $('scene');
const fit = () => { const c = cv.getContext('2d'), r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, r.width, r.height); return [c, r.width, r.height]; };
const INST = { drum: { name: 'たいこ', decay: 1.2, freq: 110 }, tri: { name: 'トライアングル', decay: 3, freq: 1400 }, band: { name: '輪ゴム', decay: 0.8, freq: 330 } };
const state = { mode: 'strike', inst: 'drum', s: 5, A: 0, taut: true, pinch: false, voice: 5, t: 0, pulse: -1, sound: false, guess: null };
const lesson = { answer: 'show', lock: false };
const hidden = () => lesson.answer !== 'show' && !state.guess;
const arrives = () => state.taut && !state.pinch && state.voice > 0;

// 音（WebAudio）
let ac = null, osc = null, gainNode = null;
function audio(level, freq) {
  if (!state.sound) { if (gainNode) gainNode.gain.value = 0; return; }
  try {
    if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); osc = ac.createOscillator(); gainNode = ac.createGain(); gainNode.gain.value = 0; osc.connect(gainNode); gainNode.connect(ac.destination); osc.start(); }
    osc.type = state.inst === 'tri' ? 'sine' : 'triangle'; osc.frequency.value = freq; gainNode.gain.setTargetAtTime(Math.min(0.3, level * 0.03), ac.currentTime, 0.02);
  } catch (e) { /* 音が出せないときは何もしない */ }
}

function drawStrike(c, W, H) {
  const A = state.A, w = Math.sin(state.t * 60) * A, cx = W * 0.42, cy = H * 0.55;
  if (state.inst === 'drum') {
    c.fillStyle = '#c47a3a'; c.fillRect(cx - W * 0.2, cy, W * 0.4, H * 0.3); c.strokeStyle = COLORS.ink; c.lineWidth = 2; c.strokeRect(cx - W * 0.2, cy, W * 0.4, H * 0.3);
    c.fillStyle = '#f6efe0'; c.beginPath(); c.moveTo(cx - W * 0.2, cy); c.quadraticCurveTo(cx, cy + w * 1.4, cx + W * 0.2, cy); c.lineTo(cx + W * 0.2, cy - 4); c.lineTo(cx - W * 0.2, cy - 4); c.fill(); c.stroke();
    // 上のビーズ（ふるえで飛びはねる）
    for (let k = -3; k <= 3; k++) { const h = A * 5 * Math.abs(Math.sin(state.t * 9 + k * 1.7)); c.fillStyle = ['#d0402b', '#1f7ad1', '#23885b'][(k + 3) % 3]; c.beginPath(); c.arc(cx + k * W * 0.045, cy - 8 - h, 5, 0, 7); c.fill(); }
  } else if (state.inst === 'tri') {
    const s = H * 0.42; c.save(); c.translate(cx + w * 0.3, cy - s * 0.4); c.strokeStyle = '#9aa5b1'; c.lineWidth = 6; c.beginPath(); c.moveTo(-s * 0.5, s * 0.75); c.lineTo(0, -s * 0.1); c.lineTo(s * 0.5, s * 0.75); c.lineTo(-s * 0.3, s * 0.75); c.stroke(); c.restore();
    c.strokeStyle = COLORS.soft; c.lineWidth = 1; c.beginPath(); c.moveTo(cx, cy - s * 0.5 - 30); c.lineTo(cx, cy - s * 0.5); c.stroke();
  } else {
    const y = cy - H * 0.1; c.fillStyle = '#e8dcc0'; c.fillRect(cx - W * 0.25, y - 30, W * 0.5, 60); c.strokeStyle = COLORS.ink; c.lineWidth = 1.5; c.strokeRect(cx - W * 0.25, y - 30, W * 0.5, 60);
    c.strokeStyle = '#d9a35b'; c.lineWidth = 3; c.beginPath(); c.moveTo(cx - W * 0.23, y); c.quadraticCurveTo(cx, y + w * 2.2, cx + W * 0.23, y); c.stroke();
    c.globalAlpha = 0.25; c.beginPath(); c.moveTo(cx - W * 0.23, y); c.quadraticCurveTo(cx, y - w * 2.2, cx + W * 0.23, y); c.stroke(); c.globalAlpha = 1;
  }
  // 音の波（まわりに広がる）と大きさのメーター
  if (A > 0.05) { c.strokeStyle = `rgba(31,122,209,${Math.min(0.6, A / 12)})`; c.lineWidth = 2; for (let k = 0; k < 4; k++) { const r = ((state.t * 120 + k * 40) % 160) + 20; c.beginPath(); c.arc(cx, cy - H * 0.05, r, -0.6, 0.6); c.stroke(); c.beginPath(); c.arc(cx, cy - H * 0.05, r, Math.PI - 0.6, Math.PI + 0.6); c.stroke(); } }
  if (!hidden()) {
    const mx = W * 0.86, mh = H * 0.7, top = H * 0.12; c.fillStyle = '#eef1f4'; c.fillRect(mx - 14, top, 28, mh); c.fillStyle = COLORS.warm; c.fillRect(mx - 14, top + mh * (1 - A / 10), 28, (mh * A) / 10); c.strokeStyle = COLORS.ink; c.lineWidth = 1; c.strokeRect(mx - 14, top, 28, mh);
    c.fillStyle = COLORS.soft; c.font = `12px ${FONT}`; c.textAlign = 'center'; c.fillText('音の大きさ', mx, top + mh + 16);
  }
}

function drawPhone(c, W, H) {
  const y = H * 0.45, x0 = W * 0.14, x1 = W * 0.86, sag = state.taut ? 0 : H * 0.25, px = W * 0.5;
  const sy = (x) => y + sag * Math.sin((Math.PI * (x - x0)) / (x1 - x0));
  // 人と紙コップ
  [[x0, 1], [x1, -1]].forEach(([x, d]) => { c.fillStyle = '#f2d39b'; c.beginPath(); c.arc(x - d * 50, y - 10, 24, 0, 7); c.fill(); c.fillStyle = '#e8f1fb'; c.strokeStyle = COLORS.ink; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - d * 22, y - 18); c.lineTo(x, y - 8); c.lineTo(x, y + 8); c.lineTo(x - d * 22, y + 18); c.closePath(); c.fill(); c.stroke(); });
  c.fillStyle = COLORS.soft; c.font = `12px ${FONT}`; c.textAlign = 'center'; c.fillText('話す人', x0 - 50, y + 34); c.fillText('聞く人', x1 + 50, y + 34);
  // 糸と伝わるふるえ
  const end = state.pinch ? px : arrives() ? x1 : state.taut ? x1 : x0 + 30;
  const front = state.pulse < 0 ? -1 : x0 + state.pulse * (x1 - x0);
  c.strokeStyle = '#7a5a2b'; c.lineWidth = 2; c.beginPath();
  for (let x = x0; x <= x1; x += 3) { let yy = sy(x); if (state.taut && front > 0 && x < Math.min(front, end) && x > front - 120) yy += Math.sin((x - front) / 6) * state.voice * 0.6; if (x === x0) c.moveTo(x, yy); else c.lineTo(x, yy); }
  c.stroke();
  if (state.pinch) { c.fillStyle = '#f2d39b'; c.beginPath(); c.ellipse(px, sy(px) - 10, 9, 14, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(px, sy(px) + 10, 9, 14, 0, 0, 7); c.fill(); c.fillStyle = COLORS.soft; c.fillText('つまむ', px, sy(px) + 40); }
  if (!hidden() && state.pulse >= 1) { c.fillStyle = arrives() ? COLORS.second : COLORS.red; c.font = `700 16px ${FONT}`; c.fillText(arrives() ? '聞こえた！' : '聞こえない…', x1 + 50, y - 50); }
}

function draw() { const [c, W, H] = fit(); c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, H); if (state.mode === 'strike') drawStrike(c, W, H); else drawPhone(c, W, H); }
const redraw = redrawer(draw);

function update() {
  const m = state.mode;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === m); b.disabled = lesson.lock && b.dataset.m !== m; });
  document.querySelectorAll('#instSeg button').forEach((b) => b.classList.toggle('active', b.dataset.i === state.inst));
  document.querySelectorAll('#tautSeg button').forEach((b) => b.classList.toggle('active', (b.dataset.t === '1') === state.taut));
  $('strikeCtl').hidden = m !== 'strike'; $('phoneCtl').hidden = m !== 'phone'; $('stopBtn').hidden = m !== 'strike';
  $('hitBtn').textContent = m === 'strike' ? 'たたく' : '声を出す';
  $('sR').value = state.s; $('sV').textContent = fmt(state.s, 1); $('vR').value = state.voice; $('vV').textContent = fmt(state.voice, 1); $('pinchChk').checked = state.pinch; $('soundChk').checked = state.sound;
  if ($('guess').dataset.m !== m) {
    const opts = m === 'strike' ? [['big', '大きくなる'], ['same', '変わらない'], ['small', '小さくなる']] : [['yes', '聞こえる'], ['no', '聞こえない']];
    $('guess').innerHTML = opts.map(([k, n]) => `<button class="btn" type="button" data-g="${k}">${n}</button>`).join('') + '<span class="result" id="guessRes"></span>';
    $('guess').dataset.m = m; $('guess').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
  }
  $('guessLabel').textContent = m === 'strike' ? '予想：強くたたくと、ふるえと音の大きさは？' : '予想：このつなぎ方で声は聞こえる？';
  const key = m === 'strike' ? 'big' : arrives() ? 'yes' : 'no';
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = state.guess ? (state.guess === key ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === key ? 'ok' : 'ng') : ''}`;
  let txt;
  if (m === 'strike') txt = `${INST[state.inst].name}を強さ ${fmt(state.s, 1)} でたたく → ふるえの大きさ ${fmt(state.s, 1)}。強くたたくほどふるえが大きく、音も大きい。おさえてふるえを止めると音も止まる`;
  else txt = !state.taut ? '糸がたるんでいるので、ふるえが伝わらない → 聞こえない' : state.pinch ? 'つまんだ所でふるえが止まる → 聞こえない' : state.voice <= 0 ? '声を出していない' : `声のふるえ（大きさ ${fmt(state.voice, 1)}）が、ぴんとはった糸を伝わる → 聞こえる`;
  $('calc').innerHTML = '<b></b>'; hideable($('calc').querySelector('b'), txt, hidden()); $('calc').querySelector('b').style.fontSize = '0.95rem';
  redraw();
}
let last = performance.now();
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; state.t += dt;
  if (state.A > 0) { state.A *= Math.exp(-dt / INST[state.inst].decay); if (state.A < 0.05) state.A = 0; }
  if (state.pulse >= 0 && state.pulse < 1) { state.pulse = Math.min(1, state.pulse + dt * 0.8); if (state.pulse >= 1) update(); }
  audio(state.mode === 'strike' ? state.A : state.pulse >= 0 && state.pulse < 1 && arrives() ? state.voice * 0.5 : 0, state.mode === 'strike' ? INST[state.inst].freq : 440);
  redraw(); requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.A = 0; state.pulse = -1; state.guess = null; update(); }));
document.querySelectorAll('#instSeg button').forEach((b) => b.addEventListener('click', () => { state.inst = b.dataset.i; state.A = 0; update(); }));
document.querySelectorAll('#tautSeg button').forEach((b) => b.addEventListener('click', () => { state.taut = b.dataset.t === '1'; state.pulse = -1; state.guess = null; update(); }));
$('pinchChk').addEventListener('change', (e) => { state.pinch = e.target.checked; state.pulse = -1; state.guess = null; update(); });
$('soundChk').addEventListener('change', (e) => { state.sound = e.target.checked; update(); });
$('sR').addEventListener('input', (e) => { state.s = Number(e.target.value); update(); });
$('vR').addEventListener('input', (e) => { state.voice = Number(e.target.value); update(); });
$('hitBtn').addEventListener('click', () => { if (state.mode === 'strike') state.A = state.s; else state.pulse = 0; update(); });
$('stopBtn').addEventListener('click', () => { state.A = 0; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('sound-vibration', (v, { entered }) => {
  if (entered) {
    if (['strike', 'phone'].includes(v.mode)) state.mode = v.mode;
    if (INST[v.inst]) state.inst = v.inst;
    if (num(v.strength) !== null) state.s = Math.max(0, Math.min(10, num(v.strength)));
    if (v.string === 'taut') state.taut = true; else if (v.string === 'slack') state.taut = false;
    if (typeof v.pinch === 'boolean') state.pinch = v.pinch;
    state.A = 0; state.pulse = -1; state.guess = null;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
