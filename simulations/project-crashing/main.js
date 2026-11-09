'use strict';

/*
 * 工期短縮（クラッシング）。作業の図（作業ごとに日数・最短日数・1 日縮める費用）から全部の道の長さを計算してクリティカルパスを求め、「全部のクリティカルパスを 1 日短くする作業の組のうち、費用が一番安いもの」を作業の組み合わせを総当たりして見つけ、1 日ずつ縮める。
 */
const { $, canvas, num, esc } = window.Kit;
const { redrawer } = window.Plot;
const ACT0 = [['A', '設計', 5, 3, 3], ['B', '機材の手配', 3, 2, 2], ['C', 'プログラム', 4, 2, 4], ['D', '設置', 8, 3, 1], ['E', 'テスト', 2, 1, 6]];
const EDGES = [['S', 'A'], ['S', 'B'], ['A', 'C'], ['B', 'D'], ['C', 'E'], ['D', 'E'], ['E', 'F']];
const POS = { S: [0.05, 0.5], A: [0.28, 0.22], B: [0.28, 0.78], C: [0.55, 0.22], D: [0.55, 0.78], E: [0.78, 0.5], F: [0.95, 0.5] };
const state = { act: ACT0.map((a) => a.slice()), d: ACT0.map((a) => a[2]), cost: 0, target: 3, log: [] };
const lesson = { answer: 'show' };
const cv = $('cv');
function paths() { const out = []; const go = (n, p) => { if (n === 'F') { out.push(p); return; } EDGES.filter(([a]) => a === n).forEach(([, b]) => go(b, b === 'F' ? p : [...p, b])); }; go('S', []); return out; }
const idx = (id) => state.act.findIndex((a) => a[0] === id);
const len = (p) => p.reduce((s, id) => s + state.d[idx(id)], 0);
function crit() { const P = paths(), L = P.map(len), mx = Math.max(...L); return { P, L, mx, C: P.filter((_, i) => L[i] === mx) }; }
function bestCut() { const K = crit(), n = state.act.length; let best = null; for (let m = 1; m < 1 << n; m++) { const ids = state.act.map((a, i) => ((m >> i) & 1 ? i : -1)).filter((i) => i >= 0); if (ids.some((i) => state.d[i] <= state.act[i][3])) continue; if (!K.C.every((p) => p.some((id) => ids.includes(idx(id))))) continue; const c = ids.reduce((s, i) => s + state.act[i][4], 0); if (!best || c < best.c || (c === best.c && ids.length < best.ids.length)) best = { ids, c }; } return best; }
function shorten() { const b = bestCut(); if (!b) { state.log.push('これ以上は縮められない（クリティカルパス上の作業が最短になった）'); return false; } b.ids.forEach((i) => { state.d[i]--; }); state.cost += b.c; state.log.push(`${b.ids.map((i) => state.act[i][0]).join('＋')} を 1 日縮めた（${b.c} 万円）→ 全体 ${crit().mx} 日`); return true; }
function draw() {
  const { ctx, W, H } = canvas(cv), K = crit(), hide = lesson.answer !== 'show', critSet = new Set(K.C.flat()), P = (n) => [POS[n][0] * W, POS[n][1] * H], R = Math.min(26, H * 0.16);
  EDGES.forEach(([a, b]) => { const [x1, y1] = P(a), [x2, y2] = P(b), on = !hide && (a === 'S' || critSet.has(a)) && (b === 'F' || critSet.has(b)) && K.C.some((p) => { const q = ['S', ...p, 'F']; return q.some((n, i) => n === a && q[i + 1] === b); }); ctx.strokeStyle = on ? '#c0392b' : '#9aa5b1'; ctx.lineWidth = on ? 3 : 1.5; const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l; ctx.beginPath(); ctx.moveTo(x1 + ux * R, y1 + uy * R); ctx.lineTo(x2 - ux * R, y2 - uy * R); ctx.stroke(); ctx.fillStyle = ctx.strokeStyle; ctx.beginPath(); ctx.moveTo(x2 - ux * R, y2 - uy * R); ctx.lineTo(x2 - ux * (R + 9) - uy * 4, y2 - uy * (R + 9) + ux * 4); ctx.lineTo(x2 - ux * (R + 9) + uy * 4, y2 - uy * (R + 9) - ux * 4); ctx.fill(); ctx.lineWidth = 1; });
  Object.keys(POS).forEach((n) => { const [x, y] = P(n), i = idx(n), isA = i >= 0; ctx.fillStyle = !isA ? '#1f2933' : !hide && critSet.has(n) ? '#fbe3e0' : '#e1eefb'; ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, isA ? R : R * 0.6, 0, 7); ctx.fill(); ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = isA ? '#1f2933' : '#fff'; ctx.textAlign = 'center'; ctx.font = '700 13px sans-serif'; ctx.fillText(isA ? n : n === 'S' ? '始' : '終', x, y + (isA ? -2 : 5)); if (isA) { ctx.font = '11px sans-serif'; ctx.fillText(`${state.d[i]} 日${state.d[i] < state.act[i][2] ? `（${state.act[i][2]}）` : ''}`, x, y + 12); } });
}
const redraw = redrawer(draw);
function render() {
  const K = crit(), hide = lesson.answer !== 'show', critSet = new Set(K.C.flat()), base = paths().map((p) => p.reduce((s, id) => s + state.act[idx(id)][2], 0));
  if (!document.activeElement?.closest?.('#cr')) $('cr').innerHTML = `<tr><th>作業</th><th>ふつうの日数</th><th>最短</th><th>1 日縮める費用（万円）</th><th>今の日数</th></tr>${state.act.map((a, i) => `<tr class="${!hide && critSet.has(a[0]) ? 'crit' : ''}"><td><b>${a[0]}</b> ${esc(a[1])}</td><td><input class="text mono" type="number" min="1" data-i="${i}" data-f="2" value="${a[2]}"></td><td><input class="text mono" type="number" min="1" data-i="${i}" data-f="3" value="${a[3]}"></td><td><input class="text mono" type="number" min="0" data-i="${i}" data-f="4" value="${a[4]}"></td><td>${state.d[i]}</td></tr>`).join('')}`;
  $('tR').value = state.target; $('tV').textContent = `${state.target} 日`;
  $('sD').textContent = `${K.mx} 日`; $('sC').textContent = hide ? '？' : `${state.cost} 万円`; $('sP').textContent = hide ? '？' : K.C.map((p) => p.join('→')).join('・');
  const b = bestCut();
  $('calc').innerHTML = hide ? 'どの作業から縮める？ 予想してから開こう。' : `道の長さ：${K.P.map((p, i) => `${p.join('→')} ＝ ${K.L[i]} 日`).join('、')}<br>次に縮めるなら：${b ? `${b.ids.map((i) => state.act[i][0]).join('＋')}（${b.c} 万円）` : 'もう縮められない'}<br>はじめは ${Math.max(...base)} 日 → 今 ${K.mx} 日（${Math.max(...base) - K.mx} 日短く、${state.cost} 万円ふえた）`;
  $('msg').innerHTML = state.log.slice(-4).join('<br>') || '「一番安く 1 日縮める」を押そう。';
  redraw();
}
function reset() { state.d = state.act.map((a) => a[2]); state.cost = 0; state.log = []; }
$('cr').addEventListener('change', (e) => { const el = e.target; if (el.dataset.i === undefined) return; const i = Number(el.dataset.i), f = Number(el.dataset.f); state.act[i][f] = Math.max(f === 4 ? 0 : 1, Math.round(num(el.value) ?? 1)); if (state.act[i][3] > state.act[i][2]) state.act[i][3] = state.act[i][2]; reset(); render(); });
$('oneBtn').addEventListener('click', () => { shorten(); render(); });
$('resetBtn').addEventListener('click', () => { reset(); render(); });
$('goBtn').addEventListener('click', () => { reset(); for (let k = 0; k < state.target; k++) if (!shorten()) break; render(); });
$('tR').addEventListener('input', (e) => { state.target = Math.round(Number(e.target.value)); render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('project-crashing', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { reset(); if (num(v.cut)) for (let k = 0; k < num(v.cut); k++) if (!shorten()) break; }
  render();
});
