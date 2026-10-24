'use strict';

/*
 * プレートの動きと地震・火山（中1 理2-(2) 火山と地震）
 * 日本付近では、海洋プレート（太平洋プレートなど）が大陸プレートの下にしずみこんでいる。
 * プレートの境目にひずみがたまり、限界になると大陸プレートの先端がはね上がって海溝型の大地震（津波）が起こる。
 * 震源は、しずみこむプレートにそって分布し、海溝から陸側へ行くほど深くなる。内陸の浅い地震や、海溝と平行に並ぶ火山もある。
 */

const { hideable, fmt, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { v: 8, ang: 30, t: 0, play: false, quakes: [], strain: 0, rebound: 0, lab: true, guess: null, shift: 0 };
const lesson = { answer: 'show', lock: false };
// 断面：x は海溝からの距離（km、正が陸側）、z は深さ（km）
const X0 = -200, X1 = 600, Z1 = 350;

const cv = $('scene'), ctx = cv.getContext('2d');
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  const c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, top = H * 0.16;
  const px = (x) => ((x - X0) / (X1 - X0)) * W, pz = (z) => top + (z / Z1) * (H - top - 6);
  c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, H);
  // 海と陸
  c.fillStyle = '#cfe6ff'; c.fillRect(0, top - 20, px(30), 20);
  c.fillStyle = '#e8dcc0'; c.beginPath(); c.moveTo(px(30), top); c.lineTo(px(120), top - 26 - state.rebound * 6); c.lineTo(W, top - 30); c.lineTo(W, top); c.closePath(); c.fill();
  // 大陸プレート
  c.fillStyle = 'rgba(200,170,120,0.55)'; c.beginPath(); c.moveTo(px(0), pz(0)); c.lineTo(W, pz(0)); c.lineTo(W, pz(35)); c.lineTo(px(35 / Math.tan(state.ang * Math.PI / 180)), pz(35)); c.closePath(); c.fill();
  // 海洋プレート（しずみこむ）
  const tan = Math.tan((state.ang * Math.PI) / 180), th = 70;
  c.fillStyle = 'rgba(120,150,190,0.6)'; c.beginPath(); c.moveTo(0, pz(0)); c.lineTo(px(0), pz(0)); c.lineTo(px(X1), pz(X1 * tan)); c.lineTo(px(X1), pz(X1 * tan + th / Math.cos(state.ang * Math.PI / 180))); c.lineTo(px(0), pz(th)); c.lineTo(0, pz(th)); c.closePath(); c.fill();
  // 動く向きの矢印
  c.strokeStyle = '#1f7ad1'; c.fillStyle = '#1f7ad1'; c.lineWidth = 3;
  const ax = ((state.shift * 20) % 80);
  for (const x0 of [-180, -100]) { const x = x0 + ax; c.beginPath(); c.moveTo(px(x), pz(30)); c.lineTo(px(x + 40), pz(30)); c.stroke(); c.beginPath(); c.moveTo(px(x + 40) + 6, pz(30)); c.lineTo(px(x + 40) - 4, pz(30) - 6); c.lineTo(px(x + 40) - 4, pz(30) + 6); c.fill(); }
  // 火山（しずみこんだプレートが約 100〜150 km の深さになる所の上）
  const vx = 120 / tan;
  if (vx < X1) { c.fillStyle = '#8a6a5a'; c.beginPath(); c.moveTo(px(vx) - 18, top - 28); c.lineTo(px(vx), top - 50); c.lineTo(px(vx) + 18, top - 28); c.fill(); c.fillStyle = 'rgba(230,90,40,0.7)'; c.beginPath(); c.ellipse(px(vx), pz(60), 10, 30, 0, 0, Math.PI * 2); c.fill(); }
  // 震源
  for (const q of state.quakes) { const age = state.t - q.t; c.fillStyle = q.z < 30 ? '#d0402b' : q.z < 100 ? '#e2703a' : q.z < 200 ? '#23885b' : '#1f7ad1'; c.globalAlpha = age < 0.4 ? 1 : 0.75; c.beginPath(); c.arc(px(q.x), pz(q.z), q.big ? 8 : 3, 0, Math.PI * 2); c.fill(); }
  c.globalAlpha = 1;
  if (state.rebound > 0.05) { c.fillStyle = '#1f7ad1'; c.font = `700 16px ${FONT}`; c.textAlign = 'center'; c.fillText('🌊 海溝型の大地震・津波', px(-60), top - 40); }
  c.fillStyle = '#1f2933'; c.font = `700 12px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'middle';
  if (state.lab) {
    c.fillText('海溝', px(0) - 14, top - 32);
    c.fillText('海洋プレート', px(-180), pz(50));
    c.fillText('大陸プレート', px(380), pz(18));
    if (vx < X1) c.fillText('火山', px(vx) + 22, top - 40);
  }
  c.fillStyle = '#5b6672'; c.font = `11px ${FONT}`;
  for (const z of [0, 100, 200, 300]) c.fillText(`${z} km`, 4, pz(z) + 8);
  c.textAlign = 'right'; c.fillText('震源の深さ：赤 30 km より浅い・オレンジ 〜100・緑 〜200・青 それより深い', W - 4, H - 8);
}
function step(dt) {
  state.t += dt; state.shift += dt * state.v * 0.1;
  state.strain += dt * state.v * 0.02;
  state.rebound = Math.max(0, state.rebound - dt);
  const tan = Math.tan((state.ang * Math.PI) / 180);
  if (Math.random() < dt * state.v * 0.5) { const x = Math.random() * 520; state.quakes.push({ x: x + (Math.random() - 0.5) * 20, z: Math.max(5, x * tan + Math.random() * 25), t: state.t }); }
  if (Math.random() < dt * state.v * 0.12) state.quakes.push({ x: 80 + Math.random() * 450, z: 3 + Math.random() * 20, t: state.t });
  if (state.strain >= 1) { state.strain = 0; state.rebound = 1.5; state.quakes.push({ x: 40 + Math.random() * 60, z: 15 + Math.random() * 20, t: state.t, big: true }); }
  if (state.quakes.length > 1200) state.quakes.splice(0, state.quakes.length - 1200);
}
function update() {
  const hidden = lesson.answer !== 'show' && !state.guess;
  $('vR').value = state.v; $('vV').textContent = `${fmt(state.v, 1)} cm/年`; $('aR').value = state.ang; $('aV').textContent = `${state.ang}°`;
  $('vR').disabled = $('aR').disabled = lesson.lock; $('labChk').checked = state.lab;
  $('playBtn').textContent = state.play ? '❚❚ 止める' : '▶ 時間を進める';
  $('strain').innerHTML = `たまったひずみ：<b>${fmt(state.strain * 100, 0)}%</b><br><small>1 年に ${fmt(state.v, 1)} cm でも、100 年で ${fmt(state.v, 1)} m ずれる</small>`;
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = state.guess ? (state.guess === 'deep' ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === 'deep' ? 'ok' : 'ng') : ''}`;
  $('info').innerHTML = '<b></b>';
  hideable($('info').querySelector('b'), '海洋プレートが大陸プレートの下にななめにしずみこむので、プレートの境目にそった震源は、海溝から陸側へ行くほど深くなる。火山は、しずみこんだプレートが約 100〜150 km の深さになる所の上に、海溝と平行に並ぶ', hidden);
  $('info').querySelector('b').style.fontSize = '0.92rem';
  draw();
}
let last = 0;
function tick(now) { if (!state.play) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; step(dt); update(); requestAnimationFrame(tick); }
$('playBtn').addEventListener('click', () => { state.play = !state.play; if (state.play) { last = performance.now(); requestAnimationFrame(tick); } update(); });
$('clearBtn').addEventListener('click', () => { state.quakes = []; update(); });
$('vR').addEventListener('input', (e) => { state.v = Number(e.target.value); update(); });
$('aR').addEventListener('input', (e) => { state.ang = Number(e.target.value); state.quakes = []; update(); });
$('labChk').addEventListener('change', (e) => { state.lab = e.target.checked; update(); });
document.querySelectorAll('#guess button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
new ResizeObserver(draw).observe(document.querySelector('.sim'));
// はじめに少し震源をためておく
for (let i = 0; i < 400; i++) step(0.05);
state.t = 0; state.strain = 0.3; state.rebound = 0;
update();

window.Steps.init('plate-tectonics', (v, { entered }) => {
  if (entered) { if (v.quakes === 'none') state.quakes = []; state.guess = null; if (v.labels === 'off') state.lab = false; else if (v.labels === 'on') state.lab = true; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
