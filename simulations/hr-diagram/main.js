'use strict';

/*
 * HR 図と恒星の分類（地学 (4) 恒星）
 * 星の表面温度（K）・光度（太陽 ＝ 1）はおよその値。半径（太陽 ＝ 1）＝ √L ÷ (T/5772)²。
 * 分類（めやす）：半径 0.05 未満 白色わい星、主系列の帯（log L ≒ 7.2 log(T/5772) ± 1）なら主系列星、半径 10 以上で光度 1 万以上 超巨星、それ以外の右上 巨星。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const STARS = [['太陽', 5772, 1], ['シリウス A', 9940, 25], ['シリウス B', 25000, 0.056], ['ベテルギウス', 3600, 100000], ['リゲル', 12100, 120000], ['ベガ', 9600, 40], ['プロキシマ・ケンタウリ', 3040, 0.0017], ['アンタレス', 3400, 75000], ['アルクトゥルス', 4290, 170], ['アルデバラン', 3900, 440], ['スピカ', 25300, 20000], ['デネブ', 8500, 200000], ['プロキオン A', 6530, 7], ['プロキオン B', 7740, 0.0005], ['バーナード星', 3130, 0.0035]];
const state = { lt: Math.log10(5772), ll: 0, sel: '太陽' };
const lesson = { answer: 'show', lock: false };
const radius = (T, L) => Math.sqrt(L) / (T / 5772) ** 2;
function classify(T, L) { const R = radius(T, L), ms = 7.2 * Math.log10(T / 5772); if (R < 0.05) return '白色わい星'; if (Math.abs(Math.log10(L) - ms) < 1) return '主系列星'; if (R > 30 && L > 1e4) return '超巨星'; if (Math.log10(L) > ms) return '巨星'; return '（主系列より下：まれな星）'; }
function starColor(T) { const t = Math.log10(T); const u = Math.max(0, Math.min(1, (t - 3.45) / 0.95)); return `rgb(${Math.round(255 - 90 * Math.max(0, u - 0.4))},${Math.round(150 + 90 * Math.min(1, u * 1.6) - 20 * Math.max(0, u - 0.7))},${Math.round(90 + 165 * u)})`; }
const plane = new Plane($('plane'), { equal: false, xmin: -4.6, xmax: -3.4, ymin: -4.5, ymax: 6, pad: { l: 40, r: 10, t: 10, b: 24 } });
function draw() {
  const hidden = lesson.answer !== 'show';
  plane.begin(); const c = plane.ctx; c.fillStyle = '#0f1a2e'; c.fillRect(plane.pad.l, plane.pad.t, plane.w - plane.pad.l - plane.pad.r, plane.h - plane.pad.t - plane.pad.b);
  plane.axes({ ox: -4.6, oy: -4.5, xFormat: (v) => `${Math.round(10 ** -v / 100) * 100}`, yFormat: (v) => (Number.isInteger(v) ? `10^${v}` : '') });
  plane.text('K', -3.42, -4.2, { size: 10, color: '#fff', align: 'right', bg: false });
  if (!hidden) { plane.poly(Array.from({ length: 50 }, (_, i) => { const lt = 3.45 + i * 0.022; return [-lt, 7.2 * (lt - Math.log10(5772))]; }).filter((p) => p[1] > -4.5 && p[1] < 6), { color: 'rgba(255,255,255,0.18)', width: 26 }); plane.text('主系列星', -4.25, 3.6, { size: 12, bold: true, color: '#cde', bg: false }); plane.text('巨星・超巨星', -3.75, 4.8, { size: 12, bold: true, color: '#fcb', bg: false }); plane.text('白色わい星', -4.3, -3.4, { size: 12, bold: true, color: '#bcf', bg: false }); [1, 10, 100, 0.01].forEach((Rr) => plane.func((x) => Math.log10(Rr * Rr * (10 ** -x / 5772) ** 4), { color: 'rgba(255,255,255,0.25)', width: 1, dash: [3, 4] })); }
  STARS.forEach(([n, T, L]) => { plane.point(-Math.log10(T), Math.log10(L), { r: 5, color: starColor(T) }); if (!hidden && (n === state.sel)) plane.text(n, -Math.log10(T), Math.log10(L), { size: 11, color: '#fff', dx: 8, dy: -8, bg: false }); });
  plane.point(-state.lt, state.ll, { r: 8, color: starColor(10 ** state.lt), ring: COLORS.red });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', T = 10 ** state.lt, L = 10 ** state.ll;
  $('tR').value = state.lt; $('tV').textContent = `${Math.round(T)} K`; $('lR').value = state.ll; $('lV').textContent = L >= 1 ? fmt(L, L < 10 ? 1 : 0) : L.toExponential(1);
  $('calc').innerHTML = `${state.sel ? `${state.sel}：` : ''}温度 ${Math.round(T)} K、光度 ${L >= 0.01 ? fmt(L, 2) : L.toExponential(1)}<br>半径（太陽を 1）：<b></b><br>分類：<span></span>`;
  hideable($('calc').querySelector('b'), `√${L >= 0.01 ? fmt(L, 2) : L.toExponential(1)} ÷ (${Math.round(T)}/5772)² ＝ ${fmt(radius(T, L), radius(T, L) < 1 ? 3 : 1)}`, hidden);
  hideable($('calc').querySelector('span'), classify(T, L), hidden);
  redraw();
}
$('tR').addEventListener('input', (e) => { state.lt = Number(e.target.value); state.sel = null; update(); });
$('lR').addEventListener('input', (e) => { state.ll = Number(e.target.value); state.sel = null; update(); });
$('plane').addEventListener('click', (e) => { const p = plane.eventPos(e); let best = null, bd = 0.15; STARS.forEach((s) => { const d = Math.hypot((-Math.log10(s[1]) - p.x) * 8, (Math.log10(s[2]) - p.y) * 0.9); if (d < bd * 8) { bd = d / 8; best = s; } }); if (best) { state.sel = best[0]; state.lt = Math.log10(best[1]); state.ll = Math.log10(best[2]); } else { state.sel = null; state.lt = Math.max(3.4, Math.min(4.5, -p.x)); state.ll = Math.max(-4, Math.min(6, p.y)); } update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('hr-diagram', (v, { entered }) => {
  if (entered) { const s = STARS.find((x) => x[0] === v.star); if (s) { state.sel = s[0]; state.lt = Math.log10(s[1]); state.ll = Math.log10(s[2]); } }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
