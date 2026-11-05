'use strict';

/*
 * ライフゲーム（情報Ⅰ (3)）コンウェイのルールを基本に、誕生・生存の数を変えられる。上下左右はつながっている。
 */
const { $, canvas, range, rng, num, loop } = window.Kit;
const { redrawer, COLORS, FONT } = window.Plot;
const CW = 60, CH = 38;
const state = { g: new Uint8Array(CW * CH), gen: 0, born: new Set([3]), stay: new Set([2, 3]), sp: 8, quiz: null, guess: new Set() };
const cv = $('cv');
const idx = (x, y) => ((y + CH) % CH) * CW + ((x + CW) % CW);
function next(g) { const o = new Uint8Array(CW * CH); for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { let n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && g[idx(x + dx, y + dy)]) n++; o[idx(x, y)] = (g[idx(x, y)] ? state.stay.has(n) : state.born.has(n)) ? 1 : 0; } return o; }
const P = {
  blinker: [[0, 0], [1, 0], [2, 0]], block: [[0, 0], [1, 0], [0, 1], [1, 1]], glider: [[1, 0], [2, 1], [0, 2], [1, 2], [2, 2]], toad: [[1, 0], [2, 0], [3, 0], [0, 1], [1, 1], [2, 1]],
  rpent: [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]],
  pulsar: (() => { const o = []; for (const y of [0, 5, 7, 12]) for (const x of [2, 3, 4, 8, 9, 10]) o.push([x, y]); for (const x of [0, 5, 7, 12]) for (const y of [2, 3, 4, 8, 9, 10]) o.push([x, y]); return o; })(),
  gun: [[24, 0], [22, 1], [24, 1], [12, 2], [13, 2], [20, 2], [21, 2], [34, 2], [35, 2], [11, 3], [15, 3], [20, 3], [21, 3], [34, 3], [35, 3], [0, 4], [1, 4], [10, 4], [16, 4], [20, 4], [21, 4], [0, 5], [1, 5], [10, 5], [14, 5], [16, 5], [17, 5], [22, 5], [24, 5], [10, 6], [16, 6], [24, 6], [11, 7], [15, 7], [12, 8], [13, 8]],
};
function put(name) { const p = P[name], mx = Math.max(...p.map((c) => c[0])), my = Math.max(...p.map((c) => c[1])), ox = Math.floor((CW - mx) / 2), oy = Math.floor((CH - my) / 2); state.g = new Uint8Array(CW * CH); p.forEach(([x, y]) => { state.g[idx(x + ox, y + oy)] = 1; }); state.gen = 0; state.quiz = null; update(); }
const geom = () => { const r = cv.getBoundingClientRect(), s = Math.min(r.width / CW, r.height / CH); return { s, ox: (r.width - s * CW) / 2, oy: (r.height - s * CH) / 2, r }; };
function draw() {
  const { ctx, W, H } = canvas(cv), { s, ox, oy } = geom();
  ctx.fillStyle = '#fbfcfd'; ctx.fillRect(ox, oy, s * CW, s * CH);
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
    const i = idx(x, y), alive = state.g[i], q = state.quiz;
    if (q) {
      const shown = q.base[i], g = state.guess.has(i), a = q.answer;
      if (q.done) { const ok = a[i] === (g ? 1 : 0); if (a[i] || g) { ctx.fillStyle = !ok ? COLORS.red : COLORS.second; ctx.fillRect(ox + x * s + 0.5, oy + y * s + 0.5, s - 1, s - 1); } else if (shown) { ctx.fillStyle = '#e2e6ea'; ctx.fillRect(ox + x * s + 0.5, oy + y * s + 0.5, s - 1, s - 1); } }
      else { if (shown) { ctx.fillStyle = '#cfd5db'; ctx.fillRect(ox + x * s + 0.5, oy + y * s + 0.5, s - 1, s - 1); } if (g) { ctx.fillStyle = COLORS.main; ctx.fillRect(ox + x * s + 2, oy + y * s + 2, s - 4, s - 4); } }
    } else if (alive) { ctx.fillStyle = COLORS.main; ctx.fillRect(ox + x * s + 0.5, oy + y * s + 0.5, s - 1, s - 1); }
  }
  ctx.strokeStyle = '#eceff2'; ctx.lineWidth = 0.5; ctx.beginPath(); for (let x = 0; x <= CW; x++) { ctx.moveTo(ox + x * s, oy); ctx.lineTo(ox + x * s, oy + CH * s); } for (let y = 0; y <= CH; y++) { ctx.moveTo(ox, oy + y * s); ctx.lineTo(ox + CW * s, oy + y * s); } ctx.stroke();
}
const redraw = redrawer(draw);
function checks() { for (const [id, set] of [['born', state.born], ['stay', state.stay]]) { const box = $(id); box.innerHTML = ''; for (let n = 0; n <= 8; n++) { const l = document.createElement('label'); l.className = 'check'; l.innerHTML = `<input type="checkbox" ${set.has(n) ? 'checked' : ''} aria-label="${id} ${n}">${n}`; l.querySelector('input').addEventListener('change', (e) => { if (e.target.checked) set.add(n); else set.delete(n); }); box.append(l); } } }
function update() {
  $('gen').textContent = state.gen; $('pop').textContent = state.g.reduce((a, b) => a + b, 0);
  $('spR').value = state.sp; $('spV').textContent = `${state.sp}/秒`;
  $('checkBtn').disabled = !state.quiz || state.quiz.done;
  redraw();
}
const looper = loop((() => { let acc = 0; return (dt) => { acc += dt; if (acc > 1000 / state.sp) { acc = 0; state.g = next(state.g); state.gen++; update(); } return true; }; })());
const stopPlay = () => { looper.stop(); $('playBtn').textContent = '▶ 動かす'; };
$('playBtn').addEventListener('click', () => { if (looper.running) stopPlay(); else { state.quiz = null; looper.start(); $('playBtn').textContent = '⏸ 止める'; } });
$('stepBtn').addEventListener('click', () => { state.quiz = null; state.g = next(state.g); state.gen++; update(); });
$('clearBtn').addEventListener('click', () => { stopPlay(); state.g = new Uint8Array(CW * CH); state.gen = 0; state.quiz = null; update(); });
$('randBtn').addEventListener('click', () => { const r = rng(Date.now() & 0xffff); state.g = state.g.map(() => (r() < 0.25 ? 1 : 0)); state.gen = 0; state.quiz = null; update(); });
$('presetSel').addEventListener('change', (e) => { if (e.target.value) { stopPlay(); put(e.target.value); e.target.value = ''; } });
const setRule = (b, s) => { state.born = new Set(b); state.stay = new Set(s); checks(); update(); };
$('lifeBtn').addEventListener('click', () => setRule([3], [2, 3])); $('highBtn').addEventListener('click', () => setRule([3, 6], [2, 3])); $('seedsBtn').addEventListener('click', () => setRule([2], []));
range('spR', (v) => { state.sp = Math.round(v); update(); });
const QUIZ = ['blinker', 'block', 'toad', 'glider', 'rpent'];
let qi = 0;
$('quizBtn').addEventListener('click', () => { stopPlay(); put(QUIZ[qi++ % QUIZ.length]); state.quiz = { base: state.g.slice(), answer: next(state.g), done: false }; state.guess = new Set(); $('quizRes').textContent = ''; update(); });
$('checkBtn').addEventListener('click', () => { const q = state.quiz; if (!q) return; q.done = true; let miss = 0; for (let i = 0; i < q.answer.length; i++) if (q.answer[i] !== (state.guess.has(i) ? 1 : 0)) miss++; $('quizRes').textContent = miss ? `${miss} マスちがう（赤）` : 'ぜんぶ正解！'; $('quizRes').className = `pill ${miss ? 'warn' : 'ok'}`; update(); });
let paint = null;
const cellAt = (e) => { const { s, ox, oy, r } = geom(), x = Math.floor((e.clientX - r.left - ox) / s), y = Math.floor((e.clientY - r.top - oy) / s); return x >= 0 && y >= 0 && x < CW && y < CH ? idx(x, y) : null; };
cv.addEventListener('pointerdown', (e) => { const i = cellAt(e); if (i === null) return; if (state.quiz && !state.quiz.done) { if (state.guess.has(i)) state.guess.delete(i); else state.guess.add(i); update(); return; } state.quiz = null; paint = state.g[i] ? 0 : 1; state.g[i] = paint; cv.setPointerCapture?.(e.pointerId); update(); });
cv.addEventListener('pointermove', (e) => { if (paint === null) return; const i = cellAt(e); if (i !== null && state.g[i] !== paint) { state.g[i] = paint; update(); } });
window.addEventListener('pointerup', () => { paint = null; });
new ResizeObserver(redraw).observe(cv);
checks(); put('glider');
window.Steps.init('life-game', (v, { entered }) => {
  if (entered) {
    stopPlay();
    if (v.preset && P[v.preset]) put(v.preset);
    if (v.rule === 'life') setRule([3], [2, 3]);
    if (v.rule === 'high') setRule([3, 6], [2, 3]);
    if (v.rule === 'seeds') setRule([2], []);
    if (num(v.sp)) state.sp = num(v.sp);
  }
  update();
});
