'use strict';

/*
 * 目と耳のつくり（中2 理2-(3) 動物の体のつくりとはたらき：刺激と反応）
 * 目：光 → 角膜 → ひとみ（虹彩で大きさを調節）→ レンズ（水晶体）→ 網膜 → 視神経 → 脳。
 *   見る物の距離を変えるとレンズの厚さが変わり、網膜の上に上下左右が逆の像ができる。明るいとひとみが小さくなる。
 * 耳：音 → 耳（耳殻）→ 鼓膜 → 耳小骨 → うずまき管 → 聴神経 → 脳。音の大きさで鼓膜のふるえが大きくなる。
 * 刺激が伝わる順をボタンで並べて確かめる。
 */

const { hideable, fmt, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);
const PATH = { eye: ['角膜', 'ひとみ', 'レンズ（水晶体）', '網膜', '視神経', '脳'], ear: ['耳殻', '外耳道', '鼓膜', '耳小骨', 'うずまき管', '聴神経', '脳'] };
const state = { mode: 'eye', d: 1, b: 50, amp: 50, f: 500, lab: true, seq: [], play: false, p: 0, t: 0 };
const lesson = { answer: 'show', lock: false };

const cv = $('scene'), ctx = cv.getContext('2d');
function lab(c, t, x, y, tx, ty, idx) {
  const hl = state.play && Math.floor(state.p * PATH[state.mode].length) === idx;
  c.strokeStyle = hl ? '#d0402b' : '#5b6672'; c.lineWidth = hl ? 2 : 1; c.beginPath(); c.moveTo(x, y); c.lineTo(tx, ty); c.stroke();
  c.fillStyle = hl ? '#d0402b' : '#1f2933'; c.font = `700 ${hl ? 14 : 12}px ${FONT}`; c.textAlign = tx < x ? 'right' : 'left'; c.fillText(state.lab ? t : '？', tx + (tx < x ? -4 : 4), ty);
}
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  const c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height;
  c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, H); c.textBaseline = 'middle';
  if (state.mode === 'eye') {
    const ex = W * 0.58, ey = H * 0.5, R = Math.min(W * 0.2, H * 0.36);
    c.fillStyle = '#fff6ee'; c.strokeStyle = '#1f2933'; c.lineWidth = 2; c.beginPath(); c.arc(ex, ey, R, 0, Math.PI * 2); c.fill(); c.stroke();
    // 網膜
    c.strokeStyle = '#d0402b'; c.lineWidth = 4; c.beginPath(); c.arc(ex, ey, R - 3, -Math.PI * 0.6, Math.PI * 0.6); c.stroke();
    // 角膜
    c.strokeStyle = '#1f7ad1'; c.lineWidth = 3; c.beginPath(); c.arc(ex - R * 0.55, ey, R * 0.55, Math.PI * 0.62, Math.PI * 1.38); c.stroke();
    // 虹彩とひとみ
    const pupil = R * (0.32 - 0.22 * state.b / 100);
    const ix = ex - R * 0.78;
    c.fillStyle = '#7a4a2a'; c.fillRect(ix - 3, ey - R * 0.5, 6, R * 0.5 - pupil); c.fillRect(ix - 3, ey + pupil, 6, R * 0.5 - pupil);
    // レンズ：近い物ほど厚い
    const thick = R * (0.12 + 0.12 / Math.max(0.25, state.d));
    const lx = ex - R * 0.62;
    c.fillStyle = 'rgba(31,122,209,0.25)'; c.strokeStyle = '#1f7ad1'; c.lineWidth = 2; c.beginPath(); c.ellipse(lx, ey, Math.min(R * 0.3, thick), R * 0.36, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    // 視神経
    c.strokeStyle = '#e2b04a'; c.lineWidth = 8; c.beginPath(); c.moveTo(ex + R - 4, ey + 6); c.quadraticCurveTo(ex + R + 40, ey + 20, W - 20, ey + 60); c.stroke();
    // 物と光線（像は網膜の上で上下逆）
    const ox = Math.max(14, lx - 40 - Math.min(W * 0.32, state.d * 30)), oh = R * 0.5;
    c.strokeStyle = '#23885b'; c.lineWidth = 4; c.beginPath(); c.moveTo(ox, ey); c.lineTo(ox, ey - oh); c.stroke();
    c.fillStyle = '#23885b'; c.beginPath(); c.moveTo(ox, ey - oh - 8); c.lineTo(ox - 7, ey - oh + 4); c.lineTo(ox + 7, ey - oh + 4); c.fill();
    const rx = ex + R - 6, ih = oh * 0.45;
    c.strokeStyle = 'rgba(226,176,74,0.9)'; c.lineWidth = 1.5;
    for (const yy of [-pupil * 0.8, 0, pupil * 0.8]) { c.beginPath(); c.moveTo(ox, ey - oh); c.lineTo(lx, ey + yy); c.lineTo(rx, ey + ih); c.stroke(); }
    c.strokeStyle = '#23885b'; c.lineWidth = 3; c.beginPath(); c.moveTo(rx - 4, ey); c.lineTo(rx - 4, ey + ih); c.stroke();
    lab(c, '角膜', ex - R * 1.05, ey - R * 0.5, ex - R * 1.2, ey - R * 0.9, 0);
    lab(c, 'ひとみ（虹彩のすきま）', ix, ey - pupil, ix - 30, ey - R * 1.1, 1);
    lab(c, 'レンズ（水晶体）', lx, ey + R * 0.3, lx - 20, ey + R * 1.05, 2);
    lab(c, '網膜（光を受けとる細胞）', ex + R * 0.8, ey - R * 0.6, ex + R * 0.7, ey - R * 1.15, 3);
    lab(c, '視神経', ex + R + 40, ey + 20, ex + R + 60, ey - 10, 4);
    lab(c, '脳へ', W - 20, ey + 60, W - 60, ey + 90, 5);
    if (state.play) { const k = state.p, x = ox + (W - 20 - ox) * k; c.fillStyle = '#d0402b'; c.beginPath(); c.arc(x, ey - oh * (1 - k), 6, 0, Math.PI * 2); c.fill(); }
  } else {
    const y = H * 0.5;
    // 耳殻・外耳道
    c.fillStyle = '#f6d7c0'; c.strokeStyle = '#1f2933'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(W * 0.12, y - 90); c.quadraticCurveTo(W * 0.02, y, W * 0.12, y + 90); c.lineTo(W * 0.16, y + 20); c.lineTo(W * 0.38, y + 14); c.lineTo(W * 0.38, y - 14); c.lineTo(W * 0.16, y - 20); c.closePath(); c.fill(); c.stroke();
    // 鼓膜（ふるえる）
    const vib = state.play ? Math.sin(state.t * 30) * state.amp / 100 * 6 : 0;
    c.strokeStyle = '#d0402b'; c.lineWidth = 4; c.beginPath(); c.moveTo(W * 0.39, y - 26); c.quadraticCurveTo(W * 0.39 + 8 + vib, y, W * 0.39, y + 26); c.stroke();
    // 耳小骨
    c.fillStyle = '#e8e0c8'; c.strokeStyle = '#8a7a5a'; c.lineWidth = 2;
    [[0.43, -6], [0.47, -14], [0.51, -4]].forEach(([fx, dy]) => { c.beginPath(); c.ellipse(W * fx + vib * 0.5, y + dy, 12, 7, 0.5, 0, Math.PI * 2); c.fill(); c.stroke(); });
    // うずまき管
    c.strokeStyle = '#8a4fd1'; c.lineWidth = 6; c.beginPath();
    for (let a = 0; a < Math.PI * 5; a += 0.1) { const rr = 40 - a * 2.2, x = W * 0.66 + Math.cos(a) * rr, yy = y + Math.sin(a) * rr; if (a === 0) c.moveTo(x, yy); else c.lineTo(x, yy); }
    c.stroke();
    // 聴神経
    c.strokeStyle = '#e2b04a'; c.lineWidth = 8; c.beginPath(); c.moveTo(W * 0.7, y); c.quadraticCurveTo(W * 0.82, y - 30, W * 0.95, y - 60); c.stroke();
    // 音の波
    if (state.play) { c.strokeStyle = 'rgba(31,122,209,0.7)'; c.lineWidth = 2; const k = 340 / state.f * 4; for (let i = 0; i < 5; i++) { const x = W * 0.02 + ((state.t * 80 + i * k * 8) % (W * 0.36)); c.beginPath(); c.arc(x - 200, y, 200, -0.3, 0.3); c.stroke(); } }
    lab(c, '耳（耳殻）', W * 0.08, y - 70, W * 0.08, y - 120, 0);
    lab(c, '外耳道', W * 0.27, y + 14, W * 0.24, y + 90, 1);
    lab(c, '鼓膜', W * 0.39, y - 26, W * 0.36, y - 100, 2);
    lab(c, '耳小骨', W * 0.47, y - 18, W * 0.48, y - 110, 3);
    lab(c, 'うずまき管', W * 0.66, y + 40, W * 0.6, y + 110, 4);
    lab(c, '聴神経', W * 0.82, y - 30, W * 0.82, y + 60, 5);
    lab(c, '脳へ', W * 0.95, y - 60, W * 0.9, y - 110, 6);
    if (state.play) { const xs = [0.08, 0.27, 0.39, 0.47, 0.66, 0.82, 0.95], k = state.p * (xs.length - 1), i = Math.min(xs.length - 2, Math.floor(k)), u = k - i; c.fillStyle = '#d0402b'; c.beginPath(); c.arc(W * (xs[i] + (xs[i + 1] - xs[i]) * u), y, 6, 0, Math.PI * 2); c.fill(); }
  }
}
function update() {
  const hidden = lesson.answer !== 'show', m = state.mode;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === m); b.disabled = lesson.lock && b.dataset.m !== m; });
  $('eyeCtl').hidden = m !== 'eye'; $('earCtl').hidden = m !== 'ear';
  $('labChk').checked = state.lab;
  $('dR').value = state.d; $('dV').textContent = `${fmt(state.d, 1)} m`; $('bR').value = state.b; $('bV').textContent = `${state.b}%`;
  $('aR').value = state.amp; $('aV').textContent = `${state.amp}%`; $('fR').value = state.f; $('fV').textContent = `${state.f} Hz`;
  const P = PATH[m];
  if ($('order').dataset.m !== m) {
    const shuffled = P.map((x, i) => [x, (i * 7 + 3) % P.length]).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
    $('order').innerHTML = shuffled.map((x) => `<button class="btn" type="button" data-p="${x}">${x}</button>`).join('') + '<button class="btn" type="button" id="undoBtn">↺</button>';
    $('order').dataset.m = m;
    $('order').querySelectorAll('[data-p]').forEach((b) => b.addEventListener('click', () => { if (!state.seq.includes(b.dataset.p)) state.seq.push(b.dataset.p); update(); }));
    $('undoBtn').addEventListener('click', () => { state.seq = []; update(); });
  }
  $('order').querySelectorAll('[data-p]').forEach((b) => { b.disabled = state.seq.includes(b.dataset.p); });
  $('seq').innerHTML = state.seq.length ? `${m === 'eye' ? '光' : '音'} → ${state.seq.map((x) => `<span>${x}</span>`).join(' → ')}` : '';
  let res = '';
  if (state.seq.length === P.length) { const ok = state.seq.every((x, i) => x === P[i]); res = ok ? '<b style="color:#23885b">正解！</b>' : `<b style="color:#b4471a">ちがう所があるよ</b>`; }
  $('res').innerHTML = `${res}<br><span id="ans"></span><br><small id="note"></small>`;
  hideable($('ans'), `${m === 'eye' ? '光' : '音'} → ${P.join(' → ')}`, hidden && state.seq.length < P.length);
  $('note').textContent = m === 'eye' ? `レンズの厚さ：近くを見るほど厚くなる。明るいとひとみは小さくなる（入る光の量を調節）。` : `大きい音ほど鼓膜が大きくふるえる。うずまき管の中の細胞が刺激を受けとり、聴神経が脳へ伝える。`;
  draw();
}
let last = performance.now();
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; state.t += dt;
  if (state.play) { state.p += dt * 0.25; if (state.p >= 1) { state.play = false; state.p = 0; } }
  draw(); requestAnimationFrame(tick);
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.seq = []; update(); }));
for (const [id, k] of [['dR', 'd'], ['bR', 'b'], ['aR', 'amp'], ['fR', 'f']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('labChk').addEventListener('change', (e) => { state.lab = e.target.checked; update(); });
$('playBtn').addEventListener('click', () => { state.play = true; state.p = 0; });
update();
requestAnimationFrame(tick);

window.Steps.init('eye-ear', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    if (v.labels === 'on') state.lab = true; else if (v.labels === 'off') state.lab = false;
    state.seq = [];
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
