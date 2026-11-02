'use strict';

/*
 * 電磁石の強さ（小5 理科 電流がつくる磁力）
 * 引きつけるクリップの数（めやす）：鉄しんあり ＝ 45 × tanh(巻き数 × 電流 ÷ 450) を切り捨て（強くなると、ふえ方がにぶる）、
 *   鉄しんなし ＝ 巻き数 × 電流 ÷ 200 を切り捨て。電流の向きで、左はしが N 極か S 極かが決まる。
 */

const { hideable, COLORS, FONT, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const cv = $('scene');
const fit = () => { const c = cv.getContext('2d'), r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, r.width, r.height); return [c, r.width, r.height]; };
const state = { I: 1, N: 100, core: true, on: false, flip: false, rec: [], guess: null };
const lesson = { answer: 'show', lock: false };
const clips = () => (!state.on ? 0 : state.core ? Math.floor(45 * Math.tanh((state.N * state.I) / 450)) : Math.floor((state.N * state.I) / 200));
const leftPole = () => (state.flip ? 'S' : 'N');

function draw() {
  const [c, W, H] = fit(), n = clips(), cy = H * 0.32, x0 = W * 0.2, x1 = W * 0.62;
  c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, H);
  // 鉄しん
  if (state.core) { c.fillStyle = '#8d99a6'; c.fillRect(x0 - 26, cy - 12, x1 - x0 + 52, 24); }
  // コイル（巻き数に合わせて線の数）
  const turns = Math.round(state.N / 10); c.strokeStyle = '#c47a3a'; c.lineWidth = 2;
  for (let k = 0; k < turns; k++) { const x = x0 + ((x1 - x0) * (k + 0.5)) / turns; c.beginPath(); c.ellipse(x, cy, 4, 24, 0, 0, 7); c.stroke(); }
  c.fillStyle = 'rgba(255,255,255,0.0)';
  // 導線と電源
  c.strokeStyle = '#c47a3a'; c.beginPath(); c.moveTo(x0, cy + 24); c.lineTo(x0, H * 0.9); c.lineTo(W * 0.8, H * 0.9); c.lineTo(W * 0.8, cy + 40); c.lineTo(x1, cy + 40); c.lineTo(x1, cy + 24); c.stroke();
  c.fillStyle = '#2f3b47'; c.fillRect(W * 0.8 - 30, H * 0.62, 60, 34); c.fillStyle = '#fff'; c.font = `11px ${FONT}`; c.textAlign = 'center'; c.fillText('電源', W * 0.8, H * 0.62 + 21);
  c.fillStyle = state.on ? COLORS.second : COLORS.soft; c.fillText(state.on ? 'スイッチ ON' : 'スイッチ OFF', W * 0.5, H * 0.95);
  // 極
  if (state.on && (state.core || state.I > 0)) { const L = leftPole(); c.font = `700 18px ${FONT}`; c.fillStyle = L === 'N' ? COLORS.red : COLORS.main; c.fillText(L, x0 - 40, cy + 6); c.fillStyle = L === 'N' ? COLORS.main : COLORS.red; c.fillText(L === 'N' ? 'S' : 'N', x1 + 40, cy + 6); }
  // クリップ（左はしにぶら下がる）
  const show = lesson.answer === 'show' || state.guess !== null;
  if (show) for (let k = 0; k < n; k++) { const col = k % 4, row = Math.floor(k / 4), x = x0 - 50 + col * 14 - row * 2, y = cy + 16 + row * 18; c.strokeStyle = '#6b7682'; c.lineWidth = 2; c.beginPath(); c.roundRect(x, y, 9, 16, 4); c.stroke(); }
  // 方位磁針（右はしの近く）
  const mx = x1 + 90, my = cy, r = 18; c.fillStyle = '#fff'; c.strokeStyle = COLORS.ink; c.lineWidth = 1.5; c.beginPath(); c.arc(mx, my, r, 0, 7); c.fill(); c.stroke();
  const right = leftPole() === 'N' ? 'S' : 'N', ang = !state.on || n === 0 && !state.core ? -Math.PI / 2 : right === 'S' ? Math.PI : 0;
  c.fillStyle = COLORS.red; c.beginPath(); c.moveTo(mx + Math.cos(ang) * r * 0.85, my + Math.sin(ang) * r * 0.85); c.lineTo(mx - Math.sin(ang) * 4, my + Math.cos(ang) * 4); c.lineTo(mx + Math.sin(ang) * 4, my - Math.cos(ang) * 4); c.fill();
  c.fillStyle = COLORS.main; c.beginPath(); c.moveTo(mx - Math.cos(ang) * r * 0.85, my - Math.sin(ang) * r * 0.85); c.lineTo(mx - Math.sin(ang) * 4, my + Math.cos(ang) * 4); c.lineTo(mx + Math.sin(ang) * 4, my - Math.cos(ang) * 4); c.fill();
  c.fillStyle = COLORS.soft; c.font = `11px ${FONT}`; c.fillText('方位磁針', mx, my + r + 14);
}
const redraw = redrawer(draw);

function update() {
  const n = clips();
  $('iR').value = state.I; $('iV').textContent = `${fmt(state.I, 1)} A`; $('nR').value = state.N; $('nV').textContent = `${state.N} 回`; $('coreChk').checked = state.core;
  $('swBtn').textContent = state.on ? 'スイッチを切る' : 'スイッチを入れる'; $('recBtn').disabled = !state.on;
  ['iR', 'nR'].forEach((id) => { $(id).disabled = lesson.lock; }); $('coreChk').disabled = lesson.lock;
  const ni = state.N * state.I;
  $('calc').innerHTML = `クリップの数：<b></b>`;
  hideable($('calc').querySelector('b'), !state.on ? 'スイッチが切れている（0 こ）' : `${n} こ（巻き数 × 電流 ＝ ${fmt(ni, 0)}${state.core ? '' : '、鉄しんなし'}）`, lesson.answer !== 'show' && state.guess === null);
  if (state.guess !== null && state.on) { const d = state.guess - n; $('guessRes').textContent = d === 0 ? 'ぴったり！' : `${Math.abs(d)} こ${d > 0 ? '多く' : '少なく'}予想した`; $('guessRes').className = `result ${Math.abs(d) <= 2 ? 'ok' : 'ng'}`; }
  else { $('guessRes').textContent = ''; }
  $('rec').innerHTML = state.rec.map((r, i) => { const p = state.rec[i - 1], d = (k) => (p && p[k] !== r[k] ? ' class="diff"' : ''); return `<tr><td${d('I')}>${fmt(r.I, 1)} A</td><td${d('N')}>${r.N} 回</td><td${d('core')}>${r.core ? 'あり' : 'なし'}</td><td>${r.n} こ</td></tr>`; }).join('') || '<tr><td colspan="4" style="text-align:center">まだ記録していません</td></tr>';
  const a = state.rec[state.rec.length - 2], b = state.rec[state.rec.length - 1];
  const dif = a && b ? ['I', 'N', 'core'].filter((k) => a[k] !== b[k]).length : 0;
  $('warn').textContent = dif >= 2 ? '⚠ 前の記録と 2 つ以上の条件がちがうので、どの条件で強さが変わったのかわからない。' : '';
  redraw();
}
$('iR').addEventListener('input', (e) => { state.I = Number(e.target.value); state.guess = null; $('guessN').value = ''; update(); });
$('nR').addEventListener('input', (e) => { state.N = Math.round(Number(e.target.value)); state.guess = null; $('guessN').value = ''; update(); });
$('coreChk').addEventListener('change', (e) => { state.core = e.target.checked; state.guess = null; $('guessN').value = ''; update(); });
$('swBtn').addEventListener('click', () => { state.on = !state.on; update(); });
$('flipBtn').addEventListener('click', () => { state.flip = !state.flip; update(); });
$('recBtn').addEventListener('click', () => { state.rec.push({ I: state.I, N: state.N, core: state.core, n: clips() }); update(); });
$('guessN').addEventListener('change', (e) => { const v = num(e.target.value); state.guess = v === null ? null : Math.max(0, Math.round(v)); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('electromagnet', (v, { entered }) => {
  if (entered) {
    if (num(v.I) !== null) state.I = Math.max(0, Math.min(3, num(v.I)));
    if (num(v.N) !== null) state.N = Math.max(50, Math.min(300, Math.round(num(v.N))));
    if (typeof v.core === 'boolean') state.core = v.core;
    if (v.reset) state.rec = [];
    state.on = false; state.guess = null; $('guessN').value = '';
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
