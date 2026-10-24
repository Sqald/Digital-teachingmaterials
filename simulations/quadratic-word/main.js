'use strict';

/*
 * 二次方程式の利用（中3 A(3) 二次方程式）
 * 横 W m・たて H m の土地に、はば x m の道をつくる。道を土地のはしに寄せると、残りは
 * (W − x)(H − x)（たてと横に1本ずつ）、(W − 2x)(H − 2x)（まわりを1周）の長方形になる。
 * x を無段階で動かして面積が S になる所をさがし、方程式を解いた2つの解のうち問題に合う方を選ぶ。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { mode: 'cross', W: 20, H: 12, S: 180, x: 1 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -2, xmax: 32, ymin: -2, ymax: 22 });
const mini = new Plane($('mini'), { equal: false, xmin: 0, xmax: 10, ymin: 0, ymax: 300, pad: { l: 44, r: 12, t: 12, b: 24 }, xLabel: 'x', yLabel: '面積' });
const k = () => (state.mode === 'cross' ? 1 : 2);
const rest = (x) => (state.W - k() * x) * (state.H - k() * x);
const xMax = () => Math.min(state.W, state.H) / k();

function roots() {
  // (W − kx)(H − kx) ＝ S → k²x² − k(W＋H)x ＋ WH − S ＝ 0
  const K = k(), A = K * K, B = -K * (state.W + state.H), C = state.W * state.H - state.S, D = B * B - 4 * A * C;
  if (D < 0) return { A, B, C, D, xs: [] };
  return { A, B, C, D, xs: [(-B - Math.sqrt(D)) / (2 * A), (-B + Math.sqrt(D)) / (2 * A)] };
}

function draw() {
  const { W, H, x } = state;
  plane.setView({ xmin: -2, xmax: W + 2, ymin: -2.5, ymax: H + 1.5 });
  plane.begin();
  plane.rect(0, 0, W, H, { fill: 'rgba(31,122,209,0.18)', stroke: COLORS.ink, width: 2 });
  if (state.mode === 'cross') {
    // 道は中ほどに描き、道を左下に寄せたときの残り（長方形）を赤い点線で重ねる
    const vx = W * 0.4, hy = H * 0.55;
    plane.rect(vx, 0, vx + x, H, { fill: '#e8dcc8' });
    plane.rect(0, hy, W, hy + x, { fill: '#e8dcc8' });
    plane.rect(0, 0, W - x, H - x, { stroke: COLORS.red, width: 2, dash: [7, 5] });
  } else {
    plane.rect(0, 0, W, H, { fill: '#e8dcc8' });
    plane.rect(x, x, W - x, H - x, { fill: 'rgba(31,122,209,0.25)', stroke: COLORS.red, width: 2, dash: [7, 5] });
  }
  plane.text(`${fmt(W, 1)} m`, W / 2, 0, { dy: 16, align: 'center', bold: true, color: COLORS.soft });
  plane.text(`${fmt(H, 1)} m`, 0, H / 2, { dx: -8, align: 'right', bold: true, color: COLORS.soft });
  const r = rest(x);
  if (r > 0) plane.text(`残り ${fmt(r, 2)} m²`, state.mode === 'cross' ? W * 0.2 : W / 2, state.mode === 'cross' ? H * 0.25 : H / 2, { align: 'center', bold: true, size: 15, color: COLORS.red });

  // グラフ
  const xm = xMax();
  mini.setView({ xmin: 0, xmax: Math.max(1, xm), ymin: 0, ymax: Math.max(state.W * state.H, state.S) * 1.08 });
  mini.begin(); mini.grid(); mini.axes();
  mini.segment(0, state.S, xm, state.S, { color: COLORS.second, width: 2, dash: [6, 4] });
  mini.text(`S ＝ ${state.S}`, xm, state.S, { dx: -6, dy: -10, align: 'right', color: COLORS.second, bold: true, size: 12 });
  if (lesson.answer === 'show') {
    mini.func(rest, { color: COLORS.main, to: xm });
    roots().xs.filter((t) => t >= 0 && t <= xm).forEach((t) => mini.point(t, state.S, { r: 5, color: COLORS.red }));
  }
  mini.point(Math.min(x, xm), Math.max(0, r), { r: 6, color: COLORS.red, halo: 'rgba(208,64,43,0.15)' });
}
const redraw = redrawer(draw);

function update() {
  const { W, H, S, x } = state, K = k(), hidden = lesson.answer !== 'show';
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('xR').max = xMax();
  state.x = Math.min(state.x, xMax());
  $('sR').max = W * H;
  state.S = Math.min(state.S, W * H);
  for (const [id, key] of [['w', 'W'], ['h', 'H'], ['s', 'S'], ['x', 'x']]) { $(`${id}R`).value = state[key]; $(`${id}V`).textContent = fmt(state[key], 2); }
  for (const id of ['w', 'h', 's']) $(`${id}R`).disabled = lesson.lock;
  $('problem').textContent = `横 ${W} m、たて ${H} m の土地に、${state.mode === 'cross' ? 'たてと横に同じはばの道を1本ずつ' : 'まわりに同じはばの道を'}つくって、残りの面積を ${state.S} m² にしたい。道はばは何 m？`;
  const r = rest(state.x), ok = Math.abs(r - state.S) < 1e-6;
  $('now').innerHTML = `x ＝ ${fmt(state.x, 2)} のとき、残り ＝ (${W} − ${K === 1 ? '' : '2×'}${fmt(state.x, 2)}) × (${H} − ${K === 1 ? '' : '2×'}${fmt(state.x, 2)}) ＝ <b>${fmt(r, 3)}</b> m²${ok ? '<br><span style="color:#23885b;font-weight:700">ぴったり！</span>' : ''}`;
  const R = roots();
  const lines = [
    `(${W} − ${K === 1 ? '' : '2'}x)(${H} − ${K === 1 ? '' : '2'}x) ＝ ${S}`,
    `${R.A === 1 ? '' : R.A}x² − ${-R.B}x ＋ ${R.C} ＝ 0`.replace('＋ -', '− '),
    R.D < 0 ? '判別式が負なので、解はない（面積をこんなに小さくできない？　大きすぎる？）' : `x ＝ {${-R.B} ± √${fmt(R.D, 3)}} ÷ ${2 * R.A} → x ＝ ${R.xs.map((t) => fmt(t, 3)).join('、')}`,
  ];
  const good = R.xs.filter((t) => t > 0 && t < xMax());
  const ans = R.D < 0 ? '答えなし' : `0 ＜ x ＜ ${fmt(xMax(), 2)} だから、x ＝ ${good.length ? good.map((t) => fmt(t, 3)).join('、') : '（あてはまる解なし）'}${R.xs.some((t) => !(t > 0 && t < xMax())) ? `（${R.xs.filter((t) => !(t > 0 && t < xMax())).map((t) => fmt(t, 3)).join('、')} は道はばにならない）` : ''}`;
  $('solve').innerHTML = lines.map(() => '<span class="ln"></span>').join('<br>') + '<br><b></b>';
  $('solve').querySelectorAll('.ln').forEach((s, i) => hideable(s, lines[i], hidden && i > 0));
  hideable($('solve').querySelector('b'), ans, hidden);
  $('solve').querySelector('b').style.fontSize = '1rem';
  redraw();
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
for (const [id, key] of [['w', 'W'], ['h', 'H'], ['s', 'S'], ['x', 'x']]) $(`${id}R`).addEventListener('input', (e) => { state[key] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('quadratic-word', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    for (const [key, opt] of [['W', 'w'], ['H', 'h'], ['S', 's']]) { const t = Number(v[opt]); if (v[opt] !== null && v[opt] !== '' && Number.isFinite(t)) state[key] = t; }
    state.x = 1;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
