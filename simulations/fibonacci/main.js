'use strict';

/*
 * フィボナッチ数列と黄金比（数B (1) 数列）
 * aₙ₊₂ ＝ aₙ₊₁ ＋ aₙ。比 aₙ₊₁/aₙ → φ ＝ (1 ＋ √5)/2。らせんは 1 辺 aₖ の正方形を回りながらならべ、四分円をつなぐ（12 個まで）。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const PHI = (1 + Math.sqrt(5)) / 2;
const state = { n: 12, a: 1, b: 1 };
const lesson = { answer: 'show', lock: false };
const rp = new Plane($('ratio'), { equal: false, xmin: 1, xmax: 30, ymin: 0.5, ymax: 2.6, pad: { l: 40, r: 10, t: 8, b: 24 } });
function seq() { const s = [state.a, state.b]; while (s.length < state.n) s.push(s[s.length - 1] + s[s.length - 2]); return s.slice(0, state.n); }
function drawSpiral() {
  const c = $('spiral'), r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  c.width = Math.max(1, r.width * dpr); c.height = Math.max(1, r.height * dpr);
  const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, s = seq().slice(0, 12);
  x.clearRect(0, 0, W, H);
  // 正方形を右・上・左・下の順に、それまでの長方形にくっつけていく
  let box = { x0: 0, y0: 0, x1: s[0], y1: s[0] };
  const sq = [{ x: 0, y: 0, s: s[0], dir: 0 }];
  for (let i = 1; i < s.length; i++) {
    const d = i % 4, k = s[i];
    const q = d === 1 ? { x: box.x1, y: box.y0 } : d === 2 ? { x: box.x0, y: box.y1 } : d === 3 ? { x: box.x0 - k, y: box.y0 } : { x: box.x0, y: box.y0 - k };
    sq.push({ ...q, s: k, dir: d });
    box = { x0: Math.min(box.x0, q.x), y0: Math.min(box.y0, q.y), x1: Math.max(box.x1, q.x + k), y1: Math.max(box.y1, q.y + k) };
  }
  const sc = Math.min((W - 10) / (box.x1 - box.x0), (H - 10) / (box.y1 - box.y0)), X = (v) => 5 + (v - box.x0) * sc, Y = (v) => H - 5 - (v - box.y0) * sc;
  sq.forEach((q, i) => {
    x.fillStyle = `hsla(${(i * 40) % 360},70%,75%,0.55)`; x.strokeStyle = '#1f2933'; x.lineWidth = 1;
    x.fillRect(X(q.x), Y(q.y + q.s), q.s * sc, q.s * sc); x.strokeRect(X(q.x), Y(q.y + q.s), q.s * sc, q.s * sc);
    if (q.s * sc > 16) { x.fillStyle = '#1f2933'; x.font = `${Math.min(18, q.s * sc * 0.3)}px ${Plot.FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(q.s), X(q.x + q.s / 2), Y(q.y + q.s / 2)); }
    // 四分円：中心は正方形の、前の正方形に接する側の角
    const cs = [[q.x + q.s, q.y + q.s, Math.PI, 1.5 * Math.PI], [q.x, q.y + q.s, 1.5 * Math.PI, 2 * Math.PI], [q.x, q.y, 0, Math.PI / 2], [q.x + q.s, q.y, Math.PI / 2, Math.PI]][q.dir];
    x.strokeStyle = '#d0402b'; x.lineWidth = 2.5; x.beginPath(); x.arc(X(cs[0]), Y(cs[1]), q.s * sc, -cs[3], -cs[2]); x.stroke();
  });
}
function draw() {
  drawSpiral();
  const s = seq(), hidden = lesson.answer !== 'show';
  rp.setView({ xmin: 1, xmax: Math.max(5, state.n - 1), ymin: 0.5, ymax: Math.max(2.6, ...s.slice(1).map((v, i) => v / s[i] + 0.2)) });
  rp.begin(); rp.grid(); rp.axes({ ox: 1, oy: 0.5 });
  if (!hidden) { rp.func(() => PHI, { color: COLORS.red, width: 2, dash: [6, 4] }); rp.text(`φ ＝ ${fmt(PHI, 4)}`, rp.r.xmax, PHI, { dx: -4, dy: -10, align: 'right', size: 12, bold: true, color: COLORS.red }); }
  const pts = s.slice(1).map((v, i) => [i + 1, v / s[i]]);
  rp.poly(pts, { color: COLORS.main, width: 2 });
  pts.forEach(([x, y]) => rp.point(x, y, { r: 3.5, color: COLORS.main }));
}
const redraw = redrawer(draw);
function update() {
  const s = seq(), hidden = lesson.answer !== 'show', n = s.length;
  for (const [id, k] of [['nR', 'n'], ['aR', 'a'], ['bR', 'b']]) { $(id).value = state[k]; $(id.replace('R', 'V')).textContent = state[k]; $(id).disabled = lesson.lock && k !== 'n'; }
  $('seq').textContent = s.join(', ');
  const last = s[n - 1] / s[n - 2];
  $('calc').innerHTML = `a<sub>${n}</sub> ＝ ${s[n - 1]}<br>a<sub>${n}</sub> ÷ a<sub>${n - 1}</sub> ＝ ${s[n - 1]} ÷ ${s[n - 2]} ＝ ${fmt(last, 6)}<br>黄金比 φ ＝ (1 ＋ √5) ÷ 2 ＝ <b></b><br>差：${fmt(Math.abs(last - PHI), 8)}${state.a === 1 && state.b === 1 ? `<br>ビネの公式：(φ<sup>${n}</sup> − ψ<sup>${n}</sup>) ÷ √5 ＝ <span></span>` : ''}`;
  hideable($('calc').querySelector('b'), fmt(PHI, 6), hidden);
  if ($('calc').querySelector('span')) hideable($('calc').querySelector('span'), fmt((PHI ** n - ((1 - Math.sqrt(5)) / 2) ** n) / Math.sqrt(5), 3), hidden);
  redraw();
}
for (const [id, k] of [['nR', 'n'], ['aR', 'a'], ['bR', 'b']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('fibonacci', (v, { entered }) => {
  if (entered) for (const [k, key, lo, hi] of [['n', 'n', 2, 30], ['a1', 'a', 1, 10], ['a2', 'b', 1, 10]]) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[key] = Math.max(lo, Math.min(hi, Math.round(x))); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
