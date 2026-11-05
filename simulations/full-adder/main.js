'use strict';

/*
 * 足し算をする回路（情報Ⅰ (3)）
 * リプルキャリー加算器。各桁は XOR・AND・OR の組み合わせ。アニメーションでは、下の位から順に 1 桁ずつ結果が決まる。
 */
const { $, canvas, seg, range, num } = window.Kit;
const { hideable, redrawer, COLORS, FONT } = window.Plot;
const state = { a: 5, b: 3, sel: 0, view: 'gates', phase: 4 };
const lesson = { answer: 'show' };
const cv = $('cv');
const bit = (n, i) => (n >> i) & 1;
function compute() {
  const c = [0], s = [];
  for (let i = 0; i < 4; i++) { const A = bit(state.a, i), B = bit(state.b, i), C = c[i], x = A ^ B; s[i] = x ^ C; c[i + 1] = (A & B) | (x & C); }
  return { s, c };
}
function geom(W, H) { const cols = 4, gap = W / (cols + 0.7), x = (i) => W - gap * (i + 0.9); return { gap, x, yIn: 26, yBox: H * 0.42, boxH: H * 0.22, yOut: H * 0.82 }; }
function draw() {
  const { ctx, W, H } = canvas(cv), { c, s } = compute(), g = geom(W, H), bw = Math.min(g.gap * 0.62, 118), hidden = lesson.answer !== 'show';
  const wire = (x1, y1, x2, y2, on) => { ctx.strokeStyle = on ? COLORS.warm : '#c9ced4'; ctx.lineWidth = on ? 3.5 : 2.5; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
  const lamp = (x, y, on, label, sub) => { ctx.beginPath(); ctx.arc(x, y, 14, 0, 7); ctx.fillStyle = on ? COLORS.warm : '#eef1f4'; ctx.fill(); ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 1; ctx.stroke(); ctx.fillStyle = on ? '#fff' : COLORS.ink; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(label, x, y + 1); if (sub) { ctx.fillStyle = COLORS.soft; ctx.font = `11px ${FONT}`; ctx.fillText(sub, x, y - 22); } };
  for (let i = 0; i < 4; i++) {
    const x = g.x(i), xa = x - bw * 0.28, xb = x + bw * 0.28, done = state.phase > i, A = bit(state.a, i), B = bit(state.b, i);
    wire(xa, g.yIn + 14, xa, g.yBox, A); wire(xb, g.yIn + 14, xb, g.yBox, B);
    lamp(xa, g.yIn + 14, A, A, `A${i}`); lamp(xb, g.yIn + 14, B, B, `B${i}`);
    // 右の桁からのくり上がり
    const cin = done || state.phase === i ? c[i] : 0;
    if (i > 0) wire(g.x(i - 1) - bw / 2, g.yBox + g.boxH / 2, x + bw / 2, g.yBox + g.boxH / 2, cin);
    if (i === 0) { ctx.fillStyle = COLORS.soft; ctx.font = `11px ${FONT}`; ctx.textAlign = 'right'; ctx.fillText('0', x + bw / 2 + 16, g.yBox + g.boxH / 2 + 3); }
    ctx.fillStyle = state.sel === i ? '#e3effb' : '#fff'; ctx.strokeStyle = state.sel === i ? COLORS.main : COLORS.ink; ctx.lineWidth = state.sel === i ? 2.5 : 1.3;
    ctx.beginPath(); ctx.roundRect(x - bw / 2, g.yBox, bw, g.boxH, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = COLORS.ink; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('全加算器', x, g.yBox + g.boxH / 2);
    const out = done && !hidden ? s[i] : 0;
    wire(x, g.yBox + g.boxH, x, g.yOut, out);
    lamp(x, g.yOut, out, done && !hidden ? s[i] : '?', `S${i}`);
    if (done && !hidden && c[i + 1]) { ctx.fillStyle = COLORS.warm; ctx.font = `700 11px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('くり上がり 1', x - bw * 0.72, g.yBox + g.boxH / 2 - 12); }
  }
  // 最上位のくり上がり
  const ox = g.x(3) - bw / 2, over = state.phase > 3 && !hidden ? c[4] : 0;
  wire(ox, g.yBox + g.boxH / 2, Math.max(20, ox - 26), g.yBox + g.boxH / 2, over);
  lamp(Math.max(22, ox - 30), g.yOut, over, over ? 1 : state.phase > 3 && !hidden ? 0 : '?', 'あふれ');
  wire(Math.max(22, ox - 30), g.yBox + g.boxH / 2, Math.max(22, ox - 30), g.yOut - 14, over);
  drawGate(); drawTT();
}
function drawGate() {
  $('gateCv').parentElement.hidden = state.view !== 'gates'; $('ttBox').hidden = state.view !== 'table';
  const { c } = compute(), i = state.sel, A = bit(state.a, i), B = bit(state.b, i), C = c[i], x = A ^ B, S = x ^ C, p = A & B, q = x & C, O = p | q;
  $('detailTitle').textContent = `${2 ** i} の位の全加算器（下の図の箱を押すと変わる）`;
  if (state.view !== 'gates') return;
  const { ctx, W, H } = canvas($('gateCv')), X = (t) => (t / 100) * W, Y = (t) => (t / 100) * H;
  const line = (pts, on) => { ctx.strokeStyle = on ? COLORS.warm : '#c9ced4'; ctx.lineWidth = on ? 3 : 2; ctx.beginPath(); pts.forEach(([a, b], k) => (k ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.stroke(); };
  const GW = 22, g1 = [X(34), Y(20)], g2 = [X(66), Y(32)], g3 = [X(34), Y(56)], g4 = [X(66), Y(78)], g5 = [X(84), Y(58)];
  const L = (g) => g[0] - GW, Rt = (g) => g[0] + GW, x0 = 34, xA = X(14), xB = X(19), xM = X(49), xC = X(54), xP = X(72), xQ = X(74), yA = Y(12), yB = Y(28), yC = g4[1] + 6, end = W - 6;
  line([[x0, yA], [xA, yA], [xA, g1[1] - 6], [L(g1), g1[1] - 6]], A); line([[xA, g1[1] - 6], [xA, g3[1] - 6], [L(g3), g3[1] - 6]], A);
  line([[x0, yB], [xB, yB], [xB, g1[1] + 6], [L(g1), g1[1] + 6]], B); line([[xB, yB], [xB, g3[1] + 6], [L(g3), g3[1] + 6]], B);
  line([[Rt(g1), g1[1]], [xM, g1[1]], [xM, g2[1] - 6], [L(g2), g2[1] - 6]], x); line([[xM, g2[1] - 6], [xM, g4[1] - 6], [L(g4), g4[1] - 6]], x);
  line([[x0, yC], [L(g4), yC]], C); line([[xC, yC], [xC, g2[1] + 6], [L(g2), g2[1] + 6]], C);
  line([[Rt(g3), g3[1]], [xP, g3[1]], [xP, g5[1] - 6], [L(g5), g5[1] - 6]], p); line([[Rt(g4), g4[1]], [xQ, g4[1]], [xQ, g5[1] + 6], [L(g5), g5[1] + 6]], q);
  line([[Rt(g2), g2[1]], [end, g2[1]]], S); line([[Rt(g5), g5[1]], [end, g5[1]]], O);
  const gate = (g, t, on) => { ctx.fillStyle = on ? '#fbd7c3' : '#fff'; ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.roundRect(g[0] - GW, g[1] - 12, GW * 2, 24, 5); ctx.fill(); ctx.stroke(); ctx.fillStyle = COLORS.ink; ctx.font = `700 11px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(t, g[0], g[1] + 1); };
  gate(g1, 'XOR', x); gate(g2, 'XOR', S); gate(g3, 'AND', p); gate(g4, 'AND', q); gate(g5, 'OR', O);
  const name = (px, py, t, v, al = 'left') => { ctx.fillStyle = v ? COLORS.warm : COLORS.soft; ctx.font = `700 12px ${FONT}`; ctx.textAlign = al; ctx.textBaseline = 'middle'; ctx.fillText(`${t}=${v}`, px, py); };
  name(2, yA, 'A', A); name(2, yB, 'B', B); name(2, yC, 'C', C); name(end, g2[1] - 11, '和', S, 'right'); name(end, g5[1] - 11, '上へ', O, 'right');
}
function drawTT() {
  if (state.view !== 'table') return;
  const { c } = compute(), i = state.sel, A = bit(state.a, i), B = bit(state.b, i), C = c[i];
  let h = '<tr><th>A</th><th>B</th><th>下から</th><th>和</th><th>上へ</th></tr>';
  for (let k = 0; k < 8; k++) { const a = (k >> 2) & 1, b = (k >> 1) & 1, d = k & 1, tot = a + b + d, now = a === A && b === B && d === C; h += `<tr class="${now ? 'on' : ''}"><td>${a}</td><td>${b}</td><td>${d}</td><td>${tot & 1}</td><td>${tot >> 1}</td></tr>`; }
  $('tt').innerHTML = h;
}
const redraw = redrawer(draw);
function update() {
  $('aR').value = state.a; $('bR').value = state.b; const f = (n) => `${n}`; $('aV').textContent = f(state.a); $('bV').textContent = f(state.b);
  const bin = (n, w = 4) => n.toString(2).padStart(w, '0'), tot = state.a + state.b, hidden = lesson.answer !== 'show';
  $('calc').innerHTML = `<span class="mono">　${bin(state.a)}</span>（${state.a}）<br><span class="mono">＋${bin(state.b)}</span>（${state.b}）<br><span class="mono">＝<b id="res"></b></span>`;
  hideable($('res'), `${bin(tot & 15)}（${tot & 15}）`, hidden);
  $('judge').innerHTML = hidden ? 'どこでくり上がるか予想しよう' : tot > 15 ? `<span class="pill warn">オーバーフロー</span> 本当は ${tot} なのに、くり上がりがあふれて ${tot & 15} になった` : '<span class="pill ok">正しく足せた</span>';
  redraw();
}
const looper = (() => { let id = null; return { start() { clearInterval(id); state.phase = 0; update(); id = setInterval(() => { state.phase++; update(); if (state.phase >= 4) clearInterval(id); }, 750); } }; })();
range('aR', (v) => { state.a = Math.round(v); state.phase = 4; update(); });
range('bR', (v) => { state.b = Math.round(v); state.phase = 4; update(); });
$('animBtn').addEventListener('click', () => looper.start());
$('maxBtn').addEventListener('click', () => { state.a = 15; state.b = 1; looper.start(); });
$('zeroBtn').addEventListener('click', () => { state.a = 0; state.b = 0; state.phase = 4; update(); });
seg('viewSeg', (v) => { state.view = v; update(); });
cv.addEventListener('pointerdown', (e) => {
  const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, g = geom(r.width, r.height), bw = Math.min(g.gap * 0.62, 118);
  for (let i = 0; i < 4; i++) {
    const X = g.x(i);
    if (Math.hypot(x - (X - bw * 0.28), y - (g.yIn + 14)) < 18) { state.a ^= 1 << i; state.phase = 4; update(); return; }
    if (Math.hypot(x - (X + bw * 0.28), y - (g.yIn + 14)) < 18) { state.b ^= 1 << i; state.phase = 4; update(); return; }
    if (Math.abs(x - X) < bw / 2 && y > g.yBox && y < g.yBox + g.boxH) { state.sel = i; update(); return; }
  }
});
new ResizeObserver(redraw).observe(cv);
update();
window.Steps.init('full-adder', (v, { entered }) => {
  if (entered) { if (num(v.a) !== null) state.a = num(v.a); if (num(v.b) !== null) state.b = num(v.b); state.phase = 4; }
  lesson.answer = v.answer;
  update();
});
