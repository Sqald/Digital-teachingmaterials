'use strict';

/*
 * QR コードと誤り訂正（情報Ⅰ (2)）
 * バージョン 2（25×25）・バイトモード・マスク 0 の本物の QR コードを作る。
 * 汚れを反映して読み直し、リード・ソロモン符号（バーレカンプ・マッシー法とフォーニーの方法）で本当に訂正する。
 */
const { $, canvas, seg, num, esc, rng } = window.Kit;
const { hideable, redrawer, COLORS, FONT } = window.Plot;
const SIZE = 25;
const SPEC = { L: { d: 34, e: 10, bits: 1 }, M: { d: 28, e: 16, bits: 0 }, Q: { d: 22, e: 22, bits: 3 }, H: { d: 16, e: 28, bits: 2 } };
// GF(256)
const EXP = new Array(512), LOG = new Array(256);
{ let x = 1; for (let i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; } for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255]; }
const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
const div = (a, b) => (a ? EXP[(LOG[a] + 255 - LOG[b]) % 255] : 0);
const pPoly = (n) => { let g = [1]; for (let i = 0; i < n; i++) { const r = new Array(g.length + 1).fill(0); g.forEach((c, j) => { r[j] ^= c; r[j + 1] ^= mul(c, EXP[i]); }); g = r; } return g; };
function rsEncode(data, n) { const g = pPoly(n), r = data.concat(new Array(n).fill(0)); for (let i = 0; i < data.length; i++) { const c = r[i]; if (c) for (let j = 0; j < g.length; j++) r[i + j] ^= mul(g[j], c); } return r.slice(data.length); }
const evalAt = (p, x) => p.reduce((a, c) => mul(a, x) ^ c, 0);
function rsDecode(msg, nsym) {
  const syn = Array.from({ length: nsym }, (_, i) => evalAt(msg, EXP[i]));
  if (syn.every((s) => !s)) return { ok: true, msg: msg.slice(), fixed: 0 };
  let C = [1], B = [1], L = 0, m = 1, b = 1;
  for (let n = 0; n < nsym; n++) {
    let d = syn[n]; for (let i = 1; i <= L; i++) d ^= mul(C[i] || 0, syn[n - i]);
    if (d === 0) { m++; continue; }
    const T = C.slice(), coef = div(d, b); const need = B.length + m; while (C.length < need) C.push(0);
    for (let i = 0; i < B.length; i++) C[i + m] ^= mul(coef, B[i]);
    if (2 * L <= n) { L = n + 1 - L; B = T; b = d; m = 1; } else m++;
  }
  if (2 * L > nsym) return { ok: false };
  const N = msg.length, pos = [];
  for (let i = 0; i < N; i++) { const x = EXP[(255 - (N - 1 - i)) % 255]; let v = 0; for (let k = C.length - 1; k >= 0; k--) v = mul(v, x) ^ (C[k] || 0); if (v === 0) pos.push(i); }
  if (pos.length !== L) return { ok: false };
  const omega = new Array(nsym).fill(0); for (let i = 0; i < nsym; i++) { let v = 0; for (let j = 0; j <= i; j++) v ^= mul(C[j] || 0, syn[i - j]); omega[i] = v; }
  const out = msg.slice();
  for (const p of pos) { const xi = EXP[(N - 1 - p) % 255], xiInv = div(1, xi); let num2 = 0; for (let i = nsym - 1; i >= 0; i--) num2 = mul(num2, xiInv) ^ omega[i]; let den = 0; for (let i = 1; i < C.length; i += 2) den ^= mul(C[i] || 0, EXP[(255 - (LOG[xi] * (i - 1)) % 255) % 255]); if (!den) return { ok: false }; out[p] ^= mul(xi, div(num2, den)); }
  const chk = Array.from({ length: nsym }, (_, i) => evalAt(out, EXP[i]));
  if (chk.some((s) => s)) return { ok: false };
  return { ok: true, msg: out, fixed: L };
}
const state = { text: 'https://example.com/', lv: 'M', dirt: new Map(), pen: 'black', base: [], fn: [], order: [] };
const lesson = { answer: 'show' };
const cv = $('cv');
const isFn = (r, c) => { if ((r < 9 && c < 9) || (r < 9 && c >= SIZE - 8) || (r >= SIZE - 8 && c < 9)) return true; if (r === 6 || c === 6) return true; if (r >= 16 && r <= 20 && c >= 16 && c <= 20) return true; return false; };
function bch(fmt) { let d = fmt << 10; for (let i = 14; i >= 10; i--) if (d & (1 << i)) d ^= 0x537 << (i - 10); return ((fmt << 10) | d) ^ 0x5412; }
function placeOrder() { const o = []; let up = true; for (let col = SIZE - 1; col > 0; col -= 2) { if (col === 6) col--; for (let i = 0; i < SIZE; i++) { const r = up ? SIZE - 1 - i : i; for (const c of [col, col - 1]) if (!isFn(r, c)) o.push([r, c]); } up = !up; } return o; }
const mask = (r, c) => (r + c) % 2 === 0;
function encode() {
  const sp = SPEC[state.lv], bytes = [...new TextEncoder().encode(state.text)].slice(0, sp.d - 2);
  const bits = []; const put = (v, n) => { for (let i = n - 1; i >= 0; i--) bits.push((v >> i) & 1); };
  put(4, 4); put(bytes.length, 8); bytes.forEach((b) => put(b, 8)); put(0, Math.min(4, sp.d * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let k = 0; data.length < sp.d; k++) data.push(k % 2 ? 0x11 : 0xec);
  const all = data.concat(rsEncode(data, sp.e));
  const grid = Array.from({ length: SIZE }, () => new Array(SIZE).fill(0));
  const finder = (r0, c0) => { for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) grid[r0 + r][c0 + c] = r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4) ? 1 : 0; };
  finder(0, 0); finder(0, SIZE - 7); finder(SIZE - 7, 0);
  for (let i = 8; i < SIZE - 8; i++) { grid[6][i] = i % 2 ? 0 : 1; grid[i][6] = i % 2 ? 0 : 1; }
  for (let r = 16; r <= 20; r++) for (let c = 16; c <= 20; c++) grid[r][c] = r === 16 || r === 20 || c === 16 || c === 20 || (r === 18 && c === 18) ? 1 : 0;
  const f = bch((sp.bits << 3) | 0), fb = (i) => (f >> i) & 1;
  const a = [[8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5], [8, 7], [8, 8], [7, 8], [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8]];
  a.forEach(([r, c], i) => { grid[r][c] = fb(i); });
  for (let i = 0; i < 8; i++) grid[8][SIZE - 1 - i] = fb(i);
  for (let i = 8; i < 15; i++) grid[SIZE - 15 + i][8] = fb(i);
  grid[SIZE - 8][8] = 1;
  state.order = placeOrder();
  const bitsAll = all.flatMap((b) => Array.from({ length: 8 }, (_, i) => (b >> (7 - i)) & 1));
  state.order.forEach(([r, c], i) => { const v = bitsAll[i] || 0; grid[r][c] = v ^ (mask(r, c) ? 1 : 0); });
  state.base = grid; state.codewords = all;
}
const cellVal = (r, c) => { const k = `${r},${c}`; if (state.dirt.has(k)) return state.dirt.get(k); return state.base[r][c]; };
function read() {
  const sp = SPEC[state.lv], n = sp.d + sp.e, recv = new Array(n).fill(0);
  state.order.forEach(([r, c], i) => { const k = Math.floor(i / 8); if (k < n) recv[k] |= (cellVal(r, c) ^ (mask(r, c) ? 1 : 0)) << (7 - (i % 8)); });
  const wrong = recv.filter((b, i) => b !== state.codewords[i]).length;
  const res = rsDecode(recv, sp.e);
  if (!res.ok) return { wrong, ok: false };
  const d = res.msg.slice(0, sp.d), bits = d.flatMap((b) => Array.from({ length: 8 }, (_, i) => (b >> (7 - i)) & 1)), getN = (s, l) => parseInt(bits.slice(s, s + l).join(''), 2);
  const len = getN(4, 8), bytes = []; for (let i = 0; i < len && 12 + i * 8 < bits.length; i++) bytes.push(getN(12 + i * 8, 8));
  return { wrong, ok: true, text: new TextDecoder().decode(new Uint8Array(bytes)) };
}
const geom = () => { const r = cv.getBoundingClientRect(), Q = 2, s = Math.min(r.width, r.height) / (SIZE + Q * 2); return { s, x0: (r.width - s * SIZE) / 2, y0: (r.height - s * SIZE) / 2, r }; };
function draw() {
  const { ctx, W, H } = canvas(cv), { s, x0, y0 } = geom();
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
    const k = `${r},${c}`, dirty = state.dirt.has(k), v = cellVal(r, c);
    ctx.fillStyle = dirty ? (v ? '#5a3a1a' : '#fbeed2') : v ? '#000' : '#fff';
    ctx.fillRect(x0 + c * s, y0 + r * s, Math.ceil(s), Math.ceil(s));
  }
}
const redraw = redrawer(draw);
function update() {
  const sp = SPEC[state.lv], res = read(), hidden = lesson.answer !== 'show';
  if (document.activeElement !== $('txt')) $('txt').value = state.text;
  const box = $('decoded');
  const html = res.ok ? `<span class="pill ok">読めた</span> <b>${esc(res.text)}</b>` : '<span class="pill warn">読めない</span> 汚れが多すぎて直せません';
  if (hidden) hideable(box, html, true); else { box.className = 'readout'; box.onclick = null; box.innerHTML = html; }
  $('bad').textContent = `${res.wrong} 個`; $('bad').className = `v ${res.wrong > sp.e / 2 ? 'bad' : ''}`;
  $('cap').textContent = `${sp.e / 2} 個`;
  $('room').textContent = `${sp.d - 2} B`;
  const used = new TextEncoder().encode(state.text).length;
  $('calc').innerHTML = `全部で ${sp.d + sp.e} ブロック ＝ データ ${sp.d} ＋ 訂正 ${sp.e}<br>直せるのは 訂正 ${sp.e} ÷ 2 ＝ <b>${sp.e / 2}</b> ブロック（全体の約 ${Math.round(((sp.e / 2) / (sp.d + sp.e)) * 100)}%）<br>今の文字は ${used} バイト${used > sp.d - 2 ? `<span class="pill warn">${sp.d - 2} バイトをこえた分は切れます</span>` : ''}`;
  redraw();
}
const setPen = seg('penSeg', (v) => { state.pen = v; });
const setLv = seg('lvSeg', (v) => { state.lv = v; state.dirt.clear(); encode(); update(); });
function paintAt(e) {
  const { s, x0, y0, r } = geom(), c = Math.floor((e.clientX - r.left - x0) / s), rr = Math.floor((e.clientY - r.top - y0) / s);
  if (rr < 0 || c < 0 || rr >= SIZE || c >= SIZE) return;
  const k = `${rr},${c}`;
  if (state.pen === 'erase') state.dirt.delete(k); else state.dirt.set(k, state.pen === 'black' ? 1 : 0);
  update();
}
let painting = false;
cv.addEventListener('pointerdown', (e) => { painting = true; cv.setPointerCapture?.(e.pointerId); paintAt(e); });
cv.addEventListener('pointermove', (e) => { if (painting) paintAt(e); });
window.addEventListener('pointerup', () => { painting = false; });
$('stainBtn').addEventListener('click', () => { const R = rng(Date.now() & 0xffff), cx = 9 + R.int(9), cy = 9 + R.int(9), a = 3 + R.int(2), b = 2 + R.int(2); for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) if (!isFn(r, c) && ((r - cy) / b) ** 2 + ((c - cx) / a) ** 2 < 1) state.dirt.set(`${r},${c}`, 1); update(); });
$('randBtn').addEventListener('click', () => { const R = rng(Date.now() & 0xffff); for (let i = 0; i < 5; i++) { const [r, c] = R.pick(state.order); state.dirt.set(`${r},${c}`, state.base[r][c] ? 0 : 1); } update(); });
$('cleanBtn').addEventListener('click', () => { state.dirt.clear(); update(); });
$('txt').addEventListener('input', (e) => { state.text = e.target.value; state.dirt.clear(); encode(); update(); });
new ResizeObserver(redraw).observe(cv);
encode(); update();
window.Steps.init('qr-code', (v, { entered }) => {
  if (entered) {
    if (v.lv) { state.lv = v.lv; setLv(v.lv); }
    if (v.text) state.text = String(v.text);
    state.dirt.clear(); encode();
    if (v.pen) { state.pen = v.pen; setPen(v.pen); }
  }
  lesson.answer = v.answer;
  update();
});
