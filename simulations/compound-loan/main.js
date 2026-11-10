'use strict';

/*
 * 複利とローン・リボ払い。金額は万円で計算し、円で表示する。
 *   あずける：単利 P(1 ＋ rt)、複利 P(1 ＋ r/n)^(nt)（n ＝ 1 年に利息がつく回数）。つみ立ては毎月の終わりに足す。1 年ごとのときは、利息を月ごとにためて年の終わりに元金に入れる。
 *   ローン（元利均等返済）：毎月 M ＝ P·i ÷ (1 − (1 ＋ i)^(−n))、i ＝ 年利 ÷ 12、n ＝ 年数 × 12。1 か月ごとに 利息 ＝ 残高 × i、元金分 ＝ M − 利息。
 *   リボ払い（定額方式）：毎月 利息 ＝ 残高 × 年利 ÷ 12 を先に払い、残りで元金をへらす。新しい買い物は残高に足す。日割りは考えない。最長 50 年まで計算する。
 */
const { $, canvas, seg, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const state = { mode: 'save', p: 100, r: 3, y: 20, cmp: 1, add: 0, m: 1, buy: 0 };
const lesson = { answer: 'show' };
const cv = $('cv');
const yen = (man) => { const v = Math.round(man * 10000); return `${v.toLocaleString('ja-JP')} 円`; };
const yenShort = (man) => (Math.abs(man) >= 10000 ? `${(man / 10000).toPrecision(3)} 億円` : `${Number(man.toPrecision(4)).toLocaleString('ja-JP')} 万円`);

function save() {
  const r = state.r / 100, rows = [];
  let bal = state.p, paid = state.p, acc = 0;
  for (let k = 0; k <= state.y * 12; k++) {
    rows.push({ t: k / 12, comp: bal + acc, simple: state.p * (1 + (r * k) / 12) + state.add * k, paid });
    if (k === state.y * 12) break;
    if (state.cmp === 12) bal *= 1 + r / 12;
    else { acc += (bal * r) / 12; if ((k + 1) % 12 === 0) { bal += acc; acc = 0; } } // 1 年ごと：利息は月ごとにためて、年の終わりに元金へ
    bal += state.add; paid += state.add;
  }
  return rows;
}
function loan() {
  const i = state.r / 100 / 12, n = state.y * 12, M = i ? (state.p * i) / (1 - Math.pow(1 + i, -n)) : state.p / n, rows = [];
  let bal = state.p, intSum = 0;
  for (let k = 0; k <= n; k++) { rows.push({ t: k / 12, bal, intSum }); if (k === n) break; const it = bal * i; intSum += it; bal = Math.max(0, bal - (M - it)); }
  return { M, rows, total: M * n, interest: M * n - state.p };
}
function revo() {
  const i = state.r / 100 / 12, rows = []; let bal = state.p, intSum = 0, paid = 0, k = 0, end = null;
  rows.push({ t: 0, bal, intSum, paid });
  while (k < 600) {
    k++; const it = bal * i; bal += it + state.buy; const pay = Math.min(state.m, bal); bal -= pay; intSum += it; paid += pay;
    rows.push({ t: k / 12, bal, intSum, paid });
    if (bal <= 1e-9 && state.buy === 0) { end = k; break; }
  }
  return { rows, end, firstInt: state.p * i };
}

function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show';
  let opt;
  if (state.mode === 'save') {
    const R = save(), top = Math.max(...R.map((x) => Math.max(x.comp, x.simple))) * 1.08;
    opt = { x: [0, state.y], y: [0, top], xLabel: '年', yLabel: '金額（万円）', series: [{ data: R.map((x) => [x.t, x.paid]), color: '#9aa5b1', width: 1.5, dash: [4, 3] }, { data: R.map((x) => [x.t, x.simple]), color: COLORS.second, width: 2 }, ...(hide ? [] : [{ data: R.map((x) => [x.t, x.comp]), color: COLORS.warm, width: 2.6 }])] };
  } else if (state.mode === 'loan') {
    const L = loan(), top = Math.max(state.p, L.total) * 1.08;
    opt = { x: [0, state.y], y: [0, top], xLabel: '年', yLabel: '金額（万円）', series: [{ data: L.rows.map((x) => [x.t, x.bal]), color: COLORS.main, width: 2.6 }, ...(hide ? [] : [{ data: L.rows.map((x) => [x.t, x.intSum]), color: COLORS.red, width: 2 }]), { data: L.rows.map((x) => [x.t, (x.t * 12) * L.M]), color: '#9aa5b1', width: 1.5, dash: [4, 3] }] };
  } else {
    const V = revo(), span = Math.min(50, Math.max(2, Math.ceil((V.end || 600) / 12) + 1)), R = V.rows.filter((x) => x.t <= span), top = Math.max(...R.map((x) => Math.max(x.bal, x.paid))) * 1.08;
    opt = { x: [0, span], y: [0, top], xLabel: '年', yLabel: '金額（万円）', series: [{ data: R.map((x) => [x.t, x.bal]), color: COLORS.main, width: 2.6 }, { data: R.map((x) => [x.t, x.paid]), color: '#9aa5b1', width: 1.5, dash: [4, 3] }, ...(hide ? [] : [{ data: R.map((x) => [x.t, x.intSum]), color: COLORS.red, width: 2 }])] };
  }
  const ch = window.Kit.chart(ctx, { x: 0, y: 0, w: W, h: H }, { ...opt, padL: 58, yFmt: (v) => Number(v.toPrecision(3)).toLocaleString('ja-JP') });
  const names = state.mode === 'save' ? [['単利', COLORS.second], ['複利', COLORS.warm], ['入れたお金', '#9aa5b1']] : state.mode === 'loan' ? [['残高', COLORS.main], ['払った利息の合計', COLORS.red], ['返した合計', '#9aa5b1']] : [['残高', COLORS.main], ['払った利息の合計', COLORS.red], ['払った合計', '#9aa5b1']];
  ctx.font = '11px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  names.forEach(([n, c], i) => { ctx.fillStyle = c; ctx.fillRect(ch.x0 + 10, ch.y1 + 8 + i * 16, 14, 3); ctx.fillStyle = '#1f2933'; ctx.fillText(n, ch.x0 + 30, ch.y1 + 9 + i * 16); });
}
const redraw = redrawer(draw);

function render() {
  document.body.dataset.mode = state.mode;
  const hide = lesson.answer !== 'show', q = (s) => (hide ? '？' : s), r = +(state.r / 100).toFixed(6);
  $('pName').textContent = state.mode === 'save' ? '元金' : '借りた額';
  [['pR', 'pV', state.p, `${state.p} 万円`], ['rR', 'rV', state.r, `${state.r.toFixed(2)}%`], ['yR', 'yV', state.y, `${state.y} 年`], ['addR', 'addV', state.add, `${state.add} 万円`], ['mR', 'mV', state.m, `${state.m} 万円`], ['buyR', 'buyV', state.buy, `${state.buy} 万円`]].forEach(([a, b, x, s]) => { $(a).value = x; $(b).textContent = s; });
  let st, calc;
  if (state.mode === 'save') {
    const R = save(), last = R[R.length - 1], dbl = r > 0 ? Math.log(2) / Math.log(1 + r / state.cmp) / state.cmp : Infinity;
    st = [['複利', q(yenShort(last.comp))], ['単利', yenShort(last.simple)], ['差', q(yenShort(last.comp - last.simple))], ['2 倍になるまで', q(Number.isFinite(dbl) ? `${dbl.toFixed(1)} 年` : 'ならない')]];
    calc = hide ? '利息にも利息がつくと、単利とどれくらいちがう？' : `複利：${state.p} × (1 ＋ ${r}${state.cmp === 12 ? ' ÷ 12' : ''})^${state.cmp === 12 ? `(12 × ${state.y})` : state.y} ＝ ${yenShort(state.p * Math.pow(1 + r / state.cmp, state.cmp * state.y))}${state.add ? `（つみ立て分をふくめると ${yenShort(last.comp)}）` : ''}<br>単利：${state.p} × (1 ＋ ${r} × ${state.y}) ＝ ${yenShort(state.p * (1 + r * state.y))}<br>72 の法則：72 ÷ ${state.r} ≒ ${state.r ? (72 / state.r).toFixed(1) : '—'} 年（計算では ${Number.isFinite(dbl) ? dbl.toFixed(1) : '—'} 年）`;
  } else if (state.mode === 'loan') {
    const L = loan(), i = r / 12;
    st = [['毎月の返済', q(yen(L.M))], ['返す合計', q(yenShort(L.total))], ['利息の合計', q(yenShort(L.interest))], ['借りた額の何倍', q(`${(L.total / state.p).toFixed(2)} 倍`)]];
    calc = hide ? '毎月いくら返す？ 利息は全部でいくら？ 予想してから開こう。' : `1 か月の利率 i ＝ ${state.r}% ÷ 12 ＝ ${(i * 100).toFixed(4)}%、回数 n ＝ ${state.y * 12}<br>毎月 ＝ ${state.p} 万 × ${i.toFixed(6)} ÷ (1 − (1 ＋ ${i.toFixed(6)})^(−${state.y * 12})) ＝ ${yen(L.M)}<br>はじめの月の利息 ＝ ${state.p} 万 × ${i.toFixed(6)} ＝ ${yen(state.p * i)}（返済のうち元金がへる分は ${yen(L.M - state.p * i)}）`;
  } else {
    const V = revo(), never = state.m <= V.firstInt + state.buy;
    st = [['終わるまで', q(V.end ? `${Math.floor(V.end / 12)} 年 ${V.end % 12} か月` : state.buy ? '新しい買い物があると終わらない' : '50 年でも終わらない')], ['利息の合計', q(V.end ? yen(V.rows[V.rows.length - 1].intSum) : `50 年で ${yenShort(V.rows[V.rows.length - 1].intSum)}`)], ['はじめの月の利息', yen(V.firstInt)], ['元金がへる分', q(yen(Math.max(0, state.m - V.firstInt)))]];
    calc = hide ? '毎月同じ金額を払うと、何か月で終わる？ 予想してから開こう。' : `はじめの月：利息 ＝ ${state.p} 万 × ${state.r}% ÷ 12 ＝ ${yen(V.firstInt)}<br>支払い ${yen(state.m)} のうち、元金がへるのは ${yen(Math.max(0, state.m - V.firstInt))} だけ${never ? '<br><b>支払いが利息（＋ 新しい買い物）以下なので、残高がへらない。</b>' : ''}${V.end ? `<br>払った合計 ${yen(V.rows[V.rows.length - 1].paid)} ＝ 借りた額 ${yen(state.p)} ＋ 利息 ${yen(V.rows[V.rows.length - 1].intSum)}` : ''}`;
  }
  $('stats').innerHTML = st.map(([k, v]) => `<div class="stat"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
  $('calc').innerHTML = calc;
  redraw();
}
const setMode = seg('modeSeg', (v) => { state.mode = v; render(); });
const setCmp = seg('cmpSeg', (v) => { state.cmp = Number(v); render(); });
[['p', 'pR'], ['r', 'rR'], ['y', 'yR'], ['add', 'addR'], ['m', 'mR'], ['buy', 'buyR']].forEach(([k, id]) => $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); render(); }));
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('compound-loan', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    if (['save', 'loan', 'revo'].includes(v.mode)) { state.mode = v.mode; setMode(v.mode); }
    if (v.cmp === '1' || v.cmp === '12') { state.cmp = Number(v.cmp); setCmp(v.cmp); }
    ['p', 'r', 'y', 'add', 'm', 'buy'].forEach((k) => { if (num(v[k]) !== null) state[k] = num(v[k]); });
  }
  render();
});
