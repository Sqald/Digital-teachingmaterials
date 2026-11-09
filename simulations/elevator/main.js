'use strict';

/*
 * エレベーターの賢い動かし方。10 階建て・かご 1 つ（定員 8 人、1 階進むのに 2 秒、止まると 4 秒）で、乱数で来る人を 1 秒ずつ本当にシミュレーションし、3 つのルール（先着順・最も近い階・SCAN）の待ち時間をくらべる。
 */
const { $, canvas, seg, rng, loop, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const F = 10, TEND = 600, CAP = 8, MOVE = 2, STOP = 4;
const state = { alg: 'scan', pat: 'normal', rate: 6, seed: 1, t: 300, res: null };
const lesson = { answer: 'show' };
const cv = $('cv');
function people() { const R = rng(state.seed), P = []; let t = 0; while (true) { t += -Math.log(1 - R()) * (60 / state.rate); if (t > TEND - 60) break; let a, b; if (state.pat === 'morning' && R() < 0.8) { a = 0; b = 1 + R.int(F - 1); } else if (state.pat === 'evening' && R() < 0.8) { a = 1 + R.int(F - 1); b = 0; } else { a = R.int(F); do { b = R.int(F); } while (b === a); } P.push({ id: P.length, t: Math.round(t), a, b, board: null, done: null }); } return P; }
function sim() {
  const P = people(); let fl = 0, dir = 1, busy = 0, moveLeft = 0, target = null; const ride = [], snap = [];
  for (let t = 0; t <= TEND; t++) {
    const waiting = P.filter((p) => p.t <= t && p.board === null);
    if (busy > 0) busy--;
    else if (moveLeft > 0) { moveLeft--; if (moveLeft === 0) fl += dir; }
    else {
      // 今の階で降ろす・乗せる
      let stopped = false;
      for (let k = ride.length - 1; k >= 0; k--) if (ride[k].b === fl) { ride[k].done = t; ride.splice(k, 1); stopped = true; }
      const canBoard = waiting.filter((p) => p.a === fl && (state.alg !== 'fcfs' || p === (target && target.p)) && (state.alg !== 'scan' || ride.length === 0 || Math.sign(p.b - p.a) === dir || !P.some((q) => q !== p && q.t <= t && q.board === null && Math.sign(q.a - fl) === dir)));
      canBoard.slice(0, CAP - ride.length).forEach((p) => { p.board = t; ride.push(p); stopped = true; });
      if (stopped) busy = STOP;
      else {
        let goal = null;
        if (state.alg === 'fcfs') { if (ride.length) goal = ride[0].b; else { const o = waiting.sort((x, y) => x.t - y.t)[0]; if (o) { target = { p: o }; goal = o.a; } } }
        else { const req = [...ride.map((p) => p.b), ...waiting.map((p) => p.a)]; if (req.length) { if (state.alg === 'sstf') goal = req.reduce((b2, f) => (Math.abs(f - fl) < Math.abs(b2 - fl) ? f : b2)); else { const ahead = req.filter((f) => Math.sign(f - fl) === dir); if (!ahead.length) dir = -dir; const ah2 = req.filter((f) => Math.sign(f - fl) === dir); goal = ah2.length ? ah2.reduce((b2, f) => (Math.abs(f - fl) < Math.abs(b2 - fl) ? f : b2)) : fl; } } }
        if (goal !== null && goal !== fl) { dir = Math.sign(goal - fl); moveLeft = MOVE; }
      }
    }
    snap.push({ fl: fl + (moveLeft ? dir * (1 - moveLeft / MOVE) : 0), wait: Array.from({ length: F }, (_, f) => P.filter((p) => p.t <= t && p.board === null && p.a === f).length), ride: ride.length });
  }
  const served = P.filter((p) => p.board !== null), w = served.map((p) => p.board - p.t);
  const unserved = P.filter((p) => p.board === null).map((p) => TEND - p.t);
  const all = [...w, ...unserved];
  return { P, snap, avg: all.reduce((a, b) => a + b, 0) / Math.max(1, all.length), max: Math.max(0, ...all), n: P.filter((p) => p.done !== null).length, total: P.length };
}
function draw() {
  const { ctx, W, H } = canvas(cv), R = state.res, s = R.snap[Math.min(TEND, Math.round(state.t))], hide = lesson.answer !== 'show', fh = (H - 20) / F, sx = 60, Y = (f) => H - 10 - (f + 0.5) * fh;
  for (let f = 0; f < F; f++) { ctx.strokeStyle = '#e6e9ed'; ctx.beginPath(); ctx.moveTo(10, Y(f) + fh / 2); ctx.lineTo(W * 0.45, Y(f) + fh / 2); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; ctx.fillText(`${f + 1} 階`, sx - 26, Y(f) + 3); for (let k = 0; k < s.wait[f]; k++) { ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.arc(sx + 30 + k * 10, Y(f), 4, 0, 7); ctx.fill(); } }
  ctx.fillStyle = '#eef0f2'; ctx.fillRect(sx - 18, 10, 30, H - 20); ctx.fillStyle = COLORS.main; ctx.fillRect(sx - 16, Y(s.fl) - fh * 0.4, 26, fh * 0.8); ctx.fillStyle = '#fff'; ctx.font = '700 10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(s.ride, sx - 3, Y(s.fl) + 4);
  // 右：待ち時間の分布
  const L = W * 0.52, Rr = W - 10, T = 16, B = H - 24, P = R.P.filter((p) => p.t <= state.t), mx = Math.max(60, ...R.P.map((p) => (p.board ?? TEND) - p.t)), X = (t) => L + (t / TEND) * (Rr - L), Yw = (w) => B - (w / mx) * (B - T);
  ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, B); ctx.lineTo(Rr, B); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('来た時刻と、待った時間（秒）', L + 2, 10); ctx.textAlign = 'right'; ctx.fillText(`${Math.round(mx)}`, L - 3, T + 4); ctx.fillText('0', L - 3, B);
  if (!hide) P.forEach((p) => { const w = (p.board !== null && p.board <= state.t ? p.board : state.t) - p.t; ctx.fillStyle = p.board !== null && p.board <= state.t ? COLORS.main : '#c0392b'; ctx.beginPath(); ctx.arc(X(p.t), Yw(w), 3, 0, 7); ctx.fill(); });
}
const redraw = redrawer(draw);
const anim = loop((dt) => { state.t = Math.min(TEND, state.t + dt / 1000 * 30); render(true); if (state.t >= TEND) { $('playBtn').textContent = '動かす'; return false; } });
function render(lite) {
  if (!lite) state.res = sim(); const hide = lesson.answer !== 'show', R = state.res;
  $('tR').value = Math.round(state.t); $('tV').textContent = `${Math.floor(state.t / 60)} 分 ${Math.round(state.t % 60)} 秒`; $('rR').value = state.rate; $('rV').textContent = `${state.rate} 人`;
  $('sAvg').textContent = hide ? '？' : `${R.avg.toFixed(0)} 秒`; $('sMax').textContent = hide ? '？' : `${R.max} 秒`; $('sN').textContent = hide ? '？' : `${R.n} ／ ${R.total} 人`;
  $('calc').innerHTML = hide ? '予想してから開こう。' : `平均の待ち時間 ＝ 全員の（乗れた時刻 − 来た時刻）の平均<br>（10 分たっても乗れなかった人は、そこまでの時間で数える）<br>1 階進むのに ${MOVE} 秒、止まると ${STOP} 秒、定員 ${CAP} 人`;
  redraw();
}
const setAlg = seg('algSeg', (v) => { state.alg = v; render(); });
$('patSel').innerHTML = [['normal', 'いろいろな階どうし'], ['morning', '朝（1 階から上へ）'], ['evening', '夕方（上から 1 階へ）']].map(([k, n]) => `<option value="${k}">${n}</option>`).join('');
$('patSel').addEventListener('change', (e) => { state.pat = e.target.value; render(); });
$('tR').addEventListener('input', (e) => { state.t = Number(e.target.value); render(true); });
$('rR').addEventListener('input', (e) => { state.rate = Math.round(Number(e.target.value)); render(); });
$('playBtn').addEventListener('click', () => { if (anim.running) { anim.stop(); $('playBtn').textContent = '動かす'; return; } if (state.t >= TEND) state.t = 0; anim.start(); $('playBtn').textContent = '止める'; });
$('newBtn').addEventListener('click', () => { state.seed++; render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('elevator', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.alg) { state.alg = v.alg; setAlg(v.alg); } if (v.pat) { state.pat = v.pat; $('patSel').value = v.pat; } if (num(v.rate)) state.rate = num(v.rate); }
  render();
});
