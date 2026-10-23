'use strict';

/*
 * ユークリッドの互除法（数学A (3) 数学と人間の活動 ― 整数の性質）
 * よこ a・たて b の長方形から、できるだけ大きい正方形（1辺 b）を切り取っていく。
 * a ＝ bq ＋ r なら、1辺 b の正方形が q 個とれて、b × r の長方形が残る。これをくり返して、
 * 最後にぴったり正方形だけになったときの1辺が a と b の最大公約数。その正方形でもとの長方形をしきつめられる。
 */

const { Plane, hideable, COLORS, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const PALETTE = ['rgba(31,122,209,0.35)', 'rgba(226,112,58,0.4)', 'rgba(35,136,91,0.38)', 'rgba(138,79,209,0.35)', 'rgba(242,176,30,0.45)', 'rgba(208,64,43,0.35)'];
const STROKE = [COLORS.main, COLORS.warm, COLORS.second, COLORS.third, '#b07d00', COLORS.red];

const state = { a: 91, b: 35, shown: 0, tile: false };
const lesson = { answer: 'show' };
const plane = new Plane($('plane'), { xmin: 0, xmax: 100, ymin: 0, ymax: 40, pad: { l: 12, r: 12, t: 26, b: 12 } });

// a ＝ bq ＋ r の式の並び
function divisions() {
  let x = Math.max(state.a, state.b), y = Math.min(state.a, state.b);
  const out = [];
  while (y > 0 && out.length < 40) {
    const q = Math.floor(x / y), r = x % y;
    out.push({ a: x, b: y, q, r });
    x = y; y = r;
  }
  return out;
}
const gcd = () => { const d = divisions(); return d.length ? d[d.length - 1].b : state.a; };

function draw() {
  const W = Math.max(state.a, state.b), H = Math.min(state.a, state.b);
  plane.setView({ xmin: 0, xmax: W, ymin: 0, ymax: H });
  plane.begin();
  const { ctx } = plane;
  plane.rect(0, 0, W, H, { fill: '#fafbfc', stroke: COLORS.ink, width: 2.5 });
  const divs = divisions();
  // 残りの長方形 [x0, x0+w] × [y0, y0+h]（上から下・左から右へ切る）
  let x0 = 0, y0 = 0, w = W, h = H;
  for (let i = 0; i < Math.min(state.shown, divs.length); i++) {
    const { b, q } = divs[i];
    const horiz = w >= h;
    for (let k = 0; k < q; k++) {
      const sx = horiz ? x0 + k * b : x0, sy = horiz ? y0 + h - b : y0 + h - (k + 1) * b;
      plane.rect(sx, sy, sx + b, sy + b, { fill: PALETTE[i % 6], stroke: STROKE[i % 6], width: 1.5 });
      if (b * plane.sx > 26) plane.text(String(b), sx + b / 2, sy + b / 2, { align: 'center', size: Math.min(22, Math.max(11, b * plane.sx * 0.22)), bold: true, color: STROKE[i % 6] });
    }
    if (horiz) { x0 += q * b; w -= q * b; } else { h -= q * b; }
  }
  if (state.shown < divs.length && w > 0 && h > 0) {
    ctx.save();
    plane.rect(x0, y0, x0 + w, y0 + h, { stroke: COLORS.red, width: 3, dash: [8, 5] });
    ctx.restore();
    if (state.shown > 0) plane.text(`のこり ${Math.max(w, h)} × ${Math.min(w, h)}`, x0 + w / 2, y0 + h / 2, { align: 'center', size: 14, bold: true, color: COLORS.red });
  }
  if (state.tile && lesson.answer === 'show' && state.shown >= divs.length) {
    const g = gcd();
    if (W / g + H / g < 600) {
      ctx.save();
      ctx.strokeStyle = 'rgba(31,41,51,0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = g; x < W; x += g) { ctx.moveTo(plane.X(x), plane.Y(0)); ctx.lineTo(plane.X(x), plane.Y(H)); }
      for (let y = g; y < H; y += g) { ctx.moveTo(plane.X(0), plane.Y(y)); ctx.lineTo(plane.X(W), plane.Y(y)); }
      ctx.stroke();
      ctx.restore();
    }
  }
  plane.text(`よこ ${W}`, W / 2, H, { dy: -14, align: 'center', size: 14, bold: true });
}
const redraw = redrawer(draw);

function update() {
  const divs = divisions();
  state.shown = Math.min(state.shown, divs.length);
  $('aIn').value = state.a;
  $('bIn').value = state.b;
  for (const e of [$('aIn'), $('bIn'), ...document.querySelectorAll('#presets button')]) e.disabled = !!lesson.lock;
  $('nextBtn').disabled = state.shown >= divs.length;
  $('tileChk').checked = state.tile;
  const hidden = lesson.answer !== 'show';
  $('eqs').innerHTML = divs.slice(0, state.shown).map((d, i) => {
    const cls = i === state.shown - 1 ? (d.r === 0 ? 'last' : 'now') : '';
    return `<div><span class="${cls}">${d.a} ＝ ${d.b} × ${d.q} ＋ ${d.r}</span></div>`;
  }).join('') + (state.shown < divs.length ? `<div style="color:var(--ink-soft)">${state.shown ? divs[state.shown].a : divs[0].a} ＝ ${state.shown ? divs[state.shown].b : divs[0].b} × □ ＋ □</div>` : '');
  const g = gcd();
  if (state.shown >= divs.length) {
    $('readout').innerHTML = `あまりが 0 になった。最後にわった数：<b></b><br>最大公約数 gcd(${state.a}, ${state.b}) ＝ <b></b>`;
    const bs = $('readout').querySelectorAll('b');
    hideable(bs[0], String(g), hidden);
    hideable(bs[1], String(g), hidden);
  } else {
    $('readout').innerHTML = `切り取った回数：${state.shown}　／　わり算をあと何回すれば終わるかな？`;
  }
  redraw();
}

// ---------- 操作 ----------
function setAB(a, b) {
  state.a = Math.max(1, Math.min(999, Math.round(a) || 1));
  state.b = Math.max(1, Math.min(999, Math.round(b) || 1));
  state.shown = 0;
  update();
}
$('aIn').addEventListener('change', (e) => setAB(Number(e.target.value), state.b));
$('bIn').addEventListener('change', (e) => setAB(state.a, Number(e.target.value)));
document.querySelectorAll('#presets button').forEach((b) => b.addEventListener('click', () => { const [x, y] = b.dataset.ab.split(',').map(Number); setAB(x, y); }));
$('nextBtn').addEventListener('click', () => { state.shown++; update(); });
$('allBtn').addEventListener('click', () => { state.shown = divisions().length; update(); });
$('backBtn').addEventListener('click', () => { state.shown = 0; update(); });
$('tileChk').addEventListener('change', (e) => { state.tile = e.target.checked; update(); });
new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('euclid-algorithm', (v, { entered }) => {
  if (entered) {
    const a = Number(v.a), b = Number(v.b);
    if (v.a !== null && v.a !== '' && Number.isFinite(a)) state.a = Math.max(1, Math.min(999, Math.round(a)));
    if (v.b !== null && v.b !== '' && Number.isFinite(b)) state.b = Math.max(1, Math.min(999, Math.round(b)));
    const s = Number(v.shown);
    state.shown = v.shown !== null && v.shown !== '' && Number.isFinite(s) ? Math.max(0, Math.round(s)) : 0;
    state.tile = !!v.tile;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
