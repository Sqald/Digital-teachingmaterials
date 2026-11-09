'use strict';

/*
 * 選び方で勝者が変わる（投票の方法）。順位をつけた投票（グループの人数つき）から、多数決・決選投票・1 つずつ落とす方法（IRV）・ボルダ得点・総当たり（コンドルセ）の勝者を本当に計算する。お手本は 5 つの方法で 5 つの勝者が出る有名な例（55 人）。
 */
const { $, canvas, esc, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const NAMES = { A: 'お化け屋敷', B: '劇', C: 'カフェ', D: '展示', E: 'ダンス' };
const CAND = Object.keys(NAMES);
const PRE = {
  five: ['お手本：5 つの方法で 5 つの勝者', [['ADECB', 18], ['BEDCA', 12], ['CBEDA', 10], ['DCEBA', 9], ['EBDCA', 4], ['ECDBA', 2]]],
  agree: ['お手本：みんなの好みが近い', [['ABCDE', 20], ['ACBDE', 15], ['BACDE', 12], ['CABED', 8]]],
  split: ['お手本：票が割れる（にた案が 2 つ）', [['BCADE', 16], ['CBADE', 15], ['ABCDE', 20], ['DBCAE', 4]]],
};
const COL = { A: '#1f7ad1', B: '#e2703a', C: '#23885b', D: '#8e44ad', E: '#c0392b' };
const state = { groups: PRE.five[1].map((g) => g.slice()) };
const lesson = { answer: 'show' };
const cv = $('cv');
const valid = () => state.groups.filter(([r, n]) => n > 0 && r.length === 5 && new Set(r).size === 5 && [...r].every((c) => CAND.includes(c)));
const best = (sc, list = CAND) => { const m = Math.max(...list.map((c) => sc[c])); const w = list.filter((c) => sc[c] === m); return w; };
function compute() {
  const G = valid(), total = G.reduce((a, [, n]) => a + n, 0), first = (alive) => { const s = Object.fromEntries(alive.map((c) => [c, 0])); G.forEach(([r, n]) => { const top = [...r].find((c) => alive.includes(c)); s[top] += n; }); return s; };
  const pair = (x, y) => G.reduce((a, [r, n]) => a + (r.indexOf(x) < r.indexOf(y) ? n : 0), 0);
  const plur = first(CAND), pw = best(plur);
  const top2 = [...CAND].sort((a, b) => plur[b] - plur[a]).slice(0, 2), ra = pair(top2[0], top2[1]), rb = total - ra, run = ra === rb ? null : ra > rb ? top2[0] : top2[1];
  let alive = [...CAND]; const irvLog = []; while (alive.length > 1) { const s = first(alive), maj = alive.find((c) => s[c] * 2 > total); if (maj) { irvLog.push(`${maj} が過半数`); alive = [maj]; break; } const mn = Math.min(...alive.map((c) => s[c])), out = alive.filter((c) => s[c] === mn).sort().reverse()[0]; irvLog.push(`${out} を落とす（${mn} 票）`); alive = alive.filter((c) => c !== out); }
  const borda = Object.fromEntries(CAND.map((c) => [c, 0])); G.forEach(([r, n]) => [...r].forEach((c, i) => { borda[c] += (4 - i) * n; }));
  const wins = Object.fromEntries(CAND.map((c) => [c, CAND.filter((d) => d !== c && pair(c, d) > pair(d, c)).length])), cond = CAND.find((c) => wins[c] === 4) || null;
  return { total, plur, pw, top2, ra, rb, run, irv: alive[0], irvLog, borda, bw: best(borda), wins, cond, pair };
}
function draw() {
  const { ctx, W, H } = canvas(cv), R = state.res, hide = lesson.answer !== 'show', groups = [['多数決（1 位の数）', R.plur, R.total], ['点数（ボルダ）', R.borda, R.total * 4], ['総当たりの勝ち数', R.wins, 4]], gw = W / 3;
  groups.forEach(([n, sc, mx], g) => { const L = g * gw + 8, bw = (gw - 20) / 5, B = H - 30, T = 20; ctx.fillStyle = '#1f2933'; ctx.font = '700 11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(n, g * gw + gw / 2, 12);
    const m = Math.max(1, ...CAND.map((c) => sc[c])); CAND.forEach((c, i) => { const h = hide ? 0 : (sc[c] / m) * (B - T); ctx.fillStyle = COL[c]; ctx.fillRect(L + i * bw + 2, B - h, bw - 4, h); ctx.fillStyle = '#1f2933'; ctx.font = '700 11px sans-serif'; ctx.fillText(c, L + (i + 0.5) * bw, H - 16); if (!hide) { ctx.font = '10px sans-serif'; ctx.fillText(sc[c], L + (i + 0.5) * bw, B - h - 3); } }); });
}
const redraw = redrawer(draw);
function render() {
  state.res = compute(); const R = state.res, hide = lesson.answer !== 'show', W = (c) => (c ? `<span class="win" style="color:${COL[c]}">${c} ${NAMES[c]}</span>` : '引き分け・なし');
  if (!document.activeElement?.closest?.('#ballot')) $('ballot').innerHTML = `<tr><th>順位（1 位→5 位）</th><th>人数</th><th></th></tr>${state.groups.map(([r, n], i) => `<tr><td><input class="text mono rk" data-i="${i}" data-f="0" value="${esc(r)}" maxlength="5" aria-label="${i + 1} 番目のグループの順位"></td><td><input class="text mono ct" type="number" min="0" data-i="${i}" data-f="1" value="${n}" aria-label="人数"></td><td><button class="btn" data-del="${i}" aria-label="消す">✕</button></td></tr>`).join('')}`;
  $('names').innerHTML = CAND.map((c) => `<span style="color:${COL[c]};font-weight:700">${c}</span> ${NAMES[c]}`).join('　') + `<br>投票した人 ${R.total} 人${valid().length < state.groups.length ? '（A〜E を 1 回ずつ書いていない行は数えない）' : ''}`;
  const rows = [['多数決', R.pw.length === 1 ? R.pw[0] : null], ['決選投票', R.run], ['1 つずつ落とす', R.irv], ['点数（ボルダ）', R.bw.length === 1 ? R.bw[0] : null], ['総当たり', R.cond]];
  $('res').innerHTML = `<tr><th>方法</th><th>勝者</th></tr>${rows.map(([m, w]) => `<tr><td>${m}</td><td>${hide ? '？' : W(w)}</td></tr>`).join('')}`;
  $('calc').innerHTML = hide ? 'どの方法でどれが勝つ？ 予想してから開こう。' : `決選投票：上位 ${R.top2.join(' と ')} で、${R.top2[0]} を上にした人 ${R.ra} 人・${R.top2[1]} を上にした人 ${R.rb} 人<br>1 つずつ落とす：${R.irvLog.join(' → ')}<br>点数：1 位 4 点・2 位 3 点・3 位 2 点・4 位 1 点<br>総当たり：${R.cond ? `${R.cond} は、ほかの 4 つ全部に 1 対 1 で勝つ` : '全部に勝つものがない（じゃんけんのようにぐるぐる）'}`;
  redraw();
}
$('ballot').addEventListener('input', (e) => { const el = e.target, i = Number(el.dataset.i); if (Number.isNaN(i)) return; if (el.dataset.f === '0') state.groups[i][0] = el.value.toUpperCase(); else state.groups[i][1] = Math.max(0, Math.round(num(el.value) || 0)); render(); });
$('ballot').addEventListener('click', (e) => { const d = e.target.closest('[data-del]'); if (d) { state.groups.splice(Number(d.dataset.del), 1); render(); } });
$('addBtn').addEventListener('click', () => { state.groups.push(['ABCDE', 1]); render(); });
$('preSel').innerHTML = '<option value="">お手本を入れる…</option>' + Object.entries(PRE).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('preSel').addEventListener('change', (e) => { const p = PRE[e.target.value]; if (p) { state.groups = p[1].map((g) => g.slice()); render(); } });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('voting-methods', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered && v.pre && PRE[v.pre]) { state.groups = PRE[v.pre][1].map((g) => g.slice()); $('preSel').value = v.pre; }
  render();
});
