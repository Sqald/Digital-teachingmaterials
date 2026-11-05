'use strict';

/*
 * 画像の重ね合わせ（情報Ⅰ (3)）。24×24 の白黒の画像を、画素ごとに論理演算する。2026 年の共通テストに題材がある。
 */
const { $, canvas, seg, rng, esc, num } = window.Kit;
const { redrawer, COLORS, FONT } = window.Plot;
const N = 24;
const mk = (f) => { const a = new Uint8Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) a[y * N + x] = f(x, y) ? 1 : 0; return a; };
const SH = {
  square: mk((x, y) => x >= 5 && x < 19 && y >= 5 && y < 19), left: mk((x) => x < 12), circle: mk((x, y) => Math.hypot(x - 11.5, y - 11.5) < 8.5), top: mk((x, y) => y < 12), check: mk((x, y) => (Math.floor(x / 4) + Math.floor(y / 4)) % 2 === 0),
  heart: mk((x, y) => { const X = (x - 11.5) / 9, Y = (11 - y) / 9; return (X * X + Y * Y - 0.6) ** 3 - X * X * Y * Y * Y < 0; }), clear: mk(() => false),
};
const OPS = { AND: (a, b) => a & b, OR: (a, b) => a | b, XOR: (a, b) => a ^ b, NOTA: (a) => 1 - a, ANDNOT: (a, b) => a & (1 - b) };
const GOALS = [{ t: '左半分と丸の重なり', a: 'left', b: 'circle', op: 'AND' }, { t: '丸と上半分を足した形', a: 'circle', b: 'top', op: 'OR' }, { t: '四角から丸をくりぬいた形', a: 'square', b: 'circle', op: 'ANDNOT' }, { t: 'ちがう所だけ：左半分と上半分', a: 'left', b: 'top', op: 'XOR' }];
const state = { a: SH.square.slice(), b: SH.circle.slice(), op: 'AND', pen: 1, q: 0, key: null, enc: 0 };
const cv = $('cv');
const result = () => { const f = OPS[state.op], o = new Uint8Array(N * N); for (let i = 0; i < o.length; i++) o[i] = f(state.a[i], state.b[i]); return o; };
const geom = (W, H) => { const s = Math.min((W - 40) / 3, H - 22), g = (W - s * 3) / 4; return { s, xs: [g, g * 2 + s, g * 3 + s * 2], y: 18, c: s / N }; };
function paint(ctx, arr, x, y, s, color) { const c = s / N; ctx.fillStyle = '#fff'; ctx.fillRect(x, y, s, s); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (arr[j * N + i]) { ctx.fillStyle = color; ctx.fillRect(x + i * c, y + j * c, c + 0.5, c + 0.5); } ctx.strokeStyle = '#c9ced4'; ctx.strokeRect(x, y, s, s); }
function draw() {
  const { ctx, W, H } = canvas(cv), g = geom(W, H);
  ['A', 'B', `A ${state.op} B`].forEach((t, i) => { ctx.fillStyle = COLORS.ink; ctx.font = `700 12px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(state.op === 'NOTA' && i === 2 ? 'NOT A' : state.op === 'ANDNOT' && i === 2 ? 'A AND (NOT B)' : t, g.xs[i] + g.s / 2, 12); });
  paint(ctx, state.a, g.xs[0], g.y, g.s, COLORS.ink); paint(ctx, state.b, g.xs[1], g.y, g.s, COLORS.main); paint(ctx, result(), g.xs[2], g.y, g.s, COLORS.warm);
  const G = GOALS[state.q % GOALS.length], gg = canvas($('goal')), f = OPS[G.op], t = new Uint8Array(N * N); for (let i = 0; i < t.length; i++) t[i] = f(SH[G.a][i], SH[G.b][i]); paint(gg.ctx, t, 0, 0, Math.min(gg.W, gg.H), COLORS.second);
  const r = result(), match = r.every((v, i) => v === t[i]); $('match').textContent = match ? 'できた！' : `あと ${r.reduce((n, v, i) => n + (v !== t[i] ? 1 : 0), 0)} マス`; $('match').className = `pill ${match ? 'ok' : ''}`; $('qText').textContent = G.t;
}
const redraw = redrawer(draw);
const setOp = seg('opSeg', (v) => { state.op = v; redraw(); });
const setPen = seg('penSeg', (v) => { state.pen = Number(v); });
$('aSel').addEventListener('change', (e) => { if (e.target.value) { state.a = SH[e.target.value].slice(); e.target.value = ''; redraw(); } });
$('bSel').addEventListener('change', (e) => { if (e.target.value) { state.b = SH[e.target.value].slice(); e.target.value = ''; redraw(); } });
$('swapBtn').addEventListener('click', () => { [state.a, state.b] = [state.b, state.a]; redraw(); });
$('nextQ').addEventListener('click', () => { state.q++; redraw(); });
$('encBtn').addEventListener('click', () => { if (!state.key) { const r = rng(21); state.key = Uint8Array.from({ length: N * N }, () => r.int(2)); } state.b = state.key.slice(); state.op = 'XOR'; setOp('XOR'); $('encNote').textContent = '結果は意味のないノイズに見える。B が鍵（共通鍵）。鍵がなければもとにもどせない。'; redraw(); });
$('decBtn').addEventListener('click', () => { state.a = result(); $('encNote').textContent = '結果を A に入れて、同じ鍵でもう一度 XOR した。何が出た？'; redraw(); });
let drawing = null;
const at = (e) => { const r = cv.getBoundingClientRect(), g = geom(r.width, r.height), x = e.clientX - r.left, y = e.clientY - r.top; for (let i = 0; i < 3; i++) if (x >= g.xs[i] && x < g.xs[i] + g.s && y >= g.y && y < g.y + g.s) return { side: i, cx: Math.floor((x - g.xs[i]) / g.c), cy: Math.floor((y - g.y) / g.c) }; return null; };
const showCell = (a) => { const i = a.cy * N + a.cx, A = state.a[i], B = state.b[i]; $('cell').textContent = `(${a.cx}, ${a.cy})：A＝${A}、B＝${B}　→　${state.op} の結果 ＝ ${OPS[state.op](A, B)}`; };
cv.addEventListener('pointerdown', (e) => { const a = at(e); if (!a) return; showCell(a); if (a.side > 1) return; drawing = a.side; cv.setPointerCapture?.(e.pointerId); (a.side ? state.b : state.a)[a.cy * N + a.cx] = state.pen; redraw(); });
cv.addEventListener('pointermove', (e) => { const a = at(e); if (a) showCell(a); if (drawing !== null && a && a.side === drawing) { (drawing ? state.b : state.a)[a.cy * N + a.cx] = state.pen; redraw(); } });
window.addEventListener('pointerup', () => { drawing = null; });
new ResizeObserver(redraw).observe(cv); new ResizeObserver(redraw).observe($('goal'));
redraw();
window.Steps.init('image-logic', (v, { entered }) => {
  if (entered) { if (v.op) { state.op = v.op; setOp(v.op); } if (v.a && SH[v.a]) state.a = SH[v.a].slice(); if (v.b && SH[v.b]) state.b = SH[v.b].slice(); if (num(v.q)) state.q = num(v.q) - 1; redraw(); }
});
