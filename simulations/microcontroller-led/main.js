'use strict';

/*
 * マイコンで LED を光らせる。日本語の小さな言語を木（構文木）にして、ジェネレータで 1 命令ずつ実行する。
 *   つける n / けす n（n ＝ 1〜3）、まつ ミリ秒、くりかえす k 〜 おわり、ずっと 〜 おわり、もし ボタン 〜 でなければ 〜 おわり
 *   英語の on / off / wait / repeat / forever / if button / else / end も使える。
 * 時間は仮想の時刻（ミリ秒）で進め、画面の 1 コマごとに経過した分だけ実行する。ピンの変化は記録して、直近 3 秒をロジックアナライザのようにかく。
 * 「まつ」をはさまずに 1 万命令進んだら、止まらないプログラムとして止める。
 */
const { $, canvas, seg, loop } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const PRE = {
  blink: 'ずっと\n  つける 1\n  まつ 500\n  けす 1\n  まつ 500\nおわり',
  signal: 'ずっと\n  つける 3\n  まつ 2000\n  けす 3\n  つける 2\n  まつ 700\n  けす 2\n  つける 1\n  まつ 2000\n  けす 1\nおわり',
  button: 'ずっと\n  もし ボタン\n    つける 2\n  でなければ\n    けす 2\n  おわり\n  まつ 10\nおわり',
  sos: 'ずっと\n  くりかえす 3\n    つける 1\n    まつ 150\n    けす 1\n    まつ 150\n  おわり\n  くりかえす 3\n    つける 1\n    まつ 450\n    けす 1\n    まつ 150\n  おわり\n  くりかえす 3\n    つける 1\n    まつ 150\n    けす 1\n    まつ 150\n  おわり\n  まつ 1000\nおわり',
  fast: 'ずっと\n  つける 1\n  まつ 5\n  けす 1\n  まつ 5\nおわり',
};
const state = { pins: [0, 0, 0], button: false, t: 0, events: [], line: -1, running: false, err: '', gen: null, waitUntil: 0 };
const lesson = { answer: 'show' };
const cv = $('cv');
const KW = { on: /^(つける|on)\s+(\d)$/i, off: /^(けす|off)\s+(\d)$/i, wait: /^(まつ|wait)\s+(\d+)$/i, rep: /^(くりかえす|repeat)\s+(\d+)$/i, ever: /^(ずっと|forever)$/i, ifb: /^(もし\s*ボタン|if\s+button)$/i, els: /^(でなければ|else)$/i, end: /^(おわり|end)$/i };
function parse(src) { // 「でなければ」のあとは、if の els へ足す
  const lines = src.split('\n'), root = { body: [] }, stack = [{ node: root, list: root.body }];
  lines.forEach((raw, i) => {
    const s = raw.replace(/[#＃].*$/, '').trim().replace(/　/g, ' '); if (!s) return; const top = stack[stack.length - 1]; let m;
    const push = (node) => top.list.push(node);
    if ((m = s.match(KW.on)) || (m = s.match(KW.off))) { const n = Number(m[2]); if (n < 1 || n > 3) throw new Error(`${i + 1} 行目：LED は 1〜3 番`); push({ t: KW.on.test(s) ? 'on' : 'off', n, line: i }); }
    else if ((m = s.match(KW.wait))) push({ t: 'wait', ms: Number(m[2]), line: i });
    else if ((m = s.match(KW.rep))) { const node = { t: 'rep', k: Number(m[2]), body: [], line: i }; push(node); stack.push({ node, list: node.body }); }
    else if (KW.ever.test(s)) { const node = { t: 'ever', body: [], line: i }; push(node); stack.push({ node, list: node.body }); }
    else if (KW.ifb.test(s)) { const node = { t: 'if', body: [], els: [], line: i }; push(node); stack.push({ node, list: node.body }); }
    else if (KW.els.test(s)) { if (top.node.t !== 'if' || top.list === top.node.els) throw new Error(`${i + 1} 行目：「でなければ」は「もし」の中だけ`); top.list = top.node.els; }
    else if (KW.end.test(s)) { if (stack.length < 2) throw new Error(`${i + 1} 行目：「おわり」が多い`); stack.pop(); }
    else throw new Error(`${i + 1} 行目：「${s}」はわからない命令`);
  });
  if (stack.length > 1) throw new Error('「おわり」が足りない');
  return root.body;
}
function* exec(nodes) {
  for (const n of nodes) {
    if (n.t === 'on' || n.t === 'off') { setPin(n.n - 1, n.t === 'on' ? 1 : 0); yield { line: n.line, ms: 0 }; }
    else if (n.t === 'wait') yield { line: n.line, ms: n.ms };
    else if (n.t === 'rep') for (let k = 0; k < n.k; k++) { yield { line: n.line, ms: 0 }; yield* exec(n.body); }
    else if (n.t === 'ever') for (;;) { yield { line: n.line, ms: 0 }; yield* exec(n.body); }
    else if (n.t === 'if') { yield { line: n.line, ms: 0 }; yield* exec(state.button ? n.body : n.els); }
  }
}
function setPin(i, v) { if (state.pins[i] !== v) { state.pins[i] = v; state.events.push([state.t, i, v]); } }
function start() {
  try { const ast = parse($('code').value); state.gen = exec(ast); state.err = ''; } catch (e) { state.err = e.message; state.gen = null; render(); return; }
  state.pins = [0, 0, 0]; state.t = 0; state.events = [[0, 0, 0], [0, 1, 0], [0, 2, 0]]; state.waitUntil = 0; state.running = true; state.done = false; anim.start(); render();
}
function advance(dt) {
  const target = state.t + dt; let guard = 0;
  while (state.gen && state.running) {
    if (state.waitUntil > target) { state.t = target; return; }
    state.t = Math.max(state.t, state.waitUntil);
    const r = state.gen.next(); if (r.done) { state.running = false; state.done = true; state.t = target; return; }
    state.line = r.value.line; state.waitUntil = state.t + r.value.ms;
    if (r.value.ms === 0) { if (++guard > 10000) { state.running = false; state.err = '「まつ」がないので、とても速く回り続けて止まらない（無限ループ）'; return; } } else guard = 0;
  }
}
const anim = loop((dt) => { if (!state.running) return false; advance(dt); if (state.events.length > 4000) state.events = state.events.slice(-2000); render(); });
let geo = null;
function draw() {
  const { ctx, W, H } = canvas(cv); if (W < 40) return;
  const top = H * 0.5, bx = W * 0.08, by = 10, bw = W * 0.84, bh = top - 20;
  ctx.fillStyle = '#1e5b3a'; ctx.fillRect(bx, by, bw, bh); ctx.fillStyle = '#123f28'; ctx.fillRect(bx + 10, by + bh * 0.35, bw * 0.22, bh * 0.3); ctx.fillStyle = '#c9d2e3'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('マイコン', bx + 10 + bw * 0.11, by + bh * 0.52);
  const cols = ['#ff3b30', '#ffcc00', '#34c759'];
  [0, 1, 2].forEach((i) => {
    const x = bx + bw * (0.42 + i * 0.13), y = by + bh * 0.45, r = Math.min(bh * 0.18, 22, bw * 0.05), on = state.pins[i];
    if (on) { const g = ctx.createRadialGradient(x, y, 2, x, y, r * 3); g.addColorStop(0, cols[i]); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.globalAlpha = 0.7; ctx.fillRect(x - r * 3, y - r * 3, r * 6, r * 6); ctx.globalAlpha = 1; }
    ctx.fillStyle = on ? cols[i] : '#3a3a3a'; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.strokeStyle = '#ddd'; ctx.stroke();
    ctx.fillStyle = '#e6ecf5'; ctx.fillText(`${i + 1}`, x, y + r + 12);
    ctx.strokeStyle = '#c9a23a'; ctx.beginPath(); ctx.moveTo(bx + 10 + bw * 0.22, by + bh * (0.4 + i * 0.08)); ctx.lineTo(x - r, y); ctx.stroke();
  });
  const btx = bx + bw * 0.86, bty = by + bh * 0.45, br = Math.min(bh * 0.16, 20, bw * 0.05);
  ctx.fillStyle = '#555'; ctx.fillRect(btx - br - 4, bty - br - 4, 2 * br + 8, 2 * br + 8); ctx.fillStyle = state.button ? '#1f7ad1' : '#222'; ctx.beginPath(); ctx.arc(btx, bty, br, 0, 7); ctx.fill(); ctx.fillStyle = '#e6ecf5'; ctx.fillText('ボタン', btx, bty + br + 14);
  geo = { btx, bty, br };
  // ロジックアナライザ
  const L = 70, R = W - 10, span = 3000, t1 = state.t, t0 = t1 - span, X = (t) => L + ((t - t0) / span) * (R - L), rows = 4, rh = (H - top - 26) / rows;
  ctx.fillStyle = '#0e1220'; ctx.fillRect(0, top, W, H - top);
  for (let i = 0; i < rows; i++) {
    const y0 = top + 10 + i * rh, hi = y0 + rh * 0.2, lo = y0 + rh * 0.8;
    ctx.fillStyle = '#9aa5b1'; ctx.textAlign = 'right'; ctx.font = '11px sans-serif'; ctx.fillText(i < 3 ? `LED ${i + 1}` : 'ボタン', L - 6, (hi + lo) / 2 + 4);
    ctx.strokeStyle = i < 3 ? cols[i] : '#7cc6f2'; ctx.lineWidth = 1.5; ctx.beginPath();
    const ev = i < 3 ? state.events.filter((e) => e[1] === i) : state.btnEvents || []; let v = 0; for (const e of ev) if (e[0] <= t0) v = e[2];
    ctx.moveTo(L, v ? hi : lo); for (const e of ev) { if (e[0] <= t0 || e[0] > t1) continue; ctx.lineTo(X(e[0]), v ? hi : lo); v = e[2]; ctx.lineTo(X(e[0]), v ? hi : lo); } ctx.lineTo(R, v ? hi : lo); ctx.stroke(); ctx.lineWidth = 1;
  }
  ctx.fillStyle = '#9aa5b1'; ctx.textAlign = 'left'; ctx.fillText(`← 3 秒前`, L, H - 6); ctx.textAlign = 'right'; ctx.fillText(`今（${(state.t / 1000).toFixed(1)} 秒）`, R, H - 6);
}
const redraw = redrawer(draw);
function edgesOf(i) { const ev = state.events.filter((e) => e[1] === i && e[2] === 1).map((e) => e[0]); return ev; }
function render() {
  const lines = $('code').value.split('\n');
  $('ln').textContent = lines.map((_, i) => (i === state.line && state.running ? '▶' : '') + (i + 1)).join('\n');
  $('msg').innerHTML = state.err ? `<b style="color:#b4471a">${state.err}</b>` : state.running ? `${state.line + 1} 行目を実行中` : state.done ? 'プログラムが終わった' : '「書きこんで動かす」を押そう。';
  const up = edgesOf(0).filter((t) => t > state.t - 5000), per = up.length > 2 ? (up[up.length - 1] - up[0]) / (up.length - 1) : null;
  let onTime = 0, from = Math.max(0, state.t - 3000); { let v = 0, last = from; for (const e of state.events.filter((x) => x[1] === 0)) { if (e[0] <= from) { v = e[2]; continue; } if (v) onTime += e[0] - last; last = e[0]; v = e[2]; } if (v) onTime += state.t - last; }
  const duty = state.t > 0 ? onTime / Math.min(3000, state.t) : 0;
  $('stats').innerHTML = [['経過', `${(state.t / 1000).toFixed(2)} 秒`], ['LED 1 の点めつの周期', per ? `${per.toFixed(0)} ms` : '—'], ['1 秒に点めつ', per ? `${(1000 / per).toFixed(1)} 回` : '—'], ['LED 1 が光っていた割合', `${Math.round(duty * 100)}%`]].map(([k, v]) => `<div class="stat"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
  $('calc').innerHTML = per ? `周期 ${per.toFixed(0)} ms → 1 秒に ${(1000 / per).toFixed(1)} 回。${1000 / per >= 50 ? '目には光り続けているように見える（ちらつきが見えない）。明るさは光っている割合で決まる。' : '目で点めつが見える。'}` : 'LED 1 の点めつを測る。';
  redraw();
}
const setPre = seg('preSeg', (v) => { $('code').value = PRE[v]; state.running = false; anim.stop(); state.err = ''; render(); });
$('runBtn').addEventListener('click', start);
$('stopBtn').addEventListener('click', () => { state.running = false; anim.stop(); render(); });
$('code').addEventListener('input', () => { render(); });
const press = (v) => { if (state.button === v) return; state.button = v; (state.btnEvents = state.btnEvents || []).push([state.t, 3, v ? 1 : 0]); redraw(); };
cv.addEventListener('pointerdown', (e) => { if (!geo) return; const r = cv.getBoundingClientRect(); if (Math.hypot(e.clientX - r.left - geo.btx, e.clientY - r.top - geo.bty) < geo.br + 8) { press(true); cv.setPointerCapture(e.pointerId); } });
cv.addEventListener('pointerup', () => press(false));
window.addEventListener('keydown', (e) => { if (e.code === 'Space' && document.activeElement !== $('code')) { press(true); e.preventDefault(); } });
window.addEventListener('keyup', (e) => { if (e.code === 'Space') press(false); });
new ResizeObserver(redraw).observe(cv);
$('code').value = PRE.blink; render();
window.Steps.init('microcontroller-led', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (PRE[v.pre]) { $('code').value = PRE[v.pre]; setPre(v.pre); state.running = false; anim.stop(); } if (v.run) start(); }
  render();
});
