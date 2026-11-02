'use strict';

/*
 * 人の体のつくりとはたらき（小6 理科 人の体のつくりと働き）
 * 体の部分の位置は 0〜1 の比でおく。おしたときは近い部分（半径の中）を選ぶ。
 * 消化：食べてからの時間（めやす）口 0、胃 0.1〜3 時間、小腸 3〜8 時間、大腸 8〜24 時間。
 * 呼吸・じゅんかん：運動の強さ 0〜10 で、呼吸数 ＝ 16 ＋ 3.4 × 強さ（回/分）、心拍数 ＝ 70 ＋ 9 × 強さ（回/分）。
 *   吸う空気 酸素 21%・二酸化炭素 0.04%、はく息 酸素 約 17%・二酸化炭素 約 4%。
 */

const { hideable, COLORS, FONT, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const cv = $('scene');
const fit = () => { const c = cv.getContext('2d'), r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, r.width, r.height); return [c, r.width, r.height]; };
// [id, 名前, x, y, 半径, はたらき]
const ORG = [
  ['mouth', '口', 0.5, 0.115, 0.03, 'かんで細かくし、だ液ででんぷんを変化させる'],
  ['nose', '鼻', 0.5, 0.085, 0.025, '空気の入り口'],
  ['eso', '食道', 0.5, 0.2, 0.025, '食べ物を胃へ送る'],
  ['trachea', '気管', 0.47, 0.2, 0.02, '空気の通り道'],
  ['lungL', '肺', 0.39, 0.3, 0.07, '酸素を血液に取り入れ、二酸化炭素を出す'],
  ['lungR', '肺', 0.61, 0.3, 0.07, '酸素を血液に取り入れ、二酸化炭素を出す'],
  ['heart', '心臓', 0.53, 0.33, 0.04, '血液を全身に送り出すポンプ'],
  ['liver', 'かん臓', 0.42, 0.43, 0.06, '養分をたくわえる。体に害のある物を変える'],
  ['stomach', '胃', 0.58, 0.44, 0.05, '胃液で食べ物を消化する'],
  ['kidney', 'じん臓', 0.64, 0.5, 0.03, '血液から不要な物をこし取り、にょうをつくる'],
  ['small', '小腸', 0.5, 0.56, 0.06, '消化して、養分を血液に吸収する'],
  ['large', '大腸', 0.4, 0.58, 0.04, 'おもに水を吸収する'],
  ['anus', 'こう門', 0.5, 0.68, 0.02, '吸収されなかった物をふんとして出す'],
  ['body', '全身', 0.5, 0.85, 0.08, '体のすみずみで酸素と養分を使い、二酸化炭素と不要な物を受け取る'],
];
const org = (id) => ORG.find((o) => o[0] === id);
const PATH = { digest: ['mouth', 'eso', 'stomach', 'small', 'large', 'anus'], breath: ['nose', 'trachea', 'lungL'], blood: ['heart', 'lungL', 'heart', 'body', 'heart'] };
const state = { mode: 'digest', t: 0, ex: 0, play: false, names: true, quiz: [], phase: 0 };
const lesson = { answer: 'show', lock: false };
const quizDone = () => state.quiz.length >= PATH[state.mode].length;
const hidden = () => lesson.answer !== 'show' && !quizDone();
const breathRate = () => 16 + 3.4 * state.ex, heartRate = () => 70 + 9 * state.ex;

function digestPos(t) {
  const seg = [[0, 0.05, 'mouth', 'eso'], [0.05, 0.1, 'eso', 'stomach'], [0.1, 3, 'stomach', 'stomach'], [3, 8, 'small', 'small'], [8, 24, 'large', 'anus']];
  for (const [a, b, p, q] of seg) if (t <= b) { const k = (t - a) / (b - a), P = org(p), Q = org(q); return [P[2] + (Q[2] - P[2]) * k, P[3] + (Q[3] - P[3]) * k, p]; }
  return [org('anus')[2], org('anus')[3], 'anus'];
}
function body(c, W, H) {
  const X = (x) => x * W, Y = (y) => y * H;
  c.fillStyle = '#f6e3cf'; c.strokeStyle = '#c9a98a'; c.lineWidth = 2;
  c.beginPath(); c.ellipse(X(0.5), Y(0.09), W * 0.11, H * 0.075, 0, 0, 7); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(X(0.45), Y(0.16)); c.lineTo(X(0.3), Y(0.2)); c.lineTo(X(0.27), Y(0.72)); c.lineTo(X(0.73), Y(0.72)); c.lineTo(X(0.7), Y(0.2)); c.lineTo(X(0.55), Y(0.16)); c.closePath(); c.fill(); c.stroke();
  c.fillRect(X(0.3), Y(0.72), W * 0.15, H * 0.26); c.fillRect(X(0.55), Y(0.72), W * 0.15, H * 0.26);
}
function organ(c, W, H, o, alpha) {
  const [id, , x, y, r] = o, X = x * W, Y = y * H, R = r * Math.min(W, H) * 1.3;
  const col = { lungL: '#f2a5b0', lungR: '#f2a5b0', heart: '#d0402b', liver: '#8b3a2b', stomach: '#e8a07a', small: '#f0b98a', large: '#d99a6a', kidney: '#a0522d', eso: '#e8b49a', trachea: '#c9d6ea', mouth: '#d86a6a', nose: '#e8b49a', anus: '#c47a5a', body: 'rgba(0,0,0,0)' }[id];
  c.globalAlpha = alpha; c.fillStyle = col;
  if (id === 'eso' || id === 'trachea') { c.fillRect(X - 4, H * 0.15, 8, H * (id === 'eso' ? 0.26 : 0.1)); }
  else if (id === 'small') { c.strokeStyle = col; c.lineWidth = 6; c.beginPath(); for (let k = 0; k < 6; k++) { const yy = Y - R * 0.7 + k * R * 0.28; c.moveTo(X - R, yy); c.quadraticCurveTo(X, yy + (k % 2 ? 10 : -10), X + R, yy); } c.stroke(); }
  else if (id === 'large') { c.strokeStyle = col; c.lineWidth = 9; c.beginPath(); c.moveTo(W * 0.62, H * 0.64); c.lineTo(W * 0.64, H * 0.5); c.lineTo(W * 0.36, H * 0.5); c.lineTo(W * 0.36, H * 0.64); c.lineTo(W * 0.5, H * 0.66); c.stroke(); }
  else if (id !== 'body') { c.beginPath(); c.ellipse(X, Y, R, R * (id.startsWith('lung') ? 1.5 : 1), 0, 0, 7); c.fill(); }
  c.globalAlpha = 1;
}
function draw() {
  const [c, W, H] = fit(), m = state.mode, t = state.phase;
  c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, H);
  body(c, W, H);
  const focus = { digest: ['mouth', 'eso', 'stomach', 'small', 'large', 'anus', 'liver'], breath: ['nose', 'trachea', 'lungL', 'lungR', 'heart'], blood: ['heart', 'lungL', 'lungR', 'kidney', 'liver', 'small'] }[m];
  ORG.forEach((o) => organ(c, W, H, o, focus.includes(o[0]) ? 1 : 0.25));
  if (m === 'breath') { const s = 1 + 0.06 * Math.sin(t * Math.PI * 2 * breathRate() / 60); c.strokeStyle = 'rgba(31,122,209,0.5)'; c.lineWidth = 2; ['lungL', 'lungR'].forEach((id) => { const o = org(id); c.beginPath(); c.ellipse(o[2] * W, o[3] * H, o[4] * Math.min(W, H) * 1.3 * s, o[4] * Math.min(W, H) * 1.95 * s, 0, 0, 7); c.stroke(); }); }
  // 道すじ（答え）
  if (!hidden()) {
    if (m === 'digest') { const [x, y] = digestPos(state.t); c.fillStyle = '#7a4a1a'; c.beginPath(); c.arc(x * W, y * H, 7, 0, 7); c.fill(); }
    if (m === 'breath') { const ph = (t * breathRate() / 60) % 1, inhale = ph < 0.5, k = inhale ? ph * 2 : 2 - ph * 2, n = org('nose'), l = org('lungL'); c.fillStyle = inhale ? COLORS.main : COLORS.warm; for (let j = 0; j < 4; j++) { const kk = Math.max(0, Math.min(1, k - j * 0.08)); c.beginPath(); c.arc((n[2] + (0.47 - n[2]) * Math.min(1, kk * 2)) * W + (kk > 0.5 ? (l[2] - 0.47) * (kk - 0.5) * 2 * W : 0), (n[3] + (l[3] - n[3]) * kk) * H, 3.5, 0, 7); c.fill(); } }
    if (m === 'blood') {
      const loops = [[['heart', 'lungL', 'heart'], 0.15], [['heart', 'body', 'heart'], 0.6]];
      loops.forEach(([ids, off]) => { for (let j = 0; j < 10; j++) { const ph = (t * heartRate() / 60 * 0.25 + j / 10 + off) % 1, a = org(ids[0]), b = org(ids[1]), go = ph < 0.5, k = go ? ph * 2 : (ph - 0.5) * 2, P = go ? a : b, Q = go ? b : a, side = ids[1] === 'body' ? 1 : -1, x = (P[2] + (Q[2] - P[2]) * k) * W + side * (go ? 14 : -14) * Math.sin(Math.PI * k), y = (P[3] + (Q[3] - P[3]) * k) * H; const rich = ids[1] === 'lungL' ? !go : go; c.fillStyle = rich ? '#e0302a' : '#6b2a4a'; c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); } });
    }
  }
  if (state.names) { c.font = `700 12px ${FONT}`; c.textAlign = 'center'; ORG.forEach((o) => { if (!focus.includes(o[0]) && o[0] !== 'body') return; if (o[0] === 'lungR') return; c.fillStyle = COLORS.ink; c.fillText(o[1], o[2] * W + (o[0] === 'heart' ? 26 : o[0] === 'trachea' ? -22 : 0), o[3] * H + (o[0] === 'eso' ? 0 : o[4] * Math.min(W, H) * 1.3 + 14)); }); }
  // クイズでおした順
  state.quiz.forEach((id, i) => { const o = org(id), ok = PATH[m][i] === id || (id === 'lungR' && PATH[m][i] === 'lungL'); c.fillStyle = ok ? 'rgba(35,136,91,0.9)' : 'rgba(208,64,43,0.9)'; c.beginPath(); c.arc(o[2] * W + 16 + i * 4, o[3] * H - 16 - i * 3, 9, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = `700 11px ${FONT}`; c.fillText(String(i + 1), o[2] * W + 16 + i * 4, o[3] * H - 12 - i * 3); });
}
const redraw = redrawer(draw);

function update() {
  const m = state.mode;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === m); b.disabled = lesson.lock && b.dataset.m !== m; });
  $('tRow').hidden = m !== 'digest'; $('exRow').hidden = m === 'digest'; $('nameChk').checked = state.names;
  $('tR').value = state.t; $('tV').textContent = `${fmt(state.t, 1)} 時間`; $('exR').value = state.ex; $('exV').textContent = fmt(state.ex, 1);
  $('playBtn').textContent = state.play ? '⏸ 止める' : '▶ 動かす';
  let txt;
  if (m === 'digest') { const where = org(digestPos(state.t)[2]); txt = `食べ物は今「${where[1]}」：${where[5]}`; }
  else if (m === 'breath') txt = `呼吸数 約 ${fmt(breathRate(), 0)} 回/分。吸う空気：酸素 21%・二酸化炭素 0.04% → はく息：酸素 約 17%・二酸化炭素 約 4%`;
  else txt = `心拍数（脈はく）約 ${fmt(heartRate(), 0)} 回/分。肺を通った血液（赤）は酸素が多く、全身から心臓にもどる血液（こい色）は二酸化炭素が多い`;
  $('calc').innerHTML = '<b></b>'; hideable($('calc').querySelector('b'), txt, hidden()); $('calc').querySelector('b').style.fontSize = '0.95rem';
  const want = PATH[m], names = want.map((id) => org(id)[1]);
  $('quizLabel').textContent = `道すじクイズ：${m === 'digest' ? '食べ物' : m === 'breath' ? '吸った空気' : '心臓を出た血液'}が通る順に、体の部分をおそう（${want.length} つ）`;
  const got = state.quiz.map((id) => org(id)[1]);
  const right = state.quiz.filter((id, i) => want[i] === id || (id === 'lungR' && want[i] === 'lungL')).length;
  $('quiz').innerHTML = got.length ? `${got.join(' → ')}${quizDone() ? `<br>${right === want.length ? '<b style="color:#23885b">全部正解！</b>' : `正解は ${names.join(' → ')}`}` : ''}` : 'まだおしていません';
  redraw();
}
let last = performance.now();
function tick(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; state.phase += dt; if (state.play && state.mode === 'digest') { state.t = Math.min(24, state.t + dt * 1.5); if (state.t >= 24) state.play = false; update(); } else if (state.mode !== 'digest') redraw(); requestAnimationFrame(tick); }
requestAnimationFrame(tick);
cv.addEventListener('pointerdown', (e) => {
  if (quizDone()) return;
  const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  let best = null, bd = Infinity; ORG.forEach((o) => { const d = Math.hypot(x - o[2], (y - o[3]) * (r.height / r.width)); if (d < Math.max(0.05, o[4] * 1.3) && d < bd) { bd = d; best = o[0]; } });
  if (best) { state.quiz.push(best); update(); }
});
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.quiz = []; update(); }));
$('tR').addEventListener('input', (e) => { state.t = Number(e.target.value); update(); });
$('exR').addEventListener('input', (e) => { state.ex = Number(e.target.value); update(); });
$('playBtn').addEventListener('click', () => { state.play = !state.play; if (state.play && state.t >= 24) state.t = 0; update(); });
$('nameChk').addEventListener('change', (e) => { state.names = e.target.checked; update(); });
$('quizReset').addEventListener('click', () => { state.quiz = []; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('human-body-elem', (v, { entered }) => {
  if (entered) {
    if (PATH[v.mode]) state.mode = v.mode;
    if (num(v.time) !== null) state.t = Math.max(0, Math.min(24, num(v.time)));
    if (num(v.exercise) !== null) state.ex = Math.max(0, Math.min(10, num(v.exercise)));
    if (typeof v.names === 'boolean') state.names = v.names;
    state.quiz = []; state.play = false;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
