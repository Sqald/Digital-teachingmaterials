'use strict';

/*
 * タートルでプログラミング（情報Ⅰ (3)）。DNCL の処理系に命令を足して動かす。お題の線を画素で重ねて一致率を出す。
 */
const { $, canvas, range, num, esc } = window.Kit;
const { Session } = window.DNCL;
const { redrawer, COLORS, FONT } = window.Plot;
const poly = (n, L) => { const p = [[-L / 2, L / (2 * Math.tan(Math.PI / n))]]; let a = 0, x = -L / 2, y = L / (2 * Math.tan(Math.PI / n)); for (let i = 0; i < n; i++) { x += L * Math.cos(a); y += L * Math.sin(a); p.push([x, y]); a -= (2 * Math.PI) / n; } return p; };
const TASKS = [
  { name: '自由にかく', code: '# 好きな絵をかこう\n前へ(100)\n右へ(90)\n前へ(100)', pts: null },
  { name: '正方形', code: '前へ(200)\n右へ(90)\n# 続きを書こう', pts: [[-100, 100], [100, 100], [100, -100], [-100, -100], [-100, 100]], hint: '200 の長さで、くり返しを使う。', start: [-100, 100, 0] },
  { name: '正三角形', code: '# 1 回に何度曲がる？\n', pts: poly(3, 220), start: [-110, 110 / Math.tan(Math.PI / 3), 0], hint: '60° ではなく、外の角を考える。' },
  { name: '正六角形', code: '', pts: poly(6, 110), start: [-55, 55 / Math.tan(Math.PI / 6), 0], hint: '360 ÷ 6' },
  { name: '星', code: '', pts: (() => { const out = [], R = 170; for (let i = 0; i <= 5; i++) { const t = -Math.PI / 2 + (i * 4 * Math.PI) / 5; out.push([R * Math.cos(t), -R * Math.sin(t)]); } return out; })(), start: [0, 170, 0], hint: '線の長さは約 323、1 回に 144° 曲がる。はじめに 右へ(72)' },
];
const state = { task: 1, src: TASKS[1].code, seg: [], t: { x: 0, y: 0, a: 90, pen: true, col: '#1f7ad1', w: 3 }, sess: null, sp: 20, score: null };
const cv = $('cv');
const WORLD = 460;
function resetTurtle() { const k = TASKS[state.task], s = k.start || [0, 0, 90]; state.t = { x: s[0], y: s[1], a: s[2], pen: true, col: '#1f7ad1', w: 3 }; state.seg = []; state.moves = 0; }
const bi = () => ({
  前へ: (d) => { const t = state.t, r = (t.a * Math.PI) / 180, nx = t.x + d * Math.cos(r), ny = t.y + d * Math.sin(r); if (t.pen) state.seg.push([t.x, t.y, nx, ny, t.col, t.w]); t.x = nx; t.y = ny; state.moves++; if (state.seg.length > 6000) throw new Error('線が多すぎます'); },
  後ろへ: (d) => bi().前へ(-d), 右へ: (a) => { state.t.a -= a; state.moves++; }, 左へ: (a) => { state.t.a += a; state.moves++; },
  ペンを上げる: () => { state.t.pen = false; }, ペンを下げる: () => { state.t.pen = true; },
  色: (r, g, b) => { state.t.col = `rgb(${r},${g},${b})`; }, 太さ: (w) => { state.t.w = w; },
});
function compile() { resetTurtle(); try { state.sess = new Session(state.src, { builtins: bi() }); $('msg').textContent = ''; } catch (e) { state.sess = null; $('msg').innerHTML = `<span class="pill warn">${e.line || '?'} 行目</span> ${esc(e.message)}`; } }
const K = () => { const r = cv.getBoundingClientRect(); return Math.min(r.width, r.height) / WORLD; };
function draw() {
  const { ctx, W, H } = canvas(cv), k = Math.min(W, H) / WORLD, X = (v) => W / 2 + v * k, Y = (v) => H / 2 - v * k;
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); ctx.strokeStyle = '#eef1f4'; for (let v = -200; v <= 200; v += 50) { ctx.beginPath(); ctx.moveTo(X(v), 0); ctx.lineTo(X(v), H); ctx.moveTo(0, Y(v)); ctx.lineTo(W, Y(v)); ctx.stroke(); }
  const T = TASKS[state.task]; if (T.pts) { ctx.strokeStyle = '#c9ced4'; ctx.lineWidth = 8; ctx.lineJoin = 'round'; ctx.beginPath(); T.pts.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y)))); ctx.stroke(); }
  ctx.lineCap = 'round'; state.seg.forEach(([a, b, c, d, col, w]) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(X(a), Y(b)); ctx.lineTo(X(c), Y(d)); ctx.stroke(); }); ctx.lineWidth = 1;
  const t = state.t, r = (t.a * Math.PI) / 180; ctx.save(); ctx.translate(X(t.x), Y(t.y)); ctx.rotate(-r); ctx.fillStyle = COLORS.second; ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(-9, 8); ctx.lineTo(-9, -8); ctx.fill(); ctx.restore();
}
function score() { const T = TASKS[state.task]; if (!T.pts) return null; const s = 160, c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d', { willReadFrequently: true }), Xs = (v) => s / 2 + (v * s) / WORLD, Ys = (v) => s / 2 - (v * s) / WORLD; g.lineWidth = 6; g.lineCap = 'round'; g.strokeStyle = '#000'; g.beginPath(); T.pts.forEach(([x, y], i) => (i ? g.lineTo(Xs(x), Ys(y)) : g.moveTo(Xs(x), Ys(y)))); g.stroke(); const a = g.getImageData(0, 0, s, s).data; g.clearRect(0, 0, s, s); state.seg.forEach(([x1, y1, x2, y2]) => { g.beginPath(); g.moveTo(Xs(x1), Ys(y1)); g.lineTo(Xs(x2), Ys(y2)); g.stroke(); }); const b = g.getImageData(0, 0, s, s).data; let both = 0, any = 0; for (let i = 3; i < a.length; i += 4) { const p = a[i] > 60, q = b[i] > 60; if (p && q) both++; if (p || q) any++; } return any ? both / any : 0; }
const redraw = redrawer(draw);
function update() {
  $('spR').value = state.sp; $('spV').textContent = state.sp; if (document.activeElement !== $('ed')) $('ed').value = state.src; $('taskSel').value = state.task;
  const sc = score(); $('score').textContent = sc === null ? '—' : `${Math.round(sc * 100)}%`; $('score').className = `v ${sc !== null && sc > 0.9 ? 'good' : ''}`;
  $('moves').textContent = `${state.moves || 0} 回`; $('lines').textContent = `${state.src.split('\n').filter((l) => l.trim() && !l.trim().startsWith('#')).length} 行`;
  const s = state.sess; if (s && s.error) $('msg').innerHTML = `<span class="pill warn">${s.error.line || ''} 行目</span> ${esc(s.error.message)}`; else if (s && s.done && sc !== null) $('msg').innerHTML = sc > 0.9 ? '<span class="pill ok">できた！</span> もっと短く書ける？' : (TASKS[state.task].hint ? `<span class="note">ヒント：${esc(TASKS[state.task].hint)}</span>` : '');
  redraw();
}
let raf = null;
function run() { compile(); cancelAnimationFrame(raf); if (!state.sess) { update(); return; } const tick = () => { for (let i = 0; i < state.sp && state.sess && !state.sess.done; i++) { state.sess.step(); if (state.sess.steps > 100000) break; } update(); if (state.sess && !state.sess.done && state.sess.steps <= 100000) raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); }
$('runBtn').addEventListener('click', run);
$('stepBtn').addEventListener('click', () => { cancelAnimationFrame(raf); if (!state.sess || state.sess.done) compile(); state.sess?.step(); update(); });
$('resetBtn').addEventListener('click', () => { cancelAnimationFrame(raf); compile(); update(); });
$('ed').addEventListener('input', (e) => { state.src = e.target.value; });
$('taskSel').innerHTML = TASKS.map((t, i) => `<option value="${i}">${t.name}</option>`).join('');
$('taskSel').addEventListener('change', (e) => { state.task = Number(e.target.value); state.src = TASKS[state.task].code; cancelAnimationFrame(raf); compile(); update(); });
range('spR', (v) => { state.sp = Math.round(v); update(); });
new ResizeObserver(redraw).observe(cv);
compile(); update();
window.Steps.init('turtle-program', (v, { entered }) => {
  if (entered) { cancelAnimationFrame(raf); if (num(v.task) !== null) { state.task = num(v.task); state.src = TASKS[state.task].code; } if (v.code) state.src = String(v.code); compile(); update(); }
});
