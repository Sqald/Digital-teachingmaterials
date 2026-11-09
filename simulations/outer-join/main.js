'use strict';

/*
 * 内部結合と外部結合。生徒の表と部活の登録の表を生徒番号で、INNER・LEFT・RIGHT・FULL OUTER JOIN を本当に計算する（入れ子のループで組を作り、相手のない行は NULL で足す）。結果の行・NULL の行・消えた行を数え、SQL 文とベン図を示す。
 */
const { $, canvas, seg, esc } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const state = { j: 'inner', A: [['S1', 'あおい'], ['S2', 'はると'], ['S3', 'ゆい'], ['S4', 'そら']], B: [['S1', 'サッカー'], ['S1', '合唱'], ['S3', '美術'], ['S9', '将棋']] };
const lesson = { answer: 'show' };
const cv = $('cv');
function join() {
  const out = [], usedB = new Set(), keep = { inner: [false, false], left: [true, false], right: [false, true], full: [true, true] }[state.j];
  state.A.forEach((a, i) => { let hit = false; state.B.forEach((b, k) => { if (a[0] !== '' && a[0] === b[0]) { out.push([a[0], a[1], b[0], b[1], '']); usedB.add(k); hit = true; } }); if (!hit && keep[0]) out.push([a[0], a[1], null, null, 'L']); });
  if (keep[1]) state.B.forEach((b, k) => { if (!usedB.has(k)) out.push([null, null, b[0], b[1], 'R']); });
  const goneA = state.A.filter((a) => !state.B.some((b) => b[0] === a[0])).length, goneB = state.B.filter((b) => !state.A.some((a) => a[0] === b[0])).length;
  return { out, gone: (keep[0] ? 0 : goneA) + (keep[1] ? 0 : goneB), goneA, goneB };
}
function draw() {
  const { ctx, W, H } = canvas(cv), cx = W / 2, cy = H / 2, r = Math.min(H * 0.42, W * 0.18), ax = cx - r * 0.55, bx = cx + r * 0.55, keep = { inner: [false, false], left: [true, false], right: [false, true], full: [true, true] }[state.j];
  ctx.save(); ctx.beginPath(); ctx.arc(ax, cy, r, 0, 7); ctx.clip(); ctx.fillStyle = keep[0] ? 'rgba(31,122,209,0.3)' : 'rgba(0,0,0,0)'; ctx.fillRect(0, 0, W, H); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.arc(bx, cy, r, 0, 7); ctx.clip(); ctx.fillStyle = keep[1] ? 'rgba(226,112,58,0.3)' : 'rgba(0,0,0,0)'; ctx.fillRect(0, 0, W, H); ctx.beginPath(); ctx.arc(ax, cy, r, 0, 7); ctx.clip(); ctx.fillStyle = 'rgba(35,136,91,0.55)'; ctx.fillRect(0, 0, W, H); ctx.restore();
  ctx.lineWidth = 2; ctx.strokeStyle = COLORS.main; ctx.beginPath(); ctx.arc(ax, cy, r, 0, 7); ctx.stroke(); ctx.strokeStyle = COLORS.warm; ctx.beginPath(); ctx.arc(bx, cy, r, 0, 7); ctx.stroke(); ctx.lineWidth = 1;
  ctx.fillStyle = '#1f2933'; ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('生徒だけ', ax - r * 0.5, cy + 4); ctx.fillText('両方', cx, cy + 4); ctx.fillText('登録だけ', bx + r * 0.5, cy + 4);
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', J = join(), ed = (arr, id) => `<tr><th>生徒番号</th><th>${id === 'a' ? '名前' : '部活'}</th><th></th></tr>${arr.map((r, i) => `<tr><td><input class="text mono" data-t="${id}" data-i="${i}" data-f="0" value="${esc(r[0])}"></td><td><input class="text" data-t="${id}" data-i="${i}" data-f="1" value="${esc(r[1])}"></td><td><button class="btn" data-del="${id}${i}" aria-label="消す" style="padding:0 6px">✕</button></td></tr>`).join('')}`;
  if (!document.activeElement?.closest?.('#ta')) $('ta').innerHTML = ed(state.A, 'a'); if (!document.activeElement?.closest?.('#tb')) $('tb').innerHTML = ed(state.B, 'b');
  const op = { inner: 'INNER JOIN', left: 'LEFT OUTER JOIN', right: 'RIGHT OUTER JOIN', full: 'FULL OUTER JOIN' }[state.j];
  $('sql').textContent = `SELECT * FROM 生徒 ${op} 部活の登録 ON 生徒.生徒番号 = 部活の登録.生徒番号`;
  const cell = (v) => (v === null ? '<td class="null">NULL</td>' : `<td>${esc(v)}</td>`);
  $('tr').innerHTML = hide ? '<tr><td>何行になる？ どの行に NULL が入る？ 予想してから開こう。</td></tr>' : `<tr><th>生徒.生徒番号</th><th>名前</th><th>登録.生徒番号</th><th>部活</th></tr>${J.out.map((r) => `<tr class="${r[4] ? 'only' : ''}">${r.slice(0, 4).map(cell).join('')}</tr>`).join('') || '<tr><td colspan="4">（0 行）</td></tr>'}`;
  const nn = J.out.filter((r) => r.includes(null)).length;
  $('sN').textContent = hide ? '？' : `${J.out.length} 行`; $('sNull').textContent = hide ? '？' : `${nn} 行`; $('sGone').textContent = hide ? '？' : `${J.gone} 行`;
  $('calc').innerHTML = hide ? '' : `相手のいない行：生徒 ${J.goneA} 人、登録 ${J.goneB} 件<br>${state.j === 'inner' ? 'どちらも消える' : state.j === 'left' ? '生徒は全員残り、相手がいなければ部活が NULL' : state.j === 'right' ? '登録は全部残り、名簿にない番号は名前が NULL' : '両方とも全部残る'}<br>部活に入っていない生徒：左外部結合して「部活 IS NULL」の行 → ${state.A.filter((a) => !state.B.some((b) => b[0] === a[0])).map((a) => a[1]).join('・') || 'なし'}`;
  redraw();
}
document.querySelector('.jt').addEventListener('input', (e) => { const el = e.target; if (!el.dataset.t) return; const arr = el.dataset.t === 'a' ? state.A : state.B; arr[Number(el.dataset.i)][Number(el.dataset.f)] = el.value.trim(); render(); });
document.querySelector('.jt').addEventListener('click', (e) => { const d = e.target.closest('[data-del]'); if (!d) return; const t = d.dataset.del[0], i = Number(d.dataset.del.slice(1)); (t === 'a' ? state.A : state.B).splice(i, 1); render(); });
$('addA').addEventListener('click', () => { state.A.push([`S${state.A.length + 5}`, '新しい生徒']); render(); });
$('addB').addEventListener('click', () => { state.B.push(['S2', '囲碁']); render(); });
const setJ = seg('jSeg', (v) => { state.j = v; render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('outer-join', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered && v.j) { state.j = v.j; setJ(v.j); }
  render();
});
