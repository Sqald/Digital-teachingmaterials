'use strict';

/*
 * 地質時代と生物の変遷（地学基礎 (2) 地球の歴史）
 * 46 億年 ＝ 365 日。年代（百万年前）は教科書でよく使われる値（めやす）。
 * スライダーは「何年前」を、12 月 1 日（約 3.8 億年前）までは 1 年全体の目もり、そこから先は 12 月を拡大した目もりで動かす。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const AGE = 4600;
const ERA = [['先カンブリア時代', 4600, 539, '#c8b8d8'], ['古生代', 539, 252, '#9ac8a0'], ['中生代', 252, 66, '#a8c8e8'], ['新生代', 66, 0, '#f0d080']];
const EV = [[4600, '地球の誕生'], [4000, 'もっとも古い岩石'], [3800, '生命の誕生（化石の記録）'], [2700, 'シアノバクテリアの光合成（ストロマトライト）'], [2400, '大気に酸素がふえはじめる'], [2100, '真核生物の出現'], [600, 'エディアカラ生物群'], [539, 'カンブリア紀の大爆発'], [470, '植物が陸に上がる'], [445, '大量絶滅①'], [372, '大量絶滅②'], [365, '両生類が陸に上がる'], [320, 'は虫類の出現'], [252, '大量絶滅③（史上最大）'], [230, '恐竜の出現'], [225, 'ほ乳類の出現'], [201, '大量絶滅④'], [150, '鳥類の出現'], [66, '大量絶滅⑤（恐竜の絶滅）'], [7, '人類の祖先の出現'], [0.3, 'ホモ・サピエンスの出現'], [0.005, '文字の記録がはじまる（約 5000 年前）']];
const state = { t: 0.5, sel: null };
const lesson = { answer: 'show', lock: false };
const Dec1 = AGE * (31 / 365);
const ageOf = (u) => (u < 0.7 ? AGE - (u / 0.7) * (AGE - Dec1) : Dec1 * Math.pow(1 - (u - 0.7) / 0.3, 3));
function calendar(ma) { const days = 365 * (1 - ma / AGE), d = Math.floor(days), sec = (days - d) * 86400; const md = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]; let m = 0, dd = d; while (m < 11 && dd >= md[m]) { dd -= md[m]; m++; } const h = Math.floor(sec / 3600), mi = Math.floor((sec % 3600) / 60), s = Math.floor(sec % 60); return `${m + 1} 月 ${Math.min(dd + 1, md[m])} 日 ${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}${ma < 1 ? `:${String(s).padStart(2, '0')}` : ''}`; }
const ageText = (ma) => (ma >= 100 ? `${fmt(ma / 100, 1)} 億年前` : ma >= 1 ? `${fmt(ma * 100, 0)} 万年前` : `${fmt(ma * 1e6, 0)} 年前`);
const cv = $('plane'), ctx = cv.getContext('2d');
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, x0 = 14, x1 = W - 14; ctx.clearRect(0, 0, W, H);
  const bar = (y, h, lo, hi, title) => { const X = (ma) => x0 + ((hi - ma) / (hi - lo)) * (x1 - x0);
    ERA.forEach(([n, a, b, col]) => { const xa = X(Math.min(a, hi)), xb = X(Math.max(b, lo)); if (xb <= xa) return; ctx.fillStyle = col; ctx.fillRect(xa, y, xb - xa, h); if (xb - xa > 50) { ctx.fillStyle = '#1f2933'; ctx.font = `700 11px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(n, (xa + xb) / 2, y + h / 2 + 4); } });
    ctx.fillStyle = '#5b6672'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText(title, x0, y - 6);
    EV.forEach(([ma, n]) => { if (ma > hi || ma < lo) return; const x = X(ma), on = state.sel === n; ctx.strokeStyle = on ? COLORS.red : 'rgba(31,41,51,0.5)'; ctx.lineWidth = on ? 2.5 : 1; ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + h + 8); ctx.stroke(); });
    return X; };
  const X1 = bar(24, 34, 0, AGE, '1 月 1 日（46 億年前）　→　12 月 31 日 24 時（今）');
  ctx.strokeStyle = 'rgba(208,64,43,0.4)'; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(X1(Dec1), 58); ctx.lineTo(x0, H * 0.55); ctx.moveTo(x1, 58); ctx.lineTo(x1, H * 0.55); ctx.stroke(); ctx.setLineDash([]);
  const X2 = bar(H * 0.55, 34, 0, Dec1, '12 月だけを拡大（約 3.8 億年前から）');
  const ma = ageOf(state.t), xc = ma > Dec1 ? X1(ma) : X2(ma), yc = ma > Dec1 ? 24 : H * 0.55; ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.moveTo(xc, yc - 2); ctx.lineTo(xc - 7, yc - 14); ctx.lineTo(xc + 7, yc - 14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1f2933'; ctx.font = `700 13px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText(`${ageText(ma)} ＝ ${calendar(ma)}`, x0, H - 12);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', ma = ageOf(state.t), era = ERA.find(([, a, b]) => ma <= a && ma >= b) || ERA[3], recent = EV.filter((e) => e[0] >= ma).slice(-1)[0];
  $('tR').value = state.t; $('tV').textContent = ageText(ma);
  $('calc').innerHTML = `時代：<b></b><br>このころまでに起こったこと：${recent ? recent[1] : '－'}`;
  hideable($('calc').querySelector('b'), era[0], hidden);
  $('ev').innerHTML = EV.map(([m, n]) => `<li class="${state.sel === n ? 'on' : ''}" data-n="${n}"><span>${n}</span><span class="d"></span></li>`).join('');
  $('ev').querySelectorAll('li').forEach((li, i) => { hideable(li.querySelector('.d'), `${ageText(EV[i][0])}・${calendar(EV[i][0])}`, hidden); li.addEventListener('click', (e) => { if (e.target.classList.contains('reveal')) return; state.sel = EV[i][1]; let u = 0; if (EV[i][0] > Dec1) u = (0.7 * (AGE - EV[i][0])) / (AGE - Dec1); else u = 0.7 + 0.3 * (1 - Math.cbrt(EV[i][0] / Dec1)); state.t = Math.min(1, u); update(); }); });
  redraw();
}
$('tR').addEventListener('input', (e) => { state.t = Number(e.target.value); state.sel = null; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('geologic-time', (v, { entered }) => {
  if (entered) { state.sel = null; const t = Number(v.t); if (v.t !== null && v.t !== '' && v.t !== undefined && Number.isFinite(t)) state.t = Math.max(0, Math.min(1, t)); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
