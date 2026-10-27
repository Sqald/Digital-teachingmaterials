'use strict';

/*
 * 生態系のエネルギーの流れ（生物基礎 (3) 生態系）
 * 太陽の光 100 万（相対値）。生産者の同化量 ＝ 太陽 × e0。上の段階の同化量 ＝ 下の同化量 × eₙ。
 * 内わけ（めやす）：呼吸量 ＝ 同化量 × 0.55（生産者 0.45）、被食量 ＝ 次の段階の摂食量（同化量 ÷ 0.8）、残りを死滅量と成長量に半分ずつ。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const NAMES = ['生産者', '一次消費者', '二次消費者', '三次消費者'], COL = ['#5aa040', '#c8a640', '#e2703a', '#d0402b'];
const state = { e: [1, 10, 10, 10], log: false, lv: 1 };
const lesson = { answer: 'show', lock: false };
function levels() {
  const A = []; A[0] = 1e6 * state.e[0] / 100; for (let i = 1; i < 4; i++) A[i] = (A[i - 1] * state.e[i]) / 100;
  return A.map((a, i) => { const R = a * (i === 0 ? 0.45 : 0.55), P = a - R, grazed = i < 3 ? A[i + 1] / 0.8 : 0, rest = Math.max(0, P - grazed); return { a, R, P, grazed, dead: rest / 2, grow: rest / 2, eaten: i === 0 ? null : a / 0.8, unc: i === 0 ? 0 : a / 0.8 - a }; });
}
const cv = $('plane'), ctx = cv.getContext('2d');
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, L = levels(); ctx.clearRect(0, 0, W, H);
  const cx = W * 0.3, bh = (H - 40) / 4, maxW = W * 0.4, wOf = (v) => (state.log ? (maxW * Math.max(0, Math.log10(v) + 1)) / (Math.log10(L[0].a) + 1) : (maxW * v) / L[0].a);
  L.forEach((l, i) => { const y = H - 20 - (i + 1) * bh, w = Math.max(2, wOf(l.a)); ctx.fillStyle = COL[i]; ctx.globalAlpha = state.lv === i ? 1 : 0.7; ctx.fillRect(cx - w / 2, y + 3, w, bh - 6); ctx.globalAlpha = 1; ctx.fillStyle = '#1f2933'; ctx.font = `${state.lv === i ? 700 : 400} 12px ${Plot.FONT}`; ctx.textAlign = 'right'; ctx.fillText(NAMES[i], cx - Math.max(w / 2, 6) - 6, y + bh / 2 + 4); ctx.textAlign = 'left'; ctx.fillText(hidden && i > 0 ? '？' : fmt(l.a, l.a < 10 ? 2 : 0), cx + Math.max(w / 2, 6) + 6, y + bh / 2 + 4); });
  // 内わけの帯
  const l = L[state.lv], x0 = W * 0.62, x1 = W * 0.97, y0 = 30, tot = l.eaten || l.a, parts = [['不消化排出量', l.unc, '#c3cad2'], ['呼吸量', l.R, '#9a4ab0'], ['被食量', l.grazed, '#e2703a'], ['死滅量', l.dead, '#7a5a3a'], ['成長量', l.grow, '#2f9a4a']].filter((p) => p[1] > 0);
  ctx.fillStyle = '#1f2933'; ctx.font = `700 12px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(`${NAMES[state.lv]}の${state.lv ? '摂食量' : '総生産量（同化量）'}の内わけ`, (x0 + x1) / 2, 18);
  let y = y0; const hh = H - 60; parts.forEach(([n, v, col]) => { const h = (hh * v) / tot; ctx.fillStyle = col; ctx.fillRect(x0, y, x1 - x0, h); if (h > 12) { ctx.fillStyle = '#fff'; ctx.font = `11px ${Plot.FONT}`; ctx.fillText(`${n} ${hidden ? '？' : fmt((100 * v) / tot, 0) + '%'}`, (x0 + x1) / 2, y + h / 2 + 4); } y += h; });
  if (state.lv > 0) { ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 1.5; const yu = y0 + (hh * l.unc) / tot; ctx.beginPath(); ctx.moveTo(x0 - 6, yu); ctx.lineTo(x0 - 6, y0 + hh); ctx.stroke(); ctx.save(); ctx.translate(x0 - 12, (yu + y0 + hh) / 2); ctx.rotate(-Math.PI / 2); ctx.fillStyle = '#1f2933'; ctx.textAlign = 'center'; ctx.font = `11px ${Plot.FONT}`; ctx.fillText('同化量', 0, 0); ctx.restore(); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', L = levels();
  for (let i = 0; i < 4; i++) { $(`e${i}R`).value = state.e[i]; $(`e${i}V`).textContent = `${fmt(state.e[i], 1)}%`; }
  $('logChk').checked = state.log; $('lvSel').value = state.lv;
  $('calc').innerHTML = `太陽の光エネルギー 1,000,000 として<br>三次消費者の同化量：<b></b><br>太陽から三次消費者まで：<span></span>`;
  hideable($('calc').querySelector('b'), `${fmt(L[3].a, 3)}`, hidden);
  hideable($('calc').querySelector('span'), `${(L[3].a / 1e6 * 100).toExponential(1)} %（ほとんどが熱として失われる）`, hidden);
  redraw();
}
for (let i = 0; i < 4; i++) $(`e${i}R`).addEventListener('input', (e) => { state.e[i] = Number(e.target.value); update(); });
$('logChk').addEventListener('change', (e) => { state.log = e.target.checked; update(); });
$('lvSel').addEventListener('change', (e) => { state.lv = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('ecological-pyramid', (v, { entered }) => {
  if (entered) { if (v.log !== undefined) state.log = !!v.log; const lv = Number(v.level); if (v.level !== null && v.level !== '' && v.level !== undefined && Number.isFinite(lv)) state.lv = Math.max(0, Math.min(3, Math.round(lv))); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
