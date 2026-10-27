'use strict';

/*
 * 浸透と細胞（生物 (1) 細胞と物質の出入り）
 * 体積 V（等張のとき 1）＝ b ＋ (1 − b)·c_in/c_ext（ボイル・ファントホッフの関係、b ＝ 0.3 は水が出入りしない部分）。
 * 等張：植物 0.9％（めやすに合わせた）、赤血球 0.9％。植物は細胞壁で V ≦ 1.05。赤血球は V ＞ 1.7 で溶血（約 0.45％ 以下）。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { cell: 'plant', c: 0.9 };
const lesson = { answer: 'show', lock: false };
const ISO = 0.9, B = 0.3;
const Vraw = (c) => B + (1 - B) * ISO / Math.max(c, 0.02);
const V = (c) => (state.cell === 'plant' ? Math.min(1.05, Vraw(c)) : Vraw(c));
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 3, ymin: 0, ymax: 2.2, pad: { l: 34, r: 10, t: 10, b: 24 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const sc = $('scene'), sctx = sc.getContext('2d');
function drawScene() {
  const hidden = lesson.answer !== 'show';
  const r = sc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; sc.width = Math.max(1, r.width * dpr); sc.height = Math.max(1, r.height * dpr); sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, v = V(state.c), cx = W / 2, cy = H / 2; sctx.fillStyle = `rgba(120,170,230,${0.1 + state.c / 6})`; sctx.fillRect(0, 0, W, H);
  if (hidden) { sctx.fillStyle = COLORS.red; sctx.font = `700 15px ${Plot.FONT}`; sctx.textAlign = 'center'; sctx.fillText('細胞はどうなる？', cx, cy); return; }
  if (state.cell === 'plant') {
    const w = W * 0.7, h = H * 0.45, s = Math.sqrt(Math.min(1, v));
    sctx.strokeStyle = '#4a7a2a'; sctx.lineWidth = 6; sctx.strokeRect(cx - w / 2, cy - h / 2, w, h);
    sctx.fillStyle = 'rgba(200,80,140,0.55)'; sctx.strokeStyle = '#a0306a'; sctx.lineWidth = 2; const pw = (w - 8) * s, ph = (h - 8) * s;
    sctx.beginPath(); if (v >= 0.99) sctx.rect(cx - (w - 8) / 2, cy - (h - 8) / 2, w - 8, h - 8); else sctx.roundRect(cx - pw / 2, cy - ph / 2, pw, ph, Math.min(pw, ph) * 0.4); sctx.fill(); sctx.stroke();
    sctx.fillStyle = '#5a3a6a'; sctx.beginPath(); sctx.arc(cx - pw * 0.25, cy, 7, 0, 7); sctx.fill();
    sctx.fillStyle = '#1f2933'; sctx.font = `12px ${Plot.FONT}`; sctx.textAlign = 'center'; sctx.fillText(v < 0.99 ? '原形質分離（細胞膜が細胞壁からはなれた）' : v > 1.0 ? '水を吸ってはりつめている（膨圧）' : 'ふつうの状態', cx, H - 12);
  } else {
    const burst = Vraw(state.c) > 1.7, R0 = Math.min(W, H) * 0.22, R = R0 * Math.cbrt(Math.min(v, 1.7));
    if (burst) { sctx.strokeStyle = 'rgba(208,64,43,0.5)'; sctx.setLineDash([6, 6]); sctx.lineWidth = 2; sctx.beginPath(); sctx.arc(cx, cy, R, 0, 7); sctx.stroke(); sctx.setLineDash([]); sctx.fillStyle = 'rgba(208,64,43,0.25)'; sctx.fillRect(0, 0, W, H); }
    else { sctx.fillStyle = '#d0402b'; sctx.beginPath(); const n = v < 0.9 ? 14 : 0; for (let k = 0; k <= 72; k++) { const a = (k / 72) * Math.PI * 2, rr = R * (1 + (n ? 0.12 * Math.sin(n * a) * (0.9 - v) * 3 : 0)); k ? sctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : sctx.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } sctx.closePath(); sctx.fill(); if (v < 1.2) { sctx.fillStyle = 'rgba(255,255,255,0.25)'; sctx.beginPath(); sctx.arc(cx, cy, R * 0.45, 0, 7); sctx.fill(); } }
    sctx.fillStyle = '#1f2933'; sctx.font = `12px ${Plot.FONT}`; sctx.textAlign = 'center'; sctx.fillText(burst ? '溶血（膜が破れて中身が出た）' : v < 0.95 ? '縮んで、しわしわになった' : v > 1.1 ? 'ふくらんで、まるくなった' : 'ふつうの形（中央がくぼんだ円盤）', cx, H - 12);
  }
}
function draw() {
  const hidden = lesson.answer !== 'show';
  drawScene();
  plane.begin(); plane.rect(0, 0, ISO, 2.2, { fill: 'rgba(31,122,209,0.05)' }); plane.grid(); plane.axes({ ox: 0, oy: 0, xFormat: (v) => `${v}%`, yFormat: (v) => fmt(v, 1) });
  plane.segment(ISO, 0, ISO, 2.2, { color: 'rgba(47,154,74,0.6)', dash: [5, 4], width: 1.5 }); plane.text('等張', ISO + 0.03, 2.1, { size: 11, color: '#2f9a4a' });
  sketch.draw();
  if (!hidden) { plane.func((c) => (state.cell === 'rbc' && Vraw(c) > 1.7 ? NaN : V(c)), { color: COLORS.main, width: 2.5, from: 0.05, to: 3 }); if (state.cell === 'rbc') { const cb = (ISO * (1 - B)) / (1.7 - B); plane.segment(cb, 0, cb, 2.2, { color: 'rgba(208,64,43,0.5)', dash: [4, 3], width: 1.5 }); plane.text('溶血', cb - 0.02, 2.1, { size: 11, color: COLORS.red, align: 'right' }); } }
  plane.point(state.c, hidden ? 0.05 : Math.min(2.2, V(state.c)), { r: 6, color: COLORS.warm });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', v = V(state.c);
  document.querySelectorAll('#cellSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.c === state.cell); b.disabled = lesson.lock && b.dataset.c !== state.cell; });
  $('cR').value = state.c; $('cV').textContent = `${fmt(state.c, 2)}%`;
  const kind = Math.abs(state.c - ISO) < 0.03 ? '等張液' : state.c > ISO ? '高張液' : '低張液';
  $('calc').innerHTML = `外の液：${kind}<br>水の動き：<b></b><br>体積（等張のときを 1）：<span></span>`;
  hideable($('calc').querySelector('b'), kind === '等張液' ? '出入りがつりあう' : kind === '高張液' ? '細胞の中 → 外へ出る' : '外 → 細胞の中へ入る', hidden);
  hideable($('calc').querySelector('span'), state.cell === 'rbc' && Vraw(state.c) > 1.7 ? '破れた（溶血）' : fmt(v, 2) + (state.cell === 'plant' && Vraw(state.c) > 1.05 ? '（細胞壁でそれ以上ふくらまない）' : ''), hidden);
  redraw();
}
document.querySelectorAll('#cellSeg button').forEach((b) => b.addEventListener('click', () => { state.cell = b.dataset.c; sketch.clear(); update(); }));
$('cR').addEventListener('input', (e) => { state.c = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('osmosis-cell', (v, { entered }) => {
  if (entered) { if (v.cell === 'plant' || v.cell === 'rbc') state.cell = v.cell; const c = Number(v.c); if (v.c !== null && v.c !== '' && v.c !== undefined && Number.isFinite(c)) state.c = c; if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});
