'use strict';

/*
 * タッチパネルのしくみ（投影型静電容量方式）。8 行×12 列の電極で、指からの距離に応じた変化（ガウス分布）を測る。自己容量は行と列の合計だけ、相互容量は交点ごとに測り、しきい値と極大点・重心で指の位置を求める。
 */
const { $, canvas, seg, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const NR = 8, NC = 12, SIG = 0.55;
const PRE = { one: ['1 本', [[3.3, 2.6]]], diag: ['2 本（ななめ）', [[2.4, 1.8], [8.6, 5.3]]], row: ['2 本（横に並ぶ）', [[2.5, 3.5], [8.5, 3.5]]], three: ['3 本', [[2, 2], [6, 5], [10, 2.5]]], pinch: ['2 本（近い）', [[5.2, 3.2], [6.6, 3.9]]] };
const state = { mode: 'mutual', fingers: PRE.diag[1].map((p) => p.slice()), us: 10 };
const lesson = { answer: 'show' };
const cv = $('cv');
const val = (r, c) => state.fingers.reduce((s, [x, y]) => s + Math.exp(-((c - x) ** 2 + (r - y) ** 2) / (2 * SIG * SIG)), 0);
function peaks1(arr, th) { const out = []; arr.forEach((v, i) => { if (v >= th && v >= (arr[i - 1] ?? -1) && v > (arr[i + 1] ?? -1)) { const a = arr[i - 1] ?? 0, b = arr[i + 1] ?? 0; out.push((i * v + (i - 1) * a + (i + 1) * b) / (v + a + b)); } }); return out; }
function detect() {
  if (state.mode === 'self') {
    const rows = Array.from({ length: NR }, (_, r) => { let s = 0; for (let c = 0; c < NC; c++) s += val(r, c); return s; }), cols = Array.from({ length: NC }, (_, c) => { let s = 0; for (let r = 0; r < NR; r++) s += val(r, c); return s; });
    const pr = peaks1(rows, 0.5), pc = peaks1(cols, 0.5), cand = []; pr.forEach((y) => pc.forEach((x) => cand.push([x, y])));
    return { rows, cols, cand, n: NR + NC };
  }
  const M = Array.from({ length: NR }, (_, r) => Array.from({ length: NC }, (_, c) => val(r, c))), cand = [];
  for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) { const v = M[r][c]; if (v < 0.35) continue; let peak = true, sw = 0, sx = 0, sy = 0; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) { const w = M[r + dr]?.[c + dc]; if (w === undefined) continue; if ((dr || dc) && (w > v || (w === v && (dr < 0 || (dr === 0 && dc < 0))))) peak = false; sw += w; sx += w * (c + dc); sy += w * (r + dr); } if (peak) cand.push([sx / sw, sy / sw]); }
  return { M, cand, n: NR * NC };
}
let view = null, drag = -1;
function draw() {
  const { ctx, W, H } = canvas(cv), s = Math.min((W - 60) / NC, (H - 50) / NR), ox = 50, oy = 10, X = (c) => ox + (c + 0.5) * s, Y = (r) => oy + (r + 0.5) * s; view = { s, ox, oy };
  const D = detect(), hide = lesson.answer !== 'show';
  ctx.fillStyle = '#f7f9fb'; ctx.fillRect(ox, oy, NC * s, NR * s);
  if (state.mode === 'mutual' && !hide) for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) { const v = Math.min(1, D.M[r][c]); ctx.fillStyle = `rgba(226,112,58,${v * 0.8})`; ctx.fillRect(ox + c * s + 1, oy + r * s + 1, s - 2, s - 2); }
  for (let r = 0; r < NR; r++) { ctx.strokeStyle = '#9fc5ea'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ox, Y(r)); ctx.lineTo(ox + NC * s, Y(r)); ctx.stroke(); }
  for (let c = 0; c < NC; c++) { ctx.strokeStyle = '#f4b183'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X(c), oy); ctx.lineTo(X(c), oy + NR * s); ctx.stroke(); }
  ctx.lineWidth = 1;
  if (state.mode === 'self' && !hide) {
    const mr = Math.max(1, ...D.rows), mc = Math.max(1, ...D.cols);
    D.rows.forEach((v, r) => { ctx.fillStyle = '#1f7ad1'; ctx.fillRect(ox - 4 - (v / mr) * 40, Y(r) - s * 0.3, (v / mr) * 40, s * 0.6); });
    D.cols.forEach((v, c) => { ctx.fillStyle = '#e2703a'; ctx.fillRect(X(c) - s * 0.3, oy + NR * s + 4, s * 0.6, (v / mc) * 30); });
  }
  state.fingers.forEach(([x, y]) => { ctx.fillStyle = 'rgba(31,41,51,0.25)'; ctx.beginPath(); ctx.arc(X(x), Y(y), s * 0.55, 0, 7); ctx.fill(); ctx.strokeStyle = '#1f2933'; ctx.stroke(); });
  if (!hide) D.cand.forEach(([x, y]) => { const real = state.fingers.some(([fx, fy]) => Math.hypot(fx - x, fy - y) < 0.6); ctx.strokeStyle = real ? '#23885b' : '#8e44ad'; ctx.lineWidth = 2.5; ctx.setLineDash(real ? [] : [4, 3]); ctx.beginPath(); ctx.arc(X(x), Y(y), s * 0.32, 0, 7); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1; if (!real) { ctx.fillStyle = '#8e44ad'; ctx.font = '700 11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ゴースト', X(x), Y(y) - s * 0.45); } });
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', D = detect();
  $('usR').value = state.us; $('usV').textContent = `${state.us} μs`;
  const real = D.cand.filter(([x, y]) => state.fingers.some(([fx, fy]) => Math.hypot(fx - x, fy - y) < 0.6));
  $('sReal').textContent = `${state.fingers.length} 本`; $('sCand').textContent = hide ? '？' : `${D.cand.length} 個`;
  $('sCand').className = `v ${hide ? '' : D.cand.length === state.fingers.length ? 'good' : 'bad'}`;
  const errs = state.fingers.map(([fx, fy]) => Math.min(Infinity, ...D.cand.map(([x, y]) => Math.hypot(fx - x, fy - y)))).filter(Number.isFinite);
  $('sErr').textContent = hide || !errs.length ? '？' : `${(Math.max(...errs) * 5).toFixed(2)} mm`;
  $('msg').innerHTML = hide ? '予想してから開こう。' : !state.fingers.length ? '画面を押して指を置こう（ドラッグで動かす・ダブルクリックで消す）。' : D.cand.length > state.fingers.length ? `<span class="pill warn">ゴースト</span> 行の山 ${new Set(D.cand.map((c) => c[1].toFixed(2))).size} 個 × 列の山 ${new Set(D.cand.map((c) => c[0].toFixed(2))).size} 個 ＝ ${D.cand.length} 個の候補。どれが本物かわからない。` : D.cand.length < state.fingers.length ? `<span class="pill warn">見のがし</span> 指が近すぎて 1 つの山になった。` : `<span class="pill ok">正しく見つけた</span> 緑の丸が計算した位置。`;
  const ms = (D.n * state.us) / 1000;
  $('calc').innerHTML = `${state.mode === 'self' ? `行 ${NR} ＋ 列 ${NC}` : `行 ${NR} × 列 ${NC}`} ＝ <b>${D.n} か所</b>を測る<br>${D.n} × ${state.us} μs ＝ ${ms.toFixed(2)} ミリ秒 → 1 秒に <b>${Math.floor(1000 / ms).toLocaleString()} 回</b>調べられる<br><span class="note">本物のスマホは電極がもっと多く（例：30 × 16）、いくつかの列をいっしょに測る工夫をしている。電極 1 本の間かくは約 5 mm として、位置のずれを mm で出した。</span>`;
  redraw();
}
const toG = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left - view.ox) / view.s - 0.5, (e.clientY - r.top - view.oy) / view.s - 0.5]; };
const inside = ([x, y]) => x >= -0.5 && x <= NC - 0.5 && y >= -0.5 && y <= NR - 0.5;
cv.addEventListener('pointerdown', (e) => { if (!view) return; const p = toG(e); if (!inside(p)) return; let best = -1, bd = 0.8; state.fingers.forEach(([x, y], i) => { const d = Math.hypot(x - p[0], y - p[1]); if (d < bd) { bd = d; best = i; } }); if (best < 0 && state.fingers.length < 5) { state.fingers.push(p); best = state.fingers.length - 1; } drag = best; cv.setPointerCapture?.(e.pointerId); $('preSel').value = ''; render(); });
cv.addEventListener('pointermove', (e) => { if (drag < 0) return; const p = toG(e); if (inside(p)) { state.fingers[drag] = p; render(); } });
['pointerup', 'pointercancel'].forEach((t) => cv.addEventListener(t, () => { drag = -1; }));
cv.addEventListener('dblclick', (e) => { const p = toG(e); const i = state.fingers.findIndex(([x, y]) => Math.hypot(x - p[0], y - p[1]) < 0.8); if (i >= 0) { state.fingers.splice(i, 1); render(); } });
cv.style.touchAction = 'none';
$('preSel').innerHTML = '<option value="">指の置き方の例…</option>' + Object.entries(PRE).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('preSel').addEventListener('change', (e) => { const p = PRE[e.target.value]; if (p) { state.fingers = p[1].map((q) => q.slice()); render(); } });
$('clrBtn').addEventListener('click', () => { state.fingers = []; $('preSel').value = ''; render(); });
const setMode = seg('modeSeg', (v) => { state.mode = v; render(); });
$('usR').addEventListener('input', (e) => { state.us = Math.round(Number(e.target.value)); render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('touch-panel', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.mode) { state.mode = v.mode; setMode(v.mode); } if (v.pre && PRE[v.pre]) { state.fingers = PRE[v.pre][1].map((q) => q.slice()); $('preSel').value = v.pre; } }
  render();
});
