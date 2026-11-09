'use strict';

/*
 * SLA と止まってよい時間。稼働率 ＝ 1 − 10^(−9 の数) として、1 年・30 日・1 週間に止まってよい時間を計算する。今月（30 日）の障害の分数の合計から実際の稼働率を計算し、SLA を守れたか、返金の割合（目標を下回ったら 10%、さらに 1 けた下回ったら 30% の例）を出す。
 */
const { $, canvas, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const state = { n: 3, inc: [12, 25, 8], fee: 50 };
const lesson = { answer: 'show' };
const cv = $('cv');
const avail = (n) => 1 - 10 ** -n;
const fmtT = (min) => (min >= 1440 * 2 ? `${(min / 1440).toFixed(2)} 日` : min >= 120 ? `${(min / 60).toFixed(2)} 時間` : min >= 1 ? `${min.toFixed(1)} 分` : `${(min * 60).toFixed(1)} 秒`);
const pct = (a) => `${(a * 100).toFixed(Math.max(1, Math.min(6, Math.ceil(-Math.log10(1 - a + 1e-12)))))}%`;
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', L = 50, R = W - 10, T = 10, B = H - 22, levels = [1, 2, 3, 4, 5], Y = (min) => B - ((Math.log10(Math.max(0.1, min)) + 1) / 7) * (B - T), bw = (R - L) / 6;
  ctx.strokeStyle = '#eef0f2'; ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; [[1, '1 分'], [60, '1 時間'], [1440, '1 日'], [14400, '10 日']].forEach(([m, t]) => { ctx.beginPath(); ctx.moveTo(L, Y(m)); ctx.lineTo(R, Y(m)); ctx.stroke(); ctx.fillText(t, L - 3, Y(m) + 3); });
  levels.forEach((n, i) => { const x = L + (i + 0.5) * bw, m = 525600 * 10 ** -n; ctx.fillStyle = Math.abs(n - state.n) < 0.01 ? COLORS.warm : 'rgba(31,122,209,0.5)'; ctx.fillRect(x, Y(m), bw * 0.7, B - Y(m)); ctx.fillStyle = '#1f2933'; ctx.textAlign = 'center'; ctx.fillText(pct(avail(n)), x + bw * 0.35, H - 6); if (!hide) ctx.fillText(fmtT(m), x + bw * 0.35, Y(m) - 4); });
  const x = L + 5.5 * bw - bw * 0.5, m = 525600 * 10 ** -state.n; if (![1, 2, 3, 4, 5].some((n) => Math.abs(n - state.n) < 0.01)) { ctx.fillStyle = COLORS.warm; ctx.fillRect(x, Y(m), bw * 0.7, B - Y(m)); ctx.fillStyle = '#1f2933'; ctx.textAlign = 'center'; ctx.fillText(pct(avail(state.n)), x + bw * 0.35, H - 6); if (!hide) ctx.fillText(fmtT(m), x + bw * 0.35, Y(m) - 4); }
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', a = avail(state.n), month = 30 * 1440, down = state.inc.reduce((s, v) => s + v, 0), act = (month - down) / month, ok = act >= a - 1e-12, deep = act < 1 - (1 - a) * 10, refund = ok ? 0 : deep ? 0.3 : 0.1;
  $('nR').value = state.n; $('nV').textContent = pct(a);
  $('sY').textContent = hide ? '？' : fmtT(525600 * (1 - a)); $('sM').textContent = hide ? '？' : fmtT(month * (1 - a)); $('sW').textContent = hide ? '？' : fmtT(10080 * (1 - a));
  if (!document.activeElement?.closest?.('#inc')) $('inc').innerHTML = `<tr><th>#</th><th>止まった分数</th><th></th></tr>${state.inc.map((v, i) => `<tr><td>${i + 1}</td><td><input class="text mono" type="number" min="0" data-i="${i}" value="${v}"></td><td><button class="btn" data-del="${i}" aria-label="消す" style="padding:0 6px">✕</button></td></tr>`).join('')}<tr><td>合計</td><td class="mono" id="tot">${down} 分</td><td></td></tr>`;
  else $('tot').textContent = `${down} 分`;
  $('feeR').value = state.fee; $('feeV').textContent = `${state.fee} 万円`;
  $('sA').textContent = hide ? '？' : pct(act); $('sOk').textContent = hide ? '？' : ok ? '守れた' : '守れなかった'; $('sOk').className = `v ${hide ? '' : ok ? 'good' : 'bad'}`; $('sR').textContent = hide ? '？' : `${(state.fee * refund).toFixed(1)} 万円`;
  $('calc').innerHTML = hide ? '計算してから開こう。' : `1 年に止まってよい ＝ 525,600 分 × (1 − ${a.toPrecision(6)}) ＝ ${(525600 * (1 - a)).toFixed(1)} 分<br>今月：(43,200 − ${down}) ÷ 43,200 ＝ ${pct(act)}（30 日 ＝ 43,200 分）<br>今月止まってよいのは ${(month * (1 - a)).toFixed(1)} 分 → ${ok ? `あと ${(month * (1 - a) - down).toFixed(1)} 分の余裕` : `${(down - month * (1 - a)).toFixed(1)} 分オーバー`}<br>返金の決まり（例）：目標を下回ったら 10%、止まった時間が許される時間の 10 倍をこえたら 30%`;
  redraw();
}
$('inc').addEventListener('input', (e) => { const el = e.target; if (el.dataset.i === undefined) return; state.inc[Number(el.dataset.i)] = Math.max(0, num(el.value) ?? 0); render(); });
$('inc').addEventListener('click', (e) => { const d = e.target.closest('[data-del]'); if (d) { state.inc.splice(Number(d.dataset.del), 1); render(); } });
$('addBtn').addEventListener('click', () => { state.inc.push(10); render(); });
$('nR').addEventListener('input', (e) => { state.n = Number(e.target.value); render(); });
$('feeR').addEventListener('input', (e) => { state.fee = Math.round(Number(e.target.value)); render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('sla-downtime', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (num(v.n)) state.n = num(v.n); if (v.inc !== undefined && v.inc !== '') state.inc = String(v.inc).split(/[\s,、]+/).map(Number).filter((x) => Number.isFinite(x) && x >= 0); }
  render();
});
