'use strict';

/*
 * 顕微鏡の倍率と見え方（中1 理2-(1) 生物の観察）
 * 倍率 ＝ 接眼レンズの倍率 × 対物レンズの倍率。倍率を上げると、見える範囲（視野）はせまく、暗くなり、ピントが合う範囲もせまくなる。
 * 多くの顕微鏡では像は上下左右が逆。プレパラートを動かすと像は反対向きに動くので、見えている向きと同じ向きにプレパラートを動かす。
 * 視野の実際の直径（mm）＝ 視野数 ÷ 対物レンズの倍率（視野数は 10 倍の接眼レンズで 18、15 倍で 13 とした）。
 */

const { hideable, fmt, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { sp: 'letter', ep: 10, ob: 4, x: 0, y: 0, f: 0, light: 1, guess: null };
const lesson = { answer: 'show', lock: false };
const FN = { 10: 18, 15: 13 };
const field = () => FN[state.ep] / state.ob; // 視野の実際の直径（mm）

// 標本（座標は mm、y は上向き。プレパラートを動かすと標本ごと動く）
function drawSpecimen(c, toPx, scale, detail) {
  if (state.sp === 'letter') {
    c.save(); const p = toPx(0, 0); c.translate(p.x, p.y);
    c.fillStyle = '#1f2933'; c.font = `700 ${1.6 * scale}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    if (detail) c.scale(-1, -1);
    c.fillText('あ', 0, 0);
    c.restore();
    // インクのにじみ（高倍率で見える）
    if (detail && scale > 300) { c.fillStyle = 'rgba(31,41,51,0.25)'; for (let k = 0; k < 60; k++) { const q = toPx(((k * 37) % 100) / 100 * 1.4 - 0.7, ((k * 53) % 100) / 100 * 1.4 - 0.7); c.beginPath(); c.arc(q.x, q.y, 0.004 * scale, 0, Math.PI * 2); c.fill(); } }
  } else if (state.sp === 'onion') {
    const w = 0.24, h = 0.06;
    for (let j = -14; j <= 14; j++) for (let i = -8; i <= 8; i++) {
      const ox = i * w + (j % 2 ? w / 2 : 0), oy = j * h;
      const a = toPx(ox - w / 2, oy + h / 2), b = toPx(ox + w / 2, oy - h / 2);
      c.strokeStyle = 'rgba(150,60,120,0.75)'; c.lineWidth = Math.max(0.5, 0.004 * scale); c.strokeRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y));
      if (detail) { const n = toPx(ox + w * 0.18 * ((i + j) % 2 ? 1 : -1), oy); c.fillStyle = 'rgba(150,60,120,0.85)'; c.beginPath(); c.arc(n.x, n.y, Math.max(1, 0.012 * scale), 0, Math.PI * 2); c.fill(); }
    }
  } else {
    const org = [[0, 0, 1.0, 'ミジンコ', '#c8a050'], [-1.2, 0.8, 0.22, 'ゾウリムシ', '#9ab36a'], [1.1, -0.9, 0.06, 'ミドリムシ', '#3f8f2a'], [0.6, 1.1, 0.25, 'ゾウリムシ', '#9ab36a'], [-0.8, -1.0, 0.05, 'ミドリムシ', '#3f8f2a']];
    for (const [x, y, s, n, col] of org) {
      const p = toPx(x, y);
      c.fillStyle = col; c.strokeStyle = '#3b4a2a'; c.lineWidth = 1;
      c.beginPath(); c.ellipse(p.x, p.y, (s / 2) * scale, (s / 3.2) * scale, 0.4, 0, Math.PI * 2); c.fill(); c.stroke();
      if (detail && s * scale > 40) { c.fillStyle = '#1f2933'; c.font = `700 ${Math.min(16, 0.15 * s * scale)}px ${FONT}`; c.textAlign = 'center'; c.fillText(n, p.x, p.y + (s / 3.2) * scale + 14); }
    }
  }
}

const vc = $('view'), vctx = vc.getContext('2d');
function drawView() {
  const r = vc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  vc.width = r.width * dpr; vc.height = r.height * dpr;
  const c = vctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, R = Math.max(1, W / 2 - 6), cx = W / 2, cy = W / 2;
  c.fillStyle = '#1b1b1b'; c.fillRect(0, 0, W, W);
  const scale = (2 * R) / field(); // 1 mm あたりの画面の長さ
  const bright = Math.min(1, 0.22 + 0.78 * state.light * (4 / state.ob) ** 0.7 * (state.ep === 15 ? 0.8 : 1));
  c.save(); c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.clip();
  c.fillStyle = `rgb(${Math.round(255 * bright)},${Math.round(250 * bright)},${Math.round(235 * bright)})`; c.fillRect(0, 0, W, W);
  const blur = Math.abs(state.f) * state.ob * 1.2;
  c.filter = blur > 0.3 ? `blur(${Math.min(14, blur)}px)` : 'none';
  // 像は上下左右が逆：標本の点 (wx, wy) → 画面 (cx − (wx − sx)·s, cy + (wy − sy)·s)。プレパラートを (x, y) 動かすと標本も動く
  const toPx = (wx, wy) => ({ x: cx - (wx + state.x) * scale, y: cy + (wy + state.y) * scale });
  drawSpecimen(c, toPx, scale, true);
  c.filter = 'none';
  c.fillStyle = `rgba(0,0,0,${Math.max(0, 0.35 - bright * 0.35)})`; c.fillRect(0, 0, W, W);
  c.restore();
  c.strokeStyle = '#555'; c.lineWidth = 6; c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.stroke();
  c.fillStyle = '#fff'; c.font = `700 14px ${FONT}`; c.textAlign = 'left'; c.fillText(`${state.ep * state.ob} 倍`, 12, 22);
}
const sc = $('slide'), sctx = sc.getContext('2d');
function drawSlide() {
  const r = sc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  sc.width = r.width * dpr; sc.height = r.height * dpr;
  const c = sctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, cx = W / 2, cy = H / 2, scale = W / 9;
  c.fillStyle = '#e8eef3'; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(200,230,255,0.6)'; c.strokeStyle = '#9aa5b1';
  const p0 = { x: cx + state.x * scale, y: cy - state.y * scale };
  c.fillRect(p0.x - 4 * scale, p0.y - 1.4 * scale, 8 * scale, 2.8 * scale); c.strokeRect(p0.x - 4 * scale, p0.y - 1.4 * scale, 8 * scale, 2.8 * scale);
  drawSpecimen(c, (wx, wy) => ({ x: p0.x + wx * scale, y: p0.y - wy * scale }), scale, false);
  const f = field() * scale;
  c.strokeStyle = '#d0402b'; c.lineWidth = 2; c.strokeRect(cx - f / 2, cy - f / 2, f, f);
  c.fillStyle = '#5b6672'; c.font = `11px ${FONT}`; c.textAlign = 'center'; c.fillText('（奥）', cx, 10); c.fillText('（手前）', cx, H - 8);
}

function update() {
  const hidden = lesson.answer !== 'show';
  $('spSel').value = state.sp; $('spSel').disabled = lesson.lock;
  document.querySelectorAll('#epSeg button').forEach((b) => { b.classList.toggle('active', Number(b.dataset.v) === state.ep); b.disabled = lesson.lock && Number(b.dataset.v) !== state.ep; });
  document.querySelectorAll('#obSeg button').forEach((b) => { b.classList.toggle('active', Number(b.dataset.v) === state.ob); b.disabled = lesson.lock && Number(b.dataset.v) !== state.ob; });
  for (const [k, id, u] of [['x', 'x', ' mm'], ['y', 'y', ' mm'], ['f', 'f', ''], ['light', 'l', '']]) { $(`${id}R`).value = state[k]; $(`${id}V`).textContent = `${fmt(state[k], 2)}${u}`; }
  $('info').innerHTML = `倍率 ＝ ${state.ep} × ${state.ob} ＝ <b></b><br>見える範囲（直径）：<b></b><br><small>倍率を上げると、視野はせまく・暗くなり、ピントが合う範囲もせまくなる</small>`;
  const bs = $('info').querySelectorAll('b');
  hideable(bs[0], `${state.ep * state.ob} 倍`, hidden); hideable(bs[1], `約 ${fmt(field(), 2)} mm`, hidden);
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = state.guess ? (state.guess === 'ul' ? '正解！（見えている向きと同じ向き）' : 'ちがうよ（像は上下左右が逆）') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === 'ul' ? 'ok' : 'ng') : ''}`;
  drawView(); drawSlide();
}
$('spSel').addEventListener('change', (e) => { state.sp = e.target.value; update(); });
document.querySelectorAll('#epSeg button').forEach((b) => b.addEventListener('click', () => { state.ep = Number(b.dataset.v); update(); }));
document.querySelectorAll('#obSeg button').forEach((b) => b.addEventListener('click', () => { state.ob = Number(b.dataset.v); update(); }));
for (const [k, id] of [['x', 'x'], ['y', 'y'], ['f', 'f'], ['light', 'l']]) $(`${id}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
document.querySelectorAll('#guess button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
new ResizeObserver(() => { drawView(); drawSlide(); }).observe(document.querySelector('.sim'));
update();

window.Steps.init('microscope', (v, { entered }) => {
  if (entered) {
    if (v.sp) state.sp = v.sp;
    if (v.ob) state.ob = Number(v.ob);
    if (v.offset === 'ul') { state.x = field() / 3; state.y = -field() / 3; } else if (v.offset === 'center') { state.x = 0; state.y = 0; }
    if (v.blur === 'on') state.f = 0.5; else if (v.blur === 'off') state.f = 0;
    state.guess = null;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
