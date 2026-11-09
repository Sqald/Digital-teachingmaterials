'use strict';

/*
 * パレート図と ABC 分析。名前と値のデータ（自分で入れられる）を値の大きい順にならべ、累積の割合を計算する。累積の割合がさかい目（A の上限・B の上限）以下になるまでを A・B、残りを C に分け（さかい目をまたぐ項目は、その手前までの累積で判定）、件数と売上の割合を出す。
 */
const { $, canvas, num, esc } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const PRE = { shop: ['学校の売店（1 か月の売上）', 'パン 52000\nおにぎり 38000\n飲みもの 30000\nおかし 12000\nノート 6000\nペン 4500\nアイス 3500\n消しゴム 1800\nのり 1200\nふせん 900\nクリップ 600\nカード 500'], defect: ['不良品の原因（件数）', 'キズ 46\nよごれ 31\n寸法ちがい 12\n色むら 6\n部品の不足 3\nラベルのまちがい 2'], equal: ['かたよりがない', 'A 10\nB 10\nC 10\nD 10\nE 10\nF 10\nG 10\nH 10']};
const state = { data: [], a: 70, b: 90 };
const lesson = { answer: 'show' };
const cv = $('cv');
const COLS = { A: '#1f7ad1', B: '#9aa5b1', C: '#d5dbe1' };
function parse(t) { return t.split('\n').map((l) => l.trim().match(/^(.+?)[\s,、:：]+([\d.,]+)$/)).filter(Boolean).map((m) => [m[1], Number(m[2].replace(/,/g, ''))]).filter(([, v]) => v > 0); }
function analyze() { const D = [...state.data].sort((x, y) => y[1] - x[1]), tot = D.reduce((s, d) => s + d[1], 0); let cum = 0; return { tot, rows: D.map(([n, v]) => { const before = cum / tot; cum += v; const c = cum / tot; const cls = before < state.a / 100 - 1e-9 ? 'A' : before < state.b / 100 - 1e-9 ? 'B' : 'C'; return { n, v, cum: c, cls }; }) }; }
function draw() {
  const { ctx, W, H } = canvas(cv), Z = analyze(), hide = lesson.answer !== 'show', n = Z.rows.length, L = 50, R = W - 40, T = 12, B = H - 46, bw = (R - L) / Math.max(1, n), mx = Math.max(1, ...Z.rows.map((r) => r.v)), Y = (v) => B - (v / mx) * (B - T), Yc = (c) => B - c * (B - T);
  ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, B); ctx.lineTo(R, B); ctx.lineTo(R, T); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; ctx.fillText(mx.toLocaleString(), L - 3, T + 6); ctx.fillText('0', L - 3, B); ctx.textAlign = 'left'; ['0%', '50%', '100%'].forEach((t, i) => ctx.fillText(t, R + 3, Yc(i / 2) + 3));
  if (!hide) [state.a, state.b].forEach((p) => { ctx.strokeStyle = 'rgba(226,112,58,0.4)'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(L, Yc(p / 100)); ctx.lineTo(R, Yc(p / 100)); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = COLORS.warm; ctx.textAlign = 'right'; ctx.fillText(`${p}%`, R - 2, Yc(p / 100) - 2); });
  Z.rows.forEach((r, i) => { const x = L + i * bw; ctx.fillStyle = hide ? '#9aa5b1' : COLS[r.cls]; ctx.fillRect(x + bw * 0.1, Y(r.v), bw * 0.8, B - Y(r.v)); ctx.save(); ctx.translate(x + bw / 2, B + 6); ctx.rotate(-Math.PI / 4); ctx.fillStyle = '#1f2933'; ctx.font = `${Math.min(11, bw * 0.6)}px sans-serif`; ctx.textAlign = 'right'; ctx.fillText(r.n, 0, 6); ctx.restore(); });
  if (!hide) { ctx.strokeStyle = COLORS.warm; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(L, B); Z.rows.forEach((r, i) => ctx.lineTo(L + (i + 1) * bw, Yc(r.cum))); ctx.stroke(); ctx.lineWidth = 1; Z.rows.forEach((r, i) => { ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.arc(L + (i + 1) * bw, Yc(r.cum), 3, 0, 7); ctx.fill(); }); }
}
const redraw = redrawer(draw);
function render() {
  const Z = analyze(), hide = lesson.answer !== 'show', g = (c) => Z.rows.filter((r) => r.cls === c), sh = (c) => g(c).reduce((s, r) => s + r.v, 0) / Math.max(1, Z.tot);
  $('aR').value = state.a; $('aV').textContent = `${state.a}%`; $('bR').value = state.b; $('bV').textContent = `${state.b}%`;
  ['A', 'B', 'C'].forEach((c) => { $(`s${c}`).textContent = hide ? '？' : `${g(c).length} 件・${(sh(c) * 100).toFixed(0)}%`; });
  $('calc').innerHTML = hide ? 'どの項目が A になる？ 予想してから開こう。' : `合計 ${Z.tot.toLocaleString()}<br>${Z.rows.map((r) => `${esc(r.n)} ${(r.cum * 100).toFixed(1)}%（${r.cls}）`).join('、')}<br>上位 ${g('A').length} 件（全体の ${(g('A').length / Math.max(1, Z.rows.length) * 100).toFixed(0)}%）で ${(sh('A') * 100).toFixed(0)}% をしめる`;
  redraw();
}
function use(t) { state.data = parse(t); $('dIn').value = t; render(); }
$('preSel').innerHTML = Object.entries(PRE).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('preSel').addEventListener('change', (e) => use(PRE[e.target.value][1]));
$('dBtn').addEventListener('click', () => use($('dIn').value));
$('aR').addEventListener('input', (e) => { state.a = Math.round(Number(e.target.value)); if (state.b <= state.a) state.b = Math.min(99, state.a + 1); render(); });
$('bR').addEventListener('input', (e) => { state.b = Math.max(state.a + 1, Math.round(Number(e.target.value))); render(); });
new ResizeObserver(redraw).observe(cv);
use(PRE.shop[1]);
window.Steps.init('pareto-abc', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.pre && PRE[v.pre]) { $('preSel').value = v.pre; state.data = parse(PRE[v.pre][1]); $('dIn').value = PRE[v.pre][1]; } if (num(v.a)) state.a = num(v.a); if (num(v.b)) state.b = num(v.b); }
  render();
});
