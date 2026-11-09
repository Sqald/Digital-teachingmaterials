'use strict';

/*
 * バージョン管理（Git）のしくみ。3 行のファイルを持つコミットの有向グラフを作り、commit・branch・switch・merge を本当に処理する。マージは共通の祖先（マージベース）とくらべる 3 方向マージで、片方だけ変えた行は取りこみ、両方がちがう内容に変えた行はコンフリクトとして人に選ばせる。早送りマージも判定する。
 */
const { $, canvas, esc } = window.Kit;
const { redrawer } = window.Plot;
const BCOL = ['#1f7ad1', '#e2703a', '#23885b', '#8e44ad', '#b4521f'];
const state = {};
const lesson = { answer: 'show' };
const cv = $('cv');
function reset() { state.commits = [{ id: 0, parents: [], file: ['タイトル', 'ほんぶん', 'おわり'], msg: '最初のコミット', br: 'main' }]; state.branches = { main: 0 }; state.order = ['main']; state.head = 'main'; state.log = ['git init / 最初のコミット']; state.conflict = null; }
const C = (id) => state.commits[id];
const tip = () => state.branches[state.head];
function ancestors(id) { const s = new Set(), st = [id]; while (st.length) { const x = st.pop(); if (s.has(x)) continue; s.add(x); C(x).parents.forEach((p) => st.push(p)); } return s; }
function base(a, b) { const A = ancestors(a), B = ancestors(b); const common = [...A].filter((x) => B.has(x)); return common.reduce((best, x) => (!common.some((y) => y !== x && ancestors(y).has(x) && y !== x) ? (best === null || x > best ? x : best) : best), null); }
function commit(file, msg, parents) { const id = state.commits.length; state.commits.push({ id, parents, file, msg, br: state.head }); state.branches[state.head] = id; return id; }
function doCommit() { if (state.conflict) return; const ln = Number($('lineSel').value), v = $('valIn').value.trim() || `へんこう${state.commits.length}`, f = [...C(tip()).file]; if (f[ln] === v) { state.log.push('（変更がないのでコミットしない）'); return; } f[ln] = v; commit(f, `${ln + 1} 行目を「${v}」に`, [tip()]); state.log.push(`git commit -m "${ln + 1} 行目を変更"`); }
function doMerge(from) {
  if (state.conflict) return; if (from === state.head) { state.log.push('（自分自身はマージできない）'); return; }
  const a = tip(), b = state.branches[from], bs = base(a, b); state.log.push(`git merge ${from}`);
  if (ancestors(a).has(b)) { state.log.push('→ もう取りこみずみ（何もしない）'); return; }
  if (ancestors(b).has(a)) { state.branches[state.head] = b; state.log.push('→ 早送り（Fast-forward）：名札を進めただけ'); return; }
  const F0 = C(bs).file, FA = C(a).file, FB = C(b).file, out = [], conf = [];
  for (let i = 0; i < 3; i++) { if (FA[i] === FB[i]) out.push(FA[i]); else if (FA[i] === F0[i]) out.push(FB[i]); else if (FB[i] === F0[i]) out.push(FA[i]); else { out.push(null); conf.push(i); } }
  if (conf.length) { state.conflict = { from, a, b, out, conf, FA, FB }; state.log.push(`→ コンフリクト！ ${conf.map((i) => `${i + 1} 行目`).join('・')}を両方で変えている`); return; }
  commit(out, `${from} をマージ`, [a, b]); state.log.push('→ マージコミットを作った（親が 2 つ）');
}
function resolve(pick) { const c = state.conflict; c.conf.forEach((i) => { c.out[i] = pick === 'mine' ? c.FA[i] : c.FB[i]; }); commit(c.out, `${c.from} をマージ（コンフリクトを解決）`, [c.a, c.b]); state.log.push(`→ ${pick === 'mine' ? '自分の' : '相手の'}内容を選んでコミット`); state.conflict = null; }
function draw() {
  const { ctx, W, H } = canvas(cv), n = state.commits.length, lanes = state.order, dx = Math.min(60, (W - 60) / Math.max(1, n)), lane = (br) => lanes.indexOf(br), dy = Math.min(46, (H - 30) / Math.max(1, lanes.length)), P = (c) => [30 + c.id * dx, 24 + Math.max(0, lane(c.br)) * dy];
  lanes.forEach((b, i) => { ctx.fillStyle = BCOL[i % BCOL.length]; ctx.font = '10px sans-serif'; ctx.textAlign = 'left'; });
  state.commits.forEach((c) => c.parents.forEach((p) => { const [x1, y1] = P(C(p)), [x2, y2] = P(c); ctx.strokeStyle = BCOL[lane(c.br) % BCOL.length]; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x1, y1); if (y1 === y2) ctx.lineTo(x2, y2); else ctx.bezierCurveTo((x1 + x2) / 2, y1, (x1 + x2) / 2, y2, x2, y2); ctx.stroke(); ctx.lineWidth = 1; }));
  state.commits.forEach((c) => { const [x, y] = P(c); ctx.fillStyle = c.parents.length > 1 ? '#dcf1e5' : '#fff'; ctx.strokeStyle = BCOL[lane(c.br) % BCOL.length]; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill(); ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = '#1f2933'; ctx.font = '9px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(c.id, x, y + 3); });
  Object.entries(state.branches).forEach(([b, id], k) => { const [x, y] = P(C(id)), same = Object.entries(state.branches).filter(([, j]) => j === id).map(([bb]) => bb), off = same.indexOf(b); const label = `${b === state.head ? 'HEAD→' : ''}${b}`; ctx.font = '700 10px sans-serif'; const w = ctx.measureText(label).width + 8; ctx.fillStyle = BCOL[lanes.indexOf(b) % BCOL.length]; ctx.fillRect(x + 12, y - 8 + off * 14, w, 13); ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.fillText(label, x + 16, y + 2 + off * 14); });
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', f = C(tip()).file;
  $('files').innerHTML = `<tr><th>行</th><th>内容</th></tr>${f.map((v, i) => `<tr><td>${i + 1}</td><td>${state.conflict && state.conflict.conf.includes(i) ? `<span style="color:#c0392b">&lt;&lt;&lt; ${esc(state.conflict.FA[i])} ／ ${esc(state.conflict.FB[i])} &gt;&gt;&gt;</span>` : esc(v)}</td></tr>`).join('')}`;
  $('head').textContent = `HEAD ＝ ${state.head}（コミット ${tip()}：${C(tip()).msg}）`;
  $('swSel').innerHTML = Object.keys(state.branches).map((b) => `<option value="${b}" ${b === state.head ? 'selected' : ''}>${b}</option>`).join('');
  $('conf').innerHTML = state.conflict ? `<span class="pill warn">コンフリクト</span><button class="btn" id="mineBtn">自分（${esc(state.head)}）の内容にする</button><button class="btn" id="theirBtn">相手（${esc(state.conflict.from)}）の内容にする</button>` : '';
  if (state.conflict) { $('mineBtn').addEventListener('click', () => { resolve('mine'); render(); }); $('theirBtn').addEventListener('click', () => { resolve('theirs'); render(); }); }
  $('cmdlog').innerHTML = state.log.slice(-12).map(esc).join('<br>'); $('cmdlog').scrollTop = 1e6;
  $('sC').textContent = `${state.commits.length} 個`; $('sB').textContent = `${Object.keys(state.branches).length} 本`;
  const merges = state.commits.filter((c) => c.parents.length > 1).length; $('calc').innerHTML = hide ? '次のコマンドで図がどうなるか予想しよう。' : `マージコミット ${merges} 個（緑の丸、親が 2 つ）<br>ブランチの名札：${Object.entries(state.branches).map(([b, id]) => `${b}→${id}`).join('、')}`;
  redraw();
}
$('commitBtn').addEventListener('click', () => { doCommit(); render(); });
$('branchBtn').addEventListener('click', () => { const b = $('brIn').value.trim().replace(/\s/g, '-'); if (!b || state.branches[b] !== undefined) return; state.branches[b] = tip(); state.order.push(b); state.log.push(`git branch ${b}`); state.head = b; state.log.push(`git switch ${b}`); $('brIn').value = `feature${state.order.length}`; render(); });
$('switchBtn').addEventListener('click', () => { if (state.conflict) return; const b = $('swSel').value; state.head = b; state.log.push(`git switch ${b}`); render(); });
$('mergeBtn').addEventListener('click', () => { const b = $('swSel').value; doMerge(b); render(); });
$('brIn').value = 'feature'; $('valIn').value = 'あたらしい本文';
new ResizeObserver(redraw).observe(cv);
reset(); render();
function script(s) { reset(); s.forEach(([op, a, b]) => { if (op === 'c') { $('lineSel').value = a; $('valIn').value = b; doCommit(); } if (op === 'b') { state.branches[a] = tip(); state.order.push(a); state.head = a; state.log.push(`git branch ${a}`, `git switch ${a}`); } if (op === 's') { state.head = a; state.log.push(`git switch ${a}`); } if (op === 'm') doMerge(a); }); }
const SCRIPTS = { ff: [['c', '1', '本文その1'], ['b', 'feature'], ['c', '2', 'まとめ'], ['s', 'main'], ['m', 'feature']], merge: [['c', '1', '本文その1'], ['b', 'feature'], ['c', '2', 'まとめ'], ['s', 'main'], ['c', '0', '新しいタイトル'], ['m', 'feature']], conflict: [['b', 'feature'], ['c', '1', 'Aさんの本文'], ['s', 'main'], ['c', '1', 'Bさんの本文'], ['m', 'feature']] };
window.Steps.init('git-graph', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.sc && SCRIPTS[v.sc]) script(SCRIPTS[v.sc]); else if (v.reset) reset(); }
  render();
});
