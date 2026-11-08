'use strict';

/*
 * いっしょに買われる物を探す（アソシエーション分析）。教材用に作った売店のレシート 60 枚（いくつかの組み合わせが出やすいように乱数で作る）から、2 品のルール A→B の支持度・信頼度・リフトを本当に数える。
 */
const { $, seg, rng, num, esc } = window.Kit;
const ITEMS = ['パン', '牛乳', 'おにぎり', 'お茶', 'ジュース', 'ポテト', 'ノート', 'ペン', '消しゴム', 'のり', 'アイス'];
function makeData() {
  const R = rng(2026), out = [];
  for (let i = 0; i < 60; i++) {
    const s = new Set();
    if (R() < 0.35) { s.add('パン'); if (R() < 0.7) s.add('牛乳'); }
    if (R() < 0.35) { s.add('おにぎり'); if (R() < 0.75) s.add('お茶'); }
    if (R() < 0.2) { s.add('ノート'); if (R() < 0.6) s.add('ペン'); if (R() < 0.3) s.add('消しゴム'); }
    if (R() < 0.25) { s.add('ジュース'); if (R() < 0.5) s.add('ポテト'); }
    if (R() < 0.3) s.add('お茶');
    if (R() < 0.12) s.add('のり'); if (R() < 0.15) s.add('アイス'); if (R() < 0.1) s.add('ペン');
    if (!s.size) s.add(R.pick(ITEMS));
    out.push([...s]);
  }
  return out;
}
const state = { tx: makeData(), sort: 'lift', min: 5, sel: null, mine: new Set() };
const lesson = { answer: 'show' };
function rules() {
  const N = state.tx.length, c1 = {}, c2 = {};
  state.tx.forEach((t) => { t.forEach((a) => { c1[a] = (c1[a] || 0) + 1; t.forEach((b) => { if (a !== b) c2[`${a}|${b}`] = (c2[`${a}|${b}`] || 0) + 1; }); }); });
  const out = []; Object.entries(c2).forEach(([k, n]) => { const [a, b] = k.split('|'); const sup = n / N, conf = n / c1[a], lift = conf / (c1[b] / N); if (sup * 100 >= state.min) out.push({ a, b, n, na: c1[a], nb: c1[b], sup, conf, lift }); });
  out.sort((x, y) => y[state.sort] - x[state.sort] || y.n - x.n);
  return { out, N };
}
function render() {
  const hide = lesson.answer !== 'show', { out, N } = rules();
  $('mR').value = state.min; $('mV').textContent = `${state.min}%`;
  const pct = (v) => `${(v * 100).toFixed(1)}%`;
  $('rules').innerHTML = `<tr><th>ルール</th><th class="num">支持度</th><th class="num">信頼度</th><th class="num">リフト</th></tr>${out.slice(0, 10).map((r, i) => `<tr data-r="${i}" class="${state.sel && state.sel.a === r.a && state.sel.b === r.b ? 'on' : ''}" style="cursor:pointer"><td>${esc(r.a)} → ${esc(r.b)}</td><td class="num">${pct(r.sup)}</td><td class="num">${hide ? '？' : pct(r.conf)}</td><td class="num ${hide ? '' : r.lift > 1.2 ? 'good' : r.lift < 0.9 ? 'bad' : ''}">${hide ? '？' : r.lift.toFixed(2)}</td></tr>`).join('') || '<tr><td colspan="4">条件に合うルールがない</td></tr>'}`;
  const s = state.sel && out.find((r) => r.a === state.sel.a && r.b === state.sel.b);
  $('rc').innerHTML = state.tx.map((t) => `<span class="${s && t.includes(s.a) && t.includes(s.b) ? 'hit' : ''}">${t.map(esc).join('・')}</span>`).join('');
  $('calc').innerHTML = !s ? '表のルールを押そう。' : hide ? '？' : `「${esc(s.a)} → ${esc(s.b)}」<br>支持度 ＝ 両方 ${s.n} 枚 ÷ 全部 ${N} 枚 ＝ <b>${pct(s.sup)}</b><br>信頼度 ＝ 両方 ${s.n} 枚 ÷ ${esc(s.a)} ${s.na} 枚 ＝ <b>${pct(s.conf)}</b><br>${esc(s.b)} を買う割合 ＝ ${s.nb} ÷ ${N} ＝ ${pct(s.nb / N)}<br>リフト ＝ ${pct(s.conf)} ÷ ${pct(s.nb / N)} ＝ <b>${s.lift.toFixed(2)}</b>${s.lift > 1.2 ? '（いっしょに買われやすい）' : s.lift < 0.9 ? '（いっしょには買われにくい）' : '（関係はうすい）'}`;
  $('items').innerHTML = ITEMS.map((it) => `<button class="btn ${state.mine.has(it) ? 'on' : ''}" data-i="${esc(it)}">${esc(it)}</button>`).join('');
}
$('rules').addEventListener('click', (e) => { const tr = e.target.closest('[data-r]'); if (!tr) return; const r = rules().out[Number(tr.dataset.r)]; state.sel = { a: r.a, b: r.b }; render(); });
const setSort = seg('sortSeg', (v) => { state.sort = v; render(); });
$('mR').addEventListener('input', (e) => { state.min = Math.round(Number(e.target.value)); render(); });
$('items').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (!b) return; const it = b.dataset.i; if (state.mine.has(it)) state.mine.delete(it); else state.mine.add(it); render(); });
$('addBtn').addEventListener('click', () => { if (!state.mine.size) return; state.tx.push([...state.mine]); state.mine.clear(); render(); });
render();
window.Steps.init('market-basket', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.sort) { state.sort = v.sort; setSort(v.sort); } if (num(v.min) !== null) state.min = num(v.min); if (v.reset) state.tx = makeData(); if (v.rule) { const [a, b] = String(v.rule).split(/→|->|,/).map((x) => x.trim()); if (a && b) state.sel = { a, b }; } }
  render();
});
