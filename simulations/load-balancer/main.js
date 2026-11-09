'use strict';

/*
 * ロードバランサの振り分け。ランダムに来るアクセス（ポアソン到着）を、ラウンドロビン・最小コネクション・重みつきラウンドロビン・ランダムで 3 台のサーバへ振り分け、各サーバは処理能力を同時の数で分け合う（プロセッサシェアリング）として 0.01 秒ずつ本当にシミュレーションする。応答時間の平均と上位 5%、こわれたサーバへ回して失敗した数を数える。ヘルスチェックは 2 秒おき。
 */
const { $, canvas, seg, rng, loop, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const DT = 0.01;
const state = { alg: 'rr', lam: 20, c0: 10, mix: true, dead: [false, false, false], sim: null };
const lesson = { answer: 'show' };
const cv = $('cv');
const caps = () => (state.mix ? [state.c0, 10, 5] : [state.c0, state.c0, state.c0]);
function reset() { state.sim = { t: 0, R: rng(3), next: 0, rr: 0, wq: [], jobs: [[], [], []], done: [], fail: 0, sent: [0, 0, 0], known: [false, false, false], lastHC: 0 }; }
function step() {
  const S = state.sim, C = caps(), R = S.R;
  if (S.t - S.lastHC >= 2) { S.known = [...state.dead]; S.lastHC = S.t; }
  while (S.next <= S.t) { const alive = [0, 1, 2].filter((i) => !S.known[i]); let k;
    if (!alive.length) { S.fail++; } else {
      if (state.alg === 'rr') { do { k = S.rr % 3; S.rr++; } while (S.known[k]); }
      if (state.alg === 'lc') k = alive.reduce((a, i) => (S.jobs[i].length / C[i] < S.jobs[a].length / C[a] ? i : a));
      if (state.alg === 'wrr') { if (!S.wq.length) C.forEach((c, i) => { for (let n = 0; n < c; n++) S.wq.push(i); }); S.wq = S.wq.filter((i) => !S.known[i]); if (!S.wq.length) [0, 1, 2].filter((i) => !S.known[i]).forEach((i) => { for (let n = 0; n < C[i]; n++) S.wq.push(i); }); const i0 = S.rr++ % S.wq.length; k = S.wq[i0]; }
      if (state.alg === 'rand') k = R.pick(alive);
      S.sent[k]++; if (state.dead[k]) S.fail++; else S.jobs[k].push({ t0: S.next, w: 1 }); }
    S.next += -Math.log(1 - R()) / state.lam; }
  for (let i = 0; i < 3; i++) { if (state.dead[i]) { S.fail += S.jobs[i].length; S.jobs[i] = []; continue; } const n = S.jobs[i].length; if (!n) continue; const share = (C[i] * DT) / n; S.jobs[i].forEach((j) => { j.w -= share; }); S.jobs[i] = S.jobs[i].filter((j) => { if (j.w <= 0) { S.done.push(S.t + DT - j.t0); return false; } return true; }); }
  S.t += DT;
}
function stats() { const D = state.sim.done.slice().sort((a, b) => a - b); return { n: D.length, avg: D.length ? D.reduce((a, b) => a + b, 0) / D.length : 0, p95: D.length ? D[Math.floor(D.length * 0.95)] : 0 }; }
function draw() {
  const { ctx, W, H } = canvas(cv), S = state.sim, C = caps(), hide = lesson.answer !== 'show', lbx = W * 0.12, lby = H / 2;
  ctx.fillStyle = '#1f2933'; ctx.beginPath(); ctx.roundRect(lbx - 30, lby - 22, 60, 44, 6); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '700 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ロード', lbx, lby - 3); ctx.fillText('バランサ', lbx, lby + 12);
  for (let i = 0; i < 3; i++) { const x = W * 0.48, y = H * (0.2 + i * 0.3), w = W * 0.42, h = H * 0.18, n = S.jobs[i].length, load = n / Math.max(1, C[i]);
    ctx.strokeStyle = '#9aa5b1'; ctx.lineWidth = Math.min(6, 1 + S.sent[i] / Math.max(1, S.t) / 4); ctx.beginPath(); ctx.moveTo(lbx + 30, lby); ctx.lineTo(x - 6, y + h / 2); ctx.stroke(); ctx.lineWidth = 1;
    ctx.fillStyle = state.dead[i] ? '#fbe3e0' : '#e1eefb'; ctx.strokeStyle = '#1f2933'; ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h);
    if (!state.dead[i]) { const bw = Math.min(w - 8, (n / 30) * (w - 8)); ctx.fillStyle = hide ? '#9aa5b1' : `hsl(${Math.max(0, 120 - load * 60)},70%,45%)`; ctx.fillRect(x + 4, y + h - 12, bw, 8); }
    ctx.fillStyle = '#1f2933'; ctx.font = '700 12px sans-serif'; ctx.textAlign = 'left'; ctx.fillText(`サーバ ${i + 1}（性能 ${C[i]}/秒）${state.dead[i] ? ' こわれた' : ''}`, x + 6, y + 15); ctx.font = '11px sans-serif'; ctx.fillText(`処理中 ${n}・回した ${S.sent[i]}`, x + 6, y + 30); }
}
const redraw = redrawer(draw);
const anim = loop((dt) => { const steps = Math.round(dt / 1000 / DT); for (let k = 0; k < steps; k++) step(); render(); });
function render() {
  const hide = lesson.answer !== 'show', st = stats(), C = caps(), cap = C.reduce((a, c, i) => a + (state.dead[i] ? 0 : c), 0);
  $('lamR').value = state.lam; $('lamV').textContent = `${state.lam} 回`; $('c0R').value = state.c0; $('c0V').textContent = `${state.c0} 回/秒`; $('mixC').checked = state.mix;
  $('sT').textContent = hide ? '？' : `${(st.avg * 1000).toFixed(0)} ms`; $('sP').textContent = hide ? '？' : `${(st.p95 * 1000).toFixed(0)} ms`; $('sF').textContent = hide ? '？' : `${state.sim.fail} 回`; $('sF').className = `v ${hide ? '' : state.sim.fail ? 'bad' : 'good'}`;
  $('calc').innerHTML = hide ? '予想してから開こう。' : `経過 ${state.sim.t.toFixed(0)} 秒、処理し終わった ${st.n} 回<br>動いているサーバの性能の合計 ${cap} 回/秒、来るアクセス ${state.lam} 回/秒 → 利用率 ${(state.lam / Math.max(1, cap) * 100).toFixed(0)}%${state.lam >= cap ? '（追いつかない！）' : ''}<br>振り分けた数：${state.sim.sent.map((s, i) => `サーバ ${i + 1}＝${s}`).join('、')}`;
  redraw();
}
const setAlg = seg('algSeg', (v) => { state.alg = v; anim.stop(); $('runBtn').textContent = '動かす'; reset(); render(); });
$('runBtn').addEventListener('click', () => { if (anim.running) { anim.stop(); $('runBtn').textContent = '動かす'; } else { anim.start(); $('runBtn').textContent = '止める'; } });
$('ffBtn').addEventListener('click', () => { anim.stop(); $('runBtn').textContent = '動かす'; reset(); for (let k = 0; k < 600 / DT; k++) step(); render(); });
$('resetBtn').addEventListener('click', () => { anim.stop(); $('runBtn').textContent = '動かす'; reset(); render(); });
cv.addEventListener('pointerdown', (e) => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height; if (x < 0.46) return; const i = [0, 1, 2].find((k) => y > 0.2 + k * 0.3 - 0.02 && y < 0.38 + k * 0.3 + 0.02); if (i === undefined) return; state.dead[i] = !state.dead[i]; render(); });
$('lamR').addEventListener('input', (e) => { state.lam = Math.round(Number(e.target.value)); render(); });
$('c0R').addEventListener('input', (e) => { state.c0 = Math.round(Number(e.target.value)); render(); });
$('mixC').addEventListener('change', (e) => { state.mix = e.target.checked; render(); });
new ResizeObserver(redraw).observe(cv);
reset(); render();
window.Steps.init('load-balancer', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { anim.stop(); $('runBtn').textContent = '動かす'; if (v.alg) { state.alg = v.alg; setAlg(v.alg); } if (num(v.lam)) state.lam = num(v.lam); if (v.mix) state.mix = v.mix === 'on'; state.dead = [false, false, v.dead === 'on']; reset(); if (v.ff) for (let k = 0; k < 600 / DT; k++) step(); }
  render();
});
