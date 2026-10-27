'use strict';

/*
 * 結合エネルギーと反応エンタルピー（化学 (2) 化学反応とエネルギー）
 * 結合エネルギー（kJ/mol、気体）：H−H 436、Cl−Cl 243、H−Cl 432、O＝O 498、O−H 463、C−H 416、C＝O 804、N≡N 945、N−H 391。
 * 反応物（高さ 0）→ 原子（＋切る和）→ 生成物（ΔH）。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const BE = { 'H−H': 436, 'Cl−Cl': 243, 'H−Cl': 432, 'O＝O': 498, 'O−H': 463, 'C−H': 416, 'C＝O': 804, 'N≡N': 945, 'N−H': 391 };
const RX = [
  { n: 'H₂ ＋ Cl₂ → 2HCl', L: 'H₂ ＋ Cl₂', A: '2H ＋ 2Cl', P: '2HCl', brk: [['H−H', 1], ['Cl−Cl', 1]], mk: [['H−Cl', 2]], real: -185 },
  { n: '2H₂ ＋ O₂ → 2H₂O（気）', L: '2H₂ ＋ O₂', A: '4H ＋ 2O', P: '2H₂O（気）', brk: [['H−H', 2], ['O＝O', 1]], mk: [['O−H', 4]], real: -484 },
  { n: 'CH₄ ＋ 2O₂ → CO₂ ＋ 2H₂O（気）', L: 'CH₄ ＋ 2O₂', A: 'C ＋ 4H ＋ 4O', P: 'CO₂ ＋ 2H₂O（気）', brk: [['C−H', 4], ['O＝O', 2]], mk: [['C＝O', 2], ['O−H', 4]], real: -802 },
  { n: 'N₂ ＋ 3H₂ → 2NH₃', L: 'N₂ ＋ 3H₂', A: '2N ＋ 6H', P: '2NH₃', brk: [['N≡N', 1], ['H−H', 3]], mk: [['N−H', 6]], real: -92 },
];
const state = { rx: 0, s: 0 };
const lesson = { answer: 'show', lock: false };
$('rxSel').innerHTML = RX.map((r, i) => `<option value="${i}">${r.n}</option>`).join('');
$('tbl').innerHTML = `<tr><th>結合</th><th>値</th><th>結合</th><th>値</th></tr>${Object.entries(BE).reduce((rows, [k, v], i, a) => (i % 2 ? rows : rows + `<tr><td>${k}</td><td>${v}</td><td>${a[i + 1] ? a[i + 1][0] : ''}</td><td>${a[i + 1] ? a[i + 1][1] : ''}</td></tr>`), '')}`;
const sum = (list) => list.reduce((a, [k, n]) => a + BE[k] * n, 0);
const cv = $('plane'), ctx = cv.getContext('2d');
function draw() {
  const hidden = lesson.answer !== 'show', R = RX[state.rx], up = sum(R.brk), down = sum(R.mk), dH = up - down;
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height; ctx.clearRect(0, 0, W, H);
  const hi = up, lo = Math.min(0, dH), Y = (v) => H * 0.12 + ((hi - v) / (hi - lo)) * H * 0.72;
  const lv = (x0, x1, v, name, col) => { ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, Y(v)); ctx.lineTo(x1, Y(v)); ctx.stroke(); ctx.fillStyle = col; ctx.font = `700 13px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText(name, x0 + 4, Y(v) - 7); };
  const arrow = (x, v0, v1, col, label, show = true) => { const y0 = Y(v0), y1 = Y(v0 + (v1 - v0) * show); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke(); if (Math.abs(y1 - y0) > 14) { const d = Math.sign(y1 - y0); ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x - 7, y1 - d * 12); ctx.lineTo(x + 7, y1 - d * 12); ctx.closePath(); ctx.fill(); } ctx.font = `700 12px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText(label, x + 10, (y0 + y1) / 2); };
  ctx.strokeStyle = '#9aa5b1'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(24, H * 0.06); ctx.lineTo(24, H * 0.92); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText('エネルギー ↑', 28, H * 0.06);
  lv(W * 0.06, W * 0.36, 0, R.L, '#1f2933');
  const s1 = Math.min(1, state.s), s2 = Math.max(0, state.s - 1);
  if (state.s > 0) arrow(W * 0.3, 0, up, COLORS.red, `切る：＋${up} kJ`, s1);
  if (state.s >= 1) lv(W * 0.3, W * 0.7, up, R.A, '#9a4ab0');
  if (state.s > 1) arrow(W * 0.64, up, dH, COLORS.main, `つくる：−${down} kJ`, s2);
  if (state.s >= 2) { lv(W * 0.58, W * 0.92, dH, R.P, '#1f2933'); ctx.strokeStyle = 'rgba(31,41,51,0.3)'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(W * 0.36, Y(0)); ctx.lineTo(W * 0.92, Y(0)); ctx.stroke(); ctx.setLineDash([]); arrow(W * 0.86, 0, dH, '#2f9a4a', hidden ? 'ΔH ＝ ？' : `ΔH ＝ ${dH > 0 ? '＋' : '−'}${Math.abs(dH)} kJ`); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', R = RX[state.rx], up = sum(R.brk), down = sum(R.mk), dH = up - down;
  $('rxSel').value = state.rx; $('rxSel').disabled = lesson.lock; $('sR').value = state.s; $('sV').textContent = state.s < 0.5 ? '反応物' : state.s < 1.5 ? '原子' : '生成物';
  const t = (list) => list.map(([k, n]) => `${k} ${n} mol（${BE[k]} × ${n}）`).join(' ＋ ');
  $('calc').innerHTML = `切る結合：${t(R.brk)} ＝ ${up} kJ<br>できる結合：${t(R.mk)} ＝ ${down} kJ<br>ΔH：<b></b>`;
  hideable($('calc').querySelector('b'), `${up} − ${down} ＝ ${dH > 0 ? '＋' : '−'}${Math.abs(dH)} kJ（${dH < 0 ? '発熱' : '吸熱'}。実測 ${R.real} kJ）`, hidden);
  redraw();
}
$('rxSel').addEventListener('change', (e) => { state.rx = Number(e.target.value); state.s = 0; update(); });
$('sR').addEventListener('input', (e) => { state.s = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('bond-energy', (v, { entered }) => {
  if (entered) { const x = Number(v.reaction); if (v.reaction !== null && v.reaction !== '' && v.reaction !== undefined && Number.isFinite(x)) state.rx = Math.max(0, Math.min(RX.length - 1, Math.round(x))); const s = Number(v.stage); if (v.stage !== null && v.stage !== '' && v.stage !== undefined && Number.isFinite(s)) state.s = s; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
