'use strict';

/*
 * 塩の水溶液の性質（化学基礎 (3) 酸と塩基）
 * 0.10 mol/L の水溶液の pH（めやす）：NaCl 7.0、CH₃COONa 8.9、NH₄Cl 5.1、CH₃COONH₄ 7.0。
 * BTB：pH 6.0 以下 黄、6.0〜7.6 緑、7.6 以上 青。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const SALT = {
  'hcl-naoh': { f: 'NaCl', n: '塩化ナトリウム', cat: 'Na⁺', an: 'Cl⁻', ph: 7.0, why: 'Na⁺ も Cl⁻ も水と反応しない。', rx: '' },
  'ac-naoh': { f: 'CH₃COONa', n: '酢酸ナトリウム', cat: 'Na⁺', an: 'CH₃COO⁻', ph: 8.9, why: '弱酸の陰イオン CH₃COO⁻ が水から H⁺ をうばい、OH⁻ ができる。', rx: 'CH₃COO⁻ ＋ H₂O ⇄ CH₃COOH ＋ OH⁻' },
  'hcl-nh3': { f: 'NH₄Cl', n: '塩化アンモニウム', cat: 'NH₄⁺', an: 'Cl⁻', ph: 5.1, why: '弱塩基の陽イオン NH₄⁺ が H⁺ を水にわたし、H₃O⁺ ができる。', rx: 'NH₄⁺ ＋ H₂O ⇄ NH₃ ＋ H₃O⁺' },
  'ac-nh3': { f: 'CH₃COONH₄', n: '酢酸アンモニウム', cat: 'NH₄⁺', an: 'CH₃COO⁻', ph: 7.0, why: '両方のイオンが水と反応するが、強さがほぼ同じなので打ち消しあう。', rx: '' },
};
const state = { a: 'ac', b: 'naoh', btb: true };
const lesson = { answer: 'show', lock: false };
const salt = () => SALT[`${state.a}-${state.b}`];
const kind = (ph) => (ph < 6.5 ? '酸性' : ph > 7.5 ? '塩基性' : '中性');
const btb = (ph) => (ph < 6 ? '#e6c630' : ph > 7.6 ? '#2f6fd0' : '#4caf50');
const cv = $('plane'), ctx = cv.getContext('2d');
function ion(x, y, txt, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 15, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `700 10px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(txt, x, y + 3.5); }
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, S = salt(), bx = W * 0.08, bw = W * 0.6, bt = H * 0.1, bb = H * 0.92;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = state.btb ? (hidden ? 'rgba(200,205,210,0.5)' : btb(S.ph) + '55') : 'rgba(80,160,230,0.15)'; ctx.fillRect(bx, bt + 20, bw, bb - bt - 20);
  ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(bx, bt); ctx.lineTo(bx, bb); ctx.lineTo(bx + bw, bb); ctx.lineTo(bx + bw, bt); ctx.stroke();
  for (let k = 0; k < 4; k++) { ion(bx + bw * (0.15 + 0.22 * k), bt + 70 + (k % 2) * 40, S.cat, '#2f9a4a'); ion(bx + bw * (0.22 + 0.22 * k), bt + 170 + (k % 2) * 30, S.an, '#8a4ab0'); }
  if (!hidden) {
    if (S.ph > 7.5) for (let k = 0; k < 3; k++) ion(bx + bw * (0.2 + 0.3 * k), bb - 40, 'OH⁻', '#2050b0');
    if (S.ph < 6.5) for (let k = 0; k < 3; k++) ion(bx + bw * (0.2 + 0.3 * k), bb - 40, 'H₃O⁺', '#d0402b');
  }
  ctx.fillStyle = '#1f2933'; ctx.font = `700 14px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(`${S.n} ${S.f} の水溶液`, bx + bw / 2, bt + 8);
  // 右：pH の目もり
  const sx = W * 0.8, st = H * 0.1, sb = H * 0.9, Y = (p) => sb - (p / 14) * (sb - st);
  for (let i = 0; i < 140; i++) { const p = i / 10; ctx.fillStyle = btb(p); ctx.fillRect(sx, Y(p + 0.1), 20, (sb - st) / 140 + 1); }
  ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'right'; ctx.fillStyle = '#1f2933'; for (const p of [0, 3, 6, 7, 8, 11, 14]) ctx.fillText(p, sx - 4, Y(p) + 4);
  ctx.textAlign = 'left'; ctx.fillText('pH（BTB の色）', sx - 10, st - 8);
  if (!hidden) { const y = Y(S.ph); ctx.fillStyle = COLORS.red; ctx.beginPath(); ctx.moveTo(sx + 22, y); ctx.lineTo(sx + 34, y - 7); ctx.lineTo(sx + 34, y + 7); ctx.closePath(); ctx.fill(); ctx.font = `700 12px ${Plot.FONT}`; ctx.fillText(fmt(S.ph, 1), sx + 38, y + 4); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', S = salt();
  document.querySelectorAll('#acidSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.a === state.a); b.disabled = lesson.lock && b.dataset.a !== state.a; });
  document.querySelectorAll('#baseSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.b === state.b); b.disabled = lesson.lock && b.dataset.b !== state.b; });
  $('btbChk').checked = state.btb;
  $('calc').innerHTML = `塩：${S.n} ${S.f}<br>水の中のイオン：${S.cat} と ${S.an}<br>水溶液の性質：<b></b><br>わけ：<span></span>${S.rx ? '<br>反応：<i></i>' : ''}`;
  hideable($('calc').querySelector('b'), `${kind(S.ph)}（0.10 mol/L で pH 約 ${fmt(S.ph, 1)}）`, hidden);
  hideable($('calc').querySelector('span'), S.why, hidden);
  if (S.rx) hideable($('calc').querySelector('i'), S.rx, hidden);
  redraw();
}
document.querySelectorAll('#acidSeg button').forEach((b) => b.addEventListener('click', () => { state.a = b.dataset.a; update(); }));
document.querySelectorAll('#baseSeg button').forEach((b) => b.addEventListener('click', () => { state.b = b.dataset.b; update(); }));
$('btbChk').addEventListener('change', (e) => { state.btb = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('salt-hydrolysis', (v, { entered }) => {
  if (entered) { if (v.acid === 'hcl' || v.acid === 'ac') state.a = v.acid; if (v.base === 'naoh' || v.base === 'nh3') state.b = v.base; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
