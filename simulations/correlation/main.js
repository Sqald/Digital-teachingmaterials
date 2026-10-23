'use strict';

/*
 * 散布図と相関係数（数学Ⅰ (4) データの分析）
 * 相関係数 r ＝ s_xy ÷ (s_x × s_y)。平均の線で4つに分けると、右上・左下の点は r を大きく（正に）、
 * 左上・右下の点は小さく（負に）するはたらきをする。はずれ値1つで r が大きく変わることもある。
 */

const { Plane, draggable, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

// 例のデータ（数学と理科のテストの点数など）
function gen(seed, n, rho, extra) {
  const r = window.Stats.rng(seed);
  const pts = [];
  for (let i = 0; i < n; i++) {
    const z1 = window.Stats.normal(r, 0, 1), z2 = window.Stats.normal(r, 0, 1);
    const x = 55 + 15 * z1;
    const y = 55 + 15 * (rho * z1 + Math.sqrt(1 - rho * rho) * z2);
    pts.push({ x: Math.max(5, Math.min(95, Math.round(x))), y: Math.max(5, Math.min(95, Math.round(y))) });
  }
  if (extra) pts.push(...extra);
  return pts;
}
const SETS = {
  strong: { name: '数学と理科のテスト（強い正の相関）', make: () => gen(3, 24, 0.9) },
  weak: { name: '数学と国語のテスト（弱い正の相関）', make: () => gen(5, 24, 0.45) },
  none: { name: '身長と数学のテスト（相関がほとんどない）', make: () => gen(8, 24, 0) },
  neg: { name: 'ゲームの時間と勉強時間（負の相関）', make: () => gen(11, 24, -0.8) },
  outlier: { name: '相関がない中に、はずれ値が1つ', make: () => gen(8, 20, 0, [{ x: 96, y: 95 }]) },
};

const state = { set: 'strong', pts: SETS.strong.make(), tool: 'add', mean: false, reg: false, guess: 0 };
const lesson = { answer: 'show' };

const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 100, ymin: 0, ymax: 100, xStep: 10, yStep: 10, xLabel: 'x', yLabel: 'y', pad: { l: 36, r: 14, t: 18, b: 26 } });

function statsOf(pts) {
  const n = pts.length;
  const mx = pts.reduce((s, p) => s + p.x, 0) / n, my = pts.reduce((s, p) => s + p.y, 0) / n;
  let sxx = 0, syy = 0, sxy = 0;
  for (const p of pts) { sxx += (p.x - mx) ** 2; syy += (p.y - my) ** 2; sxy += (p.x - mx) * (p.y - my); }
  const r = sxx && syy ? sxy / Math.sqrt(sxx * syy) : NaN;
  return { n, mx, my, sx: Math.sqrt(sxx / n), sy: Math.sqrt(syy / n), cov: sxy / n, r, slope: sxx ? sxy / sxx : NaN };
}

function draw() {
  plane.begin();
  const s = statsOf(state.pts);
  if (state.mean && s.n >= 2) {
    plane.rect(s.mx, s.my, 100, 100, { fill: 'rgba(208,64,43,0.08)' });
    plane.rect(0, 0, s.mx, s.my, { fill: 'rgba(208,64,43,0.08)' });
    plane.rect(0, s.my, s.mx, 100, { fill: 'rgba(31,122,209,0.08)' });
    plane.rect(s.mx, 0, 100, s.my, { fill: 'rgba(31,122,209,0.08)' });
  }
  plane.grid();
  plane.axes();
  if (state.mean && s.n >= 2) {
    plane.segment(s.mx, 0, s.mx, 100, { color: COLORS.soft, width: 1.5, dash: [6, 4] });
    plane.segment(0, s.my, 100, s.my, { color: COLORS.soft, width: 1.5, dash: [6, 4] });
    plane.text('x の平均', s.mx, 100, { dx: 4, dy: 10, size: 12, color: COLORS.soft });
    plane.text('y の平均', 100, s.my, { dx: -4, dy: -10, align: 'right', size: 12, color: COLORS.soft });
  }
  if (state.reg && s.n >= 2 && Number.isFinite(s.slope)) plane.func((x) => s.my + s.slope * (x - s.mx), { color: COLORS.warm, width: 2.5 });
  for (const p of state.pts) {
    const pos = (p.x - s.mx) * (p.y - s.my) > 0;
    plane.point(p.x, p.y, { r: 6, color: state.mean ? (pos ? COLORS.red : COLORS.main) : COLORS.main, ring: '#fff' });
  }
}
const redraw = redrawer(draw);

function describe(r) {
  const a = Math.abs(r);
  if (!Number.isFinite(r)) return '−';
  if (a < 0.2) return 'ほとんど相関がない';
  const kind = r > 0 ? '正' : '負';
  return a >= 0.7 ? `強い${kind}の相関` : a >= 0.4 ? `${kind}の相関` : `弱い${kind}の相関`;
}

function update() {
  $('setSel').value = state.set;
  document.querySelectorAll('#toolSeg button').forEach((b) => b.classList.toggle('active', b.dataset.tool === state.tool));
  $('meanChk').checked = state.mean;
  $('regChk').checked = state.reg;
  $('guessRange').value = state.guess;
  $('guessVal').textContent = fmt(state.guess, 1);
  const s = statsOf(state.pts);
  const hidden = lesson.answer !== 'show';
  $('readout').innerHTML = `点の数 ${s.n}<br>x の平均 ${fmt(s.mx, 1)}　y の平均 ${fmt(s.my, 1)}<br>相関係数 r ＝ <b></b>`;
  hideable($('readout').querySelector('b'), `${fmt(s.r, 2)}（${describe(s.r)}）`, hidden);
  $('guessOut').innerHTML = hidden ? `予想 ${fmt(state.guess, 1)}` : `予想 ${fmt(state.guess, 1)}　本当の値 ${fmt(s.r, 2)}　差 ${fmt(Math.abs(state.guess - s.r), 2)}`;
  redraw();
}

// ---------- 操作 ----------
for (const [id, d] of Object.entries(SETS)) {
  const o = document.createElement('option');
  o.value = id;
  o.textContent = d.name;
  $('setSel').append(o);
}
$('setSel').addEventListener('change', (e) => { state.set = e.target.value; state.pts = SETS[state.set].make(); update(); });
document.querySelectorAll('#toolSeg button').forEach((b) => b.addEventListener('click', () => { state.tool = b.dataset.tool; update(); }));
$('meanChk').addEventListener('change', (e) => { state.mean = e.target.checked; update(); });
$('regChk').addEventListener('change', (e) => { state.reg = e.target.checked; update(); });
$('guessRange').addEventListener('input', (e) => { state.guess = Number(e.target.value); update(); });

const clamp = (v) => Math.max(1, Math.min(99, Math.round(v)));
const near = (p) => {
  let best = -1, bd = 14;
  state.pts.forEach((q, i) => { const d = plane.distPx(p, q.x, q.y); if (d < bd) { bd = d; best = i; } });
  return best;
};
// 何もないところを押すと点を加える／消すモードでは点を消す（ドラッグより先に判定する）
$('plane').addEventListener('pointerdown', (e) => {
  if (lesson.lock) return;
  const p = plane.eventPos(e);
  const i = near(p);
  if (state.tool === 'del') {
    if (i >= 0 && state.pts.length > 3) { state.pts.splice(i, 1); update(); }
    e.stopImmediatePropagation();
    return;
  }
  if (i < 0 && p.x > 0 && p.x < 100 && p.y > 0 && p.y < 100) { state.pts.push({ x: clamp(p.x), y: clamp(p.y) }); update(); }
}, true);
draggable(plane, Array.from({ length: 80 }, (_, i) => ({
  get: () => state.pts[i] || { x: 1e9, y: 1e9 },
  set: (x, y) => { if (state.pts[i]) state.pts[i] = { x: clamp(x), y: clamp(y) }; },
  enabled: () => i < state.pts.length && state.tool === 'add' && !lesson.lock,
})), () => update());

new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('correlation', (v, { entered }) => {
  if (entered) {
    if (v.set && SETS[v.set]) { state.set = v.set; state.pts = SETS[v.set].make(); }
    state.mean = !!v.mean;
    state.reg = !!v.reg;
    state.guess = 0;
  }
  lesson.lock = !!v.lock;
  $('setSel').disabled = !!v.lock;
  lesson.answer = v.answer;
  update();
});
