'use strict';

/*
 * 呼吸と ATP（生物 (3) 代謝）
 * グルコース 1 分子あたり：解糖系 ATP 2、クエン酸回路 ATP 2、電子伝達系 ATP 最大 34（教科書の値、合計 38）。
 * 発酵：解糖系の 2 だけ。アルコール発酵は CO₂ 2 とエタノール 2、乳酸発酵は乳酸 2。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { o2: 'yes', step: 0, g: 180 };
const lesson = { answer: 'show', lock: false };
const STAGES = { yes: ['グルコース', '解糖系', 'クエン酸回路', '電子伝達系'], alc: ['グルコース', '解糖系', 'アルコール発酵'], lac: ['グルコース', '解糖系', '乳酸発酵'] };
const ATP = { yes: [0, 2, 2, 34], alc: [0, 2, 0], lac: [0, 2, 0] };
const cv = $('plane'), ctx = cv.getContext('2d');
function box(x, y, w, h, t, sub, on, col) { ctx.fillStyle = on ? col : '#f3f5f7'; ctx.strokeStyle = on ? '#1f2933' : '#c3cad2'; ctx.lineWidth = on ? 2 : 1; ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke(); ctx.fillStyle = on ? '#fff' : '#9aa5b1'; ctx.font = `700 13px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(t, x + w / 2, y + h / 2 - 2); ctx.font = `10px ${Plot.FONT}`; ctx.fillText(sub, x + w / 2, y + h / 2 + 14); }
function atpDots(x, y, n, show) { ctx.font = `700 11px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillStyle = '#c8a640'; for (let i = 0; i < Math.min(n, 34); i++) { ctx.beginPath(); ctx.arc(x + (i % 12) * 9, y + Math.floor(i / 12) * 9, 3.5, 0, 7); ctx.fill(); } ctx.fillStyle = '#1f2933'; ctx.fillText(show ? `ATP ${n}` : 'ATP ？', x, y - 8); }
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, S = STAGES[state.o2], A = ATP[state.o2]; ctx.clearRect(0, 0, W, H);
  // 細胞とミトコンドリア
  ctx.fillStyle = '#fdf1e8'; ctx.strokeStyle = '#d08a5a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(6, 6, W - 12, H - 12, 20); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#c0583a'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText('細胞質基質', 16, 22);
  if (state.o2 === 'yes') { ctx.fillStyle = '#f8d4c4'; ctx.strokeStyle = '#c0583a'; ctx.beginPath(); ctx.ellipse(W * 0.66, H * 0.55, W * 0.3, H * 0.36, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#c0583a'; ctx.fillText('ミトコンドリア', W * 0.5, H * 0.2); }
  const bw = W * 0.18, bh = 46, pos = state.o2 === 'yes' ? [[W * 0.04, H * 0.12], [W * 0.04, H * 0.52], [W * 0.42, H * 0.42], [W * 0.68, H * 0.6]] : [[W * 0.06, H * 0.12], [W * 0.06, H * 0.52], [W * 0.5, H * 0.52]];
  const col = ['#7a8a9a', '#1f7ad1', '#2f9a4a', '#9a4ab0'];
  S.forEach((n, i) => { const [x, y] = pos[i], sub = ['C₆H₁₂O₆', '→ ピルビン酸 2', state.o2 === 'yes' ? '→ CO₂ 6' : state.o2 === 'alc' ? '→ エタノール ＋ CO₂' : '→ 乳酸', 'O₂ 6 → H₂O'][i]; box(x, y, bw, bh, n, sub, i <= state.step, col[i]); if (i > 0) { const [px, py] = pos[i - 1]; ctx.strokeStyle = i <= state.step ? '#1f2933' : '#c3cad2'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px + bw / 2, py + bh); ctx.lineTo(x + (i === 1 ? bw / 2 : 0), y + (i === 1 ? 0 : bh / 2)); ctx.stroke(); } if (i <= state.step && A[i]) atpDots(x, y + bh + 22, A[i], !hidden); });
  if (state.o2 === 'yes' && state.step >= 3) { ctx.fillStyle = '#1f7ad1'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText('NADH などが運んだ電子と H⁺ で ATP をつくる', W * 0.77, H * 0.9); }
  const tot = A.slice(0, state.step + 1).reduce((a, b) => a + b, 0); ctx.fillStyle = '#1f2933'; ctx.font = `700 15px ${Plot.FONT}`; ctx.textAlign = 'right'; ctx.fillText(hidden ? 'ATP の合計：？' : `ATP の合計：${tot}`, W - 20, 30);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', n = state.g / 180, tot = ATP[state.o2].reduce((a, b) => a + b, 0);
  document.querySelectorAll('#o2Seg button').forEach((b) => { b.classList.toggle('active', b.dataset.o === state.o2); b.disabled = lesson.lock && b.dataset.o !== state.o2; });
  $('gR').value = state.g; $('gV').textContent = `${fmt(state.g, 1)} g`; $('stepBtn').disabled = state.step >= STAGES[state.o2].length - 1;
  $('calc').innerHTML = `グルコース ${fmt(state.g, 1)} g ＝ ${fmt(n, 3)} mol<br>できる ATP：<b></b>${state.o2 === 'yes' ? '<br>使う O₂・出る CO₂：<span></span>' : state.o2 === 'alc' ? '<br>できるエタノール・CO₂：<span></span>' : '<br>できる乳酸：<span></span>'}`;
  hideable($('calc').querySelector('b'), `${fmt(n, 3)} × ${tot} ＝ ${fmt(n * tot, 2)} mol`, hidden);
  hideable($('calc').querySelector('span'), state.o2 === 'yes' ? `O₂ ${fmt(6 * n, 2)} mol（${fmt(6 * n * 32, 1)} g）、CO₂ ${fmt(6 * n, 2)} mol（${fmt(6 * n * 44, 1)} g）` : state.o2 === 'alc' ? `エタノール ${fmt(2 * n * 46, 1)} g、CO₂ ${fmt(2 * n * 44, 1)} g` : `乳酸 ${fmt(2 * n * 90, 1)} g`, hidden);
  redraw();
}
document.querySelectorAll('#o2Seg button').forEach((b) => b.addEventListener('click', () => { state.o2 = b.dataset.o; state.step = 0; update(); }));
$('stepBtn').addEventListener('click', () => { state.step = Math.min(STAGES[state.o2].length - 1, state.step + 1); update(); });
$('resetBtn').addEventListener('click', () => { state.step = 0; update(); });
$('gR').addEventListener('input', (e) => { state.g = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('cellular-respiration', (v, { entered }) => {
  if (entered) { if (['yes', 'alc', 'lac'].includes(v.oxygen)) state.o2 = v.oxygen; const s = Number(v.stage); state.step = v.stage !== null && v.stage !== '' && v.stage !== undefined && Number.isFinite(s) ? Math.max(0, Math.min(STAGES[state.o2].length - 1, s)) : 0; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
