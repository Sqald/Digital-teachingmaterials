'use strict';

/*
 * 化学反応式の係数合わせ（化学基礎 (3) 化学反応式）
 * 化学式を読んで原子を数え、両辺をくらべる。正しい係数は 1〜12 の整数をしらみつぶしに探して、いちばん小さい組を答えにする。
 */

const { hideable, COLORS, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const RX = ['H2 + O2 -> H2O', 'CH4 + O2 -> CO2 + H2O', 'C3H8 + O2 -> CO2 + H2O', 'Fe + O2 -> Fe2O3', 'Al + HCl -> AlCl3 + H2', 'NaHCO3 -> Na2CO3 + H2O + CO2', 'C6H12O6 + O2 -> CO2 + H2O', 'Cu + HNO3 -> Cu(NO3)2 + NO + H2O', 'KMnO4 + HCl -> KCl + MnCl2 + H2O + Cl2'];
const sub = (s) => s.replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[d]).replace(/->/, '→');
function atoms(f) { const cnt = {}; const rec = (str, mul) => { const re = /([A-Z][a-z]?)(\d*)|\(([^()]*)\)(\d*)/g; let t; while ((t = re.exec(str))) { if (t[1]) cnt[t[1]] = (cnt[t[1]] || 0) + (t[2] ? Number(t[2]) : 1) * mul; else rec(t[3], (t[4] ? Number(t[4]) : 1) * mul); } }; rec(f, 1); return cnt; }
function parse(eq) { const [l, r] = eq.split(/->|→|=/).map((s) => s.split('+').map((x) => x.trim()).filter(Boolean)); if (!l || !r || !l.length || !r.length) return null; return { L: l, R: r }; }
function count(P, co) { const sp = [...P.L, ...P.R], L = {}, R = {}; sp.forEach((f, i) => { const a = atoms(f), side = i < P.L.length ? L : R; for (const [e, n] of Object.entries(a)) side[e] = (side[e] || 0) + n * co[i]; }); return { L, R, els: [...new Set([...Object.keys(L), ...Object.keys(R)])] }; }
function solve(P) {
  // 原子ごとの式（左は ＋、右は −）の行列を簡約化して、自由な係数が 1 つのときの整数解を求める
  const sp = [...P.L, ...P.R], n = sp.length, A = sp.map((f) => atoms(f)), els = [...new Set(A.flatMap((a) => Object.keys(a)))];
  const M = els.map((e) => sp.map((f, i) => (A[i][e] || 0) * (i < P.L.length ? 1 : -1)));
  const piv = []; let row = 0;
  for (let col = 0; col < n && row < M.length; col++) {
    let best = row; for (let r = row; r < M.length; r++) if (Math.abs(M[r][col]) > Math.abs(M[best][col])) best = r;
    if (Math.abs(M[best][col]) < 1e-9) continue;
    [M[row], M[best]] = [M[best], M[row]]; const d = M[row][col]; M[row] = M[row].map((v) => v / d);
    for (let r = 0; r < M.length; r++) if (r !== row) { const f = M[r][col]; if (f) M[r] = M[r].map((v, j) => v - f * M[row][j]); }
    piv.push(col); row++;
  }
  const free = [...Array(n).keys()].filter((c) => !piv.includes(c)); if (free.length !== 1) return null;
  const x = new Array(n).fill(0); x[free[0]] = 1; piv.forEach((c, r) => { x[c] = -M[r][free[0]]; });
  if (x.some((v) => v <= 1e-9)) return null;
  for (let k = 1; k <= 2000; k++) { const y = x.map((v) => v * k); if (y.every((v) => Math.abs(v - Math.round(v)) < 1e-6)) return y.map(Math.round); }
  return null;
}
const state = { eq: RX[1], co: [1, 1, 1, 1] };
const lesson = { answer: 'show', lock: false };
let P = parse(state.eq), ans = solve(P);
$('rxSel').innerHTML = RX.map((r, i) => `<option value="${i}">${sub(r)}</option>`).join('');
function build() {
  P = parse(state.eq); ans = P ? solve(P) : null; state.co = new Array(P ? P.L.length + P.R.length : 0).fill(1);
  const sp = P ? [...P.L, ...P.R] : [];
  $('eq').innerHTML = sp.map((f, i) => `${i === P.L.length ? '<span>→</span>' : i > 0 ? '<span>＋</span>' : ''}<span class="coef"><input type="number" min="1" max="30" step="1" value="1" data-i="${i}" aria-label="${f} の係数"><b>${sub(f)}</b></span>`).join('');
  $('eq').querySelectorAll('input').forEach((inp) => inp.addEventListener('input', () => { const v = Math.max(1, Math.round(Number(inp.value) || 1)); state.co[Number(inp.dataset.i)] = v; update(); }));
}
const cv = $('plane'), ctx = cv.getContext('2d');
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height; ctx.clearRect(0, 0, W, H); if (!P) return;
  const c = count(P, state.co), els = c.els, mx = Math.max(1, ...els.map((e) => Math.max(c.L[e] || 0, c.R[e] || 0))), gw = (W - 20) / els.length, base = H - 26, sc = (H - 60) / mx;
  els.forEach((e, i) => { const x = 10 + i * gw, l = c.L[e] || 0, rr = c.R[e] || 0, ok = l === rr; ctx.fillStyle = COLORS.main; ctx.fillRect(x + gw * 0.18, base - l * sc, gw * 0.3, l * sc); ctx.fillStyle = COLORS.warm; ctx.fillRect(x + gw * 0.52, base - rr * sc, gw * 0.3, rr * sc); ctx.fillStyle = '#1f2933'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(l, x + gw * 0.33, base - l * sc - 4); ctx.fillText(rr, x + gw * 0.67, base - rr * sc - 4); ctx.font = `700 14px ${Plot.FONT}`; ctx.fillStyle = ok ? '#23885b' : COLORS.red; ctx.fillText(`${e} ${ok ? '○' : '×'}`, x + gw / 2, base + 18); });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show';
  $('rxSel').disabled = lesson.lock;
  if (!P) { $('status').textContent = '式が読めません。「→」か「->」で左右を分けてください。'; $('calc').textContent = ''; redraw(); return; }
  const c = count(P, state.co), done = c.els.every((e) => c.L[e] === c.R[e]);
  const g = state.co.reduce((a, b) => { const gg = (x, y) => (y ? gg(y, x % y) : x); return gg(a, b); });
  $('status').innerHTML = done ? (g > 1 ? `<span class="ok">原子の数はそろった！</span> でも全部 ${g} で割れます。いちばん簡単な整数にしよう。` : '<span class="ok">原子の数がそろった！　完成です。</span>') : 'まだ × の原子があります。係数を変えてみよう。';
  const letters = 'abcdefgh', sp = [...P.L, ...P.R];
  const eqs = c.els.map((e) => { const side = (arr, off) => arr.map((f, i) => { const n = atoms(f)[e]; return n ? `${n > 1 ? n : ''}${letters[i + off]}` : null; }).filter(Boolean).join(' ＋ ') || '0'; return `${e}：${side(P.L, 0)} ＝ ${side(P.R, P.L.length)}`; });
  $('calc').innerHTML = `未定係数法（係数を ${sp.map((f, i) => `${letters[i]}`).join('・')} とする）：<br>${eqs.join('<br>')}<br>正しい係数：<b></b>`;
  const fmtSide = (arr, off) => arr.map((f, i) => `${ans[i + off] > 1 ? ans[i + off] : ''}${sub(f)}`).join(' ＋ ');
  hideable($('calc').querySelector('b'), ans ? `${fmtSide(P.L, 0)} → ${fmtSide(P.R, P.L.length)}` : '見つかりませんでした（式を確かめてください）', hidden);
  redraw();
}
$('rxSel').addEventListener('change', (e) => { state.eq = RX[Number(e.target.value)]; $('fIn').value = ''; build(); update(); });
$('useBtn').addEventListener('click', () => { if ($('fIn').value.trim()) { state.eq = $('fIn').value.trim(); build(); update(); } });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
$('rxSel').value = 1; build(); update();

window.Steps.init('chemical-equation-balance', (v, { entered }) => {
  if (entered) { const x = Number(v.reaction); if (v.reaction !== null && v.reaction !== '' && v.reaction !== undefined && Number.isFinite(x)) { const i = Math.max(0, Math.min(RX.length - 1, Math.round(x))); state.eq = RX[i]; $('rxSel').value = i; } if (v.equation) { state.eq = v.equation; $('fIn').value = v.equation; } build(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
