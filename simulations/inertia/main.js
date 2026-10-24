'use strict';

/*
 * 慣性の法則と作用・反作用（中3 理1-(5) 運動の規則性）
 * すべる物体：摩擦を無段階で小さくすると、なかなか止まらなくなり、摩擦 0 では同じ速さで動き続ける（慣性の法則）。
 * 電車のつり革：発車（加速）すると後ろへ、ブレーキ（減速）では前へかたむく。一定の速さではまっすぐ。かたむきは tanθ ＝ 加速度 ÷ g。
 * おし合う2人：A が B をおすと、A も同じ大きさの力で反対向きにおされる（作用・反作用）。速さは質量に反比例。
 */

const { Plane, hideable, COLORS, fmt, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);
const g = 9.8;
const state = { mode: 'slide', mu: 0.1, v0: 4, ma: 50, mb: 30, F: 200, acc: 0, t: 0, x: 0, v: 0, xa: 0, xb: 0, va: 0, vb: 0, run: false, hist: [], guess: null, phase: 'stop' };
const lesson = { answer: 'show', lock: false };

const CTL = {
  slide: [['mu', '摩擦の大きさ', 0, 0.5, 0.01, '0'], ['v0', 'はじめの速さ', 1, 8, 0.5, '']],
  train: [],
  skate: [['ma', 'A の質量（kg）', 20, 100, 5, ''], ['mb', 'B の質量（kg）', 20, 100, 5, ''], ['F', 'おす力（N）', 50, 400, 10, '']],
};
function reset() { state.t = 0; state.x = 0; state.v = state.mode === 'slide' ? state.v0 : 0; state.xa = 0; state.xb = 0; state.va = 0; state.vb = 0; state.run = false; state.hist = [[0, state.mode === 'slide' ? state.v0 : 0]]; state.acc = 0; state.phase = 'stop'; }

function step(dt) {
  state.t += dt;
  if (state.mode === 'slide') {
    if (state.v > 0) state.v = Math.max(0, state.v - state.mu * g * dt);
    state.x += state.v * dt;
    state.hist.push([state.t, state.v]);
    if (state.t > 20) state.run = false;
  } else if (state.mode === 'train') {
    const target = { go: 1.2, cruise: 0, brake: -1.5, stop: 0 }[state.phase];
    state.acc += (target - state.acc) * Math.min(1, dt * 4);
    state.v = Math.max(0, state.v + state.acc * dt);
    if (state.v <= 0 && state.phase === 'brake') { state.phase = 'stop'; state.acc = 0; }
    state.x += state.v * dt;
    state.hist.push([state.t, state.v]);
    if (state.t > 60) state.hist.shift();
  } else {
    // 0.3 秒だけおし合う（作用・反作用）。その後は摩擦なしで動き続ける
    if (state.t < 0.3) { state.va -= (state.F / state.ma) * dt; state.vb += (state.F / state.mb) * dt; }
    state.xa += state.va * dt; state.xb += state.vb * dt;
    state.hist.push([state.t, state.vb]);
    if (state.t > 6) state.run = false;
  }
}

const cv = $('scene'), ctx = cv.getContext('2d');
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  const c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, hidden = lesson.answer !== 'show' && !state.guess;
  c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, H);
  c.font = `700 13px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  if (state.mode === 'slide') {
    const gy = H * 0.7, ppm = W / 30;
    c.fillStyle = state.mu < 0.02 ? '#dff1ff' : '#e6dccb'; c.fillRect(0, gy, W, H - gy);
    c.fillStyle = '#5b6672'; c.fillText(state.mu < 0.005 ? '摩擦 0（氷よりつるつる）' : `摩擦 ${fmt(state.mu, 2)}`, W / 2, gy + 24);
    for (let m = 0; m <= 30; m += 5) { const x = ((m * ppm) % W); c.fillRect(x, gy, 1, 8); }
    const x = 30 + ((state.x * ppm) % (W - 60));
    c.fillStyle = '#1f7ad1'; c.fillRect(x - 24, gy - 36, 48, 36); c.strokeStyle = '#1f2933'; c.strokeRect(x - 24, gy - 36, 48, 36);
    c.fillStyle = '#1f2933'; c.fillText(`${fmt(state.v, 2)} m/s`, x, gy - 50);
    c.fillText(`進んだ距離 ${fmt(state.x, 1)} m`, W * 0.8, H * 0.15);
  } else if (state.mode === 'train') {
    const gy = H * 0.82;
    c.fillStyle = '#9aa5b1'; c.fillRect(0, gy, W, 6);
    for (let k = 0; k < 12; k++) { const x = ((k * 80 - state.x * 20) % (W + 80) + W + 80) % (W + 80) - 40; c.fillStyle = '#5b6672'; c.fillRect(x, gy + 6, 30, 4); }
    c.fillStyle = '#eef4fa'; c.strokeStyle = '#1f2933'; c.lineWidth = 2; c.fillRect(W * 0.12, H * 0.12, W * 0.76, gy - H * 0.14); c.strokeRect(W * 0.12, H * 0.12, W * 0.76, gy - H * 0.14);
    c.fillStyle = '#1f2933'; c.fillText('進む向き →', W * 0.8, H * 0.08);
    const th = Math.atan2(-state.acc, g);
    for (let k = 0; k < 5; k++) {
      const px = W * (0.24 + k * 0.13), py = H * 0.16, L = H * 0.22;
      const ex = px + Math.sin(th) * L, ey = py + Math.cos(th) * L;
      c.strokeStyle = '#5b6672'; c.lineWidth = 2; c.beginPath(); c.moveTo(px, py); c.lineTo(ex, ey); c.stroke();
      c.strokeStyle = '#e2703a'; c.lineWidth = 4; c.beginPath(); c.arc(ex, ey + 9, 9, 0, Math.PI * 2); c.stroke();
    }
    // 人（重心がかたむく）
    const hx = W * 0.5, hy = gy - 4;
    c.save(); c.translate(hx, hy); c.rotate(-th * 0.6);
    c.strokeStyle = '#1f2933'; c.lineWidth = 4; c.beginPath(); c.moveTo(-10, 0); c.lineTo(0, -60); c.lineTo(10, 0); c.moveTo(0, -60); c.lineTo(0, -110); c.stroke();
    c.fillStyle = '#1f2933'; c.beginPath(); c.arc(0, -124, 12, 0, Math.PI * 2); c.fill(); c.restore();
    c.fillStyle = '#1f2933'; c.font = `700 14px ${FONT}`;
    c.fillText(`速さ ${fmt(state.v * 3.6, 0)} km/h　${{ go: '加速中', cruise: '一定の速さ', brake: 'ブレーキ中', stop: '止まっている' }[state.phase]}`, W * 0.5, gy + 26);
    if (!hidden && Math.abs(th) > 0.01) c.fillText(`つり革のかたむき ${fmt(Math.abs((th * 180) / Math.PI), 1)}°（${th > 0 ? '前' : '後ろ'}へ）`, W * 0.5, H * 0.5);
  } else {
    const gy = H * 0.75, ppm = 40, cx = W / 2;
    c.fillStyle = '#dff1ff'; c.fillRect(0, gy, W, H - gy);
    const xa = cx - 30 + state.xa * ppm, xb = cx + 30 + state.xb * ppm;
    const fig = (x, col, n, m) => { c.fillStyle = col; const s = 0.6 + m / 120; c.beginPath(); c.arc(x, gy - 90 * s, 14 * s, 0, Math.PI * 2); c.fill(); c.fillRect(x - 14 * s, gy - 76 * s, 28 * s, 50 * s); c.fillRect(x - 12 * s, gy - 26 * s, 8 * s, 26 * s); c.fillRect(x + 4 * s, gy - 26 * s, 8 * s, 26 * s); c.fillStyle = '#fff'; c.fillText(n, x, gy - 52 * s); };
    fig(xa, '#1f7ad1', 'A', state.ma); fig(xb, '#e2703a', 'B', state.mb);
    if (state.t < 0.3 && state.run) {
      c.strokeStyle = '#d0402b'; c.lineWidth = 4;
      [[xb - 10, xb + 40], [xa + 10, xa - 40]].forEach(([a, b]) => { c.beginPath(); c.moveTo(a, gy - 60); c.lineTo(b, gy - 60); c.stroke(); });
    }
    c.fillStyle = '#1f2933'; c.fillText(`A：${fmt(Math.abs(state.va), 2)} m/s ←`, W * 0.2, H * 0.12); c.fillText(`→ B：${fmt(state.vb, 2)} m/s`, W * 0.8, H * 0.12);
  }
}
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 20, ymin: 0, ymax: 8, pad: { l: 40, r: 12, t: 10, b: 24 }, xLabel: '時間（秒）', yLabel: '速さ（m/s）' });
function drawGraph() {
  const tmax = state.mode === 'slide' ? 20 : state.mode === 'skate' ? 6 : Math.max(20, state.t);
  const vmax = Math.max(2, ...state.hist.map((h) => h[1])) * 1.2;
  plane.setView({ xmin: state.mode === 'train' ? Math.max(0, tmax - 60) : 0, xmax: tmax, ymin: 0, ymax: vmax });
  plane.begin(); plane.grid(); plane.axes({ ox: state.mode === 'train' ? Math.max(0, tmax - 60) : 0 });
  if (lesson.answer === 'show' || state.guess) plane.poly(state.hist, { color: COLORS.main, width: 2.5 });
}

function answerKey() {
  if (state.mode === 'slide') return state.mu < 0.005 ? 'keep' : 'stop';
  if (state.mode === 'train') return 'back';
  return state.ma > state.mb ? 'B' : state.ma < state.mb ? 'A' : 'same';
}
function update() {
  const hidden = lesson.answer !== 'show', m = state.mode;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === m); b.disabled = lesson.lock && b.dataset.m !== m; });
  if ($('ctl').dataset.m !== m) {
    $('ctl').innerHTML = CTL[m].length ? CTL[m].map(([k, n, mn, mx, st, snap]) => `<div class="slider"><span class="name">${n}</span><input type="range" id="c-${k}" min="${mn}" max="${mx}" step="${st}" ${snap ? `data-snap="${snap}"` : ''} aria-label="${n}"><span class="val" id="cv-${k}"></span></div>`).join('') : '<p class="note">ボタンで電車を動かして、つり革と人のかたむきを見よう。</p>';
    $('ctl').dataset.m = m;
    CTL[m].forEach(([k]) => $(`c-${k}`).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.guess = null; reset(); update(); }));
    $('btns').innerHTML = m === 'train' ? '<button class="btn primary" type="button" data-p="go">発車（加速）</button><button class="btn" type="button" data-p="cruise">一定の速さ</button><button class="btn" type="button" data-p="brake">ブレーキ</button>' : '<button class="btn primary" type="button" id="goBtn">▶ スタート</button><button class="btn" type="button" id="rsBtn">↺ もどす</button>';
    if (m === 'train') $('btns').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { state.phase = b.dataset.p; if (!state.run) { state.run = true; last = performance.now(); requestAnimationFrame(tick); } update(); }));
    else { $('goBtn').addEventListener('click', () => { reset(); state.run = true; last = performance.now(); requestAnimationFrame(tick); }); $('rsBtn').addEventListener('click', () => { reset(); update(); }); }
    const opts = { slide: [['stop', 'いつか止まる'], ['keep', 'ずっと同じ速さ']], train: [['back', '発車で後ろへ'], ['front', '発車で前へ'], ['none', 'かたむかない']], skate: [['A', 'A の方が速い'], ['B', 'B の方が速い'], ['same', '同じ']] }[m];
    $('guess').innerHTML = opts.map(([k, n]) => `<button class="btn" type="button" data-g="${k}">${n}</button>`).join('') + '<span class="result" id="guessRes"></span>';
    $('guess').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
  }
  CTL[m].forEach(([k]) => { $(`c-${k}`).value = state[k]; $(`cv-${k}`).textContent = fmt(state[k], 2); $(`c-${k}`).disabled = lesson.lock; });
  const key = answerKey();
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = state.guess ? (state.guess === key ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === key ? 'ok' : 'ng') : ''}`;
  const txt = {
    slide: state.mu < 0.005 ? '摩擦がないと、物体は同じ速さでまっすぐ動き続ける（慣性の法則）' : `摩擦力が運動と反対向きにはたらき、だんだん遅くなる。止まるまで約 ${fmt(state.v0 / (state.mu * g), 1)} 秒、${fmt(state.v0 ** 2 / (2 * state.mu * g), 1)} m`,
    train: '人やつり革は、今までの運動を続けようとする（慣性）。発車すると後ろへ、ブレーキで前へかたむき、一定の速さではかたむかない',
    skate: `A が B をおすと、B も A を同じ大きさ ${state.F} N でおし返す（作用・反作用）。速さは質量に反比例：A ${fmt((state.F * 0.3) / state.ma, 2)} m/s、B ${fmt((state.F * 0.3) / state.mb, 2)} m/s`,
  }[m];
  $('info').innerHTML = '<b></b>';
  hideable($('info').querySelector('b'), txt, hidden && !state.guess);
  $('info').querySelector('b').style.fontSize = '0.95rem';
  $('graphStage').classList.toggle('covered', hidden && !state.guess);
  draw(); drawGraph();
}
let last = 0;
function tick(now) {
  if (!state.run) return;
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  for (let i = 0; i < 2; i++) step(dt / 2 * (state.mode === 'skate' ? 1 : 2));
  update();
  if (state.run) requestAnimationFrame(tick);
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.guess = null; reset(); update(); }));
new ResizeObserver(() => { draw(); drawGraph(); }).observe(document.querySelector('.sim'));
reset(); update();

window.Steps.init('inertia', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    const mu = Number(v.mu);
    if (v.mu !== null && v.mu !== '' && Number.isFinite(mu)) state.mu = Math.min(0.5, Math.max(0, mu));
    state.guess = null; reset();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
