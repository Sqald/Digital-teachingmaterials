'use strict';

/*
 * 酸化還元滴定（化学基礎 (3) 酸化還元反応）
 * はかる液 10.0 mL（硫酸で酸性）。還元剤が出す電子：H₂O₂ 2、(COOH)₂ 2、Fe²⁺ 1。MnO₄⁻ は 5 個受けとる。
 * 未知の濃度は先生が決められる（ふだんは 0.0300〜0.0700 mol/L から読みこむたびに選ぶ）。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const TG = {
  h2o2: { n: '過酸化水素 H₂O₂', e: 2, half: 'H₂O₂ → O₂ ＋ 2H⁺ ＋ 2e⁻', eq: '2MnO₄⁻ ＋ 5H₂O₂ ＋ 6H⁺ → 2Mn²⁺ ＋ 5O₂ ＋ 8H₂O' },
  ox: { n: 'シュウ酸 (COOH)₂', e: 2, half: '(COOH)₂ → 2CO₂ ＋ 2H⁺ ＋ 2e⁻', eq: '2MnO₄⁻ ＋ 5(COOH)₂ ＋ 6H⁺ → 2Mn²⁺ ＋ 10CO₂ ＋ 8H₂O（温めて行う）' },
  fe: { n: '鉄(Ⅱ)イオン Fe²⁺', e: 1, half: 'Fe²⁺ → Fe³⁺ ＋ e⁻', eq: 'MnO₄⁻ ＋ 5Fe²⁺ ＋ 8H⁺ → Mn²⁺ ＋ 5Fe³⁺ ＋ 4H₂O' },
};
const VS = 10;
const state = { t: 'h2o2', V: 0, c: 0.02, x: 0.03 + Math.round(Math.random() * 40) / 1000, rec: null };
const lesson = { answer: 'show', lock: false };
const Veq = () => (state.x * VS * TG[state.t].e) / (5 * state.c);
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 30, ymin: 0, ymax: 1, pad: { l: 50, r: 10, t: 10, b: 26 } });
const sc = $('scene'), sctx = sc.getContext('2d');
function amounts(V) { const nR = (state.x * VS) / 1000, nM = (state.c * V) / 1000, used = Math.min(nR, (nM * 5) / TG[state.t].e); return { red: nR - used, mn: Math.max(0, nM - (nR * TG[state.t].e) / 5) }; }
function drawScene() {
  const r = sc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; sc.width = Math.max(1, r.width * dpr); sc.height = Math.max(1, r.height * dpr); sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, A = amounts(state.V), conc = A.mn / ((VS + state.V) / 1000); sctx.clearRect(0, 0, W, H);
  const bx = W * 0.44, bw = W * 0.12, bt = H * 0.04, bb = H * 0.55, lv = bt + 10 + ((bb - bt - 10) * state.V) / 30;
  sctx.fillStyle = '#7b1f6a'; sctx.fillRect(bx, lv, bw, bb - lv); sctx.strokeStyle = '#5b6672'; sctx.lineWidth = 2; sctx.strokeRect(bx, bt, bw, bb - bt);
  sctx.fillStyle = '#5b6672'; sctx.font = `10px ${Plot.FONT}`; sctx.textAlign = 'left'; for (let v = 0; v <= 30; v += 5) { const y = bt + 10 + ((bb - bt - 10) * v) / 30; sctx.fillRect(bx + bw, y, 6, 1); sctx.fillText(v, bx + bw + 8, y + 3); }
  sctx.beginPath(); sctx.moveTo(bx + bw / 2, bb); sctx.lineTo(bx + bw / 2, bb + 18); sctx.stroke();
  const fx = W * 0.5, fy = H * 0.9, fw = W * 0.36, ft = H * 0.66;
  const a = Math.min(0.85, conc * 2500); sctx.fillStyle = a > 0.01 ? `rgba(160,40,130,${a})` : 'rgba(230,236,240,0.9)';
  sctx.beginPath(); sctx.moveTo(fx - fw * 0.25, ft + 25); sctx.lineTo(fx - fw, fy); sctx.lineTo(fx + fw, fy); sctx.lineTo(fx + fw * 0.25, ft + 25); sctx.closePath(); sctx.fill();
  sctx.strokeStyle = '#5b6672'; sctx.beginPath(); sctx.moveTo(fx - fw * 0.12, ft); sctx.lineTo(fx - fw * 0.12, ft + 15); sctx.lineTo(fx - fw, fy); sctx.lineTo(fx + fw, fy); sctx.lineTo(fx + fw * 0.12, ft + 15); sctx.lineTo(fx + fw * 0.12, ft); sctx.stroke();
  sctx.fillStyle = '#1f2933'; sctx.textAlign = 'center'; sctx.font = `11px ${Plot.FONT}`; sctx.fillText(`${TG[state.t].n.split(' ')[0]} 10.0 mL ＋ 硫酸`, fx, fy + 16);
}
function draw() {
  const hidden = lesson.answer !== 'show', R = amounts(0).red * 1000;
  drawScene();
  plane.setView({ xmin: 0, xmax: 30, ymin: 0, ymax: R * 1.15 }); plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0, xFormat: (v) => `${v} mL`, yFormat: (v) => fmt(v, 2) });
  plane.text('×10⁻³ mol', 0.4, R * 1.1, { size: 11, color: '#5b6672' });
  const pts = [], pm = []; for (let v = 0; v <= state.V + 1e-9; v += 0.05) { const A = amounts(v); pts.push([v, A.red * 1000]); pm.push([v, A.mn * 1000]); }
  plane.poly(pts, { color: COLORS.main, width: 2.5 }); plane.poly(pm, { color: '#a0287f', width: 2.5 });
  if (!hidden) plane.segment(Veq(), 0, Veq(), R * 1.15, { color: 'rgba(208,64,43,0.5)', dash: [5, 4], width: 1.5 });
  if (state.rec !== null) plane.point(state.rec, 0, { r: 6, color: COLORS.red, label: `記録 ${fmt(state.rec, 2)} mL` });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', T = TG[state.t], A = amounts(state.V);
  document.querySelectorAll('#tgtSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.t === state.t); b.disabled = lesson.lock && b.dataset.t !== state.t; });
  $('vR').value = state.V; $('vV').textContent = `${fmt(state.V, 2)} mL`; $('cR').value = state.c; $('cV').textContent = `${fmt(state.c, 3)} mol/L`; $('cR').disabled = lesson.lock;
  const color = A.mn > 1e-9 ? '赤紫色が消えない（MnO₄⁻ が残っている）' : '色が消える（MnO₄⁻ がすぐ反応する）';
  const V = state.rec;
  $('calc').innerHTML = `${T.half}<br>MnO₄⁻ ＋ 8H⁺ ＋ 5e⁻ → Mn²⁺ ＋ 4H₂O<br>今：${color}<br>${V === null ? '終点を記録すると濃度を計算します。' : `記録した終点 ${fmt(V, 2)} mL：<br>${fmt(state.c, 3)} × ${fmt(V, 2)}/1000 × 5 ＝ x × 10.0/1000 × ${T.e}<br>濃度 x ＝ <b></b>`}<br>本当の濃度：<span></span>`;
  if (V !== null) $('calc').querySelector('b').textContent = `${fmt((state.c * V * 5) / (VS * T.e), 4)} mol/L`;
  hideable($('calc').querySelector('span'), `${fmt(state.x, 4)} mol/L（終点 ${fmt(Veq(), 2)} mL）。${T.eq}`, hidden);
  redraw();
}
document.querySelectorAll('#tgtSeg button').forEach((b) => b.addEventListener('click', () => { state.t = b.dataset.t; state.V = 0; state.rec = null; update(); }));
$('vR').addEventListener('input', (e) => { state.V = Number(e.target.value); update(); });
$('cR').addEventListener('input', (e) => { state.c = Number(e.target.value); state.rec = null; update(); });
$('recBtn').addEventListener('click', () => { state.rec = state.V; update(); });
$('zeroBtn').addEventListener('click', () => { state.V = 0; state.rec = null; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('redox-titration', (v, { entered }) => {
  if (entered) { if (TG[v.target]) state.t = v.target; const x = Number(v.x); if (v.x !== null && v.x !== '' && v.x !== undefined && Number.isFinite(x) && x > 0) state.x = x; const c = Number(v.c); if (v.c !== null && v.c !== '' && v.c !== undefined && Number.isFinite(c) && c > 0) state.c = c; state.V = 0; state.rec = null; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
