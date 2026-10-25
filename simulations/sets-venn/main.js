'use strict';

/*
 * 集合とベン図（数Ⅰ (1) 集合と命題／数A 場合の数）
 * 全体集合 U ＝ {1, 2, …, N}。A・B・C は条件で決める（〇の倍数・素数・平方数・〇以下・24 の約数など）。
 * 要素をベン図の領域に入れ、選んだ式（A∩B、A∪B、補集合など）の領域をぬる。個数の公式も同時に確かめる。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const isPrime = (n) => { if (n < 2) return false; for (let k = 2; k * k <= n; k++) if (n % k === 0) return false; return true; };
const CONDS = {
  m2: ['2 の倍数', (n) => n % 2 === 0], m3: ['3 の倍数', (n) => n % 3 === 0], m4: ['4 の倍数', (n) => n % 4 === 0], m5: ['5 の倍数', (n) => n % 5 === 0], m6: ['6 の倍数', (n) => n % 6 === 0],
  prime: ['素数', isPrime], sq: ['平方数', (n) => Number.isInteger(Math.sqrt(n))], le10: ['10 以下', (n) => n <= 10], d24: ['24 の約数', (n) => 24 % n === 0], odd: ['奇数', (n) => n % 2 === 1],
};
// 領域の式（in：[a, b, c] → 真偽）
const OPS = {
  A: ['A', (a) => a], B: ['B', (a, b) => b], AnB: ['A ∩ B', (a, b) => a && b], AuB: ['A ∪ B', (a, b) => a || b], Ac: ['A̅（A の補集合）', (a) => !a],
  AnBc: ['A ∩ B̅', (a, b) => a && !b], AuBc: ['A ∪ B の補集合', (a, b) => !(a || b)], AcnBc: ['A̅ ∩ B̅', (a, b) => !a && !b], AnBc2: ['A ∩ B の補集合', (a, b) => !(a && b)], AcuBc: ['A̅ ∪ B̅', (a, b) => !a || !b],
  AnBnC: ['A ∩ B ∩ C', (a, b, c) => a && b && c], AuBuC: ['A ∪ B ∪ C', (a, b, c) => a || b || c], AnBuC: ['(A ∩ B) ∪ C', (a, b, c) => (a && b) || c],
};
const state = { N: 30, a: 'm2', b: 'm3', c: 'm5', useC: false, op: 'AnB' };
const lesson = { answer: 'show', lock: false };
for (const id of ['aSel', 'bSel', 'cSel']) $(id).innerHTML = Object.entries(CONDS).map(([k, [n]]) => `<option value="${k}">${n}</option>`).join('');

const cv = $('plane'), ctx = cv.getContext('2d');
function geo(W, H) {
  const r = Math.min(W, H) * (state.useC ? 0.25 : 0.3);
  if (!state.useC) return { r, A: [W / 2 - r * 0.6, H / 2], B: [W / 2 + r * 0.6, H / 2] };
  return { r, A: [W / 2 - r * 0.58, H / 2 - r * 0.4], B: [W / 2 + r * 0.58, H / 2 - r * 0.4], C: [W / 2, H / 2 + r * 0.6] };
}
function draw() {
  const rr = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = Math.max(1, rr.width * dpr); cv.height = Math.max(1, rr.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = rr.width, H = rr.height, g = geo(W, H), hidden = lesson.answer !== 'show';
  ctx.clearRect(0, 0, W, H);
  const inC = (p, c) => Math.hypot(p[0] - c[0], p[1] - c[1]) < g.r;
  // 領域をぬる（細かい画素で式を判定）
  const f = OPS[state.op][1], step = 4;
  if (!hidden) {
    ctx.fillStyle = 'rgba(226,112,58,0.35)';
    for (let y = 8; y < H - 8; y += step) for (let x = 8; x < W - 8; x += step) { const p = [x + step / 2, y + step / 2]; if (f(inC(p, g.A), inC(p, g.B), g.C ? inC(p, g.C) : false)) ctx.fillRect(x, y, step, step); }
  }
  ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.strokeRect(8, 8, W - 16, H - 16);
  ctx.font = `700 15px ${Plot.FONT}`; ctx.fillStyle = '#1f2933'; ctx.fillText(`U（1〜${state.N}）`, 16, 28);
  for (const [k, c, col] of [['A', g.A, COLORS.main], ['B', g.B, COLORS.red], ['C', g.C, COLORS.second]]) {
    if (!c) continue;
    ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(c[0], c[1], g.r, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = col; ctx.font = `700 15px ${Plot.FONT}`; ctx.fillText(`${k}：${CONDS[state[k.toLowerCase()]][0]}`, c[0] + (k === 'A' ? -g.r : k === 'B' ? g.r * 0.2 : -g.r * 0.4), c[1] + (k === 'C' ? g.r + 18 : -g.r - 8));
  }
  // 要素を領域に置く
  const groups = {};
  for (let n = 1; n <= state.N; n++) { const key = [CONDS[state.a][1](n), CONDS[state.b][1](n), state.useC && CONDS[state.c][1](n)].map(Number).join(''); (groups[key] = groups[key] || []).push(n); }
  const center = (key) => {
    const [a, b, c] = key.split('').map(Number);
    if (!a && !b && !c) return [W - 70, H - 60, 'out'];
    const pts = [g.A, g.B, g.C].filter(Boolean), ins = [a, b, c].slice(0, pts.length);
    let sx = 0, sy = 0, k = 0;
    // 中にある円の中心の平均から、外の円の中心と反対へずらす
    pts.forEach((p, i) => { if (ins[i]) { sx += p[0]; sy += p[1]; k++; } });
    sx /= k; sy /= k;
    pts.forEach((p, i) => { if (!ins[i]) { const dx = sx - p[0], dy = sy - p[1], d = Math.hypot(dx, dy) || 1; sx += (dx / d) * g.r * 0.35; sy += (dy / d) * g.r * 0.35; } });
    return [sx, sy];
  };
  ctx.font = `13px ${Plot.FONT}`; ctx.textAlign = 'center';
  for (const [key, list] of Object.entries(groups)) {
    const [cx, cy, out] = center(key), cols = out ? 6 : Math.max(2, Math.ceil(Math.sqrt(list.length))), dx = 22, dy = 17;
    list.forEach((n, i) => {
      const r = Math.floor(i / cols), c = i % cols, rows = Math.ceil(list.length / cols);
      let x = cx + (c - (Math.min(cols, list.length) - 1) / 2) * dx, y = cy + (r - (rows - 1) / 2) * dy;
      if (out) { x = W - 24 - (cols - 1 - c) * dx; y = H - 24 - (rows - 1 - r) * dy; }
      const sel = f(...key.split('').map((v) => v === '1'));
      ctx.fillStyle = !hidden && sel ? '#b4471a' : '#1f2933'; ctx.font = `${!hidden && sel ? '700 ' : ''}13px ${Plot.FONT}`;
      ctx.fillText(String(n), x, y + 4);
    });
  }
  ctx.textAlign = 'left';
}
const redraw = redrawer(draw);

function update() {
  const hidden = lesson.answer !== 'show';
  $('aSel').value = state.a; $('bSel').value = state.b; $('cSel').value = state.c; $('cChk').checked = state.useC;
  for (const id of ['aSel', 'bSel', 'cSel', 'cChk', 'uR']) $(id).disabled = lesson.lock;
  $('cSel').disabled = lesson.lock || !state.useC;
  $('uR').value = state.N; $('uV').textContent = state.N;
  const keys = Object.keys(OPS).filter((k) => state.useC || !['AnBnC', 'AuBuC', 'AnBuC'].includes(k));
  if (!keys.includes(state.op)) state.op = 'AnB';
  $('ops').innerHTML = keys.map((k) => `<button class="btn" type="button" data-o="${k}" aria-pressed="${k === state.op}">${OPS[k][0]}</button>`).join('');
  $('ops').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { state.op = b.dataset.o; update(); }));
  const U = Array.from({ length: state.N }, (_, i) => i + 1), A = U.filter(CONDS[state.a][1]), B = U.filter(CONDS[state.b][1]), Cc = state.useC ? U.filter(CONDS[state.c][1]) : [];
  const has = (S, n) => S.includes(n), AB = A.filter((n) => has(B, n));
  const f = OPS[state.op][1], sel = U.filter((n) => f(has(A, n), has(B, n), has(Cc, n)));
  let html = `n(A) ＝ ${A.length}、n(B) ＝ ${B.length}${state.useC ? `、n(C) ＝ ${Cc.length}` : ''}、n(A∩B) ＝ ${AB.length}<br>`;
  html += `n(A ∪ B) ＝ ${A.length} ＋ ${B.length} − ${AB.length} ＝ <b></b><br>`;
  if (state.useC) { const BC = B.filter((n) => has(Cc, n)), CA = Cc.filter((n) => has(A, n)), ABC = AB.filter((n) => has(Cc, n)); html += `n(A∪B∪C) ＝ ${A.length}＋${B.length}＋${Cc.length}−${AB.length}−${BC.length}−${CA.length}＋${ABC.length} ＝ <i></i><br>`; }
  html += `<hr>${OPS[state.op][0]} ＝ {<span></span>}<br>要素の個数：<u></u>`;
  $('calc').innerHTML = html;
  hideable($('calc').querySelector('b'), String(A.length + B.length - AB.length), hidden);
  if (state.useC) { const BC = B.filter((n) => has(Cc, n)), CA = Cc.filter((n) => has(A, n)), ABC = AB.filter((n) => has(Cc, n)); hideable($('calc').querySelector('i'), String(A.length + B.length + Cc.length - AB.length - BC.length - CA.length + ABC.length), hidden); }
  hideable($('calc').querySelector('span'), sel.join(', ') || ' ', hidden);
  hideable($('calc').querySelector('u'), String(sel.length), hidden);
  redraw();
}
$('aSel').addEventListener('change', (e) => { state.a = e.target.value; update(); });
$('bSel').addEventListener('change', (e) => { state.b = e.target.value; update(); });
$('cSel').addEventListener('change', (e) => { state.c = e.target.value; update(); });
$('cChk').addEventListener('change', (e) => { state.useC = e.target.checked; update(); });
$('uR').addEventListener('input', (e) => { state.N = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('sets-venn', (v, { entered }) => {
  if (entered) {
    for (const k of ['a', 'b', 'c']) if (v[k] && CONDS[v[k]]) state[k] = v[k];
    if (v.useC !== undefined) state.useC = !!v.useC;
    if (v.op && OPS[v.op]) state.op = v.op;
    const n = Number(v.N);
    if (v.N !== null && v.N !== '' && Number.isFinite(n)) state.N = Math.max(10, Math.min(60, Math.round(n)));
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
