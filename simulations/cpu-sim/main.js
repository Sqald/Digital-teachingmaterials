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
 * コンピュータが命令を実行するしくみ（情報Ⅰ (3)）
 * 16 番地のメモリと、PC・IR・ACC をもつ小さな CPU。命令：LOAD a、ADD a、SUB a、STORE a、JUMP a、JZ a（ACC が 0 なら a へ）、HALT。
 * 1 命令を 取り出し → 解読 → 実行 の 3 段階で進める。
 */

const PROGS = {
  add: { code: [['LOAD', 12], ['ADD', 13], ['STORE', 14], ['HALT']], data: { 12: 'X', 13: 'Y', 14: 0 }, names: { 12: 'X', 13: 'Y', 14: '答え' }, ans: 14, x: 5, y: 3 },
  sum: { code: [['LOAD', 13], ['ADD', 12], ['STORE', 13], ['LOAD', 12], ['SUB', 14], ['STORE', 12], ['JZ', 8], ['JUMP', 0], ['HALT']], data: { 12: 'Y', 13: 0, 14: 1 }, names: { 12: 'N（のこり）', 13: '合計', 14: '1' }, ans: 13, x: 0, y: 4, noX: true },
  mul: { code: [['LOAD', 14], ['ADD', 12], ['STORE', 14], ['LOAD', 13], ['SUB', 15], ['STORE', 13], ['JZ', 8], ['JUMP', 0], ['HALT']], data: { 12: 'X', 13: 'Y', 14: 0, 15: 1 }, names: { 12: 'X', 13: 'Y（のこり回数）', 14: '答え', 15: '1' }, ans: 14, x: 3, y: 4 },
};
const MEAN = { LOAD: (a) => `${a} 番地の数を ACC に読みこむ`, ADD: (a) => `ACC に ${a} 番地の数をたす`, SUB: (a) => `ACC から ${a} 番地の数をひく`, STORE: (a) => `ACC の数を ${a} 番地に書きこむ`, JUMP: (a) => `つぎは ${a} 番地の命令へ`, JZ: (a) => `ACC が 0 なら ${a} 番地へ（ちがえばそのまま）`, HALT: () => 'とまる' };
const state = { prog: 'sum', x: 3, y: 4, mem: [], pc: 0, ir: null, acc: 0, phase: 0, halted: false, running: false, steps: 0, hl: null };
const lesson = { answer: 'show', lock: false };
function reset() { const P = PROGS[state.prog]; state.mem = Array(16).fill(0); P.code.forEach((c, i) => (state.mem[i] = c)); for (const [k, v] of Object.entries(P.data)) state.mem[k] = v === 'X' ? state.x : v === 'Y' ? state.y : v; state.pc = 0; state.ir = null; state.acc = 0; state.phase = 0; state.halted = false; state.steps = 0; state.hl = null; }
function step() {
  if (state.halted) return;
  if (state.phase === 0) { state.ir = state.mem[state.pc]; state.hl = { from: 'mem', addr: state.pc, to: 'ir', msg: `① 取り出し：PC ＝ ${state.pc} 番地の命令を IR へ。PC を ${state.pc + 1} にする` }; state.pc++; state.phase = 1; return; }
  const [op, a] = Array.isArray(state.ir) ? state.ir : ['HALT'];
  if (state.phase === 1) { state.hl = { msg: `② 解読：${op}${a !== undefined ? ' ' + a : ''} は「${MEAN[op](a)}」` }; state.phase = 2; return; }
  let msg = '';
  if (op === 'LOAD') { state.acc = state.mem[a]; state.hl = { from: 'mem', addr: a, to: 'acc' }; msg = `ACC ← ${state.acc}`; }
  else if (op === 'ADD') { const v = state.mem[a]; msg = `ACC ← ${state.acc} ＋ ${v} ＝ ${state.acc + v}`; state.acc += v; state.hl = { from: 'mem', addr: a, to: 'alu' }; }
  else if (op === 'SUB') { const v = state.mem[a]; msg = `ACC ← ${state.acc} − ${v} ＝ ${state.acc - v}`; state.acc -= v; state.hl = { from: 'mem', addr: a, to: 'alu' }; }
  else if (op === 'STORE') { state.mem[a] = state.acc; msg = `${a} 番地 ← ${state.acc}`; state.hl = { from: 'acc', addr: a, to: 'mem' }; }
  else if (op === 'JUMP') { state.pc = a; msg = `PC ← ${a}`; state.hl = { to: 'pc' }; }
  else if (op === 'JZ') { if (state.acc === 0) { state.pc = a; msg = `ACC が 0 なので PC ← ${a}`; } else msg = `ACC が ${state.acc}（0 でない）ので、そのまま`; state.hl = { to: 'pc' }; }
  else { state.halted = true; msg = 'とまった'; state.hl = {}; }
  state.hl.msg = `③ 実行：${msg}`; state.phase = 0; state.steps++;
}
const txt = (c) => (Array.isArray(c) ? `${c[0]}${c[1] !== undefined ? ' ' + c[1] : ''}` : String(c));
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), P = PROGS[state.prog], rh = (H - 50) / 16, mx = 14, mw = Math.min(260, W * 0.42), hl = state.hl || {};
  ctx.font = `12px ${FONT}`; ctx.fillStyle = '#5b6672'; ctx.textAlign = 'left'; ctx.fillText('メモリ', mx, 14);
  for (let i = 0; i < 16; i++) { const y = 20 + i * rh, isPC = i === state.pc && !state.halted, isHL = hl.addr === i; ctx.fillStyle = isHL ? 'rgba(232,184,48,0.45)' : i < P.code.length ? '#eef3fb' : '#fff'; ctx.fillRect(mx, y, mw, rh - 2); ctx.strokeStyle = isPC ? COLORS.red : '#c5ccd3'; ctx.lineWidth = isPC ? 2.5 : 1; ctx.strokeRect(mx, y, mw, rh - 2);
    ctx.fillStyle = '#5b6672'; ctx.font = `${Math.min(12, rh * 0.55)}px ui-monospace, monospace`; ctx.fillText(String(i).padStart(2, ' '), mx + 6, y + rh * 0.65); ctx.fillStyle = '#1f2933'; ctx.font = `700 ${Math.min(14, rh * 0.62)}px ui-monospace, monospace`; const isAns = i === P.ans && hidden && !state.halted; ctx.fillText(isAns ? '?' : txt(state.mem[i]), mx + 34, y + rh * 0.66); if (P.names[i]) { ctx.fillStyle = '#5b6672'; ctx.font = `${Math.min(11, rh * 0.5)}px ${FONT}`; ctx.fillText(P.names[i], mx + 110, y + rh * 0.66); } if (isPC) { ctx.fillStyle = COLORS.red; ctx.font = `700 11px ${FONT}`; ctx.fillText('◀ PC', mx + mw + 4, y + rh * 0.66); } }
  // CPU
  const cx = mx + mw + 70, cw = W - cx - 14, cy = 30, ch = H - 60; ctx.fillStyle = '#f4f6f8'; ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(cx, cy, cw, ch, 10); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#1f2933'; ctx.font = `700 14px ${FONT}`; ctx.fillText('CPU', cx + 10, cy + 20);
  const reg = (name, val, y, on) => { ctx.fillStyle = on ? 'rgba(232,184,48,0.55)' : '#fff'; ctx.fillRect(cx + 14, y, cw - 28, 40); ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 1.5; ctx.strokeRect(cx + 14, y, cw - 28, 40); ctx.fillStyle = '#5b6672'; ctx.font = `12px ${FONT}`; ctx.fillText(name, cx + 22, y + 15); ctx.fillStyle = '#1f2933'; ctx.font = `700 18px ui-monospace, monospace`; ctx.fillText(val, cx + 22, y + 34); };
  reg('PC（つぎに読む番地）', String(state.pc), cy + 34, hl.to === 'pc'); reg('IR（いま読んだ命令）', state.ir === null ? '―' : txt(state.ir), cy + 84, hl.to === 'ir'); reg('ACC（計算用のレジスタ）', String(state.acc), cy + 134, hl.to === 'acc' || hl.to === 'alu' || hl.from === 'acc');
  ctx.fillStyle = hl.to === 'alu' ? 'rgba(208,64,43,0.25)' : '#fff'; ctx.beginPath(); ctx.moveTo(cx + 30, cy + 186); ctx.lineTo(cx + cw - 30, cy + 186); ctx.lineTo(cx + cw - 60, cy + 220); ctx.lineTo(cx + 60, cy + 220); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#1f2933'; ctx.stroke(); ctx.fillStyle = '#1f2933'; ctx.font = `700 12px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('ALU（計算する回路）', cx + cw / 2, cy + 208);
  if (hl.addr !== undefined) { const y = 20 + hl.addr * rh + rh / 2, ty = hl.to === 'ir' ? cy + 104 : cy + 154; ctx.strokeStyle = COLORS.red; ctx.lineWidth = 2.5; ctx.beginPath(); if (hl.to === 'mem') { ctx.moveTo(cx + 14, ty); ctx.lineTo(mx + mw + 2, y); } else { ctx.moveTo(mx + mw + 2, y); ctx.lineTo(cx + 14, ty); } ctx.stroke(); }
  ctx.textAlign = 'left'; ctx.fillStyle = '#1f2933'; ctx.font = `700 13px ${FONT}`; ctx.fillText(hl.msg || '「1 段階すすめる」で、命令の取り出しから始めよう', 14, H - 8);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', P = PROGS[state.prog];
  $('progSel').value = state.prog; $('progSel').disabled = lesson.lock; $('stepBtn').disabled = state.halted; $('runBtn').textContent = state.running ? '❚❚ とめる' : '▶ 自動';
  $('xR').value = state.x; $('xV').textContent = state.x; $('yR').value = state.y; $('yV').textContent = state.y; $('xR').parentElement.hidden = !!P.noX; $('xName').textContent = 'X'; $('yName').textContent = state.prog === 'sum' ? 'N' : 'Y';
  const expect = state.prog === 'add' ? state.x + state.y : state.prog === 'sum' ? (state.y * (state.y + 1)) / 2 : state.x * state.y;
  $('calc').innerHTML = `実行した命令：${state.steps} こ${state.halted ? '（停止）' : ''}<br>結果（${P.ans} 番地）：<b></b>`;
  hideable($('calc').querySelector('b'), `${state.halted ? state.mem[P.ans] : '（まだとちゅう）'}${state.halted ? `　← ${state.prog === 'add' ? `${state.x} ＋ ${state.y}` : state.prog === 'sum' ? `1 ＋ … ＋ ${state.y}` : `${state.x} × ${state.y}`} ＝ ${expect}` : ''}`, hidden && !state.halted);
  redraw();
}
let timer = null;
const run = () => { if (state.running) { clearInterval(timer); state.running = false; } else { state.running = true; timer = setInterval(() => { step(); if (state.halted) { clearInterval(timer); state.running = false; } update(); }, 450); } update(); };
$('stepBtn').addEventListener('click', () => { step(); update(); });
$('runBtn').addEventListener('click', run);
$('resetBtn').addEventListener('click', () => { if (state.running) run(); reset(); update(); });
$('progSel').addEventListener('change', (e) => { state.prog = e.target.value; state.x = PROGS[state.prog].x; state.y = PROGS[state.prog].y; if (state.running) run(); reset(); update(); });
slider('xR', 'x', state, () => { reset(); update(); }, Math.round); slider('yR', 'y', state, () => { reset(); update(); }, Math.round);
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
state.x = PROGS.sum.x; state.y = PROGS.sum.y; reset(); update();

window.Steps.init('cpu-sim', (v, { entered }) => {
  if (entered) { if (PROGS[v.prog]) { state.prog = v.prog; state.x = PROGS[v.prog].x; state.y = PROGS[v.prog].y; } if (num(v.x) !== null) state.x = Math.round(num(v.x)); if (num(v.y) !== null) state.y = Math.round(num(v.y)); if (state.running) run(); reset(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
