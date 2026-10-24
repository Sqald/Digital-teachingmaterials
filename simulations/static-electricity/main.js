'use strict';

/*
 * 静電気と放電・陰極線（中2 理1-(3) 電流と磁界・電流の正体）
 * 2つの物をこすり合わせると、一方から他方へ −の電気（電子）が移り、電子を受けとった方が −、失った方が ＋ になる。
 * 同じ種類の電気はしりぞけ合い、ちがう種類は引き合う。
 * クルックス管の陰極線（電子の流れ）は、＋の電極板の方へ曲がり、磁界の中では力を受けて曲がる。
 */

const { hideable, fmt, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);
// 帯電列（上ほど ＋ になりやすい）
const SERIES = [['glass', 'ガラス'], ['hair', '毛皮・ウール'], ['nylon', 'ナイロン'], ['paper', '紙・綿'], ['pe', 'ポリエチレン（ストロー）'], ['pvc', '塩化ビニル']];
const rank = (k) => SERIES.findIndex((s) => s[0] === k);
const name = (k) => SERIES[rank(k)][1];
const state = { mode: 'rub', a: 'pe', b: 'paper', rubbed: 0, near: false, V: 0, M: 0, guess: null, t: 0 };
const lesson = { answer: 'show', lock: false };
// ＋ になる方（帯電列で上）
const plusOf = () => (rank(state.a) < rank(state.b) ? state.a : state.b);

const cv = $('scene'), ctx = cv.getContext('2d');
function sign(k) { if (state.a === state.b) return 0; return k === plusOf() ? 1 : -1; }
function drawRub(c, W, H) {
  const hidden = lesson.answer !== 'show' && !state.guess;
  const n = Math.round(state.rubbed * 8);
  // 物 a（ストロー側）と物 b
  const boxes = [[state.a, W * 0.25], [state.b, W * 0.62]];
  boxes.forEach(([k, x], i) => {
    c.fillStyle = i ? '#f3e7d3' : '#e8f1fb'; c.strokeStyle = '#1f2933'; c.lineWidth = 2;
    c.fillRect(x - 70, H * 0.12, 140, 70); c.strokeRect(x - 70, H * 0.12, 140, 70);
    c.fillStyle = '#1f2933'; c.font = `700 13px ${FONT}`; c.textAlign = 'center'; c.fillText(name(k), x, H * 0.12 - 10);
    // ＋ と − のつぶ（はじめは同じ数）
    const s = sign(k);
    for (let j = 0; j < 8; j++) {
      const px = x - 56 + j * 16;
      c.fillStyle = '#d0402b'; c.font = `700 14px ${FONT}`; c.fillText('＋', px, H * 0.12 + 22);
      const moved = s !== 0 && j < n;
      if (!(moved && s > 0)) { c.fillStyle = '#1f7ad1'; c.fillText('−', px, H * 0.12 + 48); }
      if (moved && s < 0) { c.fillStyle = '#1f7ad1'; c.fillText('−', px, H * 0.12 + 62); }
    }
    if (state.rubbed >= 1 && !hidden) { c.font = `700 18px ${FONT}`; c.fillStyle = s > 0 ? '#d0402b' : s < 0 ? '#1f7ad1' : '#5b6672'; c.fillText(s > 0 ? '＋に帯電' : s < 0 ? '−に帯電' : '帯電しない', x, H * 0.12 + 92); }
  });
  if (state.rubbed > 0 && state.rubbed < 1 && state.a !== state.b) {
    const from = sign(state.a) > 0 ? W * 0.25 : W * 0.62, to = from === W * 0.25 ? W * 0.62 : W * 0.25;
    c.fillStyle = '#1f7ad1'; c.font = `700 16px ${FONT}`; c.fillText('−', from + (to - from) * ((state.t * 2) % 1), H * 0.12 + 48);
  }
  // つるした2本のストロー（ストロー ＝ 物 a）
  const s = sign(state.a), q = state.rubbed >= 1 ? s : 0;
  const top = H * 0.55, L = H * 0.35;
  const ang = state.near && q !== 0 ? 0.35 : 0;
  [[W * 0.42, -1], [W * 0.5, 1]].forEach(([x, d]) => {
    const a = state.near ? ang * d : 0;
    const ex = x + Math.sin(a) * L, ey = top + Math.cos(a) * L;
    c.strokeStyle = '#5b6672'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, top - 20); c.lineTo(x, top); c.stroke();
    c.strokeStyle = '#7fb2e5'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, top); c.lineTo(ex, ey); c.stroke();
    if (q !== 0) { c.fillStyle = q > 0 ? '#d0402b' : '#1f7ad1'; c.font = `700 13px ${FONT}`; c.fillText(q > 0 ? '＋＋' : '−−', (x + ex) / 2 + d * 14, (top + ey) / 2); }
  });
  c.fillStyle = '#5b6672'; c.font = `12px ${FONT}`; c.fillText(`ストロー（${name(state.a)}）2本`, W * 0.46, H * 0.97);
}
function drawTube(c, W, H) {
  const y0 = H * 0.5, x0 = W * 0.12, x1 = W * 0.9;
  c.fillStyle = 'rgba(200,230,255,0.25)'; c.strokeStyle = '#1f2933'; c.lineWidth = 2;
  c.beginPath(); c.ellipse((x0 + x1) / 2, y0, (x1 - x0) / 2, H * 0.3, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  c.fillStyle = '#1f2933'; c.font = `700 13px ${FONT}`; c.textAlign = 'center';
  c.fillRect(x0 + 10, y0 - 20, 8, 40); c.fillText('−極（陰極）', x0 + 14, y0 + 36);
  c.fillRect(x1 - 18, y0 - 30, 8, 60); c.fillText('＋極', x1 - 14, y0 + 46);
  // 電極板
  const px0 = W * 0.38, px1 = W * 0.6;
  c.fillStyle = state.V > 0 ? '#d0402b' : state.V < 0 ? '#1f7ad1' : '#9aa5b1'; c.fillRect(px0, y0 - 70, px1 - px0, 6);
  c.fillStyle = state.V < 0 ? '#d0402b' : state.V > 0 ? '#1f7ad1' : '#9aa5b1'; c.fillRect(px0, y0 + 64, px1 - px0, 6);
  if (state.V) { c.fillStyle = '#1f2933'; c.fillText(state.V > 0 ? '＋' : '−', px0 - 14, y0 - 66); c.fillText(state.V > 0 ? '−' : '＋', px0 - 14, y0 + 70); }
  if (state.M) { c.fillStyle = 'rgba(208,64,43,0.15)'; c.beginPath(); c.arc((px0 + px1) / 2, y0, 46, 0, Math.PI * 2); c.fill(); c.fillStyle = '#d0402b'; c.fillText(state.M > 0 ? 'N（手前）' : 'S（手前）', (px0 + px1) / 2, y0 - 50); }
  // 陰極線：電場は板の間で上下に、磁場は板の範囲で手前向き。電子（−）なので逆向きの力
  const pts = [];
  let x = x0 + 18, y = y0, vy = 0;
  const vx = 1;
  while (x < x1 - 20 && Math.abs(y - y0) < H * 0.28) {
    pts.push([x, y]);
    const inPlates = x > px0 && x < px1;
    // 上の板が ＋（V＞0）なら電子は上へ（画面の y は下向き）
    let ay = inPlates ? -state.V * 0.0016 : 0;
    // 磁界（手前向き N を正）：電子の運動（右向き）に対し、フレミングの左手で電流は左向き → 力は下向き（N 手前のとき）
    if (inPlates) ay += state.M * 0.0016 * vx;
    vy += ay; x += vx; y += vy;
  }
  c.strokeStyle = '#3cff8a'; c.lineWidth = 4; c.shadowColor = '#3cff8a'; c.shadowBlur = 10;
  c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.stroke(); c.shadowBlur = 0;
}
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  const c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height;
  c.fillStyle = state.mode === 'tube' ? '#1b2333' : '#fbfcfd'; c.fillRect(0, 0, W, H);
  c.textBaseline = 'middle';
  if (state.mode === 'rub') drawRub(c, W, H); else drawTube(c, W, H);
}

function answerKey() {
  if (state.mode === 'rub') return state.a === state.b ? 'none' : 'repel';
  if (!state.V && !state.M) return 'straight';
  const net = -state.V + state.M; // 上向きを負
  return net < 0 ? 'up' : net > 0 ? 'down' : 'straight';
}
function update() {
  const hidden = lesson.answer !== 'show', m = state.mode;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === m); b.disabled = lesson.lock && b.dataset.m !== m; });
  $('rubCtl').hidden = m !== 'rub'; $('rubBtns').hidden = m !== 'rub'; $('tubeCtl').hidden = m !== 'tube';
  $('aSel').value = state.a; $('bSel').value = state.b; $('aSel').disabled = $('bSel').disabled = lesson.lock;
  $('vR').value = state.V; $('vV').textContent = `${state.V > 0 ? '＋' : ''}${state.V}`; $('mR').value = state.M; $('mV').textContent = `${state.M > 0 ? '＋' : ''}${state.M}`;
  $('nearBtn').disabled = state.rubbed < 1;
  const opts = m === 'rub' ? [['repel', 'しりぞけ合う'], ['attract', '引き合う'], ['none', '動かない']] : [['up', '上に曲がる'], ['down', '下に曲がる'], ['straight', 'まっすぐ']];
  if ($('guess').dataset.m !== m) {
    $('guess').innerHTML = opts.map(([k, n]) => `<button class="btn" type="button" data-g="${k}">${n}</button>`).join('') + '<span class="result" id="guessRes"></span>';
    $('guess').dataset.m = m;
    $('guess').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
  }
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  const key = answerKey();
  $('guessRes').textContent = state.guess ? (state.guess === key ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === key ? 'ok' : 'ng') : ''}`;
  let txt;
  if (m === 'rub') {
    txt = state.a === state.b ? '同じ物どうしでは電子が移らず、帯電しない'
      : `${name(plusOf())} から ${name(plusOf() === state.a ? state.b : state.a)} へ −の電気（電子）が移る → ${name(plusOf())} が＋、${name(plusOf() === state.a ? state.b : state.a)} が−。2本のストローは同じ種類の電気なので、しりぞけ合う`;
  } else txt = `陰極線は −の電気をもつ電子の流れ。${state.V ? `＋の電極板（${state.V > 0 ? '上' : '下'}）の方へ曲がる。` : ''}${state.M ? '磁界の中では、電流が磁界から受ける力と同じように曲がる（電子の向きと電流の向きは反対）。' : ''}${!state.V && !state.M ? 'まっすぐ進み、＋極側のガラスを光らせる。' : ''}`;
  $('info').innerHTML = '<b></b>';
  hideable($('info').querySelector('b'), txt, hidden && !state.guess);
  $('info').querySelector('b').style.fontSize = '0.95rem';
  draw();
}
let last = 0;
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  state.t += dt; state.rubbed = Math.min(1, state.rubbed + dt * 0.6);
  update();
  if (state.rubbed < 1) requestAnimationFrame(tick);
}
for (const [k, n] of SERIES) for (const s of ['aSel', 'bSel']) { const o = document.createElement('option'); o.value = k; o.textContent = n; $(s).append(o); }
const reset = () => { state.rubbed = 0; state.near = false; state.guess = null; };
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; reset(); update(); }));
$('aSel').addEventListener('change', (e) => { state.a = e.target.value; reset(); update(); });
$('bSel').addEventListener('change', (e) => { state.b = e.target.value; reset(); update(); });
$('rubBtn').addEventListener('click', () => { state.rubbed = 0.001; state.near = false; last = performance.now(); requestAnimationFrame(tick); });
$('nearBtn').addEventListener('click', () => { state.near = true; update(); });
$('resetBtn').addEventListener('click', () => { reset(); update(); });
$('vR').addEventListener('input', (e) => { state.V = Number(e.target.value); state.guess = null; update(); });
$('mR').addEventListener('input', (e) => { state.M = Number(e.target.value); state.guess = null; update(); });
new ResizeObserver(draw).observe(document.querySelector('.sim'));
update();

window.Steps.init('static-electricity', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    if (v.tube === 'plate') { state.V = 6; state.M = 0; } else if (v.tube === 'magnet') { state.V = 0; state.M = 6; } else if (v.tube === 'none') { state.V = 0; state.M = 0; }
    reset();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
