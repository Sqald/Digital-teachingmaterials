'use strict';

/*
 * 放射線の種類と崩壊系列（物理 (4) 原子）
 * ウラン 238 → 鉛 206（α 8 回、β 6 回）。半減期はおよその値。
 * 透過力は、α は紙、β はアルミニウム、γ は鉛でも一部が通りぬける（γ は鉛で半分ずつ減るようすを点の数で）。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const CH = [
  ['U', 92, 238, '45 億年'], ['Th', 90, 234, '24 日'], ['Pa', 91, 234, '1.2 分'], ['U', 92, 234, '25 万年'], ['Th', 90, 230, '7.5 万年'], ['Ra', 88, 226, '1600 年'], ['Rn', 86, 222, '3.8 日'], ['Po', 84, 218, '3.1 分'],
  ['Pb', 82, 214, '27 分'], ['Bi', 83, 214, '20 分'], ['Po', 84, 214, '0.00016 秒'], ['Pb', 82, 210, '22 年'], ['Bi', 83, 210, '5 日'], ['Po', 84, 210, '138 日'], ['Pb', 82, 206, '安定'],
];
const JP = { U: 'ウラン', Th: 'トリウム', Pa: 'プロトアクチニウム', Ra: 'ラジウム', Rn: 'ラドン', Po: 'ポロニウム', Pb: '鉛', Bi: 'ビスマス' };
const state = { mode: 'chain', k: 0, rays: { a: true, b: true, g: true }, parts: [] };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 80.5, xmax: 93.5, ymin: 203, ymax: 241, pad: { l: 40, r: 10, t: 10, b: 26 } });
const kind = (i) => (CH[i + 1][1] < CH[i][1] ? 'α' : 'β');
function drawChain() {
  const hidden = lesson.answer !== 'show';
  plane.begin(); plane.grid();
  const { ctx } = plane; ctx.save(); ctx.font = `11px ${Plot.FONT}`; ctx.fillStyle = '#5b6672'; ctx.textAlign = 'center';
  for (let z = 81; z <= 93; z++) ctx.fillText(String(z), plane.X(z), plane.h - 10);
  ctx.textAlign = 'right'; for (let a = 205; a <= 240; a += 5) ctx.fillText(String(a), plane.pad.l - 4, plane.Y(a) + 4);
  ctx.textAlign = 'center'; ctx.fillText('原子番号 →', plane.X(87), plane.h - 0.5); ctx.restore();
  for (let i = 0; i < state.k; i++) { const [, z0, a0] = CH[i], [, z1, a1] = CH[i + 1]; plane.vector(z0, a0, z1, a1, { color: kind(i) === 'α' ? COLORS.red : COLORS.main, width: 2.5 }); }
  for (let i = 0; i <= state.k; i++) { const [s, z, a] = CH[i]; plane.point(z, a, { r: 9, color: i === state.k ? COLORS.warm : '#8a97a8' }); plane.text(`${s}${a}`, z, a, { dx: 12, dy: i % 2 ? -12 : 4, size: 11, bold: true, bg: false }); }
  if (state.k < CH.length - 1 && !hidden) { const [, z, a] = CH[state.k + 1]; plane.point(z, a, { r: 9, color: 'rgba(226,112,58,0.3)', hollow: true }); }
  plane.text('赤：α 崩壊（左下へ）　青：β 崩壊（右へ）', 93.3, 240, { align: 'right', size: 12, color: COLORS.soft, bg: false });
}
const pc = $('pen'), pctx = pc.getContext('2d');
function drawPen() {
  const r = pc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  pc.width = Math.max(1, r.width * dpr); pc.height = Math.max(1, r.height * dpr); pctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height; pctx.clearRect(0, 0, W, H);
  const walls = [[0.35, 0.006, '#f4e6c3', '紙'], [0.55, 0.03, '#c9d1da', 'アルミ 数 mm'], [0.75, 0.08, '#6b7684', '鉛 数 cm']];
  walls.forEach(([x, w, c, l]) => { pctx.fillStyle = c; pctx.fillRect(W * x, 20, Math.max(3, W * w), H - 40); pctx.fillStyle = '#1f2933'; pctx.font = `12px ${Plot.FONT}`; pctx.textAlign = 'center'; pctx.fillText(l, W * x + W * w / 2, 14); });
  pctx.fillStyle = '#ffd34d'; pctx.beginPath(); pctx.arc(W * 0.06, H / 2, 14, 0, 7); pctx.fill(); pctx.fillStyle = '#1f2933'; pctx.fillText('線源', W * 0.06, H / 2 + 30);
  const col = { a: COLORS.red, b: COLORS.main, g: COLORS.second };
  state.parts.forEach((p) => { pctx.fillStyle = col[p.t]; pctx.beginPath(); pctx.arc(p.x * W, p.y * H, p.t === 'a' ? 5 : 3, 0, 7); pctx.fill(); });
  pctx.font = `700 12px ${Plot.FONT}`; pctx.textAlign = 'left';
  [['a', 'α 線'], ['b', 'β 線'], ['g', 'γ 線']].forEach(([t, l], i) => { pctx.fillStyle = col[t]; pctx.fillText(l, 8, 20 + i * 16); });
}
function draw() { if (state.mode === 'chain') drawChain(); else drawPen(); }
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show';
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('chainBox').hidden = state.mode !== 'chain'; $('penBox').hidden = state.mode !== 'pen';
  $('nextBtn').disabled = $('allBtn').disabled = state.k >= CH.length - 1;
  if (state.mode === 'chain') {
    const [s, z, a, hl] = CH[state.k];
    let na = 0, nb = 0; for (let i = 0; i < state.k; i++) (kind(i) === 'α' ? na++ : nb++);
    const nx = state.k < CH.length - 1 ? CH[state.k + 1] : null;
    $('calc').innerHTML = `いま：${JP[s]} ${a}（原子番号 ${z}、質量数 ${a}、半減期 およそ ${hl}）<br>ここまで：α 崩壊 ${na} 回、β 崩壊 ${nb} 回<br>${nx ? `次の崩壊：<b></b>` : '鉛 206 で安定。止まる'}<br>ウラン 238 → 鉛 206 の回数：<span></span>`;
    if (nx) hideable($('calc').querySelector('b'), `${kind(state.k)} 崩壊 → ${JP[nx[0]]} ${nx[2]}（${nx[1]}, ${nx[2]}）`, hidden);
    hideable($('calc').querySelector('span'), '質量数が 32 減る → α 8 回。原子番号は 8×2 ＝ 16 減るはずが 10 しか減らない → β 6 回', hidden);
  } else {
    $('calc').innerHTML = `どこで止まる？<br>α 線：<b></b><br>β 線：<span></span><br>γ 線：<i></i>`;
    hideable($('calc').querySelector('b'), '紙で止まる（ヘリウムの原子核。重く、電気をもつ）', hidden);
    hideable($('calc').querySelector('span'), 'アルミニウム板で止まる（電子）', hidden);
    hideable($('calc').querySelector('i'), '鉛でも一部が通りぬける（電磁波）。厚くすると減る', hidden);
  }
  $('aChk').checked = state.rays.a; $('bChk').checked = state.rays.b; $('gChk').checked = state.rays.g;
  redraw();
}
const STOP = { a: 0.35, b: 0.55 };
let last = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (state.mode === 'pen' && state.parts.length) {
    state.parts.forEach((p) => { if (p.dead) return; p.x += dt * 0.35; if (p.t !== 'g' && p.x >= STOP[p.t]) { p.x = STOP[p.t]; p.dead = true; } if (p.t === 'g' && !p.checked && p.x >= 0.75) { p.checked = true; if (Math.random() < 0.5) p.dead = true; } if (p.x > 1.02) p.gone = true; });
    state.parts = state.parts.filter((p) => !p.gone); drawPen();
  }
  requestAnimationFrame(loop);
}
$('shootBtn').addEventListener('click', () => { for (const t of ['a', 'b', 'g']) if (state.rays[t]) for (let i = 0; i < 10; i++) state.parts.push({ t, x: 0.08 - i * 0.025, y: 0.5 + (Math.random() - 0.5) * 0.6 }); update(); });
for (const [id, t] of [['aChk', 'a'], ['bChk', 'b'], ['gChk', 'g']]) $(id).addEventListener('change', (e) => { state.rays[t] = e.target.checked; update(); });
$('nextBtn').addEventListener('click', () => { state.k = Math.min(CH.length - 1, state.k + 1); update(); });
$('allBtn').addEventListener('click', () => { state.k = CH.length - 1; update(); });
$('resetBtn').addEventListener('click', () => { state.k = 0; update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('decay-chain', (v, { entered }) => {
  if (entered) { if (v.mode === 'chain' || v.mode === 'pen') state.mode = v.mode; if (v.reset) state.k = 0; state.parts = []; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
