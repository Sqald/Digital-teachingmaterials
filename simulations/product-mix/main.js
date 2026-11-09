'use strict';

/*
 * 生産計画と線形計画法。製品 2 種類・資源 3 つの表（1 個に使う量・使える量・1 個のもうけ）から、x ≧ 0・y ≧ 0 と資源の不等式で作れる範囲の多角形を本当に作り（全部の直線の交点のうち条件を満たすもの）、頂点で利益を計算して最大を選ぶ。整数だけのときは範囲の中の整数の点を総当たりする。
 */
const { $, canvas, num, esc } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const PRE = { bread: ['パン屋', ['あんパン', 'メロンパン'], [['小麦粉（kg）', 0.1, 0.1, 6], ['オーブン（分）', 2, 4, 160], ['砂糖（kg）', 0.04, 0.02, 2.2]], [60, 80]], toy: ['おもちゃ工場', ['車', '人形'], [['組み立て（時間）', 2, 1, 40], ['ぬり（時間）', 1, 1, 26], ['検査（時間）', 0.5, 1, 20]], [300, 200]] };
const state = { names: [], res: [], p: [], x: 10, y: 10, int: false };
const lesson = { answer: 'show' };
const cv = $('cv');
function usePre(k) { const [, n, r, p] = PRE[k]; state.names = n.slice(); state.res = r.map((x) => x.slice()); state.p = p.slice(); state.x = 0; state.y = 0; }
const ok = (x, y) => x >= -1e-9 && y >= -1e-9 && state.res.every(([, a, b, c]) => a * x + b * y <= c + 1e-9);
function region() { const lines = [[1, 0, 0], [0, 1, 0], ...state.res.map(([, a, b, c]) => [a, b, c])], pts = []; for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length; j++) { const [a1, b1, c1] = lines[i], [a2, b2, c2] = lines[j], d = a1 * b2 - a2 * b1; if (Math.abs(d) < 1e-12) continue; const x = (c1 * b2 - c2 * b1) / d, y = (a1 * c2 - a2 * c1) / d; if (ok(x, y) && !pts.some((p) => Math.hypot(p[0] - x, p[1] - y) < 1e-6)) pts.push([x, y]); } const cx = pts.reduce((s, p) => s + p[0], 0) / Math.max(1, pts.length), cy = pts.reduce((s, p) => s + p[1], 0) / Math.max(1, pts.length); pts.sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx)); return pts; }
const prof = (x, y) => state.p[0] * x + state.p[1] * y;
function best() { const V = region(); let b = null; V.forEach(([x, y]) => { const v = prof(x, y); if (!b || v > b.v + 1e-9) b = { x, y, v }; }); let bi = null; if (state.int && b) { const mx = Math.ceil(Math.max(...V.map((p) => p[0]))), my = Math.ceil(Math.max(...V.map((p) => p[1]))); for (let x = 0; x <= mx; x++) for (let y = 0; y <= my; y++) if (ok(x, y)) { const v = prof(x, y); if (!bi || v > bi.v) bi = { x, y, v }; } } return { V, b, bi }; }
let G = null;
function draw() {
  const { ctx, W, H } = canvas(cv), B0 = best(), hide = lesson.answer !== 'show', mx = Math.max(10, ...B0.V.map((p) => p[0])) * 1.15, my = Math.max(10, ...B0.V.map((p) => p[1])) * 1.15, L = 40, R = W - 12, T = 12, Bt = H - 34, X = (x) => L + (x / mx) * (R - L), Y = (y) => Bt - (y / my) * (Bt - T); G = { X, Y, mx, my, L, R, T, Bt };
  ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, Bt); ctx.lineTo(R, Bt); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(`${state.names[0]}（個） →`, (L + R) / 2, H - 6); ctx.save(); ctx.translate(12, (T + Bt) / 2); ctx.rotate(-Math.PI / 2); ctx.fillText(`${state.names[1]}（個） →`, 0, 0); ctx.restore(); for (let k = 0; k <= 4; k++) { ctx.textAlign = 'center'; ctx.fillText(Math.round((mx * k) / 4), X((mx * k) / 4), Bt + 12); ctx.textAlign = 'right'; ctx.fillText(Math.round((my * k) / 4), L - 3, Y((my * k) / 4) + 3); }
  const cols = ['#8e44ad', '#23885b', '#b4521f']; state.res.forEach(([n, a, b, c], i) => { ctx.save(); ctx.beginPath(); ctx.rect(L, T, R - L, Bt - T); ctx.clip(); ctx.strokeStyle = cols[i]; ctx.lineWidth = 1.5; ctx.beginPath(); if (Math.abs(b) > 1e-12) { ctx.moveTo(X(0), Y(c / b)); ctx.lineTo(X(mx), Y((c - a * mx) / b)); } else { ctx.moveTo(X(c / a), Y(0)); ctx.lineTo(X(c / a), Y(my)); } ctx.stroke(); ctx.restore(); ctx.lineWidth = 1; ctx.fillStyle = cols[i]; ctx.textAlign = 'left'; const lx = Math.min(mx * 0.7, c / Math.max(a, 1e-9) * 0.5); ctx.fillText(n.replace(/（.*）/, ''), X(lx) + 4, Y(Math.max(0, (c - a * lx) / (b || 1))) - 4); });
  if (B0.V.length) { ctx.fillStyle = 'rgba(31,122,209,0.18)'; ctx.beginPath(); B0.V.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y)))); ctx.closePath(); ctx.fill(); }
  if (state.int) { ctx.fillStyle = 'rgba(31,41,51,0.25)'; for (let x = 0; x <= mx; x += Math.max(1, Math.round(mx / 40))) for (let y = 0; y <= my; y += Math.max(1, Math.round(my / 40))) if (ok(x, y)) { ctx.fillRect(X(x) - 1, Y(y) - 1, 2, 2); } }
  const P = prof(state.x, state.y); ctx.save(); ctx.beginPath(); ctx.rect(L, T, R - L, Bt - T); ctx.clip(); ctx.strokeStyle = COLORS.warm; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(X(0), Y(P / state.p[1])); ctx.lineTo(X(P / state.p[0]), Y(0)); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
  if (!hide && B0.b) { const t = state.int && B0.bi ? B0.bi : B0.b; ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(X(t.x), Y(t.y), 6, 0, 7); ctx.fill(); B0.V.forEach(([x, y]) => { ctx.fillStyle = '#1f2933'; ctx.font = '9px sans-serif'; ctx.textAlign = 'left'; ctx.fillText(`(${+x.toFixed(1)}, ${+y.toFixed(1)})`, X(x) + 5, Y(y) - 4); }); }
  ctx.fillStyle = ok(state.x, state.y) ? COLORS.main : '#9aa5b1'; ctx.beginPath(); ctx.arc(X(state.x), Y(state.y), 5, 0, 7); ctx.fill();
}
const redraw = redrawer(draw);
function render() {
  const B0 = best(), hide = lesson.answer !== 'show', t = state.int && B0.bi ? B0.bi : B0.b, f = (v) => (+v.toFixed(2)).toLocaleString();
  if (!document.activeElement?.closest?.('#lp')) $('lp').innerHTML = `<tr><th>資源</th><th>${esc(state.names[0])} 1 個</th><th>${esc(state.names[1])} 1 個</th><th>使える量</th></tr>${state.res.map((r, i) => `<tr><td>${esc(r[0])}</td>${[1, 2, 3].map((j) => `<td><input class="text mono" type="number" step="0.01" min="0" data-i="${i}" data-j="${j}" value="${r[j]}"></td>`).join('')}</tr>`).join('')}<tr><td>1 個のもうけ（円）</td>${[0, 1].map((j) => `<td><input class="text mono" type="number" min="0" data-p="${j}" value="${state.p[j]}"></td>`).join('')}<td></td></tr>`;
  const mx = Math.max(10, ...B0.V.map((p) => p[0])) * 1.15, my = Math.max(10, ...B0.V.map((p) => p[1])) * 1.15; $('xR').max = Math.ceil(mx); $('yR').max = Math.ceil(my); $('xR').step = state.int ? 1 : 0.1; $('yR').step = state.int ? 1 : 0.1;
  $('xR').value = state.x; $('xV').textContent = `${f(state.x)} 個`; $('yR').value = state.y; $('yV').textContent = `${f(state.y)} 個`; $('intC').checked = state.int;
  document.querySelector('#xR').closest('.slider').querySelector('.name').textContent = state.names[0]; document.querySelector('#yR').closest('.slider').querySelector('.name').textContent = state.names[1];
  const okNow = ok(state.x, state.y); $('sP').textContent = okNow ? `${f(prof(state.x, state.y))} 円` : '作れない'; $('sP').className = `v ${okNow ? '' : 'bad'}`;
  $('sB').textContent = hide || !t ? '？' : `${f(t.v)} 円`; $('sX').textContent = hide || !t ? '？' : `(${f(t.x)}, ${f(t.y)})`;
  $('calc').innerHTML = hide ? 'グラフを押して、利益が一番大きい作り方をさがそう。' : `利益 ＝ ${state.p[0]}x ＋ ${state.p[1]}y<br>頂点の利益：${B0.V.map(([x, y]) => `(${f(x)}, ${f(y)}) → ${f(prof(x, y))}`).join('、')}<br>${state.int ? `整数だけで一番よいのは (${B0.bi ? `${B0.bi.x}, ${B0.bi.y}` : '—'}) → ${B0.bi ? f(B0.bi.v) : '—'} 円（頂点の ${f(B0.b.v)} 円より少し小さいことがある）` : '一番よいのは頂点のどれか'}<br>使った資源：${state.res.map(([n, a, b, c]) => `${n.replace(/（.*）/, '')} ${f(a * t.x + b * t.y)}／${c}`).join('、')}`;
  redraw();
}
cv.addEventListener('pointerdown', (e) => { if (!G) return; const r = cv.getBoundingClientRect(), x = ((e.clientX - r.left - G.L) / (G.R - G.L)) * G.mx, y = ((G.Bt - (e.clientY - r.top)) / (G.Bt - G.T)) * G.my; state.x = Math.max(0, state.int ? Math.round(x) : +x.toFixed(1)); state.y = Math.max(0, state.int ? Math.round(y) : +y.toFixed(1)); render(); });
$('lp').addEventListener('input', (e) => { const el = e.target; if (el.dataset.p !== undefined) state.p[Number(el.dataset.p)] = Math.max(0, num(el.value) ?? 0); else if (el.dataset.i !== undefined) state.res[Number(el.dataset.i)][Number(el.dataset.j)] = Math.max(0, num(el.value) ?? 0); render(); });
$('xR').addEventListener('input', (e) => { state.x = Number(e.target.value); render(); });
$('yR').addEventListener('input', (e) => { state.y = Number(e.target.value); render(); });
$('intC').addEventListener('change', (e) => { state.int = e.target.checked; if (state.int) { state.x = Math.round(state.x); state.y = Math.round(state.y); } render(); });
$('preSel').innerHTML = Object.entries(PRE).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('preSel').addEventListener('change', (e) => { usePre(e.target.value); render(); });
new ResizeObserver(redraw).observe(cv);
usePre('bread'); render();
window.Steps.init('product-mix', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.pre && PRE[v.pre]) { usePre(v.pre); $('preSel').value = v.pre; } if (v.int) state.int = v.int === 'on'; }
  render();
});
