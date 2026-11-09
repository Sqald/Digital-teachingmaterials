'use strict';

/*
 * 2 相コミット。調整役 1 台・参加者 3 台で、準備の問い合わせ・投票（はい／いいえ／返事なし）・確定か取り消しの命令を本当に順に作り、メッセージの時系列の図に描く。調整役が第 2 相の前にこわれたときのブロッキングや、1 相（すぐ確定）で参加者がこわれたときの食いちがいもくらべる。
 */
const { $, canvas, seg, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const NAMES = ['調整役', '銀行 A', '銀行 B', 'ポイント'];
const state = { mode: '2pc', vote: ['yes', 'yes', 'yes'], crash: 'none', k: 99 };
const lesson = { answer: 'show' };
const cv = $('cv');
function run() {
  const M = [], st = ['作業中', '作業中', '作業中'], logs = [];
  if (state.mode === '1pc') { [0, 1, 2].forEach((p) => { if (state.vote[p] === 'down') { M.push({ f: 0, t: p + 1, txt: '確定せよ', lost: true }); st[p] = 'こわれて未確定'; } else if (state.vote[p] === 'no') { M.push({ f: 0, t: p + 1, txt: '確定せよ' }); M.push({ f: p + 1, t: 0, txt: '失敗した' }); st[p] = '取り消し'; } else { M.push({ f: 0, t: p + 1, txt: '確定せよ' }); st[p] = '確定'; } }); return { M, st }; }
  [0, 1, 2].forEach((p) => M.push({ f: 0, t: p + 1, txt: '準備できる？' }));
  const votes = [0, 1, 2].map((p) => { if (state.vote[p] === 'down') { M.push({ f: p + 1, t: 0, txt: '（返事なし）', lost: true }); st[p] = 'こわれた'; return false; } const y = state.vote[p] === 'yes'; M.push({ f: p + 1, t: 0, txt: y ? 'はい（準備完了）' : 'いいえ' }); st[p] = y ? '準備完了（待ち）' : '取り消し'; return y; });
  if (state.crash === 'coord') { M.push({ f: 0, t: 0, txt: '調整役がこわれた', crash: true }); return { M, st: st.map((s) => (s === '準備完了（待ち）' ? '待ち続ける' : s)) }; }
  const all = votes.every(Boolean);
  [0, 1, 2].forEach((p) => { if (state.vote[p] === 'down') { M.push({ f: 0, t: p + 1, txt: all ? '確定せよ' : '取り消せ', lost: true }); st[p] = 'こわれた（直ったらログで回復）'; return; } M.push({ f: 0, t: p + 1, txt: all ? '確定せよ' : '取り消せ' }); st[p] = all ? '確定' : '取り消し'; });
  return { M, st };
}
function draw() {
  const { ctx, W, H } = canvas(cv), R = run(), k = Math.min(state.k, R.M.length), hide = lesson.answer !== 'show', X = (i) => W * (0.12 + i * 0.25), top = 34, dy = (H - top - 14) / Math.max(1, R.M.length);
  NAMES.forEach((n, i) => { ctx.fillStyle = i ? '#e1eefb' : '#1f2933'; ctx.fillRect(X(i) - 40, 4, 80, 24); ctx.fillStyle = i ? '#1f2933' : '#fff'; ctx.font = '700 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(n, X(i), 21); ctx.strokeStyle = '#c4ccd4'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(X(i), 28); ctx.lineTo(X(i), H - 6); ctx.stroke(); ctx.setLineDash([]); });
  R.M.slice(0, k).forEach((m, j) => { const y = top + (j + 0.6) * dy; if (m.crash) { ctx.fillStyle = '#c0392b'; ctx.font = '700 12px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('✕ ' + m.txt, X(0) - 30, y + 4); return; } const x1 = X(m.f), x2 = X(m.t); ctx.strokeStyle = m.lost ? '#c0392b' : m.f === 0 ? COLORS.main : COLORS.warm; ctx.lineWidth = 1.6; if (m.lost) ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(m.lost ? (x1 + x2) / 2 : x2, y); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1; if (!m.lost) { const d = Math.sign(x2 - x1); ctx.fillStyle = ctx.strokeStyle; ctx.beginPath(); ctx.moveTo(x2, y); ctx.lineTo(x2 - d * 8, y - 4); ctx.lineTo(x2 - d * 8, y + 4); ctx.fill(); } else { ctx.fillStyle = '#c0392b'; ctx.font = '700 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('✕', (x1 + x2) / 2 + Math.sign(x2 - x1) * 6, y + 4); } ctx.fillStyle = '#1f2933'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(hide && j >= R.M.length - 3 && !m.lost ? '？' : m.txt, (x1 + x2) / 2, y - 4); });
}
const redraw = redrawer(draw);
function render() {
  const R = run(), hide = lesson.answer !== 'show', k = Math.min(state.k, R.M.length), done = k === R.M.length;
  $('ctl').innerHTML = [0, 1, 2].map((p) => `<span class="name">${NAMES[p + 1]}</span><select data-p="${p}" aria-label="${NAMES[p + 1]} の返事"><option value="yes" ${state.vote[p] === 'yes' ? 'selected' : ''}>はい</option><option value="no" ${state.vote[p] === 'no' ? 'selected' : ''}>いいえ（残高不足など）</option><option value="down" ${state.vote[p] === 'down' ? 'selected' : ''}>こわれる</option></select>`).join('') + (state.mode === '2pc' ? `<label class="check"><input type="checkbox" id="coordC" ${state.crash === 'coord' ? 'checked' : ''}> 投票のあと調整役がこわれる</label>` : '');
  const c = $('coordC'); if (c) c.addEventListener('change', (e) => { state.crash = e.target.checked ? 'coord' : 'none'; state.k = 99; render(); });
  $('kR').max = R.M.length; $('kR').value = k; $('kV').textContent = `${k} ／ ${R.M.length}`;
  const consistent = !R.st.some((s) => s === 'こわれて未確定' || s === '待ち続ける') && new Set(R.st.filter((s) => s === '確定' || s === '取り消し')).size <= 1;
  $('sS').textContent = hide && !done ? '？' : R.st.map((s, i) => `${NAMES[i + 1]}：${s}`).join('／'); $('sOk').textContent = hide && !done ? '？' : R.st.some((s) => s === '待ち続ける') ? '決まらない（待ち）' : consistent ? 'そろっている' : 'くいちがい！'; $('sOk').className = `v ${hide && !done ? '' : consistent && !R.st.some((s) => s === '待ち続ける') ? 'good' : 'bad'}`;
  $('calc').innerHTML = hide && !done ? '最後まで進めると答えが出る。' : state.mode === '1pc' ? `すぐ確定する方法では、こわれた・失敗したサーバだけ確定しないので、${consistent ? 'たまたまそろった' : 'お金がずれる（A では引いたのに B では足されない など）'}` : state.crash === 'coord' ? '「はい」と答えた参加者は、確定してよいか取り消すべきかわからず、データをロックしたまま待ち続ける（ブロッキング）' : `全員「はい」→ 全員確定。1 人でも「いいえ」か返事なし → 全員取り消し。${R.st.some((s) => s.includes('回復')) ? 'こわれた参加者は、直ったあとログを見て結果に合わせる' : ''}`;
  redraw();
}
$('ctl').addEventListener('change', (e) => { const p = e.target.dataset.p; if (p === undefined) return; state.vote[Number(p)] = e.target.value; state.k = 99; render(); });
const setMode = seg('modeSeg', (v) => { state.mode = v; state.crash = 'none'; state.k = 99; render(); });
$('kR').addEventListener('input', (e) => { state.k = Math.round(Number(e.target.value)); render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('two-phase-commit', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.mode) { state.mode = v.mode; setMode(v.mode); } if (v.votes) { const a = String(v.votes).split(/[\s,]+/); state.vote = [0, 1, 2].map((i) => (['yes', 'no', 'down'].includes(a[i]) ? a[i] : 'yes')); } state.crash = v.crash === 'on' ? 'coord' : 'none'; state.k = v.at === 'start' ? 0 : 99; }
  render();
});
