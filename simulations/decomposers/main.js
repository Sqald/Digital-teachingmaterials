'use strict';

/*
 * 分解者と物質の循環（中3 理2-(7) 自然界のつり合い）
 * 土の中の微生物（菌類・細菌類）は、生物の死がいやふんなどの有機物を二酸化炭素や水などの無機物に分解する（分解者）。
 * 土の上ずみ液をデンプン寒天にたらすと、微生物がデンプンを分解し、ヨウ素液をかけても青紫色にならない部分ができる。
 * 煮沸した上ずみ液（微生物が死んでいる）では分解されない（対照実験）。温度が低いとはたらきは弱い。
 * 炭素は、光合成・食べる・呼吸・分解で、生物と大気の間をめぐる。
 */

const { hideable, fmt, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { mode: 'exp', days: 3, T: 25, iod: false, flow: 'c', guess: null, t: 0 };
const lesson = { answer: 'show', lock: false };
const act = () => Math.max(0, Math.min(1, (state.T - 5) / 25)) * (state.T > 45 ? 0.3 : 1);
const zone = () => act() * state.days; // 分解が広がった大きさ

const cv = $('scene'), ctx = cv.getContext('2d');
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  const c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height;
  c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, H);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  if (state.mode === 'exp') {
    const R = Math.min(W * 0.2, H * 0.36);
    [['A', true, W * 0.28], ['B', false, W * 0.72]].forEach(([n, live, x]) => {
      const y = H * 0.48;
      c.fillStyle = state.iod ? '#4a3a8a' : '#f2ecd8'; c.beginPath(); c.arc(x, y, R, 0, Math.PI * 2); c.fill();
      // 微生物のコロニーと、デンプンが分解された所
      const spots = [[-0.3, -0.2], [0.25, -0.3], [0.1, 0.3], [-0.2, 0.35], [0.35, 0.15]];
      if (live) spots.forEach(([sx, sy], i) => {
        const zr = R * 0.08 * zone() * (0.8 + 0.1 * i);
        if (state.iod && zr > 0) { c.fillStyle = '#f2ecd8'; c.beginPath(); c.arc(x + sx * R, y + sy * R, Math.min(R * 0.5, zr), 0, Math.PI * 2); c.fill(); }
        const cr = Math.min(R * 0.12, R * 0.025 * zone() + (state.days > 0 && act() > 0 ? 2 : 0));
        if (cr > 0) { c.fillStyle = 'rgba(240,240,220,0.95)'; c.strokeStyle = '#b8a878'; c.beginPath(); c.arc(x + sx * R, y + sy * R, cr, 0, Math.PI * 2); c.fill(); c.stroke(); }
      });
      c.strokeStyle = '#5b6672'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, R, 0, Math.PI * 2); c.stroke();
      c.fillStyle = '#1f2933'; c.font = `700 16px ${FONT}`; c.fillText(`${n}（${live ? '上ずみ液' : '煮沸した上ずみ液'}）`, x, y + R + 22);
    });
    c.fillStyle = '#5b6672'; c.font = `12px ${FONT}`; c.fillText(state.iod ? 'ヨウ素液をかけたあと（青紫色＝デンプンが残っている）' : 'デンプン入りの寒天', W / 2, 16);
  } else {
    const P = [['大気中の二酸化炭素・酸素', 0.5, 0.12], ['植物（生産者）', 0.18, 0.5], ['動物（消費者）', 0.5, 0.82], ['菌類・細菌類（分解者）', 0.82, 0.5]];
    const pos = P.map(([, x, y]) => [x * W, y * H]);
    P.forEach(([n], i) => { c.fillStyle = ['#e8f3ff', '#e3f4ea', '#fdeee6', '#f3ecfa'][i]; c.strokeStyle = '#5b6672'; c.lineWidth = 1.5; c.beginPath(); c.roundRect(pos[i][0] - 92, pos[i][1] - 22, 184, 44, 10); c.fill(); c.stroke(); c.fillStyle = '#1f2933'; c.font = `700 13px ${FONT}`; c.fillText(n, pos[i][0], pos[i][1]); });
    const carbon = state.flow === 'c';
    const arrows = carbon
      ? [[0, 1, '光合成（CO₂ をとり入れる）'], [1, 0, '呼吸'], [2, 0, '呼吸'], [3, 0, '呼吸（分解して CO₂ に）'], [1, 2, '食べる（有機物）'], [1, 3, 'かれ葉など（有機物）'], [2, 3, '死がい・ふん（有機物）']]
      : [[1, 0, '光合成で酸素を出す'], [0, 1, '呼吸'], [0, 2, '呼吸'], [0, 3, '呼吸']];
    const col = carbon ? '#5b5b5b' : '#1f7ad1';
    arrows.forEach(([a, b, lab], k) => {
      const [x1, y1] = pos[a], [x2, y2] = pos[b];
      const off = (a < b ? 1 : -1) * 14, nx = -(y2 - y1), ny = x2 - x1, L = Math.hypot(nx, ny) || 1;
      const sx = x1 + (nx / L) * off, sy = y1 + (ny / L) * off, ex = x2 + (nx / L) * off, ey = y2 + (ny / L) * off;
      const u = 0.28, ax = sx + (ex - sx) * u, ay = sy + (ey - sy) * u, bx = sx + (ex - sx) * (1 - u), by = sy + (ey - sy) * (1 - u);
      c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke();
      const ang = Math.atan2(by - ay, bx - ax); c.fillStyle = col; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx - 10 * Math.cos(ang - 0.4), by - 10 * Math.sin(ang - 0.4)); c.lineTo(bx - 10 * Math.cos(ang + 0.4), by - 10 * Math.sin(ang + 0.4)); c.fill();
      const ph = (state.t * 0.4 + k * 0.13) % 1; c.beginPath(); c.arc(ax + (bx - ax) * ph, ay + (by - ay) * ph, 4, 0, Math.PI * 2); c.fill();
      if (lesson.answer === 'show') { c.fillStyle = '#1f2933'; c.font = `11px ${FONT}`; c.fillText(lab, (ax + bx) / 2 + (nx / L) * 14, (ay + by) / 2 + (ny / L) * 14); }
    });
  }
}
function update() {
  const hidden = lesson.answer !== 'show' && !state.guess;
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.m === state.mode));
  document.querySelectorAll('#flowSeg button').forEach((b) => b.classList.toggle('active', b.dataset.f === state.flow));
  $('expBtns').hidden = $('expCtl').hidden = state.mode !== 'exp'; $('cycBtns').hidden = state.mode !== 'cycle';
  $('dR').value = state.days; $('dV').textContent = `${fmt(state.days, 1)} 日`; $('tR').value = state.T; $('tV').textContent = `${state.T}℃`;
  $('dR').disabled = $('tR').disabled = lesson.lock;
  const key = zone() > 0.3 ? 'A' : 'none';
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = state.guess ? (state.guess === key ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === key ? 'ok' : 'ng') : ''}`;
  $('info').innerHTML = '<b></b>';
  const txt = state.mode === 'cycle' ? '炭素は、光合成で植物にとり入れられ、食べる・食べられるで動物へ、死がいやふんは分解者へ。呼吸と分解で二酸化炭素として大気にもどる' : zone() > 0.3 ? 'A では土の中の微生物がデンプンを分解したので、ヨウ素液をかけても色が変わらない部分ができた。B は煮沸で微生物が死んだので、デンプンが残って青紫色' : state.days === 0 ? 'まだ時間がたっていないので、どちらもデンプンが残っている' : '温度が低く、微生物のはたらきが弱いので、まだあまり分解されていない';
  hideable($('info').querySelector('b'), txt, hidden && state.mode === 'exp');
  $('info').querySelector('b').style.fontSize = '0.92rem';
}
let last = performance.now();
function tick(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; state.t += dt; draw(); requestAnimationFrame(tick); }
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
document.querySelectorAll('#flowSeg button').forEach((b) => b.addEventListener('click', () => { state.flow = b.dataset.f; update(); }));
$('dR').addEventListener('input', (e) => { state.days = Number(e.target.value); state.guess = null; update(); });
$('tR').addEventListener('input', (e) => { state.T = Number(e.target.value); state.guess = null; update(); });
$('iodBtn').addEventListener('click', () => { state.iod = true; update(); });
$('resetBtn').addEventListener('click', () => { state.iod = false; state.guess = null; update(); });
document.querySelectorAll('#guess button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; state.iod = true; update(); }));
update();
requestAnimationFrame(tick);

window.Steps.init('decomposers', (v, { entered }) => {
  if (entered) { if (v.mode) state.mode = v.mode; state.iod = v.iodine === 'on'; state.guess = null; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
