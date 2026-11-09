'use strict';

/*
 * E-R 図から表をつくる。2 つのエンティティと多重度（1 対 1・1 対 多・多 対 1・多 対 多）、外部キーを置く所（左・右・関連の表）を選ぶと、表の列（主キー・外部キー）と例のデータを本当に作る。1 つのマスに値が複数入る（第 1 正規形がこわれる）、同じ組が重複するなどの問題を見つけて示す。
 */
const { $, canvas, seg, esc } = window.Kit;
const { redrawer } = window.Plot;
const SC = {
  class: ['クラスと生徒', { name: 'クラス', pk: 'クラス番号', attr: '担任', rows: [['1組', '山田'], ['2組', '鈴木']] }, { name: '生徒', pk: '生徒番号', attr: '名前', rows: [['S1', 'あおい'], ['S2', 'はると'], ['S3', 'ゆい'], ['S4', 'そら']] }, [[0, 0], [0, 1], [1, 2], [1, 3]], '1', 'n'],
  club: ['生徒と部活', { name: '生徒', pk: '生徒番号', attr: '名前', rows: [['S1', 'あおい'], ['S2', 'はると'], ['S3', 'ゆい']] }, { name: '部活', pk: '部活番号', attr: '部活名', rows: [['B1', 'サッカー'], ['B2', '美術'], ['B3', '合唱']] }, [[0, 0], [0, 2], [1, 0], [2, 1], [2, 2]], 'n', 'n'],
  locker: ['生徒とロッカー', { name: '生徒', pk: '生徒番号', attr: '名前', rows: [['S1', 'あおい'], ['S2', 'はると'], ['S3', 'ゆい']] }, { name: 'ロッカー', pk: 'ロッカー番号', attr: '場所', rows: [['L1', '1 階'], ['L2', '1 階'], ['L3', '2 階']] }, [[0, 1], [1, 0], [2, 2]], '1', '1'],
  order: ['注文と商品', { name: '注文', pk: '注文番号', attr: '日付', rows: [['O1', '5/1'], ['O2', '5/2']] }, { name: '商品', pk: '商品番号', attr: '商品名', rows: [['P1', 'ノート'], ['P2', 'ペン'], ['P3', 'のり']] }, [[0, 0], [0, 1], [1, 1], [1, 2]], 'n', 'n'],
};
const state = { sc: 'class', a: '1', b: 'n', fk: 'auto' };
const lesson = { answer: 'show' };
const cv = $('cv');
const correct = () => (state.a === 'n' && state.b === 'n' ? 'mid' : state.a === '1' && state.b === 'n' ? 'b' : state.a === 'n' && state.b === '1' ? 'a' : 'b');
function tables() {
  const [, A, B, links] = SC[state.sc], where = state.fk === 'auto' ? correct() : state.fk, T = [], probs = [];
  const tbl = (E, extra) => ({ name: E.name, cols: [{ n: E.pk, pk: true }, { n: E.attr }, ...(extra ? [{ n: extra.n, fk: true }] : [])], rows: E.rows.map((r, i) => [...r, ...(extra ? [extra.vals[i]] : [])]) });
  const linkOf = (side, i) => links.filter((l) => l[side] === i).map((l) => (side === 0 ? B.rows[l[1]][0] : A.rows[l[0]][0]));
  if (where === 'a') { const vals = A.rows.map((_, i) => linkOf(0, i)); T.push(tbl(A, { n: B.pk, vals: vals.map((v) => v.join(', ') || 'NULL') }), tbl(B)); if (vals.some((v) => v.length > 1)) probs.push(`「${A.name}」の 1 行に ${B.pk} が複数入るマスがある（第 1 正規形がこわれる）`); }
  if (where === 'b') { const vals = B.rows.map((_, i) => linkOf(1, i)); T.push(tbl(A), tbl(B, { n: A.pk, vals: vals.map((v) => v.join(', ') || 'NULL') })); if (vals.some((v) => v.length > 1)) probs.push(`「${B.name}」の 1 行に ${A.pk} が複数入るマスがある（第 1 正規形がこわれる）`); }
  if (where === 'mid') { T.push(tbl(A), tbl(B), { name: `${A.name}_${B.name}`, cols: [{ n: A.pk, pk: true, fk: true }, { n: B.pk, pk: true, fk: true }, ...(state.sc === 'order' ? [{ n: '数量' }] : [])], rows: links.map((l, i) => [A.rows[l[0]][0], B.rows[l[1]][0], ...(state.sc === 'order' ? [[3, 1, 2, 5][i] ?? 1] : [])]) }); if (state.a !== 'n' || state.b !== 'n') probs.push('多 対 多 でないなら、関連の表を作らなくても外部キー 1 列で表せる（表がふえて結合の手間がふえる）'); }
  return { T, probs, where };
}
function draw() {
  const { ctx, W, H } = canvas(cv), [, A, B] = SC[state.sc], y = H / 2, w = Math.min(150, W * 0.28), h = 46, xa = W * 0.08, xb = W - W * 0.08 - w;
  [[xa, A], [xb, B]].forEach(([x, E]) => { ctx.fillStyle = '#e1eefb'; ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.fillRect(x, y - h / 2, w, h); ctx.strokeRect(x, y - h / 2, w, h); ctx.lineWidth = 1; ctx.fillStyle = '#1f2933'; ctx.font = '700 14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(E.name, x + w / 2, y + 5); });
  ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(xa + w, y); ctx.lineTo(xb, y); ctx.stroke(); ctx.lineWidth = 1;
  const crow = (x, dir) => { ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + dir * 14, y); ctx.lineTo(x, y - 9); ctx.moveTo(x + dir * 14, y); ctx.lineTo(x, y + 9); ctx.stroke(); ctx.lineWidth = 1; };
  if (state.a === 'n') crow(xa + w, 1); if (state.b === 'n') crow(xb, -1);
  ctx.fillStyle = '#1f2933'; ctx.font = '700 13px sans-serif'; ctx.fillText(state.a === '1' ? '1' : '多', xa + w + 22, y - 12); ctx.fillText(state.b === '1' ? '1' : '多', xb - 22, y - 12);
  ctx.font = '11px sans-serif'; ctx.fillStyle = '#5b6672'; ctx.fillText(`${A.name} 1 つに ${B.name} が ${state.b === '1' ? '1 つ' : 'いくつも'}・${B.name} 1 つに ${A.name} が ${state.a === '1' ? '1 つ' : 'いくつも'}`, W / 2, y + h / 2 + 24);
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', R = tables(), ok = !R.probs.length;
  $('aSel').value = state.a; $('bSel').value = state.b;
  $('tb').innerHTML = R.T.map((t) => `<div class="t"><h4>${esc(t.name)}</h4><table><tr>${t.cols.map((c) => `<th class="${c.pk ? 'pk' : ''} ${c.fk ? 'fk' : ''}">${esc(c.n)}</th>`).join('')}</tr>${t.rows.map((r) => `<tr>${r.map((v) => `<td class="${!hide && String(v).includes(',') ? 'bad' : ''}">${esc(String(v))}</td>`).join('')}</tr>`).join('')}</table></div>`).join('');
  $('sN').textContent = `${R.T.length} 個`; $('sOk').textContent = hide ? '？' : ok ? 'よい' : '問題あり'; $('sOk').className = `v ${hide ? '' : ok ? 'good' : 'bad'}`;
  const [, A, B] = SC[state.sc], rule = { mid: `多 対 多 → 2 つの主キーを組み合わせた関連の表を作る`, b: `「${B.name}」の表に外部キー ${A.pk} を置く`, a: `「${A.name}」の表に外部キー ${B.pk} を置く` }[correct()];
  $('calc').innerHTML = hide ? 'どこに外部キーを置く？ 予想してから開こう。' : `${R.probs.length ? R.probs.map((p) => `<span style="color:#c0392b">${esc(p)}</span>`).join('<br>') + '<br>' : 'どのマスにも値は 1 つだけ。<br>'}正しい置き方：${rule}${state.a === '1' && state.b === '1' ? '（1 対 1 はどちらでもよい。同じ値が 2 回出ないように一意にする）' : ''}<br><span class="note">下線＝主キー、オレンジのななめ字＝外部キー</span>`;
  redraw();
}
$('scSel').innerHTML = Object.entries(SC).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('scSel').addEventListener('change', (e) => { state.sc = e.target.value; state.a = SC[state.sc][4]; state.b = SC[state.sc][5]; render(); });
$('aSel').addEventListener('change', (e) => { state.a = e.target.value; render(); });
$('bSel').addEventListener('change', (e) => { state.b = e.target.value; render(); });
const setFk = seg('fkSeg', (v) => { state.fk = v; render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('er-to-table', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.sc && SC[v.sc]) { state.sc = v.sc; $('scSel').value = v.sc; state.a = SC[v.sc][4]; state.b = SC[v.sc][5]; } if (v.fk) { state.fk = v.fk; setFk(v.fk); } }
  render();
});
