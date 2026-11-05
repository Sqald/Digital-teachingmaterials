'use strict';

/*
 * 2 次元配列と画像（情報Ⅰ (3)）。0〜9 の数の 2 次元配列を濃さの画像にする。DNCL のプログラムで配列を書きかえて結果を見る。
 */
const { $, canvas, seg, esc, num } = window.Kit;
const { Session, parse } = window.DNCL;
const { redrawer, COLORS, FONT } = window.Plot;
const N = 12;
const fromRows = (rows) => rows.map((r) => [...r].map(Number));
const PIC = {
  smile: fromRows(['000999999000', '009000000900', '090000000090', '900990099009', '900990099009', '900000000009', '900000000009', '909000000909', '900900009009', '090099990090', '009000000900', '000999999000']),
  A: fromRows(['000009900000', '000099990000', '000990099000', '009900009900', '009900009900', '099000000990', '099999999990', '099999999990', '990000000099', '990000000099', '990000000099', '000000000000']),
  grad: Array.from({ length: N }, (_, y) => Array.from({ length: N }, (_, x) => Math.round(((x + y) / (2 * N - 2)) * 9))),
  heart: fromRows(['000000000000', '009900099000', '099990999900', '999999999990', '999999999990', '099999999900', '009999999000', '000999990000', '000099900000', '000009000000', '000000000000', '000000000000']),
};
const EX = {
  invert: 'y を 0 から N - 1 まで 1 ずつ増やしながら,繰り返す:\n  x を 0 から N - 1 まで 1 ずつ増やしながら,繰り返す:\n    Gazo[y][x] = 9 - Gazo[y][x]',
  flip: 'y を 0 から N - 1 まで 1 ずつ増やしながら,繰り返す:\n  x を 0 から N ÷ 2 - 1 まで 1 ずつ増やしながら,繰り返す:\n    t = Gazo[y][x]\n    Gazo[y][x] = Gazo[y][N - 1 - x]\n    Gazo[y][N - 1 - x] = t',
  thresh: 'y を 0 から N - 1 まで 1 ずつ増やしながら,繰り返す:\n  x を 0 から N - 1 まで 1 ずつ増やしながら,繰り返す:\n    もし Gazo[y][x] >= 5 ならば:\n      Gazo[y][x] = 9\n    そうでなければ:\n      Gazo[y][x] = 0',
  rot: '# 新しい配列に写してから、もどす\nShin = []\ny を 0 から N - 1 まで 1 ずつ増やしながら,繰り返す:\n  Gyou = []\n  x を 0 から N - 1 まで 1 ずつ増やしながら,繰り返す:\n    追加(Gyou, Gazo[N - 1 - x][y])\n  追加(Shin, Gyou)\ny を 0 から N - 1 まで 1 ずつ増やしながら,繰り返す:\n  Gazo[y] = Shin[y]',
  empty: '# Gazo[y][x] を書きかえよう\n',
};
const T = { vflip: (g) => g.slice().reverse().map((r) => r.slice()), border: (g) => g.map((r, y) => r.map((v, x) => (x === 0 || y === 0 || x === N - 1 || y === N - 1 ? 9 : v))), half: (g) => g.map((r) => r.map((v) => Math.floor(v / 2))) };
const state = { g: PIC.smile.map((r) => r.slice()), before: PIC.smile.map((r) => r.slice()), pen: 9, src: EX.invert, task: 'vflip', pic: 'smile', hits: null };
const cv = $('cv');
const clone = (g) => g.map((r) => r.slice());
const geom = (W, H) => { const s = Math.min(W / 3 - 10, H - 20), c = s / N; return { s, c, xs: [2, W / 3 + 3, (2 * W) / 3 + 3], y: 18 }; };
function paint(ctx, g, x, y, c) { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const v = 255 - Math.round((Math.max(0, Math.min(9, g[j][i])) / 9) * 255); ctx.fillStyle = `rgb(${v},${v},${v})`; ctx.fillRect(x + i * c, y + j * c, c + 0.5, c + 0.5); } ctx.strokeStyle = '#c9ced4'; ctx.strokeRect(x, y, c * N, c * N); }
function draw() {
  const { ctx, W, H } = canvas(cv), p = geom(W, H);
  ctx.fillStyle = COLORS.ink; ctx.font = `700 12px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText('もとの配列', p.xs[0], 13); ctx.fillText('今の Gazo', p.xs[1], 13); ctx.fillText('お題の答え', p.xs[2], 13);
  paint(ctx, state.before, p.xs[0], p.y, p.c); paint(ctx, state.g, p.xs[1], p.y, p.c); paint(ctx, T[state.task](state.before), p.xs[2], p.y, p.c);
}
const redraw = redrawer(draw);
function renderTable() { $('tbl').innerHTML = `<tr><th></th>${Array.from({ length: N }, (_, x) => `<th>${x}</th>`).join('')}</tr>${state.g.map((r, y) => `<tr><th>${y}</th>${r.map((v, x) => `<td data-x="${x}" data-y="${y}" contenteditable="true" spellcheck="false" style="padding:2px 4px;background:rgba(0,0,0,${(Math.min(9, Math.max(0, v)) / 9) * 0.4})">${v}</td>`).join('')}</tr>`).join('')}`; }
function update() { if (document.activeElement !== $('ed')) $('ed').value = state.src; const same = T[state.task](state.before).every((r, y) => r.every((v, x) => v === state.g[y][x])); $('taskRes').innerHTML = same ? '<span class="pill ok">同じになった！</span>' : ''; renderTable(); redraw(); }
function run() { state.src = $('ed').value; try { const s = new Session(state.src), g = clone(state.g); s.frames[0].vars.Gazo = g; s.frames[0].vars.N = N; s.run(100000); if (s.error) { $('msg').innerHTML = `<span class="pill warn">${s.error.line || ''} 行目</span> ${esc(s.error.message)}`; return; } const res = s.frames[0].vars.Gazo; state.g = clone(res); $('msg').innerHTML = `<span class="pill ok">実行した</span> ${s.steps} 行分を実行`; update(); } catch (e) { $('msg').innerHTML = `<span class="pill warn">${e.line || ''} 行目</span> ${esc(e.message)}`; } }
$('runBtn').addEventListener('click', run);
$('undoBtn').addEventListener('click', () => { state.g = clone(state.before); update(); });
$('picSel').addEventListener('change', (e) => { state.pic = e.target.value; state.before = clone(PIC[e.target.value]); state.g = clone(state.before); update(); });
$('exSel').addEventListener('change', (e) => { state.src = EX[e.target.value]; $('ed').value = state.src; });
$('taskSel').addEventListener('change', (e) => { state.task = e.target.value; update(); });
const setPen = seg('penSeg', (v) => { state.pen = Number(v); });
$('tbl').addEventListener('focusout', (e) => { const t = e.target.closest('td[data-x]'); if (!t) return; const v = Math.max(0, Math.min(9, Math.round(Number(t.textContent) || 0))); state.g[Number(t.dataset.y)][Number(t.dataset.x)] = v; update(); });
const at = (e) => { const r = cv.getBoundingClientRect(), p = geom(r.width, r.height), x = Math.floor((e.clientX - r.left - p.xs[1]) / p.c), y = Math.floor((e.clientY - r.top - p.y) / p.c); return x >= 0 && y >= 0 && x < N && y < N ? [x, y] : null; };
let painting = false;
cv.addEventListener('pointerdown', (e) => { const a = at(e); if (!a) return; painting = true; cv.setPointerCapture?.(e.pointerId); state.g[a[1]][a[0]] = state.pen; update(); });
cv.addEventListener('pointermove', (e) => { if (!painting) return; const a = at(e); if (a && state.g[a[1]][a[0]] !== state.pen) { state.g[a[1]][a[0]] = state.pen; update(); } });
window.addEventListener('pointerup', () => { painting = false; });
new ResizeObserver(redraw).observe(cv);
update();
window.Steps.init('array-image', (v, { entered }) => {
  if (entered) { if (v.pic) { state.before = clone(PIC[v.pic]); state.g = clone(state.before); $('picSel').value = v.pic; } if (v.ex) { state.src = EX[v.ex]; $('exSel').value = v.ex; $('ed').value = state.src; } if (v.task) { state.task = v.task; $('taskSel').value = v.task; } update(); }
});
