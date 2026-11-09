'use strict';

/*
 * アーンドバリュー（EVM）。作業ごとの予算・予定の週（はじめ・おわり）・今の週での進み具合（%）・使ったお金から、PV（予定の週にそって予算を均等に配る）・EV（予算 × 進み具合）・AC を本当に計算し、SV・CV・SPI・CPI・EAC・ETC・VAC を出す。週ごとの PV の S 字曲線と、過去の EV・AC（今の週までを直線で配分）、完成までの予測を描く。
 */
const { $, canvas, num, esc } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const PRE = {
  late: ['遅れていて使いすぎ', [['設計', 100, 1, 2, 100, 120], ['画面づくり', 200, 3, 5, 60, 170], ['データベース', 150, 3, 6, 50, 110], ['テスト', 120, 6, 8, 0, 0], ['移行', 80, 9, 10, 0, 0]], 5],
  ok: ['順調', [['設計', 100, 1, 2, 100, 95], ['画面づくり', 200, 3, 5, 100, 190], ['データベース', 150, 3, 6, 70, 100], ['テスト', 120, 6, 8, 0, 0], ['移行', 80, 9, 10, 0, 0]], 5],
  fastExp: ['早いが高い', [['設計', 100, 1, 2, 100, 130], ['画面づくり', 200, 3, 5, 100, 260], ['データベース', 150, 3, 6, 90, 170], ['テスト', 120, 6, 8, 20, 40], ['移行', 80, 9, 10, 0, 0]], 5],
};
const state = { tasks: PRE.late[1].map((r) => r.slice()), w: 5 };
const lesson = { answer: 'show' };
const cv = $('cv');
const W = 10;
const pvAt = (wk) => state.tasks.reduce((a, [, b, s, e]) => a + b * Math.max(0, Math.min(1, (wk - s + 1) / (e - s + 1))), 0);
function calc() { const BAC = state.tasks.reduce((a, t) => a + t[1], 0), PV = pvAt(state.w), EV = state.tasks.reduce((a, t) => a + (t[1] * t[4]) / 100, 0), AC = state.tasks.reduce((a, t) => a + t[5], 0), SPI = PV ? EV / PV : 1, CPI = AC ? EV / AC : 1, EAC = BAC / CPI; return { BAC, PV, EV, AC, SV: EV - PV, CV: EV - AC, SPI, CPI, EAC, ETC: EAC - AC, VAC: BAC - EAC }; }
function draw() {
  const { ctx, W: Wd, H } = canvas(cv), C = calc(), hide = lesson.answer !== 'show', L = 46, R = Wd - 12, T = 10, B = H - 22, mx = Math.max(C.BAC, C.EAC, C.AC) * 1.08, X = (w) => L + (w / W) * (R - L), Y = (v) => B - (v / mx) * (B - T);
  ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, B); ctx.lineTo(R, B); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; ctx.fillText(`${Math.round(mx)} 万`, L - 3, T + 6); ctx.fillText('0', L - 3, B); ctx.textAlign = 'center'; for (let w = 0; w <= W; w += 2) ctx.fillText(`${w} 週`, X(w), H - 6);
  ctx.strokeStyle = '#9aa5b1'; ctx.lineWidth = 2.5; ctx.beginPath(); for (let w = 0; w <= W; w++) { if (w) ctx.lineTo(X(w), Y(pvAt(w))); else ctx.moveTo(X(0), Y(0)); } ctx.stroke();
  ctx.strokeStyle = '#c0392b'; ctx.setLineDash([4, 3]); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(L, Y(C.BAC)); ctx.lineTo(R, Y(C.BAC)); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#5b6672'; ctx.textAlign = 'left'; ctx.fillText(`BAC（全体の予算）${C.BAC} 万`, L + 4, Y(C.BAC) - 4);
  if (!hide) { const pts = (v) => [[0, 0], [state.w, v]]; ctx.lineWidth = 3; [[C.EV, COLORS.main], [C.AC, '#c0392b']].forEach(([v, col]) => { ctx.strokeStyle = col; ctx.beginPath(); pts(v).forEach(([w, y], i) => (i ? ctx.lineTo(X(w), Y(y)) : ctx.moveTo(X(w), Y(y)))); ctx.stroke(); });
    ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]); ctx.strokeStyle = '#c0392b'; const endW = Math.min(W * 2, state.w + (C.BAC - C.EV) / Math.max(1e-6, C.EV / state.w)); ctx.beginPath(); ctx.moveTo(X(state.w), Y(C.AC)); ctx.lineTo(X(Math.min(W, endW)), Y(C.AC + (C.EAC - C.AC) * Math.min(1, (W - state.w) / Math.max(1e-6, endW - state.w)))); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1;
    ctx.font = '700 11px sans-serif'; ctx.fillStyle = '#9aa5b1'; ctx.fillText('PV', X(W) - 22, Y(pvAt(W)) + 14); ctx.fillStyle = COLORS.main; ctx.fillText('EV', X(state.w) + 4, Y(C.EV) + 4); ctx.fillStyle = '#c0392b'; ctx.fillText('AC', X(state.w) + 4, Y(C.AC) - 4); }
  ctx.strokeStyle = '#1f2933'; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(X(state.w), T); ctx.lineTo(X(state.w), B); ctx.stroke(); ctx.setLineDash([]);
}
const redraw = redrawer(draw);
function render() {
  const C = calc(), hide = lesson.answer !== 'show', f = (v) => (+v.toFixed(1)).toLocaleString();
  if (!document.activeElement?.closest?.('#ev')) $('ev').innerHTML = `<tr><th>作業</th><th>予算（万円）</th><th>予定の週</th><th>進み具合 %</th><th>使った（万円）</th></tr>${state.tasks.map((t, i) => `<tr><td>${esc(t[0])}</td><td><input class="text mono" type="number" min="0" data-i="${i}" data-f="1" value="${t[1]}"></td><td>${t[2]}〜${t[3]}</td><td><input class="text mono" type="number" min="0" max="100" data-i="${i}" data-f="4" value="${t[4]}"></td><td><input class="text mono" type="number" min="0" data-i="${i}" data-f="5" value="${t[5]}"></td></tr>`).join('')}`;
  $('wR').value = state.w; $('wV').textContent = `${state.w} 週目の終わり`;
  $('sPV').textContent = hide ? '？' : `${f(C.PV)} 万`; $('sEV').textContent = hide ? '？' : `${f(C.EV)} 万`; $('sAC').textContent = `${f(C.AC)} 万`;
  $('sS').textContent = hide ? '？' : C.SV < -0.05 ? '遅れ' : C.SV > 0.05 ? '進んでいる' : '予定どおり'; $('sS').className = `v ${hide ? '' : C.SV < -0.05 ? 'bad' : 'good'}`; $('sC').textContent = hide ? '？' : C.CV < -0.05 ? '使いすぎ' : '予算内'; $('sC').className = `v ${hide ? '' : C.CV < -0.05 ? 'bad' : 'good'}`; $('sE').textContent = hide ? '？' : `${f(C.EAC)} 万`;
  $('calc').innerHTML = hide ? 'PV・EV を計算してから開こう。' : `SV ＝ EV − PV ＝ ${f(C.EV)} − ${f(C.PV)} ＝ ${f(C.SV)}、SPI ＝ ${C.SPI.toFixed(2)}<br>CV ＝ EV − AC ＝ ${f(C.EV)} − ${f(C.AC)} ＝ ${f(C.CV)}、CPI ＝ ${C.CPI.toFixed(2)}<br>EAC ＝ BAC ÷ CPI ＝ ${C.BAC} ÷ ${C.CPI.toFixed(2)} ＝ ${f(C.EAC)} 万（予算より ${f(-C.VAC)} 万${C.VAC < 0 ? 'オーバー' : '少ない'}）<br>のこりにかかる費用 ETC ＝ EAC − AC ＝ ${f(C.ETC)} 万`;
  redraw();
}
$('ev').addEventListener('input', (e) => { const el = e.target; if (el.dataset.i === undefined) return; state.tasks[Number(el.dataset.i)][Number(el.dataset.f)] = Math.max(0, Math.min(Number(el.dataset.f) === 4 ? 100 : 1e6, num(el.value) ?? 0)); render(); });
$('preSel').innerHTML = Object.entries(PRE).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('preSel').addEventListener('change', (e) => { const p = PRE[e.target.value]; state.tasks = p[1].map((r) => r.slice()); state.w = p[2]; render(); });
$('wR').addEventListener('input', (e) => { state.w = Math.round(Number(e.target.value)); render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('earned-value', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.pre && PRE[v.pre]) { const p = PRE[v.pre]; state.tasks = p[1].map((r) => r.slice()); state.w = p[2]; $('preSel').value = v.pre; } if (num(v.w)) state.w = num(v.w); }
  render();
});
