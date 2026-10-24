'use strict';

/*
 * 血液の循環と心臓（中2 理2-(3) 動物の体のつくりとはたらき）
 * 心臓（右心房・右心室・左心房・左心室）から出た血液は、肺循環（右心室 → 肺動脈 → 肺 → 肺静脈 → 左心房）と、
 * 体循環（左心室 → 大動脈 → 全身 → 大静脈 → 右心房）をめぐる。酸素を多くふくむ血液が動脈血、少ないのが静脈血。
 * 肺動脈には静脈血、肺静脈には動脈血が流れることに注意。心拍数と1回の量から、1分間に送り出す血液の量を計算する。
 */

const { hideable, fmt, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { hr: 70, sv: 70, lab: true, col: true, hi: 'all', quiz: {}, t: 0 };
const lesson = { answer: 'show', lock: false };
// 血管：[名前, 点の列（0〜1 の座標）, 動脈血か, 循環]
const VESSELS = [
  ['肺動脈', [[0.45, 0.6], [0.47, 0.38], [0.3, 0.26]], false, 'lung'],
  ['肺静脈', [[0.28, 0.2], [0.5, 0.26], [0.58, 0.44]], true, 'lung'],
  ['大動脈', [[0.6, 0.64], [0.72, 0.5], [0.72, 0.78], [0.62, 0.88]], true, 'body'],
  ['大静脈', [[0.38, 0.88], [0.28, 0.78], [0.3, 0.58], [0.4, 0.5]], false, 'body'],
];
const vColor = (art) => (state.col ? (art ? '#d0302b' : '#6a3ab0') : '#c05050');

const cv = $('scene'), ctx = cv.getContext('2d');
function along(pts, u) {
  const segs = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  let d = u * segs.reduce((a, b) => a + b, 0);
  for (let i = 0; i < segs.length; i++) { if (d <= segs[i]) { const k = d / segs[i]; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; } d -= segs[i]; }
  return pts[pts.length - 1];
}
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  const c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, S = Math.min(W, H), ox = (W - S) / 2, oy = (H - S) / 2;
  const P = ([x, y]) => [ox + x * S, oy + y * S];
  c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, H);
  c.font = `700 ${Math.max(11, S / 45)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  // 肺・全身
  c.fillStyle = 'rgba(240,160,170,0.35)'; c.beginPath(); c.ellipse(...P([0.24, 0.2]), S * 0.14, S * 0.08, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#1f2933'; c.fillText(state.lab ? '肺（酸素をとり入れ、二酸化炭素を出す）' : '？', ...P([0.3, 0.08]));
  c.fillStyle = 'rgba(240,200,150,0.35)'; c.beginPath(); c.ellipse(...P([0.5, 0.9]), S * 0.24, S * 0.07, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#1f2933'; c.fillText(state.lab ? '全身の細胞（酸素をわたし、二酸化炭素を受けとる）' : '？', ...P([0.5, 0.97]));
  // 心臓（正面から見た図：向かって左が右心房・右心室）
  const room = [['右心房', 0.42, 0.5, false], ['左心房', 0.58, 0.5, true], ['右心室', 0.42, 0.62, false], ['左心室', 0.58, 0.62, true]];
  for (const [n, x, y, art] of room) {
    c.fillStyle = state.col ? (art ? 'rgba(208,48,43,0.35)' : 'rgba(106,58,176,0.3)') : 'rgba(192,80,80,0.3)';
    const beat = 1 + 0.06 * Math.max(0, Math.sin(state.t * Math.PI * 2 * state.hr / 60));
    c.beginPath(); c.ellipse(...P([x, y]), S * 0.075 * beat, S * 0.055 * beat, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#8a2a2a'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#1f2933'; c.fillText(state.lab ? n : '？', ...P([x, y]));
  }
  c.fillStyle = '#5b6672'; c.font = `${Math.max(10, S / 55)}px ${FONT}`; c.fillText('（体の正面から見た図）', ...P([0.5, 0.71]));
  // 血管と流れ
  for (const [n, pts, art, kind] of VESSELS) {
    const dim = state.hi !== 'all' && state.hi !== kind;
    c.globalAlpha = dim ? 0.2 : 1;
    c.strokeStyle = vColor(art); c.lineWidth = S / 45; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...P(p)) : c.moveTo(...P(p)))); c.stroke();
    c.fillStyle = '#fff';
    for (let k = 0; k < 5; k++) { const u = ((state.t * state.hr / 60) * 0.25 + k / 5) % 1; const q = P(along(pts, u)); c.beginPath(); c.arc(q[0], q[1], S / 140, 0, Math.PI * 2); c.fill(); }
    const m = P(along(pts, 0.5));
    c.fillStyle = '#1f2933'; c.font = `700 ${Math.max(11, S / 48)}px ${FONT}`; c.fillText(state.lab ? n : '？', m[0] + (m[0] > ox + S / 2 ? S * 0.07 : -S * 0.07), m[1]);
    c.globalAlpha = 1;
  }
}
function update() {
  const hidden = lesson.answer !== 'show';
  $('hrR').value = state.hr; $('hrV').textContent = `${state.hr} 回`; $('svR').value = state.sv; $('svV').textContent = `${state.sv} mL`;
  $('labChk').checked = state.lab; $('colChk').checked = state.col;
  document.querySelectorAll('#hiSeg button').forEach((b) => b.classList.toggle('active', b.dataset.h === state.hi));
  const perMin = state.hr * state.sv / 1000;
  $('calc').innerHTML = `1分間に送り出す血液 ＝ ${state.hr} × ${state.sv} mL ＝ <b></b><br>血液全体（約 5 L）が1周する時間：<b></b>`;
  const bs = $('calc').querySelectorAll('b');
  hideable(bs[0], `${fmt(perMin, 2)} L`, hidden); hideable(bs[1], `約 ${fmt(5 / perMin * 60, 0)} 秒`, hidden);
  $('quiz').innerHTML = VESSELS.map(([n]) => `<div><span>${state.lab ? n : n}</span><button class="btn" type="button" data-v="${n}" data-a="1" aria-pressed="${state.quiz[n] === true}">動脈血</button><button class="btn" type="button" data-v="${n}" data-a="0" aria-pressed="${state.quiz[n] === false}">静脈血</button></div>`).join('');
  $('quiz').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { state.quiz[b.dataset.v] = b.dataset.a === '1'; update(); }));
  const done = VESSELS.every(([n]) => state.quiz[n] !== undefined);
  const right = VESSELS.filter(([n, , art]) => state.quiz[n] === art).length;
  $('qres').innerHTML = done ? `<b style="color:${right === 4 ? '#23885b' : '#b4471a'}">4 つ中 ${right} つ正解${right === 4 ? '！' : ''}</b><br><small>肺動脈には静脈血、肺静脈には動脈血が流れる（肺で酸素をとり入れるから）</small>` : '<span class="note">すべて選ぶと答え合わせ</span>';
}
let last = performance.now();
function tick(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; state.t += dt; draw(); requestAnimationFrame(tick); }
$('hrR').addEventListener('input', (e) => { state.hr = Number(e.target.value); update(); });
$('svR').addEventListener('input', (e) => { state.sv = Number(e.target.value); update(); });
$('labChk').addEventListener('change', (e) => { state.lab = e.target.checked; update(); });
$('colChk').addEventListener('change', (e) => { state.col = e.target.checked; update(); });
document.querySelectorAll('#hiSeg button').forEach((b) => b.addEventListener('click', () => { state.hi = b.dataset.h; update(); }));
update();
requestAnimationFrame(tick);

window.Steps.init('blood-circulation', (v, { entered }) => {
  if (entered) {
    if (v.labels === 'on') state.lab = true; else if (v.labels === 'off') state.lab = false;
    if (v.colors === 'on') state.col = true; else if (v.colors === 'off') state.col = false;
    if (v.hi) state.hi = v.hi;
    if (v.clear) state.quiz = {};
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
