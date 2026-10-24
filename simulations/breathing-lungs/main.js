'use strict';

/*
 * 肺のしくみ（中2 理2-(3) 動物の体のつくりとはたらき）
 * 肺には筋肉がなく、ろっ骨と横隔膜の動きで胸の空間（胸こう）が広がると、肺がふくらんで空気が入る（吸う）。
 * 横隔膜が上がり、ろっ骨が下がると胸こうがせまくなり、空気が出ていく（はく）。
 * ペットボトルの模型では、ゴム膜が横隔膜、ゴム風船が肺。肺の中の肺胞で酸素と二酸化炭素を交換する。値はめやす。
 */

const { Plane, hideable, COLORS, fmt, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { mode: 'model', d: 0.3, rib: 0.3, bpm: 16, auto: false, t: 0, hist: [], guess: null };
const lesson = { answer: 'show', graph: 'show', lock: false };
// 肺の体積（L）：ふつうの呼吸で 0.5 L ほど変わる
const vol = () => 2.4 + 1.2 * state.d + (state.mode === 'body' ? 0.8 * state.rib : 0);
let prevV = vol(), flow = 0;

const cv = $('scene'), ctx = cv.getContext('2d');
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  const c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, cx = W / 2;
  c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, H);
  c.font = `700 13px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  const lungR = 30 + 40 * ((vol() - 2.4) / 2);
  if (state.mode === 'model') {
    const top = H * 0.12, bot = H * 0.72, bw = W * 0.34, dy = state.d * H * 0.18;
    c.strokeStyle = '#1f2933'; c.lineWidth = 2.5; c.fillStyle = 'rgba(200,230,255,0.25)';
    c.beginPath(); c.moveTo(cx - 14, top); c.lineTo(cx - 14, top + 30); c.quadraticCurveTo(cx - bw / 2, top + 40, cx - bw / 2, top + 90); c.lineTo(cx - bw / 2, bot); c.lineTo(cx + bw / 2, bot); c.lineTo(cx + bw / 2, top + 90); c.quadraticCurveTo(cx + bw / 2, top + 40, cx + 14, top + 30); c.lineTo(cx + 14, top); c.fill(); c.stroke();
    // ゴム膜
    c.strokeStyle = '#e2703a'; c.lineWidth = 4; c.beginPath(); c.moveTo(cx - bw / 2, bot); c.quadraticCurveTo(cx, bot + dy * 2, cx + bw / 2, bot); c.stroke();
    c.fillStyle = '#e2703a'; c.beginPath(); c.arc(cx, bot + dy, 6, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#5b6672'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx, bot + dy); c.lineTo(cx, bot + dy + 30); c.stroke();
    // 管と風船
    c.strokeStyle = '#5b6672'; c.lineWidth = 6; c.beginPath(); c.moveTo(cx, top - 20); c.lineTo(cx, top + 70); c.moveTo(cx, top + 70); c.lineTo(cx - 30, top + 100); c.moveTo(cx, top + 70); c.lineTo(cx + 30, top + 100); c.stroke();
    c.fillStyle = 'rgba(240,140,160,0.7)'; c.strokeStyle = '#a04060'; c.lineWidth = 1.5;
    for (const s of [-1, 1]) { c.beginPath(); c.ellipse(cx + s * (30 + lungR * 0.3), top + 100 + lungR * 0.8, lungR * 0.7, lungR, 0, 0, Math.PI * 2); c.fill(); c.stroke(); }
    c.fillStyle = '#1f2933';
    c.fillText('ゴム風船 ＝ 肺', cx + bw / 2 + 70, top + 120); c.fillText('ゴム膜 ＝ 横隔膜', cx + bw / 2 + 70, bot + 10); c.fillText('ペットボトル ＝ 胸こう', cx - bw / 2 - 80, top + 80);
  } else {
    const top = H * 0.1, bot = H * 0.75, up = state.rib * 16, dy = state.d * H * 0.12;
    // ろっ骨
    c.strokeStyle = '#c8b890'; c.lineWidth = 6;
    for (let k = 0; k < 6; k++) { const y = top + 40 + k * (bot - top - 60) / 6; c.beginPath(); c.moveTo(cx, y - 6); c.quadraticCurveTo(cx - W * 0.22 - up, y + 14 - up, cx - W * 0.18, y + 40 - up * 1.4); c.moveTo(cx, y - 6); c.quadraticCurveTo(cx + W * 0.22 + up, y + 14 - up, cx + W * 0.18, y + 40 - up * 1.4); c.stroke(); }
    // 肺
    c.fillStyle = 'rgba(240,140,160,0.75)'; c.strokeStyle = '#a04060'; c.lineWidth = 1.5;
    for (const s of [-1, 1]) { c.beginPath(); c.ellipse(cx + s * (W * 0.09 + lungR * 0.15), (top + bot) / 2 + 10, W * 0.05 + lungR * 0.22, (bot - top) * 0.26 + lungR * 0.12, 0, 0, Math.PI * 2); c.fill(); c.stroke(); }
    c.strokeStyle = '#5b6672'; c.lineWidth = 6; c.beginPath(); c.moveTo(cx, top - 10); c.lineTo(cx, top + 60); c.stroke();
    // 横隔膜
    c.strokeStyle = '#e2703a'; c.lineWidth = 6; c.beginPath(); c.moveTo(cx - W * 0.26, bot + 10); c.quadraticCurveTo(cx, bot - 70 + dy * 2, cx + W * 0.26, bot + 10); c.stroke();
    c.fillStyle = '#1f2933'; c.fillText('横隔膜', cx + W * 0.3, bot); c.fillText('ろっ骨と筋肉', cx + W * 0.32, top + 60); c.fillText('肺', cx - W * 0.2, (top + bot) / 2);
  }
  // 空気の出入り
  if (Math.abs(flow) > 0.02) {
    c.strokeStyle = flow > 0 ? '#1f7ad1' : '#8a4fd1'; c.fillStyle = c.strokeStyle; c.lineWidth = 4;
    const y1 = 12, y2 = 40, x = cx + 30;
    const [a, b] = flow > 0 ? [y1, y2] : [y2, y1];
    c.beginPath(); c.moveTo(x, a); c.lineTo(x, b); c.stroke(); c.beginPath(); c.moveTo(x, b + (flow > 0 ? 6 : -6)); c.lineTo(x - 7, b - (flow > 0 ? 4 : -4)); c.lineTo(x + 7, b - (flow > 0 ? 4 : -4)); c.fill();
    c.font = `700 13px ${FONT}`; c.textAlign = 'left'; c.fillText(flow > 0 ? '空気が入る（吸う）' : '空気が出る（はく）', x + 12, 26);
  }
}
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 20, ymin: 2, ymax: 5, pad: { l: 40, r: 12, t: 10, b: 24 }, xLabel: '時間（秒）', yLabel: '肺の体積（L）' });
function drawGraph() {
  const t1 = Math.max(20, state.t);
  plane.setView({ xmin: t1 - 20, xmax: t1, ymin: 2, ymax: 4.6, yStep: 0.5 });
  plane.begin(); plane.grid(); plane.axes({ ox: t1 - 20 });
  if (lesson.graph === 'show') plane.poly(state.hist, { color: COLORS.main, width: 2.5, clip: true });
}
function update() {
  const hidden = lesson.answer !== 'show' && !state.guess;
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.m === state.mode));
  $('dR').value = state.d; $('dV').textContent = `${fmt(state.d * 100, 0)}%`; $('rR').value = state.rib; $('rV').textContent = `${fmt(state.rib * 100, 0)}%`;
  $('bR').value = state.bpm; $('bV').textContent = `${state.bpm} 回`;
  $('ribRow').hidden = state.mode !== 'body'; $('autoChk').checked = state.auto;
  $('dR').disabled = $('rR').disabled = state.auto;
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = state.guess ? (state.guess === 'in' ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === 'in' ? 'ok' : 'ng') : ''}`;
  $('info').innerHTML = `肺の体積：<b></b><br>1分間に出入りする空気：<b></b><br><span id="exp"></span>`;
  const bs = $('info').querySelectorAll('b');
  hideable(bs[0], `約 ${fmt(vol(), 2)} L`, hidden); hideable(bs[1], `約 ${fmt(0.5 * state.bpm, 1)} L（1回 約 0.5 L）`, hidden);
  hideable($('exp'), '横隔膜が下がり、ろっ骨が上がると胸こうが広がって肺に空気が入る。肺そのものには筋肉がない。肺胞で酸素が血液にとり入れられ、二酸化炭素が出される', hidden);
  $('graphStage').classList.toggle('covered', lesson.graph !== 'show');
  draw(); drawGraph();
}
let last = performance.now();
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; state.t += dt;
  if (state.auto) { const ph = (state.t * state.bpm / 60) * Math.PI * 2; state.d = 0.35 + 0.3 * Math.sin(ph); state.rib = 0.35 + 0.3 * Math.sin(ph); $('dR').value = state.d; $('rR').value = state.rib; $('dV').textContent = `${fmt(state.d * 100, 0)}%`; $('rV').textContent = `${fmt(state.rib * 100, 0)}%`; }
  const v = vol(); flow = (v - prevV) / dt * 0.3; prevV = v;
  state.hist.push([state.t, v]); if (state.hist.length > 1500) state.hist.shift();
  draw(); drawGraph();
  requestAnimationFrame(tick);
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
$('dR').addEventListener('input', (e) => { state.d = Number(e.target.value); update(); });
$('rR').addEventListener('input', (e) => { state.rib = Number(e.target.value); update(); });
$('bR').addEventListener('input', (e) => { state.bpm = Number(e.target.value); update(); });
$('autoChk').addEventListener('change', (e) => { state.auto = e.target.checked; update(); });
document.querySelectorAll('#guess button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
update();
requestAnimationFrame(tick);

window.Steps.init('breathing-lungs', (v, { entered }) => {
  if (entered) { if (v.mode) state.mode = v.mode; if (v.auto === 'on') state.auto = true; else if (v.auto === 'off') state.auto = false; state.guess = null; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  update();
});
