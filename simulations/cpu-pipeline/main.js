'use strict';

/*
 * パイプライン処理。5 段（IF・ID・EX・MEM・WB）で、各命令の段の時刻を「前の命令がその段を空けてから」「自分の前の段より後」「データの依存（フォワーディングなし：WB と同じクロックで ID 可。あり：ALU は EX の次、LOAD は MEM の次に EX 可）」「分岐（予測なし：分岐の EX の次に IF）」の条件で本当に計算し、時間の図に描く。
 */
const { $, canvas, num, esc } = window.Kit;
const { redrawer } = window.Plot;
const ST = ['IF', 'ID', 'EX', 'MEM', 'WB'], COL = ['#1f7ad1', '#23885b', '#e2703a', '#8e44ad', '#b4521f'];
const PRE = {
  indep: ['依存のない命令', [['ADD r1 ← r2 + r3', 'r1', ['r2', 'r3']], ['SUB r4 ← r5 − r6', 'r4', ['r5', 'r6']], ['ADD r7 ← r8 + r9', 'r7', ['r8', 'r9']], ['MUL r10 ← r11 × r12', 'r10', ['r11', 'r12']], ['ADD r13 ← r14 + r15', 'r13', ['r14', 'r15']], ['SUB r16 ← r17 − r18', 'r16', ['r17', 'r18']]]],
  dep: ['結果をすぐ使う', [['LOAD r1 ← [A]', 'r1', [], 'load'], ['ADD r2 ← r1 + r3', 'r2', ['r1', 'r3']], ['SUB r4 ← r2 − r5', 'r4', ['r2', 'r5']], ['STORE [B] ← r4', null, ['r4']], ['ADD r6 ← r7 + r8', 'r6', ['r7', 'r8']]]],
  branch: ['分岐がある', [['ADD r1 ← r1 + 1', 'r1', ['r1']], ['CMP r1, 10', 'f', ['r1']], ['JUMP（くり返しの先頭へ）', null, ['f'], 'br'], ['ADD r1 ← r1 + 1', 'r1', ['r1']], ['CMP r1, 10', 'f', ['r1']]]],
};
const state = { pre: 'dep', fwd: false, bp: false, k: 5, n: 100 };
const lesson = { answer: 'show' };
const cv = $('cv');
function schedule() {
  const P = PRE[state.pre][1], T = [];
  P.forEach(([txt, dst, srcs, kind], i) => {
    const prev = T[i - 1]; let IF = prev ? Math.max(prev.t[0] + 1, prev.t[1]) : 0;
    if (prev && prev.kind === 'br' && !state.bp) IF = Math.max(IF, prev.t[2] + 1);
    let ID = Math.max(IF + 1, prev ? prev.t[2] : 0), reason = '';
    if (!state.fwd) srcs.forEach((s) => { const pr = [...T].reverse().find((q) => q.dst === s); if (pr && pr.t[4] > ID) { ID = pr.t[4]; reason = `${s} が書かれるのを待つ`; } });
    let EX = Math.max(ID + 1, prev ? prev.t[3] : 0);
    if (state.fwd) srcs.forEach((s) => { const pr = [...T].reverse().find((q) => q.dst === s); if (pr) { const ready = pr.kind === 'load' ? pr.t[3] + 1 : pr.t[2] + 1; if (ready > EX) { EX = ready; reason = `${s} を読みこむのを待つ`; } } });
    if (EX > ID + 1) ID = EX - 1; // 解読を終えた状態で待つ
    const MEM = Math.max(EX + 1, prev ? prev.t[4] : 0), WB = Math.max(MEM + 1, prev ? prev.t[4] + 1 : 0);
    const stall = ID - (IF + 1);
    T.push({ txt, dst, kind, t: [IF, ID, EX, MEM, WB], stall, reason: stall > 0 ? reason || '前の命令が止まっている' : prev && prev.kind === 'br' && !state.bp ? '分岐の結果を待って取り出した' : '' });
  });
  return T;
}
function draw() {
  const { ctx, W, H } = canvas(cv), T = schedule(), hide = lesson.answer !== 'show', end = Math.max(...T.map((x) => x.t[4])) + 1, L = 30, cw = Math.min(46, (W - L - 10) / end), rh = Math.min(34, (H - 30) / T.length);
  ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; for (let c = 0; c < end; c++) ctx.fillText(c + 1, L + c * cw + cw / 2, 12);
  T.forEach((x, i) => { const y = 18 + i * rh; ctx.fillStyle = '#1f2933'; ctx.textAlign = 'right'; ctx.fillText(`${i + 1}`, L - 6, y + rh / 2 + 3);
    if (hide) { ctx.fillStyle = COL[0]; ctx.fillRect(L + x.t[0] * cw + 1, y + 2, cw - 2, rh - 4); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText('IF', L + x.t[0] * cw + cw / 2, y + rh / 2 + 4); return; }
    for (let c = x.t[0] + 1; c < x.t[1]; c++) { ctx.fillStyle = '#e6e9ed'; ctx.fillRect(L + c * cw + 1, y + 2, cw - 2, rh - 4); ctx.fillStyle = '#5b6672'; ctx.textAlign = 'center'; ctx.fillText('待', L + c * cw + cw / 2, y + rh / 2 + 4); }
    x.t.forEach((c, s) => { ctx.fillStyle = COL[s]; ctx.fillRect(L + c * cw + 1, y + 2, cw - 2, rh - 4); ctx.fillStyle = '#fff'; ctx.font = '700 10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(ST[s], L + c * cw + cw / 2, y + rh / 2 + 4); ctx.font = '10px sans-serif'; }); });
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', T = schedule(), n = T.length, total = Math.max(...T.map((x) => x.t[4])) + 1, ideal = 5 + n - 1, stalls = total - ideal;
  $('fwdC').checked = state.fwd; $('bpC').checked = state.bp;
  $('prog').innerHTML = `<tr><th>#</th><th>命令</th><th>止まったわけ</th></tr>${T.map((x, i) => `<tr><td>${i + 1}</td><td>${esc(x.txt)}</td><td>${hide ? '' : esc(x.reason)}</td></tr>`).join('')}`;
  $('sNo').textContent = `${n * 5} クロック`; $('sP').textContent = hide ? '？' : `${total} クロック`; $('sS').textContent = hide ? '？' : `${stalls} クロック`;
  $('calc').innerHTML = hide ? '何クロックで終わる？ 予想してから開こう。' : `パイプラインなし ＝ 5 段 × ${n} 命令 ＝ ${n * 5}<br>止まらなければ ＝ 5 ＋ (${n} − 1) ＝ ${ideal}、実際は ${total}（${stalls} クロック止まった）<br>速さ ${(n * 5 / total).toFixed(2)} 倍`;
  $('kR').value = state.k; $('kV').textContent = state.k; $('nR').value = state.n; $('nV').textContent = state.n;
  const t1 = state.k * state.n, t2 = state.k + state.n - 1; $('tool').innerHTML = `パイプラインなし：${state.k} × ${state.n} ＝ ${t1} クロック<br>パイプライン：${state.k} ＋ (${state.n} − 1) ＝ ${t2} クロック<br>${(t1 / t2).toFixed(2)} 倍速い（命令が多いほど ${state.k} 倍に近づく）`;
  redraw();
}
$('preSel').innerHTML = Object.entries(PRE).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
$('preSel').addEventListener('change', (e) => { state.pre = e.target.value; render(); });
$('fwdC').addEventListener('change', (e) => { state.fwd = e.target.checked; render(); });
$('bpC').addEventListener('change', (e) => { state.bp = e.target.checked; render(); });
$('kR').addEventListener('input', (e) => { state.k = Math.round(Number(e.target.value)); render(); });
$('nR').addEventListener('input', (e) => { state.n = Math.round(Number(e.target.value)); render(); });
new ResizeObserver(redraw).observe(cv);
$('preSel').value = state.pre; render();
window.Steps.init('cpu-pipeline', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.pre && PRE[v.pre]) { state.pre = v.pre; $('preSel').value = v.pre; } if (v.fwd) state.fwd = v.fwd === 'on'; if (v.bp) state.bp = v.bp === 'on'; }
  render();
});
