'use strict';

/*
 * 再帰（情報Ⅱ (4)）。hanoi(n, 元, 先, 中間) を手続きで 1 行ずつ実行し、呼び出しのスタックを見せる。
 */
const { $, canvas, range, num, loop, duration, big } = window.Kit;
const { hideable, redrawer, COLORS, FONT } = window.Plot;
const COL = ['#1f7ad1', '#e2703a', '#23885b', '#8a4fd1', '#c58a00', '#3aa6a6', '#d0402b', '#6b7280', '#b4471a', '#15598f'];
const CODE = ['関数 hanoi(n, 元, 先, 中間) を定義する:', '  もし n == 1 ならば:', '    円盤を 元 から 先 へ動かす', '    返す()', '  hanoi(n-1, 元, 中間, 先)', '  円盤を 元 から 先 へ動かす', '  hanoi(n-1, 中間, 先, 元)'];
const state = { n: 3, pegs: [[], [], []], hold: null, moves: 0, sp: 4, frames: [], line: 0, auto: false, won: false };
const lesson = { answer: 'show' };
const cv = $('cv');
function reset() { state.pegs = [Array.from({ length: state.n }, (_, i) => state.n - i), [], []]; state.hold = null; state.moves = 0; state.won = false; state.frames = [{ n: state.n, a: 0, b: 2, c: 1, pc: 1 }]; state.line = 1; $('msg').textContent = 'A の柱の円盤を全部 C の柱へ。大きい円盤を小さい円盤の上にはのせられません。'; }
const NAME = ['A', 'B', 'C'];
function moveDisk(a, b) { const d = state.pegs[a].pop(); state.pegs[b].push(d); state.moves++; $('msg').textContent = `円盤 ${d} を ${NAME[a]} から ${NAME[b]} へ（${state.moves} 手目）`; if (state.pegs[2].length === state.n) { state.won = true; $('msg').innerHTML = `<span class="pill ok">完成！</span> ${state.moves} 手。最少は ${2 ** state.n - 1} 手。`; } }
function stepFn() {
  const F = state.frames; if (!F.length) return false;
  const f = F[F.length - 1];
  state.line = f.pc;
  switch (f.pc) {
    case 1: f.pc = f.n === 1 ? 2 : 4; break;
    case 2: moveDisk(f.a, f.b); f.pc = 3; break;
    case 3: F.pop(); break;
    case 4: f.pc = 5; F.push({ n: f.n - 1, a: f.a, b: f.c, c: f.b, pc: 1 }); break;
    case 5: moveDisk(f.a, f.b); f.pc = 6; break;
    case 6: f.pc = 7; F.push({ n: f.n - 1, a: f.c, b: f.b, c: f.a, pc: 1 }); break;
    case 7: F.pop(); break;
    default: F.pop();
  }
  return F.length > 0;
}
const geo = () => { const r = cv.getBoundingClientRect(); return { w: r.width / 3, h: r.height, r }; };
function draw() {
  const { ctx, W, H } = canvas(cv), pw = W / 3, base = H - 26, dh = Math.min(26, (H - 90) / Math.max(state.n, 3));
  ctx.fillStyle = '#5b6672'; ctx.fillRect(10, base, W - 20, 6);
  state.pegs.forEach((p, i) => { const x = pw * (i + 0.5); ctx.fillStyle = '#9aa5b1'; ctx.fillRect(x - 3, base - dh * (state.n + 1), 6, dh * (state.n + 1)); ctx.fillStyle = COLORS.ink; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(NAME[i], x, H - 6); p.forEach((d, k) => { const w = (pw * 0.84 * (d + 1)) / (state.n + 1); ctx.fillStyle = COL[(d - 1) % COL.length]; ctx.beginPath(); ctx.roundRect(x - w / 2, base - (k + 1) * dh, w, dh - 2, 4); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `700 11px ${FONT}`; ctx.textBaseline = 'middle'; ctx.fillText(d, x, base - (k + 0.5) * dh - 1); ctx.textBaseline = 'alphabetic'; }); });
  if (state.hold !== null) { const d = state.pegs[state.hold][state.pegs[state.hold].length - 1], x = pw * (state.hold + 0.5); ctx.strokeStyle = COLORS.warm; ctx.lineWidth = 3; ctx.strokeRect(x - pw * 0.45, base - (state.pegs[state.hold].length) * dh - 2, pw * 0.9, dh); ctx.lineWidth = 1; }
}
const redraw = redrawer(draw);
function update() {
  $('nR').value = state.n; $('nV').textContent = `${state.n} 枚`; $('spR').value = state.sp; $('spV').textContent = `${state.sp} 手/秒`;
  $('count').textContent = `${state.moves} 手`;
  const hidden = lesson.answer !== 'show';
  $('calc').innerHTML = `最少の手数 ＝ 2 × (n−1 枚の手数) ＋ 1 ＝ 2<sup>${state.n}</sup> − 1 ＝ <b id="m"></b><br>64 枚を 1 秒 1 手で動かすと <b id="big"></b>`;
  hideable($('m'), `${2 ** state.n - 1} 手`, hidden); hideable($('big'), duration(2 ** 64 - 1), hidden);
  $('tbl').innerHTML = `<tr><th>n</th>${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `<td>${n}</td>`).join('')}</tr><tr><th>手数</th>${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `<td class="${n === state.n ? 'good' : ''}">${hidden && n > 2 ? '？' : 2 ** n - 1}</td>`).join('')}</tr>`;
  $('code').innerHTML = CODE.map((l, i) => `<span class="ln ${i === state.line ? 'now' : ''}">${l}</span>`).join('');
  $('stack').innerHTML = state.frames.slice(-10).map((f, i, a) => `<div class="mono" style="background:${i === a.length - 1 ? '#fff3b8' : '#eef1f4'};border-radius:6px;padding:2px 8px;font-size:.82rem">hanoi(${f.n}, ${NAME[f.a]}, ${NAME[f.b]}, ${NAME[f.c]})</div>`).join('') + (state.frames.length > 10 ? '<div class="note">…</div>' : '');
  redraw();
}
const looper = loop((() => { let acc = 0; return (dt) => { acc += dt; if (acc > 1000 / state.sp) { acc = 0; const go = stepFn(); update(); if (!go) { $('playBtn').textContent = '▶ 自動で解く'; return false; } } return true; }; })());
const stop = () => { looper.stop(); $('playBtn').textContent = '▶ 自動で解く'; };
$('stepBtn').addEventListener('click', () => { stop(); stepFn(); update(); });
$('playBtn').addEventListener('click', () => { if (looper.running) stop(); else { if (!state.frames.length) reset(); looper.start(); $('playBtn').textContent = '⏸ 止める'; } });
$('resetBtn').addEventListener('click', () => { stop(); reset(); update(); });
range('nR', (v) => { stop(); state.n = Math.round(v); reset(); update(); });
range('spR', (v) => { state.sp = Math.round(v); update(); });
cv.addEventListener('pointerdown', (e) => { stop(); const { w, r } = geo(), i = Math.min(2, Math.floor((e.clientX - r.left) / w)); if (state.hold === null) { if (state.pegs[i].length) state.hold = i; } else { const a = state.hold; state.hold = null; if (a !== i) { const d = state.pegs[a][state.pegs[a].length - 1], top = state.pegs[i][state.pegs[i].length - 1]; if (top !== undefined && top < d) $('msg').innerHTML = '<span class="pill warn">大きい円盤は、小さい円盤の上にのせられない</span>'; else { moveDisk(a, i); state.frames = []; state.line = -1; } } } update(); });
new ResizeObserver(redraw).observe(cv);
reset(); update();
window.Steps.init('recursion-hanoi', (v, { entered }) => {
  if (entered) { stop(); if (num(v.n)) state.n = num(v.n); if (num(v.sp)) state.sp = num(v.sp); reset(); }
  lesson.answer = v.answer;
  update();
});
