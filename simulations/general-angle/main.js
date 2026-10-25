'use strict';

/*
 * 一般角と三角関数の値（数Ⅱ (4) 三角関数）
 * 単位円上の点 (cos θ, sin θ)。tan θ は動径（の延長）と直線 x ＝ 1 の交点の y 座標。
 * きりのよい角は √ を使った値も出す。回った量はらせんでかく（1 周ごとに半径を少し変える）。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { deg: 210, tan: true };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -1.8, xmax: 1.8, ymin: -1.8, ymax: 1.8 });
const rad = (d) => (d * Math.PI) / 180;
const EX = { 0: ['0', '1', '0'], 30: ['1/2', '√3/2', '1/√3'], 45: ['1/√2', '1/√2', '1'], 60: ['√3/2', '1/2', '√3'], 90: ['1', '0', 'なし'] };
// きりのよい角：基準の角（0〜90°）の値に、符号をつける
function exact(d) {
  const m = ((d % 360) + 360) % 360, r180 = m % 180, ref = Math.min(r180, 180 - r180);
  const row = EX[Math.round(ref)];
  if (!row || Math.abs(ref - Math.round(ref)) > 1e-9) return null;
  const sv = Math.sin(rad(m)), cv = Math.cos(rad(m));
  const sgn = (str, v) => (Math.abs(v) < 1e-9 ? '0' : `${v < 0 ? '−' : ''}${str}`);
  return { sin: sgn(row[0], sv), cos: sgn(row[1], cv), tan: Math.abs(cv) < 1e-9 ? 'なし' : sgn(row[2], sv / cv) };
}
draggable(plane, [{ get: () => ({ x: Math.cos(rad(state.deg)), y: Math.sin(rad(state.deg)) }), set: (x, y) => { if (lesson.lock) return; const a = (Math.atan2(y, x) * 180) / Math.PI, cur = ((state.deg % 360) + 360) % 360; let d = a - cur; if (d > 180) d -= 360; if (d < -180) d += 360; state.deg = Math.max(-720, Math.min(720, Math.round(state.deg + d))); update(); } }], () => {});
function draw() {
  const t = rad(state.deg), c = Math.cos(t), s = Math.sin(t), hidden = lesson.answer !== 'show';
  plane.begin(); plane.grid(); plane.axes();
  plane.circle(0, 0, 1, { color: COLORS.ink, width: 2 });
  // らせん
  const pts = [], n = Math.abs(t), sg = Math.sign(t);
  for (let a = 0; a <= n + 1e-9; a += 0.02) { const rr = 0.18 + 0.06 * (a / (2 * Math.PI)); pts.push([rr * Math.cos(sg * a), rr * Math.sin(sg * a)]); }
  plane.poly(pts, { color: COLORS.warm, width: 2.5 });
  if (pts.length > 2) { const [x1, y1] = pts[pts.length - 2], [x2, y2] = pts[pts.length - 1]; plane.vector(x1, y1, x2, y2, { color: COLORS.warm, width: 2.5, head: 9 }); }
  if (state.tan && Math.abs(c) > 1e-6) { const T = s / c; plane.segment(1, -1.8, 1, 1.8, { color: 'rgba(138,79,209,0.4)', width: 1.5 }); if (Math.abs(T) < 1.8) { plane.segment(0, 0, 1, T, { color: 'rgba(138,79,209,0.6)', width: 1.5, dash: [4, 4] }); if (!hidden) plane.point(1, T, { r: 5, color: COLORS.third, label: `tan ${fmt(T, 3)}` }); } }
  plane.segment(0, 0, c, s, { color: COLORS.ink, width: 3 });
  if (!hidden) { plane.segment(c, 0, c, s, { color: COLORS.red, width: 3 }); plane.segment(0, 0, c, 0, { color: COLORS.main, width: 3 }); }
  plane.point(c, s, { r: 7, color: COLORS.ink, label: hidden ? 'P' : `P(${fmt(c, 3)}, ${fmt(s, 3)})` });
}
const redraw = redrawer(draw);
function update() {
  const t = rad(state.deg), c = Math.cos(t), s = Math.sin(t), hidden = lesson.answer !== 'show', e = exact(state.deg), m = ((state.deg % 360) + 360) % 360;
  $('tR').value = state.deg; $('tV').textContent = `${state.deg}°`; $('tR').disabled = lesson.lock; $('tanChk').checked = state.tan;
  const q = m === 0 || m === 90 || m === 180 || m === 270 ? 0 : Math.floor(m / 90) + 1;
  $('calc').innerHTML = `${state.deg}° ＝ ${m}° ＋ 360° × (${(state.deg - m) / 360})${q ? `（第 ${q} 象限）` : '（軸の上）'}<br>sin θ ＝ <b></b><br>cos θ ＝ <span></span><br>tan θ ＝ <i></i>`;
  const bs = $('calc').querySelectorAll('b, span, i');
  hideable(bs[0], e ? `${e.sin}（${fmt(s, 4)}）` : fmt(s, 4), hidden);
  hideable(bs[1], e ? `${e.cos}（${fmt(c, 4)}）` : fmt(c, 4), hidden);
  hideable(bs[2], Math.abs(c) < 1e-9 ? 'なし（x ＝ 0）' : e ? `${e.tan}（${fmt(s / c, 4)}）` : fmt(s / c, 4), hidden);
  $('tbl').innerHTML = `<tr><th></th><th>第 1</th><th>第 2</th><th>第 3</th><th>第 4</th></tr>` + [['sin', '＋', '＋', '−', '−'], ['cos', '＋', '−', '−', '＋'], ['tan', '＋', '−', '＋', '−']].map(([n, ...v]) => `<tr><th>${n}</th>${v.map((x, i) => `<td class="${i + 1 === q ? 'cur' : ''}">${x}</td>`).join('')}</tr>`).join('');
  redraw();
}
$('tR').addEventListener('input', (e) => { state.deg = Number(e.target.value); update(); });
$('p360').addEventListener('click', () => { state.deg = Math.min(720, state.deg + 360); update(); });
$('m360').addEventListener('click', () => { state.deg = Math.max(-720, state.deg - 360); update(); });
$('tanChk').addEventListener('change', (e) => { state.tan = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('general-angle', (v, { entered }) => {
  if (entered) { const d = Number(v.deg); if (v.deg !== null && v.deg !== '' && Number.isFinite(d)) state.deg = Math.max(-720, Math.min(720, Math.round(d))); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
