'use strict';

const { hideable, COLORS, FONT, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const cv = $('plane'), ctx = cv.getContext('2d');
const setup = () => { const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, r.width, r.height); return [r.width, r.height]; };
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const slider = (id, key, state, upd, f = Number) => $(id).addEventListener('input', (e) => { state[key] = f(Number(e.target.value)); upd(); });
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const lcm = (a, b) => (a / gcd(a, b)) * b;
const fr = (n, d) => { if (d < 0) { n = -n; d = -d; } return d === 1 ? String(n) : `${n}/${d}`; };
const red = (n, d) => { const g = gcd(n, d); return [n / g, d / g]; };

/*
 * プログラムのトレース（変数・条件・くり返し）（情報Ⅰ (3)）
 * Python 風の短いプログラムを、JavaScript のジェネレータで 1 行ずつ実行する（行を実行したあとに yield 行番号）。
 * 答えを隠すときは、1 行すすめると変わった変数を「?」にし、もう 1 回押すと答えが出る（予想してから確かめる）。
 */

const PROGS = {
  swap: { code: ['a = 5', 'b = 8', 't = a', 'a = b', 'b = t', 'print(a, b)'], vars: ['a', 'b', 't'], *run(V, O) { V.a = 5; yield 0; V.b = 8; yield 1; V.t = V.a; yield 2; V.a = V.b; yield 3; V.b = V.t; yield 4; O.push(`${V.a} ${V.b}`); yield 5; } },
  sum: { code: ['s = 0', 'for i in range(1, 6):', '    s = s + i', 'print(s)'], vars: ['i', 's'], *run(V, O) { V.s = 0; yield 0; for (let i = 1; i < 6; i++) { V.i = i; yield 1; V.s += i; yield 2; } O.push(String(V.s)); yield 3; } },
  max: { code: ['a = [3, 8, 2, 9, 4]', 'm = a[0]', 'for i in range(1, 5):', '    if a[i] > m:', '        m = a[i]', 'print(m)'], vars: ['i', 'a[i]', 'm'], *run(V, O) { const a = [3, 8, 2, 9, 4]; V.a = '[3,8,2,9,4]'; yield 0; V.m = a[0]; yield 1; for (let i = 1; i < 5; i++) { V.i = i; V['a[i]'] = a[i]; yield 2; V['条件'] = a[i] > V.m ? 'True' : 'False'; yield 3; if (a[i] > V.m) { V.m = a[i]; yield 4; } } O.push(String(V.m)); yield 5; } },
  dbl: { code: ['n = 1', 'c = 0', 'while n < 50:', '    n = n * 2', '    c = c + 1', 'print(n, c)'], vars: ['n', 'c'], *run(V, O) { V.n = 1; yield 0; V.c = 0; yield 1; while (true) { V['条件'] = V.n < 50 ? 'True' : 'False'; yield 2; if (!(V.n < 50)) break; V.n *= 2; yield 3; V.c += 1; yield 4; } O.push(`${V.n} ${V.c}`); yield 5; } },
  fizz: { code: ['for i in range(1, 16):', '    if i % 15 == 0:', '        print("FizzBuzz")', '    elif i % 3 == 0:', '        print("Fizz")', '    elif i % 5 == 0:', '        print("Buzz")', '    else:', '        print(i)'], vars: ['i'], *run(V, O) { for (let i = 1; i < 16; i++) { V.i = i; yield 0; V['条件'] = i % 15 === 0 ? 'True' : 'False'; yield 1; if (i % 15 === 0) { O.push('FizzBuzz'); yield 2; continue; } V['条件'] = i % 3 === 0 ? 'True' : 'False'; yield 3; if (i % 3 === 0) { O.push('Fizz'); yield 4; continue; } V['条件'] = i % 5 === 0 ? 'True' : 'False'; yield 5; if (i % 5 === 0) { O.push('Buzz'); yield 6; continue; } yield 7; O.push(String(i)); yield 8; } } },
};
const state = { prog: 'swap', k: 0, reveal: true };
const lesson = { answer: 'show', lock: false };
let EV = [];
function build() { const P = PROGS[state.prog], V = {}, O = [], ev = []; for (const line of P.run(V, O)) ev.push({ line, V: { ...V }, O: [...O] }); EV = ev; }
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), P = PROGS[state.prog], e = EV[state.k - 1], lh = Math.min(30, (H - 90) / P.code.length);
  ctx.font = `${Math.min(17, lh * 0.6)}px ui-monospace, monospace`; ctx.textAlign = 'left';
  P.code.forEach((s, i) => { const y = 16 + i * lh; if (e && e.line === i) { ctx.fillStyle = 'rgba(232,184,48,0.45)'; ctx.fillRect(8, y, W * 0.62, lh - 2); } ctx.fillStyle = '#9aa5b1'; ctx.fillText(String(i + 1).padStart(2, ' '), 14, y + lh * 0.68); ctx.fillStyle = '#1f2933'; ctx.fillText(s, 46, y + lh * 0.68); });
  const oy = 24 + P.code.length * lh; ctx.fillStyle = '#1f2933'; ctx.fillRect(8, oy, W - 16, H - oy - 8); ctx.fillStyle = '#7ee787'; ctx.font = `13px ui-monospace, monospace`; ctx.fillText('出力：', 16, oy + 18); const out = e ? e.O : [], showOut = !hidden || state.reveal; ctx.fillText((showOut ? out : out.slice(0, -1).concat(out.length ? ['?'] : [])).slice(-6).join('  /  '), 70, oy + 18);
  if (e && e.V['条件'] !== undefined && /if|while|elif/.test(P.code[e.line])) { ctx.fillStyle = COLORS.red; ctx.font = `700 14px ${FONT}`; ctx.fillText(`条件 → ${hidden && !state.reveal ? '?' : e.V['条件']}`, W * 0.64, 16 + e.line * lh + lh * 0.68); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', P = PROGS[state.prog], done = state.k >= EV.length;
  $('progSel').value = state.prog; $('progSel').disabled = lesson.lock; $('stepBtn').disabled = done && state.reveal; $('stepBtn').textContent = hidden && !state.reveal ? '答えを見る' : '1 行すすめる ▶';
  const rows = EV.slice(0, state.k).map((e, idx) => { const prev = idx ? EV[idx - 1].V : {}, last = idx === state.k - 1; return `<tr${last ? ' style="background:#fff3c4"' : ''}><td>${idx + 1}</td><td>${e.line + 1}</td>${P.vars.map((v) => { const val = e.V[v], ch = val !== prev[v]; return `<td style="${ch ? 'font-weight:700;color:#d0402b' : 'color:#9aa5b1'}">${val === undefined ? '' : last && ch && hidden && !state.reveal ? '?' : val}</td>`; }).join('')}</tr>`; }).join('');
  $('tbl').innerHTML = `<tr><th>手</th><th>行</th>${P.vars.map((v) => `<th>${v}</th>`).join('')}</tr>${rows}`; $('tblWrap').scrollTop = 1e6;
  const fin = EV.at(-1).O; $('calc').innerHTML = `${state.k} / ${EV.length} 手<br>さいごの出力：<b></b>`; hideable($('calc').querySelector('b'), fin.join(' / '), hidden && !done);
  redraw();
}
$('stepBtn').addEventListener('click', () => { const hidden = lesson.answer !== 'show'; if (hidden && !state.reveal) state.reveal = true; else if (state.k < EV.length) { state.k++; state.reveal = !hidden; } update(); });
$('allBtn').addEventListener('click', () => { state.k = EV.length; state.reveal = true; update(); });
$('resetBtn').addEventListener('click', () => { state.k = 0; state.reveal = true; update(); });
$('progSel').addEventListener('change', (e) => { state.prog = e.target.value; build(); state.k = 0; state.reveal = true; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
build(); update();

window.Steps.init('program-trace', (v, { entered }) => {
  if (entered) { if (PROGS[v.prog]) state.prog = v.prog; build(); state.k = 0; state.reveal = true; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
