'use strict';

/*
 * 損益計算書と貸借対照表。売上高・売上原価・販管費・営業外損益・特別損益から 5 つの利益を段階的に計算し（税率 30%、赤字なら税 0）、滝のグラフに描く。資産と負債から純資産を計算して貸借対照表をつり合わせ、自己資本比率・流動比率・ROE・ROA・営業利益率を出す。会社と数字は架空。
 */
const { $, canvas, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const PRE = { good: ['もうかっている雑貨店', [1200, 700, 300, -10, 0], [800, 1200, 400, 600]], loan: ['借金の多い工場', [1500, 1100, 300, -60, 0], [500, 2500, 900, 1700]], loss: ['土地を売ってもうけた会社', [800, 600, 280, -20, 150], [400, 900, 300, 300]] };
const K = ['sales', 'cogs', 'sga', 'non', 'ext', 'ca', 'fa', 'cl', 'fl'];
const state = {};
const lesson = { answer: 'show' };
const cv = $('cv');
function usePre(k) { const [, p, b] = PRE[k]; [state.sales, state.cogs, state.sga, state.non, state.ext] = p; [state.ca, state.fa, state.cl, state.fl] = b; }
function calc() { const gross = state.sales - state.cogs, op = gross - state.sga, ord = op + state.non, pre = ord + state.ext, tax = Math.max(0, pre * 0.3), net = pre - tax, A = state.ca + state.fa, Lb = state.cl + state.fl, E = A - Lb; return { gross, op, ord, pre, tax, net, A, Lb, E, er: A ? E / A : 0, cr: state.cl ? state.ca / state.cl : Infinity, roe: E > 0 ? net / E : NaN, roa: A ? net / A : 0, opm: state.sales ? op / state.sales : 0 }; }
function draw() {
  const { ctx, W, H } = canvas(cv), C = calc(), hide = lesson.answer !== 'show', w1 = W * 0.62, L = 10, T = 20, B = H - 30, mx = Math.max(state.sales, 1) * 1.1, Y = (v) => B - (v / mx) * (B - T), Y0 = Y(0);
  const steps = [['売上高', state.sales, 0, COLORS.main], ['売上原価', -state.cogs, 1, '#c0392b'], ['売上総利益', C.gross, 0, '#23885b'], ['販管費', -state.sga, 1, '#c0392b'], ['営業利益', C.op, 0, '#23885b'], ['営業外', state.non, 1, state.non >= 0 ? COLORS.main : '#c0392b'], ['経常利益', C.ord, 0, '#23885b'], ['特別', state.ext, 1, state.ext >= 0 ? COLORS.main : '#c0392b'], ['税引前', C.pre, 0, '#23885b'], ['税金', -C.tax, 1, '#c0392b'], ['当期純利益', C.net, 0, COLORS.warm]];
  const bw = (w1 - L) / steps.length; let run = 0; ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(L, Y0); ctx.lineTo(w1, Y0); ctx.stroke();
  steps.forEach(([n, v, delta, col], i) => { const x = L + i * bw + bw * 0.12, w = bw * 0.76; let y1, y2; if (!delta) { y1 = Y(Math.max(0, v)); y2 = Y(Math.min(0, v)); run = v; } else { y1 = Y(Math.max(run, run + v)); y2 = Y(Math.min(run, run + v)); run += v; } const hidden = hide && !delta && i > 0; ctx.fillStyle = hidden ? '#e6e9ed' : col; ctx.fillRect(x, y1, w, Math.max(1, y2 - y1)); ctx.save(); ctx.translate(x + w / 2, B + 6); ctx.rotate(-Math.PI / 5); ctx.fillStyle = '#1f2933'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; ctx.fillText(n, 0, 6); ctx.restore(); if (!hidden) { ctx.fillStyle = '#1f2933'; ctx.font = '9px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(Math.round(v), x + w / 2, y1 - 3); } });
  ctx.fillStyle = '#1f2933'; ctx.font = '700 12px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('損益計算書（P/L）', L, 12);
  // B/S
  const bx = w1 + 20, bw2 = (W - bx - 10) / 2, mxA = Math.max(C.A, C.Lb, 1), Yb = (v) => T + (v / mxA) * (B - T);
  ctx.fillText('貸借対照表（B/S）', bx, 12);
  const box = (x, y0, v, col, label) => { const h = Yb(v) - T; if (h <= 0) return y0; ctx.fillStyle = col; ctx.fillRect(x, y0, bw2 - 4, h); ctx.fillStyle = '#fff'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; if (h > 24) { ctx.fillText(label, x + (bw2 - 4) / 2, y0 + h / 2 - 2); ctx.fillText(Math.round(v), x + (bw2 - 4) / 2, y0 + h / 2 + 11); } return y0 + h; };
  let y = T; y = box(bx, y, state.ca, '#1f7ad1', '流動資産'); box(bx, y, state.fa, '#155a9c', '固定資産');
  y = T; y = box(bx + bw2, y, state.cl, '#c0392b', '流動負債'); y = box(bx + bw2, y, state.fl, '#922b21', '固定負債'); if (C.E > 0) box(bx + bw2, y, hide ? 0 : C.E, '#23885b', '純資産'); else if (!hide) { ctx.fillStyle = '#c0392b'; ctx.font = '700 11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('債務超過', bx + bw2 * 1.5, y + 14); }
}
const redraw = redrawer(draw);
function render() {
  const C = calc(), hide = lesson.answer !== 'show', m = (v) => `${Math.round(v).toLocaleString()} 万`;
  K.forEach((k) => { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = m(state[k]); });
  $('sO').textContent = hide ? '？' : m(C.op); $('sN').textContent = hide ? '？' : m(C.net); $('sN').className = `v ${hide ? '' : C.net >= 0 ? 'good' : 'bad'}`; $('sE').textContent = hide ? '？' : `${(C.er * 100).toFixed(1)}%`;
  $('calc').innerHTML = hide ? '利益を計算してから開こう。' : `売上総利益 ＝ ${state.sales} − ${state.cogs} ＝ ${C.gross}<br>営業利益 ＝ ${C.gross} − ${state.sga} ＝ ${C.op}　経常利益 ＝ ${C.op} ${state.non >= 0 ? '＋' : '−'} ${Math.abs(state.non)} ＝ ${C.ord}<br>税引前 ＝ ${C.ord} ${state.ext >= 0 ? '＋' : '−'} ${Math.abs(state.ext)} ＝ ${C.pre}、税金（30%）${Math.round(C.tax)}、当期純利益 ${Math.round(C.net)}<br>純資産 ＝ 資産 ${C.A} − 負債 ${C.Lb} ＝ ${C.E}${C.E < 0 ? '（債務超過）' : ''}<br>自己資本比率 ${(C.er * 100).toFixed(1)}%・流動比率 ${Number.isFinite(C.cr) ? (C.cr * 100).toFixed(0) + '%' : '—'}・ROE ${Number.isNaN(C.roe) ? '—' : (C.roe * 100).toFixed(1) + '%'}・ROA ${(C.roa * 100).toFixed(1)}%・営業利益率 ${(C.opm * 100).toFixed(1)}%`;
  redraw();
}
$('preSel').innerHTML = Object.entries(PRE).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('preSel').addEventListener('change', (e) => { usePre(e.target.value); render(); });
K.forEach((k) => $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); render(); }));
new ResizeObserver(redraw).observe(cv);
usePre('good'); render();
window.Steps.init('financial-statements', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.pre && PRE[v.pre]) { usePre(v.pre); $('preSel').value = v.pre; } K.forEach((k) => { if (num(v[k]) !== null) state[k] = num(v[k]); }); }
  render();
});
