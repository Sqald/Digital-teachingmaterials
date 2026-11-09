'use strict';

/*
 * ログからの障害回復。トランザクション（はじまり・データの更新・コミットの時刻）を時刻 0〜20 で表し、チェックポイントの時刻にメモリの更新をディスクへ書き出すとして、障害の時点のディスクの値を作る。システム障害ではロールバック（更新前ログを新しいほうから）とロールフォワード（更新後ログを古いほうから）を本当に行い、媒体障害ではバックアップ（時刻 0）から確定した更新をロールフォワードする。結果が「確定したトランザクションだけを反映した正しい値」と一致するか確かめる。
 */
const { $, canvas, seg, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const INIT = { A: 100, B: 200, C: 300 };
const PRE = {
  exam: ['試験によく出る形', [['T1', 1, [[2, 'A', -30]], 5], ['T2', 3, [[4, 'B', 50], [8, 'A', 10]], 9], ['T3', 7, [[10, 'C', -100]], 13], ['T4', 11, [[12, 'B', -20], [15, 'C', 40]], null]], 6, 16],
  long: ['長いトランザクション', [['T1', 1, [[2, 'A', 10], [14, 'B', 10]], 15], ['T2', 4, [[5, 'C', 5]], 6], ['T3', 9, [[10, 'A', -5]], null]], 8, 17],
};
const COL = { T1: '#1f7ad1', T2: '#23885b', T3: '#e2703a', T4: '#8e44ad' };
const state = { pre: 'exam', kind: 'sys', cp: 6, f: 16 };
const lesson = { answer: 'show' };
const cv = $('cv');
function model() {
  const TX = PRE[state.pre][1].map(([n, s, ups, c]) => ({ n, s, ups, c })), log = [];
  TX.forEach((t) => { t.ups.forEach(([at, v, d]) => log.push({ at, t: t.n, v, d })); if (t.c !== null) log.push({ at: t.c, t: t.n, commit: true }); });
  log.sort((a, b) => a.at - b.at || (a.commit ? 1 : -1));
  const mem = { ...INIT }; let disk = { ...INIT };
  log.forEach((r) => { if (r.at >= state.f) return; if (state.cp > 0 && r.at >= state.cp && !disk.cpDone) { disk = { ...mem, cpDone: true }; } if (!r.commit) { r.before = mem[r.v]; mem[r.v] += r.d; r.after = mem[r.v]; } });
  if (state.cp > 0 && state.cp < state.f && !disk.cpDone) disk = { ...mem, cpDone: true };
  delete disk.cpDone;
  const vis = log.filter((r) => r.at < state.f), cls = TX.map((t) => { const done = t.c !== null && t.c < state.f; if (t.s >= state.f) return { ...t, act: 'まだ始まっていない' }; if (state.kind === 'media') return { ...t, act: done ? 'ロールフォワード' : 'なにもしない（反映しない）' }; if (!done) return { ...t, act: t.s < state.cp && state.cp < state.f ? 'ロールバック（チェックポイント前の更新も取り消す）' : 'ロールバック' }; if (state.cp > 0 && state.cp < state.f && t.c < state.cp) return { ...t, act: 'なにもしない（もうディスクにある）' }; return { ...t, act: 'ロールフォワード' }; });
  // 回復
  let rec;
  if (state.kind === 'media') { rec = { ...INIT }; vis.forEach((r) => { const c = cls.find((x) => x.n === r.t); if (!r.commit && c.act === 'ロールフォワード') rec[r.v] = r.after; }); }
  else { rec = { ...disk }; [...vis].reverse().forEach((r) => { const c = cls.find((x) => x.n === r.t); if (!r.commit && /ロールバック/.test(c.act) && r.at < (state.cp > 0 && state.cp < state.f ? state.cp : 0)) rec[r.v] = r.before; }); vis.forEach((r) => { const c = cls.find((x) => x.n === r.t); if (!r.commit && c.act === 'ロールフォワード' && r.at >= (state.cp > 0 && state.cp < state.f ? state.cp : 0)) rec[r.v] = r.after; }); }
  const right = { ...INIT }; vis.forEach((r) => { const c = TX.find((x) => x.n === r.t); if (!r.commit && c.c !== null && c.c < state.f) right[r.v] += r.d; });
  return { TX, vis, cls, disk, rec, right };
}
function draw() {
  const { ctx, W, H } = canvas(cv), M = model(), hide = lesson.answer !== 'show', L = 40, R = W - 14, X = (t) => L + (t / 20) * (R - L), rh = (H - 30) / M.TX.length;
  ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; for (let t = 0; t <= 20; t += 2) ctx.fillText(t, X(t), H - 4);
  M.TX.forEach((t, i) => { const y = 8 + i * rh + rh / 2, end = t.c !== null ? Math.min(t.c, state.f) : state.f, c = M.cls[i], col = hide ? COL[t.n] : /フォワード/.test(c.act) ? '#23885b' : /バック/.test(c.act) ? '#c0392b' : '#9aa5b1'; ctx.fillStyle = '#1f2933'; ctx.textAlign = 'right'; ctx.font = '700 12px sans-serif'; ctx.fillText(t.n, L - 6, y + 4); if (t.s >= state.f) return; ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(X(t.s), y); ctx.lineTo(X(end), y); ctx.stroke(); ctx.lineWidth = 1; t.ups.forEach(([at, v]) => { if (at >= state.f) return; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(X(at), y, 6, 0, 7); ctx.fill(); ctx.fillStyle = '#1f2933'; ctx.font = '9px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(v, X(at), y + 3); }); if (t.c !== null && t.c < state.f) { ctx.fillStyle = '#1f2933'; ctx.font = '700 10px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('確定', X(t.c) + 4, y - 6); } });
  if (state.cp > 0 && state.cp < 20) { ctx.strokeStyle = '#1f7ad1'; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(X(state.cp), 4); ctx.lineTo(X(state.cp), H - 16); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#1f7ad1'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('チェックポイント', X(state.cp), H - 16); }
  ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X(state.f), 4); ctx.lineTo(X(state.f), H - 16); ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = '#c0392b'; ctx.font = '700 11px sans-serif'; ctx.fillText(state.kind === 'media' ? 'ディスク故障' : '障害', X(state.f), 14);
}
const redraw = redrawer(draw);
function render() {
  const M = model(), hide = lesson.answer !== 'show', fmt = (o) => `A=${o.A} B=${o.B} C=${o.C}`, ok = ['A', 'B', 'C'].every((k) => M.rec[k] === M.right[k]);
  $('cpR').value = state.cp; $('cpV').textContent = state.cp ? `時刻 ${state.cp}` : 'なし'; $('fR').value = state.f; $('fV').textContent = `時刻 ${state.f}`;
  $('plan').innerHTML = M.cls.map((c) => `<b style="color:${COL[c.n]}">${c.n}</b>：${hide ? '？' : c.act}`).join('<br>');
  $('lg').innerHTML = `<tr><th>時刻</th><th>T</th><th>データ</th><th>更新前</th><th>更新後</th></tr>${M.vis.map((r) => { const c = M.cls.find((x) => x.n === r.t), cls = hide || r.commit ? '' : /フォワード/.test(c.act) ? 'redo' : /バック/.test(c.act) ? 'undo' : ''; return `<tr class="${cls}"><td>${r.at}</td><td>${r.t}</td>${r.commit ? '<td colspan="3">コミット（確定）</td>' : `<td>${r.v}</td><td>${r.before}</td><td>${r.after}</td>`}</tr>`; }).join('')}`;
  $('sV').textContent = hide ? '？' : fmt(M.rec); $('sOk').textContent = hide ? '？' : ok ? '同じ' : 'ちがう'; $('sOk').className = `v ${hide ? '' : ok ? 'good' : 'bad'}`;
  $('calc').innerHTML = hide ? '回復のしかたを予想してから開こう。' : `${state.kind === 'media' ? `バックアップ（時刻 0）：${fmt(INIT)}` : `障害のときのディスク（チェックポイント${state.cp && state.cp < state.f ? ` 時刻 ${state.cp}` : 'なし'}まで反映）：${fmt(M.disk)}`}<br>回復後：${fmt(M.rec)}<br>正しい値（確定したものだけ反映）：${fmt(M.right)}`;
  redraw();
}
$('preSel').innerHTML = Object.entries(PRE).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('preSel').addEventListener('change', (e) => { state.pre = e.target.value; state.cp = PRE[state.pre][2]; state.f = PRE[state.pre][3]; render(); });
const setKind = seg('kindSeg', (v) => { state.kind = v; render(); });
$('cpR').addEventListener('input', (e) => { state.cp = Math.round(Number(e.target.value)); render(); });
$('fR').addEventListener('input', (e) => { state.f = Math.round(Number(e.target.value)); render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('db-recovery', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.pre && PRE[v.pre]) { state.pre = v.pre; $('preSel').value = v.pre; state.cp = PRE[v.pre][2]; state.f = PRE[v.pre][3]; } if (v.kind) { state.kind = v.kind; setKind(v.kind); } if (num(v.cp) !== null) state.cp = num(v.cp); if (num(v.f)) state.f = num(v.f); }
  render();
});
