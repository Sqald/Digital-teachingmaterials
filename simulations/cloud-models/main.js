'use strict';

/*
 * クラウドの種類と費用。管理の分担（10 の層）を 4 つの形で示す。費用は教材用の目安で、オンプレミス ＝ 一番いそがしい時の台数 × (購入 60 万円 ＋ 月 1 万円の電気・場所) ＋ 管理の人件費 月 10 万円、IaaS ＝ 1 台 1 日 1,000 円 × (ふだんの台数 × 30 日 ＋ ふえた台数 × いそがしい日) ＋ 管理の人件費 月 5 万円 として、月ごとの累計を本当に計算してくらべる。
 */
const { $, canvas, seg, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const LAYERS = ['アプリ（プログラム）', 'データ', '実行の環境', 'ミドルウェア（DB など）', 'OS', '仮想化', 'サーバ', 'ストレージ', 'ネットワーク', '建物・電気'];
const OWN = { onp: 10, iaas: 5, paas: 2, saas: 0 }, NAMES = { onp: 'オンプレミス', iaas: 'IaaS', paas: 'PaaS', saas: 'SaaS' };
const state = { m: 'iaas', a: 2, p: 10, d: 3, mon: 36 };
const lesson = { answer: 'show' };
const cv = $('cv');
const onp = (k) => state.p * 60 + k * (state.p * 1 + 10);
const iaas = (k) => k * ((state.a * 30 + Math.max(0, state.p - state.a) * state.d) * 0.1 + 5);
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', keys = ['onp', 'iaas', 'paas', 'saas'], cw = (W - 160) / 4, lh = Math.min(16, (H * 0.5 - 10) / 10);
  LAYERS.forEach((n, i) => { ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; ctx.fillText(n, 150, 14 + i * lh + lh * 0.7); });
  keys.forEach((k, j) => { const x = 160 + j * cw; ctx.fillStyle = '#1f2933'; ctx.font = k === state.m ? '700 11px sans-serif' : '11px sans-serif'; ctx.textAlign = 'center'; LAYERS.forEach((_, i) => { const mine = i < OWN[k]; ctx.fillStyle = mine ? COLORS.main : '#c4ccd4'; ctx.globalAlpha = k === state.m ? 1 : 0.55; ctx.fillRect(x + 4, 6 + i * lh, cw - 8, lh - 2); }); ctx.globalAlpha = 1; ctx.fillStyle = '#1f2933'; ctx.fillText(NAMES[k], x + cw / 2, 6 + 10 * lh + 12); });
  const T = H * 0.58, B = H - 18, L = 50, R = W - 10, mx = Math.max(onp(state.mon), iaas(state.mon)) * 1.05, X = (k) => L + (k / state.mon) * (R - L), Y = (v) => B - (v / mx) * (B - T);
  ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, B); ctx.lineTo(R, B); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; ctx.fillText(`${Math.round(mx)} 万`, L - 3, T + 8); ctx.textAlign = 'center'; [0, 0.5, 1].forEach((f) => ctx.fillText(`${Math.round(state.mon * f)} か月`, X(state.mon * f), H - 4));
  if (!hide) [[onp, '#8e44ad', 'オンプレミス'], [iaas, COLORS.warm, 'IaaS']].forEach(([f, col, n]) => { ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.beginPath(); for (let k = 0; k <= state.mon; k++) { if (k) ctx.lineTo(X(k), Y(f(k))); else ctx.moveTo(X(0), Y(f(0))); } ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = col; ctx.textAlign = 'right'; ctx.fillText(n, R - 2, Y(f(state.mon)) - 4); });
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', o = onp(state.mon), i = iaas(state.mon), cross = Array.from({ length: 121 }, (_, k) => k).find((k) => k > 0 && onp(k) < iaas(k));
  $('aR').value = state.a; $('aV').textContent = `${state.a} 台`; $('pR').value = state.p; $('pV').textContent = `${state.p} 台`; $('dR').value = state.d; $('dV').textContent = `${state.d} 日`; $('mR').value = state.mon; $('mV').textContent = `${state.mon} か月`;
  $('sO').textContent = hide ? '？' : `${Math.round(o).toLocaleString()} 万円`; $('sI').textContent = hide ? '？' : `${Math.round(i).toLocaleString()} 万円`; $('sB').textContent = hide ? '？' : o < i ? 'オンプレミス' : 'IaaS';
  $('calc').innerHTML = hide ? 'どちらが安い？ 予想してから開こう。' : `${NAMES[state.m]}：自分で管理するのは上から ${OWN[state.m]} 層（${LAYERS.slice(0, OWN[state.m]).join('・') || 'なし'}）<br>オンプレミス ＝ ${state.p} 台 × 60 万 ＋ 月 (${state.p} 万 ＋ 管理 10 万) × ${state.mon} ＝ ${Math.round(o)} 万円<br>IaaS ＝ 月 (${state.a}×30 ＋ ${Math.max(0, state.p - state.a)}×${state.d}) 台日 × 0.1 万 ＋ 管理 5 万 → ${Math.round(i)} 万円<br>${cross ? `${cross} か月より長く使うと、オンプレミスのほうが安くなる` : '10 年使っても IaaS のほうが安い'}`;
  redraw();
}
const setM = seg('mSeg', (v) => { state.m = v; render(); });
[['a', 'aR'], ['p', 'pR'], ['d', 'dR'], ['mon', 'mR']].forEach(([k, id]) => $(id).addEventListener('input', (e) => { state[k] = Math.round(Number(e.target.value)); if (state.p < state.a) state.p = state.a; render(); }));
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('cloud-models', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.m) { state.m = v.m; setM(v.m); } ['a', 'p', 'd', 'mon'].forEach((k) => { if (num(v[k]) !== null) state[k] = num(v[k]); }); if (state.p < state.a) state.p = state.a; }
  render();
});
