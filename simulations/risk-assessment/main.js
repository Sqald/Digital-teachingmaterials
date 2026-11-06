'use strict';

/*
 * 情報セキュリティのリスク評価（応用情報 セキュリティ）。年間予想損失（SLE×ARO）を計算し、予算の中で対策の組み合わせを全部調べて最適を出す。数値はすべて架空。
 */
const { $, canvas, range, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const START = [
  { n: 'ランサムウェア', loss: 1500, f: 0.3, m: [['バックアップの強化', 60, 0.2], ['EDR の導入', 150, 0.5]] },
  { n: '情報漏えい（誤送信）', loss: 300, f: 2, m: [['送信前の確認システム', 40, 0.6]] },
  { n: 'ノート PC の紛失', loss: 200, f: 1, m: [['ディスクの暗号化', 30, 0.9]] },
  { n: 'Web サイトの改ざん', loss: 800, f: 0.5, m: [['WAF の導入', 100, 0.7], ['脆弱性の診断', 50, 0.4]] },
  { n: 'フィッシング詐欺', loss: 150, f: 3, m: [['訓練と多要素認証', 80, 0.7]] },
];
const state = { risks: [], budget: 200, sel: 0, on: new Set() };
const lesson = { answer: 'show' };
const cv = $('cv');
const load = () => { state.risks = START.map((r) => ({ ...r, m: r.m.map((x) => [...x]) })); state.on = new Set(); state.sel = 0; };
const allM = () => state.risks.flatMap((r, i) => r.m.map((m, j) => ({ key: `${i}-${j}`, i, j, name: m[0], cost: m[1], eff: m[2] })));
const ale = (r) => r.loss * r.f;
// 対策は複数入れると、残りの割合のかけ算で効く
function calc(set) { let before = 0, after = 0, cost = 0; state.risks.forEach((r, i) => { let rest = 1; r.m.forEach((m, j) => { if (set.has(`${i}-${j}`)) { rest *= 1 - m[2]; cost += m[1]; } }); before += ale(r); after += ale(r) * rest; }); return { before, after, cost, net: before - after - cost }; }
function best() { const M = allM(); let bestV = -Infinity, bs = new Set(); for (let b = 0; b < 1 << M.length; b++) { const s = new Set(); let c = 0; M.forEach((m, k) => { if (b >> k & 1) { s.add(m.key); c += m.cost; } }); if (c > state.budget) continue; const v = calc(s).net; if (v > bestV + 1e-9) { bestV = v; bs = s; } } return bs; }
function draw() {
  const { ctx, W, H } = canvas(cv), L = 42, B = H - 30, xMax = 3000, yMax = 10, lx = (v) => L + (Math.log10(Math.max(v, 1)) / Math.log10(xMax)) * (W - L - 10), ly = (v) => B - ((Math.log10(Math.max(v, 0.01)) + 2) / (Math.log10(yMax) + 2)) * (B - 10);
  for (let px = L; px < W - 10; px += 3) for (let py = 10; py < B; py += 3) { const x = 10 ** (((px - L) / (W - L - 10)) * Math.log10(xMax)), y = 10 ** (((B - py) / (B - 10)) * (Math.log10(yMax) + 2) - 2), r = x * y; ctx.fillStyle = r >= 500 ? '#f6b8a0' : r >= 100 ? '#fbdfae' : r >= 30 ? '#fbf3c4' : '#dcefcf'; ctx.fillRect(px, py, 3, 3); }
  ctx.strokeStyle = '#5b6672'; ctx.strokeRect(L, 10, W - L - 10, B - 10); ctx.fillStyle = COLORS.ink; ctx.font = '11px sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillText('1 回の被害（万円）→', W - 10, H - 2); ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText('↑ 年に起きる回数', L + 3, 12);
  ctx.textAlign = 'center'; ctx.textBaseline = 'top'; [1, 10, 100, 1000].forEach((v) => ctx.fillText(v, lx(v), B + 2)); ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; [0.01, 0.1, 1, 10].forEach((v) => ctx.fillText(v, L - 3, ly(v)));
  state.risks.forEach((r, i) => { let rest = 1; r.m.forEach((m, j) => { if (state.on.has(`${i}-${j}`)) rest *= 1 - m[2]; }); const x = lx(r.loss), y = ly(r.f), y2 = ly(Math.max(r.f * rest, 0.01)); if (rest < 1) { ctx.strokeStyle = '#23885b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y2); ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = '#23885b'; ctx.beginPath(); ctx.arc(x, y2, 5, 0, 7); ctx.fill(); } ctx.fillStyle = i === state.sel ? COLORS.warm : COLORS.main; ctx.beginPath(); ctx.arc(x, y, i === state.sel ? 7 : 5, 0, 7); ctx.fill(); ctx.fillStyle = COLORS.ink; ctx.font = '700 11px sans-serif'; ctx.textAlign = x > W - 90 ? 'right' : 'left'; ctx.textBaseline = 'bottom'; ctx.fillText(r.n, x + (x > W - 90 ? -8 : 8), y - 3); });
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', C = calc(state.on), fmt = (v) => `${Math.round(v).toLocaleString()} 万円`;
  let rows = '';
  state.risks.forEach((r, i) => { r.m.forEach((m, j) => { const k = `${i}-${j}`, save = ale(r) * m[2]; rows += `<tr class="${state.sel === i ? 'on' : ''}">${j === 0 ? `<td rowspan="${r.m.length}" data-sel="${i}" style="cursor:pointer"><b>${r.n}</b><br><span class="note">${hide ? '？' : `${Math.round(ale(r)).toLocaleString()} 万円／年`}</span></td>` : ''}<td><label class="check" style="white-space:normal"><input type="checkbox" data-m="${k}" ${state.on.has(k) ? 'checked' : ''}> ${m[0]}</label></td><td class="num">${m[1]} 万円</td><td class="num">${Math.round(m[2] * 100)}%</td><td class="num ${hide ? '' : save > m[1] ? 'good' : 'bad'}">${hide ? '？' : `${Math.round(save).toLocaleString()} 万円`}</td></tr>`; }); });
  $('tb').innerHTML = `<tr><th>事故（押して選ぶ）</th><th>対策</th><th class="num">費用／年</th><th class="num">減る割合</th><th class="num">減る損失</th></tr>${rows}`;
  $('tb').querySelectorAll('[data-m]').forEach((c) => c.addEventListener('change', () => { if (c.checked) state.on.add(c.dataset.m); else state.on.delete(c.dataset.m); render(); }));
  $('tb').querySelectorAll('[data-sel]').forEach((c) => c.addEventListener('click', () => { state.sel = Number(c.dataset.sel); render(); }));
  $('bR').value = state.budget; $('bV').textContent = `${state.budget} 万円`;
  $('sBefore').textContent = fmt(C.before); $('sAfter').textContent = hide ? '？' : fmt(C.after); $('sCost').textContent = fmt(C.cost); $('sNet').textContent = hide ? '？' : fmt(C.net);
  const r = state.risks[state.sel];
  $('calc').innerHTML = `「${r.n}」の年間予想損失<br>＝ ${r.loss.toLocaleString()} 万円 × ${r.f} 回 ＝ <b>${Math.round(ale(r)).toLocaleString()} 万円</b><br>差し引き ＝ ${Math.round(C.before).toLocaleString()} − ${hide ? '？' : Math.round(C.after).toLocaleString()} − ${C.cost} ＝ ${hide ? '？' : Math.round(C.net).toLocaleString()} 万円`;
  $('msg').innerHTML = C.cost > state.budget ? `<span class="pill warn">予算オーバー</span> ${C.cost - state.budget} 万円足りない。` : `予算の残り ${state.budget - C.cost} 万円。どの対策を選ぶ？`;
  $('selName').textContent = `選んでいる事故：${r.n}`; $('lossR').value = r.loss; $('lossV').textContent = `${Math.round(r.loss).toLocaleString()} 万`; $('freqR').value = r.f; $('freqV').textContent = `${r.f} 回`;
  redraw();
}
range('bR', (v) => { state.budget = v; render(); });
range('lossR', (v) => { state.risks[state.sel].loss = Math.max(1, Math.round(v)); render(); });
range('freqR', (v) => { state.risks[state.sel].f = v; render(); });
$('bestBtn').addEventListener('click', () => { state.on = best(); render(); });
$('clearBtn').addEventListener('click', () => { state.on = new Set(); render(); });
new ResizeObserver(redraw).observe(cv);
load(); render();
window.Steps.init('risk-assessment', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { load(); if (num(v.budget) !== null) state.budget = num(v.budget); if (v.start === 'best') state.on = best(); }
  $('bestBtn').disabled = !!v.bestLock;
  render();
});
