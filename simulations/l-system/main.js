'use strict';

/*
 * 植物を文字の書きかえで描く（L-system）。書きかえをくり返した文字列を本当に作り、タートルグラフィックス（[ ] はスタック）で描く。図形の大きさは描いたあとの外わくに合わせる。
 */
const { $, canvas, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const PRE = { tree: ['木', 'F', 'F=F[+F]F[-F]F', 25.7, 4], bush: ['しげみ', 'F', 'F=FF-[-F+F+F]+[+F-F-F]', 22.5, 4], weed: ['草', 'X', 'X=F+[[X]-X]-F[-FX]+X, F=FF', 25, 5], koch: ['コッホ曲線（雪の結晶のふち）', 'F', 'F=F+F--F+F', 60, 3], sier: ['シェルピンスキーの三角形', 'F-G-G', 'F=F-G+F+G-F, G=GG', 120, 5], dragon: ['ドラゴン曲線', 'FX', 'X=X+YF+, Y=-FX-Y', 90, 10] };
const state = { ax: 'F', rule: 'F=F[+F]F[-F]F', angle: 25.7, n: 4, jit: 0, seed: 1, pre: 'tree' };
const lesson = { answer: 'show' };
const cv = $('cv');
const MAXLEN = 400000;
function parseRules(s) { const r = {}; s.split(/[,、\n]/).forEach((p) => { const m = p.trim().match(/^(.)\s*[=→]\s*(.*)$/); if (m) r[m[1]] = m[2].replace(/\s/g, '').replace(/−/g, '-').replace(/＋/g, '+'); }); return r; }
function expand() {
  const R = parseRules(state.rule), lens = [], counts = []; let s = state.ax.replace(/\s/g, '');
  const cntF = (x) => (x.match(/[FG]/g) || []).length;
  lens.push(s.length); counts.push(cntF(s));
  let cut = false;
  for (let i = 0; i < state.n; i++) { let t = ''; for (const c of s) { t += R[c] ?? c; if (t.length > MAXLEN) { cut = true; break; } } if (cut) break; s = t; lens.push(s.length); counts.push(cntF(s)); }
  return { s, lens, counts, cut, R };
}
function draw() {
  const { ctx, W, H } = canvas(cv), E = expand(), Rn = rng(state.seed), a0 = (state.angle * Math.PI) / 180;
  const segs = []; let x = 0, y = 0, d = -Math.PI / 2; const st = [];
  for (const c of E.s) {
    if (c === 'F' || c === 'G' || c === 'f') { const nx = x + Math.cos(d), ny = y + Math.sin(d); if (c !== 'f') segs.push([x, y, nx, ny, st.length]); x = nx; y = ny; }
    else if (c === '+') d -= a0 + (state.jit ? ((Rn() - 0.5) * 2 * state.jit * Math.PI) / 180 : 0);
    else if (c === '-') d += a0 + (state.jit ? ((Rn() - 0.5) * 2 * state.jit * Math.PI) / 180 : 0);
    else if (c === '[') st.push([x, y, d]); else if (c === ']' && st.length) [x, y, d] = st.pop();
  }
  if (!segs.length) return;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; segs.forEach(([a, b, c, e]) => { x0 = Math.min(x0, a, c); x1 = Math.max(x1, a, c); y0 = Math.min(y0, b, e); y1 = Math.max(y1, b, e); });
  const sc = Math.min((W - 20) / Math.max(1e-9, x1 - x0), (H - 20) / Math.max(1e-9, y1 - y0)), ox = (W - (x1 - x0) * sc) / 2 - x0 * sc, oy = (H - (y1 - y0) * sc) / 2 - y0 * sc;
  const maxDepth = Math.max(1, ...segs.map((s2) => s2[4]));
  ctx.lineCap = 'round'; ctx.lineWidth = segs.length > 20000 ? 0.6 : 1.2;
  segs.forEach(([a, b, c, e, dep]) => { const t = dep / maxDepth; ctx.strokeStyle = `rgb(${Math.round(90 - 50 * t)},${Math.round(70 + 100 * t)},${Math.round(40 + 30 * t)})`; ctx.beginPath(); ctx.moveTo(ox + a * sc, oy + b * sc); ctx.lineTo(ox + c * sc, oy + e * sc); ctx.stroke(); });
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', E = expand();
  $('nR').value = state.n; $('nV').textContent = `${state.n} 回`; $('aR').value = state.angle; $('aV').textContent = `${state.angle}°`; $('jR').value = state.jit; $('jV').textContent = `±${state.jit}°`;
  if (document.activeElement !== $('axIn')) $('axIn').value = state.ax; if (document.activeElement !== $('ruleIn')) $('ruleIn').value = state.rule;
  $('tb').innerHTML = `<tr><th>回数</th><th class="num">文字の数</th><th class="num">線（F・G）の数</th></tr>${E.lens.map((l, i) => `<tr><td>${i}</td><td class="num">${hide && i > 1 ? '？' : l.toLocaleString()}</td><td class="num">${hide && i > 1 ? '？' : E.counts[i].toLocaleString()}</td></tr>`).join('')}${E.cut ? `<tr><td colspan="3">長すぎるので ${E.lens.length - 1} 回で止めた</td></tr>` : ''}`;
  $('str').textContent = E.s.length > 600 ? `${E.s.slice(0, 600)}…（全部で ${E.s.length.toLocaleString()} 文字）` : E.s;
  redraw();
}
$('preSel').innerHTML = Object.entries(PRE).map(([k, p]) => `<option value="${k}">${p[0]}</option>`).join('') + '<option value="">（自分で作る）</option>';
function preset(k) { const p = PRE[k]; if (!p) return; state.pre = k; [, state.ax, state.rule, state.angle, state.n] = p; $('preSel').value = k; render(); }
$('preSel').addEventListener('change', (e) => preset(e.target.value));
$('axIn').addEventListener('input', (e) => { state.ax = e.target.value.slice(0, 20); $('preSel').value = ''; render(); });
$('ruleIn').addEventListener('input', (e) => { state.rule = e.target.value.slice(0, 120); $('preSel').value = ''; render(); });
$('nR').addEventListener('input', (e) => { state.n = Math.round(Number(e.target.value)); render(); });
$('aR').addEventListener('input', (e) => { state.angle = Number(e.target.value); render(); });
$('jR').addEventListener('input', (e) => { state.jit = Math.round(Number(e.target.value)); render(); });
$('rndBtn').addEventListener('click', () => { state.seed++; if (!state.jit) state.jit = 8; render(); });
new ResizeObserver(redraw).observe(cv);
preset('tree');
window.Steps.init('l-system', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.pre && PRE[v.pre]) preset(v.pre); if (num(v.n) !== null) state.n = Math.max(0, Math.min(8, Math.round(num(v.n)))); if (num(v.angle)) state.angle = num(v.angle); if (num(v.jit) !== null) state.jit = num(v.jit); }
  render();
});
