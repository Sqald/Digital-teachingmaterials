'use strict';

/*
 * じしゃくの性質（小3 理科 磁石の性質）
 * つく物：鉄でできた物だけが引きつけられる。引きつける力が届くきょり（めやす）は物の重さで変える。
 * 極どうし：力の大きさ ∝ 1 ÷ (きょり ＋ 0.5)²（めやす）。
 * 方位磁針：棒じしゃくを N 極・S 極の 2 つの点とみなした磁界（∝ 1 ÷ きょり²）に、北向きの地球の磁界を少したして向きを決める。
 */

const { hideable, COLORS, FONT, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const cv = $('scene');
const fit = () => { const c = cv.getContext('2d'), r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, r.width, r.height); return [c, r.width, r.height]; };

// [id, 名前, 何でできている, 鉄か, 力が届くきょり(cm), 色]
const ITEMS = [
  ['clip', '鉄のクリップ', '鉄', true, 3, '#8d99a6'],
  ['nail', '鉄のくぎ', '鉄', true, 2, '#6b7682'],
  ['steel', 'スチールかん', '鉄', true, 1, '#b8c2cc'],
  ['alcan', 'アルミかん', 'アルミニウム', false, 0, '#d9dee3'],
  ['yen10', '10 円玉', '銅', false, 0, '#c47a3a'],
  ['yen1', '1 円玉', 'アルミニウム', false, 0, '#e6e9ed'],
  ['glass', 'ガラスのコップ', 'ガラス', false, 0, '#cfe8f3'],
  ['eraser', '消しゴム', 'ゴム・プラスチック', false, 0, '#f2f2f2'],
  ['wood', 'わりばし', '木', false, 0, '#e3c48d'],
  ['scissors', 'はさみの刃', '鉄', true, 1.5, '#9aa5b1'],
];
const item = (id) => ITEMS.find((x) => x[0] === id);
const state = { mode: 'items', item: 'clip', d: 5, flip: false, cx: 0.5, cy: 0.2, field: false, guess: null, stuck: false };
const lesson = { answer: 'show', lock: false };
const hidden = () => lesson.answer !== 'show' && !state.guess;

function magnetBar(c, x, y, w, h, left, right) {
  const col = { N: '#d0402b', S: '#1f7ad1' };
  c.fillStyle = col[left]; c.fillRect(x, y - h / 2, w / 2, h); c.fillStyle = col[right]; c.fillRect(x + w / 2, y - h / 2, w / 2, h);
  c.strokeStyle = COLORS.ink; c.lineWidth = 2; c.strokeRect(x, y - h / 2, w, h);
  c.fillStyle = '#fff'; c.font = `700 ${Math.round(h * 0.55)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(left, x + w * 0.2, y); c.fillText(right, x + w * 0.8, y);
}
// 力を引きつけられるか
const pulls = () => { const it = item(state.item); return it[3] && state.d <= it[4]; };

function drawItems(c, W, H) {
  const it = item(state.item), cm = W / 26, mx = W * 0.08, mw = W * 0.34, y = H * 0.5;
  magnetBar(c, mx, y, mw, H * 0.18, 'S', 'N');
  const edge = mx + mw, show = !hidden(), stuck = show && pulls();
  const x = stuck ? edge : edge + state.d * cm;
  c.strokeStyle = COLORS.soft; c.fillStyle = COLORS.soft; c.lineWidth = 1; c.font = `12px ${FONT}`; c.textAlign = 'center';
  for (let i = 0; i <= 10; i++) { const px = edge + i * cm; c.beginPath(); c.moveTo(px, H * 0.82); c.lineTo(px, H * 0.82 + (i % 5 ? 5 : 10)); c.stroke(); if (i % 5 === 0) c.fillText(`${i} cm`, px, H * 0.82 + 20); }
  c.beginPath(); c.moveTo(edge, H * 0.82); c.lineTo(edge + 10 * cm, H * 0.82); c.stroke();
  // 物
  const s = H * 0.16; c.fillStyle = it[5]; c.strokeStyle = COLORS.ink; c.lineWidth = 1.5;
  if (it[0] === 'clip') { c.lineWidth = 3; c.strokeStyle = it[5]; c.beginPath(); c.roundRect(x, y - s * 0.3, s * 1.4, s * 0.6, s * 0.3); c.stroke(); c.beginPath(); c.roundRect(x + s * 0.2, y - s * 0.15, s, s * 0.3, s * 0.15); c.stroke(); }
  else if (it[0] === 'nail') { c.fillRect(x, y - 4, s * 2, 8); c.fillRect(x + s * 2, y - 10, 5, 20); }
  else if (it[0] === 'yen10' || it[0] === 'yen1') { c.beginPath(); c.ellipse(x + s * 0.12, y, s * 0.12, s * 0.5, 0, 0, 7); c.fill(); c.stroke(); }
  else if (it[0] === 'wood') { c.fillRect(x, y - 5, s * 3, 10); c.strokeRect(x, y - 5, s * 3, 10); }
  else if (it[0] === 'scissors') { c.beginPath(); c.moveTo(x, y); c.lineTo(x + s * 1.6, y - 8); c.lineTo(x + s * 1.6, y + 8); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = '#d0402b'; c.lineWidth = 4; c.beginPath(); c.arc(x + s * 2, y - 10, 9, 0, 7); c.stroke(); c.beginPath(); c.arc(x + s * 2, y + 10, 9, 0, 7); c.stroke(); }
  else { c.beginPath(); c.roundRect(x, y - s * 0.8, s * 0.9, s * 1.6, 6); c.fill(); c.stroke(); }
  c.fillStyle = COLORS.ink; c.font = `700 14px ${FONT}`; c.textAlign = 'left'; c.fillText(it[1], x, y - s - 6);
  if (stuck) { c.fillStyle = COLORS.red; c.font = `700 16px ${FONT}`; c.fillText('ピタッ！', edge + 4, y + s + 14); }
  else if (show && it[3]) { c.fillStyle = COLORS.soft; c.font = `13px ${FONT}`; c.fillText(`${it[4]} cm より近づけると引きつけられる`, edge + 4, y + s + 14); }
}

function drawPoles(c, W, H) {
  const cm = W / 34, mw = W * 0.3, y = H * 0.45, gapX = W * 0.5 - (state.d * cm) / 2;
  magnetBar(c, gapX - mw, y, mw, H * 0.16, 'S', 'N');
  magnetBar(c, gapX + state.d * cm, y, mw, H * 0.16, state.flip ? 'S' : 'N', state.flip ? 'N' : 'S');
  if (!hidden()) {
    // 引き合うときは左のじしゃくが右向き・右のじしゃくが左向きの力
    const F = 1 / (state.d + 0.5) ** 2, L = Math.min(W * 0.18, 220 * F + 6), dir = state.flip ? 1 : -1;
    c.strokeStyle = COLORS.warm; c.fillStyle = COLORS.warm; c.lineWidth = 4;
    const ar = (x1, x2) => { c.beginPath(); c.moveTo(x1, y + H * 0.17); c.lineTo(x2, y + H * 0.17); c.stroke(); const d = Math.sign(x2 - x1); c.beginPath(); c.moveTo(x2 + d * 8, y + H * 0.17); c.lineTo(x2 - d * 4, y + H * 0.17 - 7); c.lineTo(x2 - d * 4, y + H * 0.17 + 7); c.fill(); };
    ar(gapX - mw / 2, gapX - mw / 2 + dir * L);
    ar(gapX + state.d * cm + mw / 2, gapX + state.d * cm + mw / 2 - dir * L);
    c.fillStyle = COLORS.ink; c.font = `700 16px ${FONT}`; c.textAlign = 'center'; c.fillText(state.flip ? '引き合う' : 'しりぞけ合う', W / 2, H * 0.85);
  }
  c.fillStyle = COLORS.soft; c.font = `13px ${FONT}`; c.textAlign = 'center'; c.fillText(`あいだ ${fmt(state.d, 1)} cm`, W / 2, y - H * 0.13);
}

// 方位磁針
function fieldAt(px, py, W, H) {
  const y = H * 0.5, n = [W * 0.62, y], s = [W * 0.38, y], k = (W * 0.12) ** 2;
  const f = (p, q) => { const dx = px - p[0], dy = py - p[1], r = Math.max(8, Math.hypot(dx, dy)); return [q * k * dx / r ** 3, q * k * dy / r ** 3]; };
  const a = f(n, 1), b = f(s, -1);
  return [a[0] + b[0], a[1] + b[1] - 0.004];
}
function needle(c, x, y, r, ang) {
  c.fillStyle = '#fff'; c.strokeStyle = COLORS.ink; c.lineWidth = 2; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.stroke();
  const ux = Math.cos(ang), uy = Math.sin(ang), w = r * 0.22;
  c.fillStyle = COLORS.red; c.beginPath(); c.moveTo(x + ux * r * 0.85, y + uy * r * 0.85); c.lineTo(x - uy * w, y + ux * w); c.lineTo(x + uy * w, y - ux * w); c.fill();
  c.fillStyle = COLORS.main; c.beginPath(); c.moveTo(x - ux * r * 0.85, y - uy * r * 0.85); c.lineTo(x - uy * w, y + ux * w); c.lineTo(x + uy * w, y - ux * w); c.fill();
}
function drawCompass(c, W, H) {
  if (state.field) {
    c.strokeStyle = 'rgba(60,60,60,0.55)'; c.lineWidth = 1.2;
    for (let gx = 10; gx < W; gx += 14) for (let gy = 10; gy < H; gy += 14) { const [bx, by] = fieldAt(gx, gy, W, H), l = Math.hypot(bx, by); if (l < 0.006) continue; c.beginPath(); c.moveTo(gx - (bx / l) * 4, gy - (by / l) * 4); c.lineTo(gx + (bx / l) * 4, gy + (by / l) * 4); c.stroke(); }
  }
  magnetBar(c, W * 0.34, H * 0.5, W * 0.32, H * 0.13, 'S', 'N');
  c.fillStyle = COLORS.ink; c.font = `700 13px ${FONT}`; c.textAlign = 'right'; c.textBaseline = 'top'; c.fillText('↑ 北', W - 8, 8);
  const x = state.cx * W, y = state.cy * H, [bx, by] = fieldAt(x, y, W, H);
  needle(c, x, y, Math.min(W, H) * 0.07, Math.atan2(by, bx));
}

function draw() {
  const [c, W, H] = fit();
  c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, H);
  if (state.mode === 'items') drawItems(c, W, H); else if (state.mode === 'poles') drawPoles(c, W, H); else drawCompass(c, W, H);
}
const redraw = redrawer(draw);

function answerKey() { if (state.mode === 'items') return item(state.item)[3] ? 'yes' : 'no'; return state.flip ? 'attract' : 'repel'; }
function update() {
  const m = state.mode;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === m); b.disabled = lesson.lock && b.dataset.m !== m; });
  $('itemsCtl').hidden = m !== 'items'; $('polesCtl').hidden = m !== 'poles'; $('distCtl').hidden = m === 'compass'; $('compassRow').hidden = m !== 'compass'; $('guessPanel').hidden = m === 'compass';
  $('fieldChk').checked = state.field;
  document.querySelectorAll('#items button').forEach((b) => b.classList.toggle('primary', b.dataset.i === state.item));
  $('dR').value = state.d; $('dV').textContent = `${fmt(state.d, 1)} cm`;
  if (m !== 'compass') {
    const opts = m === 'items' ? [['yes', 'つく'], ['no', 'つかない']] : [['attract', '引き合う'], ['repel', 'しりぞけ合う']];
    if ($('guess').dataset.m !== m) {
      $('guess').innerHTML = opts.map(([k, n]) => `<button class="btn" type="button" data-g="${k}">${n}</button>`).join('') + '<span class="result" id="guessRes"></span>';
      $('guess').dataset.m = m;
      $('guess').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
    }
    $('guessLabel').textContent = m === 'items' ? `予想：${item(state.item)[1]}はじしゃくにつく？` : '予想：2 つのじしゃくはどうなる？';
    document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
    const key = answerKey();
    $('guessRes').textContent = state.guess ? (state.guess === key ? '正解！' : 'ちがうよ') : '';
    $('guessRes').className = `result ${state.guess ? (state.guess === key ? 'ok' : 'ng') : ''}`;
    const it = item(state.item);
    const txt = m === 'items'
      ? `${it[1]}は${it[2]}でできている → ${it[3] ? 'じしゃくにつく' : 'じしゃくにつかない'}${it[0] === 'alcan' || it[0] === 'yen1' || it[0] === 'yen10' ? '（金属でも鉄でなければつかない）' : ''}${it[3] ? '。ついた鉄は、それ自身もじしゃくになる' : ''}`
      : `向かい合う極：N と ${state.flip ? 'S' : 'N'} → ${state.flip ? 'ちがう極なので引き合う' : '同じ極なのでしりぞけ合う'}。力の大きさ（1 cm のときを 1 として）：${fmt((1.5 / (state.d + 0.5)) ** 2, 2)}`;
    $('calc').innerHTML = '<b></b>'; hideable($('calc').querySelector('b'), txt, hidden()); $('calc').querySelector('b').style.fontSize = '0.95rem';
  }
  redraw();
}
ITEMS.forEach(([id, n]) => { const b = document.createElement('button'); b.className = 'btn'; b.type = 'button'; b.dataset.i = id; b.textContent = n; b.addEventListener('click', () => { state.item = id; state.guess = null; update(); }); $('items').append(b); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.guess = null; update(); }));
$('flipBtn').addEventListener('click', () => { state.flip = !state.flip; state.guess = null; update(); });
$('dR').addEventListener('input', (e) => { state.d = Number(e.target.value); update(); });
$('fieldChk').addEventListener('change', (e) => { state.field = e.target.checked; update(); });
let drag = false;
const pos = (e) => { const r = cv.getBoundingClientRect(); state.cx = Math.max(0.05, Math.min(0.95, (e.clientX - r.left) / r.width)); state.cy = Math.max(0.08, Math.min(0.92, (e.clientY - r.top) / r.height)); redraw(); };
cv.addEventListener('pointerdown', (e) => { if (state.mode !== 'compass') return; drag = true; cv.setPointerCapture(e.pointerId); pos(e); });
cv.addEventListener('pointermove', (e) => { if (drag) pos(e); });
cv.addEventListener('pointerup', () => { drag = false; });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('magnet', (v, { entered }) => {
  if (entered) {
    if (['items', 'poles', 'compass'].includes(v.mode)) state.mode = v.mode;
    if (item(v.item)) state.item = v.item;
    if (num(v.dist) !== null) state.d = Math.max(0, Math.min(10, num(v.dist)));
    if (typeof v.field === 'boolean') state.field = v.field;
    state.guess = null;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
