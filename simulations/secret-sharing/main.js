'use strict';

/*
 * 秘密を分けて守る（シャミアの秘密分散）。秘密を定数項にした (k−1) 次式の値を配り、集めた点からラグランジュ補間で本当に戻す。本物の方式は素数 10007 の余りの世界（逆元はフェルマーの小定理）で計算する。
 */
const { $, canvas, seg, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const P = 10007, NAMES = ['アオイ', 'ハルト', 'ユイ', 'ソウタ', 'メイ', 'リク'];
const state = { mode: 'real', s: 1234, k: 2, n: 3, coef: [], pick: new Set([0, 1]), seed: 3 };
const lesson = { answer: 'show' };
const cv = $('cv');
const mod = (a) => ((a % P) + P) % P;
const pw = (b, e) => { let r = 1; b = mod(b); while (e) { if (e & 1) r = (r * b) % P; b = (b * b) % P; e >>= 1; } return r; };
const inv = (a) => pw(a, P - 2);
function deal() { const R = rng(state.seed); state.coef = Array.from({ length: 3 }, () => (state.mode === 'mod' ? 1 + R.int(P - 1) : 1 + R.int(200) * (R() < 0.5 ? -1 : 1))); }
const sMax = () => (state.mode === 'mod' ? P - 1 : 9999);
function f(x) { let v = state.s, xp = 1; for (let i = 0; i < state.k - 1; i++) { xp *= x; v += state.coef[i] * xp; } return v; }
function fm(x) { let v = state.s, xp = 1; for (let i = 0; i < state.k - 1; i++) { xp = (xp * x) % P; v = mod(v + state.coef[i] * xp); } return v; }
const shares = () => Array.from({ length: state.n }, (_, i) => [i + 1, state.mode === 'mod' ? fm(i + 1) : f(i + 1)]);
// ラグランジュ補間で x＝0 の値
function lagrange(pts) {
  if (state.mode === 'mod') { let s = 0; const terms = pts.map(([xi, yi], i) => { let num_ = 1, den = 1; pts.forEach(([xj], j) => { if (j !== i) { num_ = mod(num_ * xj); den = mod(den * (xj - xi)); } }); const l = mod(num_ * inv(den)); s = mod(s + yi * l); return { xi, yi, num: num_, den, l }; }); return { v: s, terms }; }
  let s = 0; const terms = pts.map(([xi, yi], i) => { let num_ = 1, den = 1; pts.forEach(([xj], j) => { if (j !== i) { num_ *= xj; den *= xj - xi; } }); s += (yi * num_) / den; return { xi, yi, num: num_, den, l: num_ / den }; }); return { v: s, terms };
}
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', S = shares(), sel = S.filter((_, i) => state.pick.has(i));
  if (state.mode === 'mod') {
    ctx.fillStyle = '#5b6672'; ctx.font = '12px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(`余りの世界（0〜${P - 1}）では、点はばらばらに見える。グラフからは何もわからない。`, 8, 6);
    const X = (x) => 40 + (x / (state.n + 0.5)) * (W - 60), Y = (y) => H - 24 - (y / P) * (H - 50);
    ctx.strokeStyle = '#c4ccd4'; ctx.beginPath(); ctx.moveTo(40, Y(0)); ctx.lineTo(W - 10, Y(0)); ctx.moveTo(40, Y(0)); ctx.lineTo(40, Y(P)); ctx.stroke();
    S.forEach(([x, y], i) => { ctx.fillStyle = state.pick.has(i) ? COLORS.warm : '#9aa5b1'; ctx.beginPath(); ctx.arc(X(x), Y(y), 7, 0, 7); ctx.fill(); ctx.fillStyle = COLORS.ink; ctx.textAlign = 'center'; ctx.fillText(`${NAMES[i]}`, X(x), Y(y) - 20); });
    return;
  }
  const xs = [0, ...S.map((p) => p[0])], ys = [state.s, ...S.map((p) => p[1])], ymin = Math.min(...ys) - 300, ymax = Math.max(...ys) + 300;
  const X = (x) => 46 + ((x + 0.3) / (state.n + 0.8)) * (W - 60), Y = (y) => H - 20 - ((y - ymin) / (ymax - ymin)) * (H - 36);
  ctx.strokeStyle = '#c4ccd4'; ctx.beginPath(); ctx.moveTo(X(-0.3), Y(0)); ctx.lineTo(W - 8, Y(0)); ctx.moveTo(X(0), 8); ctx.lineTo(X(0), H - 14); ctx.stroke();
  ctx.fillStyle = '#5b6672'; ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; for (let x = 1; x <= state.n; x++) ctx.fillText(`x＝${x}`, X(x), H - 14);
  // 足りないとき：同じ点を通るほかの式をいくつか
  if (sel.length < state.k && sel.length >= 1) {
    for (let g = -3; g <= 3; g++) { if (!g) continue; const alt = state.s + g * 1500, pts = [[0, alt], ...sel].slice(0, state.k); if (pts.length < 2) continue; ctx.strokeStyle = 'rgba(155,165,177,0.6)'; ctx.setLineDash([4, 3]); ctx.beginPath(); for (let i = 0; i <= 60; i++) { const x = -0.3 + (i / 60) * (state.n + 0.8); let y = 0; pts.forEach(([xi, yi], a) => { let l = 1; pts.forEach(([xj], b) => { if (a !== b) l *= (x - xj) / (xi - xj); }); y += yi * l; }); if (i) ctx.lineTo(X(x), Y(y)); else ctx.moveTo(X(x), Y(y)); } ctx.stroke(); ctx.setLineDash([]); }
  }
  if (!hide) { ctx.strokeStyle = sel.length >= state.k ? '#1f7ad1' : 'rgba(31,122,209,0.25)'; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i <= 80; i++) { const x = -0.3 + (i / 80) * (state.n + 0.8); if (i) ctx.lineTo(X(x), Y(f(x))); else ctx.moveTo(X(x), Y(f(x))); } ctx.stroke(); ctx.lineWidth = 1; }
  S.forEach(([x, y], i) => { ctx.fillStyle = state.pick.has(i) ? COLORS.warm : '#9aa5b1'; ctx.beginPath(); ctx.arc(X(x), Y(y), 6, 0, 7); ctx.fill(); ctx.fillStyle = COLORS.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText(`${NAMES[i]}（${x}, ${y}）`, X(x), Y(y) - 8); });
  if (!hide && sel.length >= state.k) { ctx.strokeStyle = '#23885b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(X(0), Y(state.s), 8, 0, 7); ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = '#23885b'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(`秘密 ${state.s}`, X(0) + 12, Y(state.s)); }
}
const redraw = redrawer(draw);
const frac = (n, d) => { if (d < 0) { n = -n; d = -d; } const g = (a, b) => (b ? g(b, a % b) : Math.abs(a)); const k = g(n, d) || 1; n /= k; d /= k; return d === 1 ? `${n}` : `${n}/${d}`; };
function render() {
  const hide = lesson.answer !== 'show', S = shares(), sel = S.filter((_, i) => state.pick.has(i));
  $('sIn').value = state.s; $('kR').value = state.k; $('kV').textContent = `${state.k} 人`; $('nR').value = state.n; $('nV').textContent = `${state.n} 人`;
  $('shares').innerHTML = S.map(([x, y], i) => `<button class="share ${state.pick.has(i) ? 'on' : ''}" data-i="${i}" aria-pressed="${state.pick.has(i)}"><div class="who">${NAMES[i]}</div><div class="xy">(${x}, ${y})</div></button>`).join('');
  $('sGot').textContent = `${sel.length} ／ ${state.k} 人`;
  if (sel.length < state.k) {
    $('sRec').textContent = '？'; $('sRec').className = 'v';
    $('calc').innerHTML = `あと ${state.k - sel.length} 人分足りない。<br>${sel.length ? `${state.mode === 'mod' ? `余りの世界では、集めた点を通る式は、秘密が 0〜${P - 1} のどれでも 1 つずつ作れる。<br>だから秘密の候補は ${P.toLocaleString()} 通り全部、同じくらいありうる。` : '集めた点を通る式（灰色の点線）は、ほかにもいくらでもある。秘密はわからない。'}` : 'かけらを押して集めよう。'}`;
  } else {
    const use = sel.slice(0, state.k), L = lagrange(use), v = state.mode === 'mod' ? L.v : Math.round(L.v * 1e6) / 1e6;
    $('sRec').textContent = hide ? '？' : `${v}`; $('sRec').className = `v ${hide ? '' : v === state.s ? 'good' : 'bad'}`;
    $('calc').innerHTML = hide ? '予想してから開こう。' : `x＝0 の値 ＝ ${L.terms.map((t) => `${t.yi} × ${state.mode === 'mod' ? `${t.l}` : frac(t.num, t.den)}`).join(' ＋ ')}${state.mode === 'mod' ? `（${P} で割った余り）` : ''}<br>＝ <b>${v}</b><br><span class="note">${L.terms.map((t) => `${NAMES[t.xi - 1]}の重み ＝ ${use.filter(([xj]) => xj !== t.xi).map(([xj]) => `${xj}/(${xj}−${t.xi})`).join('×') || '1'}${state.mode === 'mod' ? ` → 余りの世界で ${t.l}` : ''}`).join('<br>')}</span>`;
  }
  redraw();
}
$('shares').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (!b) return; const i = Number(b.dataset.i); if (state.pick.has(i)) state.pick.delete(i); else state.pick.add(i); render(); });
const setMode = seg('modeSeg', (v) => { state.mode = v; if (state.s > sMax()) state.s = sMax(); deal(); render(); });
$('sIn').addEventListener('change', (e) => { const n = Math.floor(Number(e.target.value)); if (Number.isFinite(n) && n >= 0 && n <= sMax()) { state.s = n; render(); } else render(); });
$('newBtn').addEventListener('click', () => { state.seed++; deal(); render(); });
$('kR').addEventListener('input', (e) => { state.k = Math.round(Number(e.target.value)); if (state.n < state.k) state.n = state.k; render(); });
$('nR').addEventListener('input', (e) => { state.n = Math.round(Number(e.target.value)); if (state.k > state.n) state.k = state.n; [...state.pick].forEach((i) => { if (i >= state.n) state.pick.delete(i); }); render(); });
new ResizeObserver(redraw).observe(cv);
deal(); render();
window.Steps.init('secret-sharing', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    if (v.mode) { state.mode = v.mode; setMode(v.mode); }
    if (num(v.k)) state.k = Math.max(2, Math.min(4, Math.round(num(v.k)))); if (num(v.n)) state.n = Math.max(state.k, Math.min(6, Math.round(num(v.n))));
    if (v.pick !== undefined && v.pick !== '') { state.pick = new Set(String(v.pick).split(/[ ,、]+/).map(Number).filter((x) => x >= 1 && x <= state.n).map((x) => x - 1)); }
    if (num(v.s) !== null) state.s = Math.max(0, Math.min(sMax(), Math.floor(num(v.s))));
  }
  render();
});
