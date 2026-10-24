'use strict';

/*
 * 柱・錐・球の体積と表面積（中1 B(2) 空間図形）
 * 立体の寸法を無段階で変えると、体積と表面積を求める（π を使った形）。立体はドラッグで回せる。
 * 錐の体積が柱の 1/3 であることを、同じ底面・高さの錐の容器で水を入れて確かめる。球は外接する円柱の 2/3。
 */

const { hideable, fmt } = window.Plot;
const S3 = window.Solid3D;
const $ = (id) => document.getElementById(id);
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
function piForm(k) {
  for (let d = 1; d <= 600; d++) {
    const n = Math.round(k * d);
    if (Math.abs(k * d - n) < 1e-7) { const g = gcd(n, d), nn = n / g, dd = d / g; return `${dd === 1 ? (nn === 1 ? '' : nn) : `<span class="frac"><span>${nn}</span><span>${dd}</span></span>`}π`; }
  }
  return `${fmt(k, 4)}π`;
}
const f = (x) => fmt(x, 3);

const SHAPES = {
  box: { name: '直方体', params: [['a', '縦', 4], ['b', '横', 6], ['h', '高さ', 3]] },
  tri: { name: '三角柱（底面は直角三角形）', params: [['a', '底面の直角をはさむ辺 1', 3], ['b', '底面の直角をはさむ辺 2', 4], ['h', '高さ', 6]] },
  cyl: { name: '円柱', params: [['r', '底面の半径', 3], ['h', '高さ', 5]] },
  pyr: { name: '正四角錐', params: [['a', '底面の1辺', 6], ['h', '高さ', 4]] },
  cone: { name: '円錐', params: [['r', '底面の半径', 3], ['h', '高さ', 4]] },
  sphere: { name: '球', params: [['r', '半径', 3]] },
};
const state = { shape: 'cone', p: { box: { a: 4, b: 6, h: 3 }, tri: { a: 3, b: 4, h: 6 }, cyl: { r: 3, h: 5 }, pyr: { a: 6, h: 4 }, cone: { r: 3, h: 4 }, sphere: { r: 3 } }, water: 0 };
const lesson = { answer: 'show', shapeLock: false, valLock: false };

function calc() {
  const p = state.p[state.shape];
  switch (state.shape) {
    case 'box': return { V: [`${f(p.a)} × ${f(p.b)} × ${f(p.h)}`, f(p.a * p.b * p.h)], S: [`2 × (${f(p.a)}×${f(p.b)} ＋ ${f(p.b)}×${f(p.h)} ＋ ${f(p.h)}×${f(p.a)})`, f(2 * (p.a * p.b + p.b * p.h + p.h * p.a))], base: f(p.a * p.b) };
    case 'tri': { const c = Math.hypot(p.a, p.b), B = (p.a * p.b) / 2; return { V: [`底面積 × 高さ ＝ ½×${f(p.a)}×${f(p.b)} × ${f(p.h)}`, f(B * p.h)], S: [`底面積 × 2 ＋ 側面積 ＝ ${f(B)}×2 ＋ (${f(p.a)} ＋ ${f(p.b)} ＋ ${f(c)}) × ${f(p.h)}`, f(2 * B + (p.a + p.b + c) * p.h)], base: f(B), note: `斜辺 ＝ √(${f(p.a)}² ＋ ${f(p.b)}²) ＝ ${f(c)}` }; }
    case 'cyl': return { V: [`π${f(p.r)}² × ${f(p.h)}`, piForm(p.r * p.r * p.h)], S: [`底面積 × 2 ＋ 側面積 ＝ π${f(p.r)}² × 2 ＋ 2π${f(p.r)} × ${f(p.h)}`, piForm(2 * p.r * p.r + 2 * p.r * p.h)], base: piForm(p.r * p.r), note: '側面は、たて ＝ 高さ、横 ＝ 底面の円周 の長方形' };
    case 'pyr': { const s = Math.hypot(p.h, p.a / 2); return { V: [`⅓ × 底面積 × 高さ ＝ ⅓ × ${f(p.a)}² × ${f(p.h)}`, f((p.a * p.a * p.h) / 3)], S: [`底面積 ＋ 側面積 ＝ ${f(p.a)}² ＋ 4 × ½ × ${f(p.a)} × ${f(s)}`, f(p.a * p.a + 2 * p.a * s)], base: f(p.a * p.a), note: `側面の三角形の高さ ＝ √(${f(p.h)}² ＋ ${f(p.a / 2)}²) ＝ ${f(s)}` }; }
    case 'cone': { const l = Math.hypot(p.r, p.h); return { V: [`⅓ × π${f(p.r)}² × ${f(p.h)}`, piForm((p.r * p.r * p.h) / 3)], S: [`底面積 ＋ 側面積 ＝ π${f(p.r)}² ＋ π × ${f(l)} × ${f(p.r)}`, Number.isInteger(Math.round(l * 1e6) / 1e6) ? piForm(p.r * p.r + l * p.r) : `${fmt(p.r * p.r + l * p.r, 3)}π`], base: piForm(p.r * p.r), note: `母線 ℓ ＝ √(${f(p.r)}² ＋ ${f(p.h)}²) ＝ ${f(l)}。側面（おうぎ形）の面積 ＝ πℓr` }; }
    default: return { V: [`<span class="frac"><span>4</span><span>3</span></span>π × ${f(p.r)}³`, piForm((4 * p.r ** 3) / 3)], S: [`4π × ${f(p.r)}²`, piForm(4 * p.r * p.r)], note: `外接する円柱（半径 ${f(p.r)}、高さ ${f(2 * p.r)}）の体積 ${piForm(2 * p.r ** 3)} の ⅔` };
  }
}

const view = new S3.View($('view'), { yaw: 30, pitch: 22, onChange: () => draw() });
function draw() {
  const p = state.p[state.shape];
  let m, size;
  const N = 48;
  switch (state.shape) {
    case 'box': m = S3.shapes.box(p.a, p.b, p.h); size = Math.hypot(p.a, p.b, p.h) / 2; break;
    case 'tri': m = S3.mesh([[0, 0, 0], [p.a, 0, 0], [0, p.b, 0], [0, 0, p.h], [p.a, 0, p.h], [0, p.b, p.h]].map(([x, y, z]) => [x - p.a / 3, y - p.b / 3, z]), [[0, 1, 2], [3, 4, 5], [0, 1, 4, 3], [1, 2, 5, 4], [2, 0, 3, 5]]); size = Math.hypot(p.a, p.b, p.h) / 2; break;
    case 'cyl': m = S3.shapes.prism(N, p.r, p.h); size = Math.hypot(p.r * 2, p.h) / 2; break;
    case 'pyr': m = S3.shapes.pyramid(4, p.a / Math.SQRT2, p.h); size = Math.hypot(p.a, p.h) / 1.6; break;
    case 'cone': m = S3.shapes.pyramid(N, p.r, p.h); size = Math.hypot(p.r * 2, p.h) / 2; break;
    default: m = S3.shapes.sphere(p.r); size = p.r * 1.1;
  }
  const isCone = state.shape === 'cone' || state.shape === 'pyr';
  const h = state.shape === 'sphere' ? 2 * p.r : p.h;
  view.begin(size * 1.25, [0, 0, h / 2]);
  // 錐のときは、同じ底面・高さの柱をうすくかいて水を入れる
  if (isCone) {
    const pm = state.shape === 'cone' ? S3.shapes.prism(N, p.r, p.h) : S3.shapes.prism(4, p.a / Math.SQRT2, p.h);
    if (state.water > 0) {
      const wl = Math.min(1, state.water / 3) * p.h;
      const wm = state.shape === 'cone' ? S3.shapes.prism(N, p.r, wl) : S3.shapes.prism(4, p.a / Math.SQRT2, wl);
      view.drawMesh(wm, { fill: 'rgba(31,122,209,0.18)', stroke: 'rgba(31,122,209,0.6)', width: 1.2, hidden: 'none' });
    }
    view.drawMesh(pm, { fill: null, stroke: 'rgba(91,102,114,0.6)', width: 1.2, hiddenStroke: 'rgba(91,102,114,0.3)' });
  }
  view.drawMesh(m, { fill: 'rgba(226,112,58,0.16)', stroke: '#1f2933' });
  // 寸法
  if (state.shape === 'cyl' || state.shape === 'cone') {
    view.line([0, 0, 0], [p.r, 0, 0], { color: '#d0402b', width: 2 });
    view.text(`r ＝ ${f(p.r)}`, [p.r / 2, 0, 0], { dy: 14, color: '#d0402b', bold: true, align: 'center' });
    view.line([0, 0, 0], [0, 0, p.h], { color: '#23885b', width: 2, dash: [5, 4] });
    view.text(`h ＝ ${f(p.h)}`, [0, 0, p.h / 2], { dx: 8, color: '#23885b', bold: true });
  } else if (state.shape === 'pyr') {
    view.line([0, 0, 0], [0, 0, p.h], { color: '#23885b', width: 2, dash: [5, 4] });
    view.text(`h ＝ ${f(p.h)}`, [0, 0, p.h / 2], { dx: 8, color: '#23885b', bold: true });
  } else if (state.shape === 'sphere') {
    view.line([0, 0, p.r], [p.r, 0, p.r], { color: '#d0402b', width: 2 });
    view.text(`r ＝ ${f(p.r)}`, [p.r / 2, 0, p.r], { dy: -10, color: '#d0402b', bold: true, align: 'center' });
  }
}

let built = null;
function build() {
  const sh = SHAPES[state.shape];
  $('params').innerHTML = sh.params.map(([k, label]) => `<div class="label">${label}</div><div class="slider"><span class="name">${k}</span><input type="range" id="p-${k}" min="0.5" max="12" step="0.5" aria-label="${label}"><span class="val" id="pv-${k}"></span></div>`).join('');
  for (const [k] of sh.params) { Plot.enhanceRange($(`p-${k}`)); $(`p-${k}`).addEventListener('input', (e) => { state.p[state.shape][k] = Number(e.target.value); update(); }); }
}
function update() {
  if (built !== state.shape) { build(); built = state.shape; state.water = 0; }
  const p = state.p[state.shape], hidden = lesson.answer !== 'show';
  document.querySelectorAll('#shapeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.s === state.shape); b.disabled = lesson.shapeLock && b.dataset.s !== state.shape; });
  for (const [k] of SHAPES[state.shape].params) { $(`p-${k}`).value = p[k]; $(`p-${k}`).disabled = lesson.valLock; $(`pv-${k}`).textContent = f(p[k]); }
  const c = calc();
  $('calc').innerHTML = (c.base ? `<span class="k">底面積</span><b></b>` : '')
    + `<span class="k">体積</span>${c.V[0]} ＝ <b></b>`
    + `<span class="k">表面積</span>${c.S[0]} ＝ <b></b>`
    + (c.note ? `<span class="k">メモ</span><span style="font-size:0.95rem">${c.note}</span>` : '');
  const bs = [...$('calc').querySelectorAll('b')];
  const vals = (c.base ? [c.base] : []).concat([c.V[1], c.S[1]]);
  bs.forEach((b, i) => hideable(b, vals[i], hidden));
  const isCone = state.shape === 'cone' || state.shape === 'pyr';
  $('waterRow').hidden = !isCone;
  $('pourInfo').textContent = isCone ? `${state.water} 回入れた${state.water >= 3 ? '（いっぱい！）' : ''}` : '';
  $('pourBtn').disabled = state.water >= 3;
  draw();
}

document.querySelectorAll('#shapeSeg button').forEach((b) => b.addEventListener('click', () => { state.shape = b.dataset.s; update(); }));
$('pourBtn').addEventListener('click', () => { state.water = Math.min(3, state.water + 1); update(); });
$('emptyBtn').addEventListener('click', () => { state.water = 0; update(); });
new ResizeObserver(() => draw()).observe(document.querySelector('.sim'));
update();

window.Steps.init('solid-volume', (v, { entered }) => {
  if (entered) {
    if (v.shape && SHAPES[v.shape]) state.shape = v.shape;
    const p = state.p[state.shape];
    for (const k of ['a', 'b', 'r', 'h']) { const n = Number(v[k]); if (k in p && v[k] !== null && v[k] !== '' && Number.isFinite(n) && n > 0) p[k] = Math.min(12, n); }
    state.water = 0;
    built = null;
  }
  lesson.shapeLock = !!v.shapeLock;
  lesson.valLock = !!v.valLock;
  lesson.answer = v.answer;
  update();
});
