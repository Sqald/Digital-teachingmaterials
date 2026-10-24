'use strict';

/*
 * 音の速さ（中1 理1-(1) 光と音）
 * 光は一瞬で届くが、音は空気中を約 340 m/s（気温 t ℃ で 331.5 ＋ 0.6t m/s）で伝わる。
 * 雷や花火は「光が見えてから音が聞こえるまでの時間 × 音の速さ」で距離がわかる。こだまは往復するので ÷ 2。
 * 距離・気温を無段階で変え、ストップウォッチで時間をはかる。時間を入れると距離を計算する。
 */

const { hideable, fmt, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { mode: 'thunder', d: 1700, T: 15, s: 5, run: false, t: 0, flash: 0 };
const lesson = { answer: 'show', lock: false };
const v = () => 331.5 + 0.6 * state.T;
const travel = () => (state.mode === 'echo' ? 2 * state.d : state.d) / v();

const cv = $('scene'), ctx = cv.getContext('2d');
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  const c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, hidden = lesson.answer !== 'show';
  const sky = state.mode === 'echo' ? '#e8f3ff' : '#1d2b45';
  c.fillStyle = state.flash > 0 ? '#fff8d0' : sky; c.fillRect(0, 0, W, H);
  c.fillStyle = state.mode === 'echo' ? '#b7d8a0' : '#2f4a2a'; c.fillRect(0, H * 0.78, W, H * 0.22);
  const xMe = W * 0.1, xSrc = W * 0.88, ground = H * 0.78;
  const pxPerM = (xSrc - xMe) / state.d;
  // 人
  c.font = `28px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'bottom';
  c.fillText('🧍', xMe, ground);
  if (state.mode === 'echo') {
    c.fillStyle = '#8a7a5a'; c.beginPath(); c.moveTo(xSrc, ground); c.lineTo(xSrc + 20, H * 0.2); c.lineTo(W, H * 0.15); c.lineTo(W, ground); c.fill();
    c.fillStyle = '#1f2933'; c.font = `700 13px ${FONT}`; c.fillText('がけ', xSrc + 30, H * 0.18);
  } else if (state.mode === 'thunder') {
    c.strokeStyle = state.flash > 0 ? '#ffe14d' : 'rgba(255,225,77,0.35)'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(xSrc, H * 0.05); c.lineTo(xSrc - 14, H * 0.3); c.lineTo(xSrc + 6, H * 0.32); c.lineTo(xSrc - 10, ground); c.stroke();
    c.fillStyle = '#4a5568'; c.beginPath(); c.ellipse(xSrc, H * 0.06, 60, 22, 0, 0, Math.PI * 2); c.fill();
  } else {
    c.fillStyle = state.flash > 0 ? '#ff7ab6' : 'rgba(255,122,182,0.3)';
    for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; c.beginPath(); c.arc(xSrc + Math.cos(a) * 30, H * 0.25 + Math.sin(a) * 30, 4, 0, Math.PI * 2); c.fill(); }
  }
  // 音の波面
  if (state.run || state.t > 0) {
    const dist = v() * state.t;
    c.strokeStyle = state.mode === 'echo' ? 'rgba(31,122,209,0.7)' : 'rgba(255,255,255,0.7)'; c.lineWidth = 3;
    const srcX = state.mode === 'echo' ? xMe : xSrc, srcY = state.mode === 'thunder' ? H * 0.3 : state.mode === 'fire' ? H * 0.25 : ground - 30;
    for (let k = 0; k < 3; k++) {
      const R = (dist - k * 30) * pxPerM;
      if (R <= 0) continue;
      if (state.mode === 'echo' && dist > state.d) {
        // はね返った音
        const R2 = (dist - state.d - k * 30) * pxPerM;
        if (R2 > 0) { c.beginPath(); c.arc(xSrc, srcY, R2, Math.PI * 0.6, Math.PI * 1.4); c.stroke(); }
        if (R < (xSrc - xMe)) { c.beginPath(); c.arc(srcX, srcY, R, -Math.PI * 0.4, Math.PI * 0.4); c.stroke(); }
      } else { c.beginPath(); c.arc(srcX, srcY, R, state.mode === 'echo' ? -Math.PI * 0.4 : Math.PI * 0.6, state.mode === 'echo' ? Math.PI * 0.4 : Math.PI * 1.4); c.stroke(); }
    }
  }
  // 距離
  c.fillStyle = state.mode === 'echo' ? '#1f2933' : '#fff'; c.font = `700 14px ${FONT}`; c.textBaseline = 'middle';
  c.fillText(hidden ? '？ m' : `${fmt(state.d, 0)} m`, (xMe + xSrc) / 2, H * 0.88);
  c.strokeStyle = c.fillStyle; c.lineWidth = 1.5; c.beginPath(); c.moveTo(xMe, H * 0.84); c.lineTo(xSrc, H * 0.84); c.stroke();
}

function update() {
  const hidden = lesson.answer !== 'show';
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('dName').textContent = state.mode === 'echo' ? 'がけまで' : '距離';
  $('dR').value = state.d; $('dV').textContent = hidden ? '？' : `${fmt(state.d, 0)} m`;
  $('tR').value = state.T; $('tV').textContent = `${state.T}℃`;
  $('dR').disabled = $('tR').disabled = lesson.lock;
  $('sR').value = state.s; $('sV').textContent = `${fmt(state.s, 1)} 秒`;
  $('vOut').innerHTML = `音の速さ ＝ 331.5 ＋ 0.6 × ${state.T} ＝ <b>${fmt(v(), 1)}</b> m/s<br>音が届くまで：<b></b>`;
  hideable($('vOut').querySelectorAll('b')[1], `${fmt(travel(), 2)} 秒`, hidden);
  const dist = (state.mode === 'echo' ? v() * state.s / 2 : v() * state.s);
  $('calc').innerHTML = `${state.mode === 'echo' ? '音は往復するので<br>' : '光はほぼ一瞬で届くので<br>'}距離 ＝ ${fmt(v(), 1)} × ${fmt(state.s, 1)}${state.mode === 'echo' ? ' ÷ 2' : ''} ＝ <b></b>`;
  hideable($('calc').querySelector('b'), `${fmt(dist, 1)} m`, hidden);
  $('watch').textContent = `⏱ ${state.t.toFixed(2)} 秒${!state.run && state.t > 0 ? '（聞こえた！）' : ''}`;
  $('goBtn').disabled = state.run;
  draw();
}
let last = 0;
function tick(now) {
  if (!state.run) return;
  const dt = (now - last) / 1000; last = now;
  state.t += dt; state.flash = Math.max(0, state.flash - dt);
  if (state.t >= travel()) { state.t = travel(); state.run = false; }
  update();
  if (state.run) requestAnimationFrame(tick);
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.t = 0; state.run = false; update(); }));
$('dR').addEventListener('input', (e) => { state.d = Number(e.target.value); state.t = 0; update(); });
$('tR').addEventListener('input', (e) => { state.T = Number(e.target.value); update(); });
$('sR').addEventListener('input', (e) => { state.s = Number(e.target.value); update(); });
$('goBtn').addEventListener('click', () => { state.t = 0; state.run = true; state.flash = state.mode === 'echo' ? 0 : 0.25; last = performance.now(); requestAnimationFrame(tick); });
new ResizeObserver(draw).observe(document.querySelector('.sim'));
update();

window.Steps.init('sound-speed', (v2, { entered }) => {
  if (entered) {
    if (v2.mode) state.mode = v2.mode;
    const d = Number(v2.d);
    if (v2.d !== null && v2.d !== '' && Number.isFinite(d)) state.d = Math.min(5000, Math.max(100, d));
    state.t = 0; state.run = false;
  }
  lesson.lock = !!v2.lock;
  lesson.answer = v2.answer;
  update();
});
