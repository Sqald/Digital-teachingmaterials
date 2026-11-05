'use strict';

/*
 * ライントレース（情報Ⅰ (3)）
 * 2 輪のロボット。線は画像（off）に黒でかき、センサの位置の画素を実際に読む。ルール表で左右のモーターの強さを決める。
 */
const { $, canvas, range, loop, num, esc } = window.Kit;
const { redrawer, COLORS, FONT } = window.Plot;
const OPT = [['1', '前 全速'], ['0.5', '前 半分'], ['0', '止まる'], ['-0.5', '後ろ']];
const CASES = [['白', '白'], ['黒', '白'], ['白', '黒'], ['黒', '黒']];
const BAD = [[1, 1], [1, 1], [1, 1], [1, 1]];
const GOOD = [[1, 1], [0, 1], [1, 0], [0.5, 0.5]];
const state = { rule: BAD.map((r) => r.slice()), course: 'oval', sp: 2, gap: 16, x: 0, y: 0, a: 0, dist: 0, on: 0, total: 0, trail: [], sL: 0, sR: 0 };
const cv = $('cv');
const WW = 800, HH = 500;
const off = document.createElement('canvas'); off.width = WW; off.height = HH;
const og = off.getContext('2d', { willReadFrequently: true });
let pixels = null, drawing = false, start = { x: 400, y: 80, a: 0 };
function course(name) {
  og.fillStyle = '#fff'; og.fillRect(0, 0, WW, HH); og.strokeStyle = '#111'; og.lineWidth = 16; og.lineCap = 'round'; og.lineJoin = 'round'; og.beginPath();
  if (name === 'oval') { og.ellipse(400, 250, 300, 170, 0, 0, 7); start = { x: 400, y: 80, a: 0 }; }
  if (name === 's') { const P = (t) => [400 + 300 * Math.cos(t) * (1 + 0.15 * Math.sin(3 * t)), 250 + 170 * Math.sin(t) * (1 + 0.28 * Math.cos(4 * t))]; for (let t = 0; t <= 6.3; t += 0.02) { const [x, y] = P(t); if (t === 0) og.moveTo(x, y); else og.lineTo(x, y); } const [a, b] = P(0), [c, d] = P(0.02); start = { x: a, y: b, a: Math.atan2(d - b, c - a) }; }
  if (name === 'sharp') { const pts = [[120, 100], [680, 100], [680, 250], [300, 250], [300, 400], [680, 400], [680, 460], [120, 460]]; pts.forEach(([x, y], i) => (i ? og.lineTo(x, y) : og.moveTo(x, y))); og.closePath(); start = { x: 300, y: 100, a: 0 }; }
  if (name === 'draw') { start = { x: 100, y: 250, a: 0 }; }
  og.stroke();
  pixels = og.getImageData(0, 0, WW, HH).data;
}
const black = (x, y) => { const X = Math.round(x), Y = Math.round(y); if (X < 0 || Y < 0 || X >= WW || Y >= HH) return 0; return pixels[(Y * WW + X) * 4] < 128 ? 1 : 0; };
function sensorPos() { const f = 22, s = state.gap / 2, c = Math.cos(state.a), n = Math.sin(state.a); return [[state.x + f * c + s * n, state.y + f * n - s * c], [state.x + f * c - s * n, state.y + f * n + s * c]]; }
function stepSim(dt) {
  for (let i = 0; i < 3; i++) {
    const [L, R] = sensorPos(); state.sL = black(L[0], L[1]); state.sR = black(R[0], R[1]);
    const idx = state.sL * 1 + state.sR * 2, m = state.rule[idx], v = state.sp * ((m[0] + m[1]) / 2), w = (state.sp * (m[1] - m[0])) / 30;
    state.a -= w * 1.6 * (dt / 16 / 3) * 1.0;
    state.x += v * Math.cos(state.a) * (dt / 16) / 3 * 1.5; state.y += v * Math.sin(state.a) * (dt / 16) / 3 * 1.5;
    state.dist += Math.abs(v) * (dt / 16) / 3 * 1.5;
    state.total++; if (black(state.x, state.y) || state.sL || state.sR) state.on++;
  }
  if (state.trail.length === 0 || Math.hypot(state.trail[state.trail.length - 1][0] - state.x, state.trail[state.trail.length - 1][1] - state.y) > 5) { state.trail.push([state.x, state.y]); if (state.trail.length > 800) state.trail.shift(); }
  if (state.x < -40 || state.x > WW + 40 || state.y < -40 || state.y > HH + 40) return false;
  return true;
}
function draw() {
  const { ctx, W, H } = canvas(cv), k = Math.min(W / WW, H / HH), ox = (W - WW * k) / 2, oy = (H - HH * k) / 2;
  ctx.save(); ctx.translate(ox, oy); ctx.scale(k, k);
  ctx.drawImage(off, 0, 0); ctx.strokeStyle = '#d9dee3'; ctx.strokeRect(0, 0, WW, HH);
  ctx.strokeStyle = 'rgba(31,122,209,.45)'; ctx.lineWidth = 3; ctx.beginPath(); state.trail.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
  ctx.save(); ctx.translate(state.x, state.y); ctx.rotate(state.a); ctx.fillStyle = COLORS.main; ctx.beginPath(); ctx.roundRect(-18, -16, 34, 32, 7); ctx.fill(); ctx.fillStyle = '#1f2933'; ctx.fillRect(-14, -21, 18, 5); ctx.fillRect(-14, 16, 18, 5); ctx.restore();
  const [L, R] = sensorPos(); [[L, state.sL], [R, state.sR]].forEach(([p, s]) => { ctx.beginPath(); ctx.arc(p[0], p[1], 7, 0, 7); ctx.fillStyle = s ? COLORS.red : COLORS.warm; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.stroke(); });
  if (state.course === 'draw' && state.trail.length === 0 && !looper.running) { ctx.fillStyle = COLORS.soft; ctx.font = `700 20px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('白いところにコースをかこう（ロボットの下を通すこと）', WW / 2, 40); }
  ctx.restore();
}
const redraw = redrawer(draw);
function renderRules() {
  $('rules').innerHTML = `<tr><th>左センサ</th><th>右センサ</th><th>左モーター</th><th>右モーター</th></tr>` + CASES.map((c, i) => `<tr id="r${i}"><td>${c[0]}</td><td>${c[1]}</td>${[0, 1].map((m) => `<td><select data-i="${i}" data-m="${m}" aria-label="${c[0]}${c[1]}のときのモーター${m}">${OPT.map(([v, n]) => `<option value="${v}" ${Number(v) === state.rule[i][m] ? 'selected' : ''}>${n}</option>`).join('')}</select></td>`).join('')}</tr>`).join('');
  $('rules').querySelectorAll('select').forEach((s) => s.addEventListener('change', (e) => { state.rule[Number(e.target.dataset.i)][Number(e.target.dataset.m)] = Number(e.target.value); update(); }));
}
const nameOf = (v) => OPT.find(([x]) => Number(x) === v)[1];
function update() {
  $('spR').value = state.sp; $('spV').textContent = state.sp.toFixed(1);
  $('gapR').value = state.gap; $('gapV').textContent = `${state.gap}`;
  $('dist').textContent = `${Math.round(state.dist)}`;
  $('onLine').textContent = state.total ? `${Math.round((state.on / state.total) * 100)}%` : '—';
  $('sens').textContent = `左${state.sL ? '黒' : '白'}／右${state.sR ? '黒' : '白'}`;
  const idx = state.sL + state.sR * 2;
  for (let i = 0; i < 4; i++) document.getElementById(`r${i}`)?.classList.toggle('on', i === idx);
  $('prog').innerHTML = CASES.map((c, i) => `<span class="ln ${i === idx ? 'now' : ''}">${i ? 'そうでなくもし' : 'もし'} 左==${c[0]} かつ 右==${c[1]} ならば: モーター(${state.rule[i][0]}, ${state.rule[i][1]})</span>`).join('');
  redraw();
}
const looper = loop((dt) => { const ok = stepSim(dt); update(); if (!ok) { $('playBtn').textContent = '▶ 走らせる'; return false; } return true; });
function reset() { looper.stop(); $('playBtn').textContent = '▶ 走らせる'; Object.assign(state, { x: start.x, y: start.y, a: start.a, dist: 0, on: 0, total: 0, trail: [], sL: 0, sR: 0 }); const [L, R] = sensorPos(); state.sL = black(L[0], L[1]); state.sR = black(R[0], R[1]); update(); }
function setCourse(n) { state.course = n; $('courseSel').value = n; course(n); reset(); }
$('playBtn').addEventListener('click', () => { if (looper.running) { looper.stop(); $('playBtn').textContent = '▶ 走らせる'; } else { looper.start(); $('playBtn').textContent = '⏸ 止める'; } });
$('resetBtn').addEventListener('click', reset);
$('courseSel').addEventListener('change', (e) => setCourse(e.target.value));
$('clearBtn').addEventListener('click', () => { setCourse('draw'); });
$('goodBtn').addEventListener('click', () => { state.rule = GOOD.map((r) => r.slice()); renderRules(); update(); });
range('spR', (v) => { state.sp = v; update(); });
range('gapR', (v) => { state.gap = v; update(); });
const toW = (e) => { const r = cv.getBoundingClientRect(), k = Math.min(r.width / WW, r.height / HH); return [(e.clientX - r.left - (r.width - WW * k) / 2) / k, (e.clientY - r.top - (r.height - HH * k) / 2) / k]; };
let lastP = null;
cv.addEventListener('pointerdown', (e) => { if (looper.running) return; drawing = true; lastP = toW(e); if (state.course !== 'draw') { state.course = 'draw'; $('courseSel').value = 'draw'; } cv.setPointerCapture?.(e.pointerId); });
cv.addEventListener('pointermove', (e) => { if (!drawing) return; const p = toW(e); og.strokeStyle = '#111'; og.lineWidth = 16; og.lineCap = 'round'; og.beginPath(); og.moveTo(lastP[0], lastP[1]); og.lineTo(p[0], p[1]); og.stroke(); lastP = p; redraw(); });
window.addEventListener('pointerup', () => { if (drawing) { drawing = false; pixels = og.getImageData(0, 0, WW, HH).data; update(); } });
new ResizeObserver(redraw).observe(cv);
renderRules(); setCourse('oval');
window.Steps.init('line-tracer', (v, { entered }) => {
  if (entered) {
    if (v.course) setCourse(v.course);
    if (v.rule === 'bad') { state.rule = BAD.map((r) => r.slice()); renderRules(); }
    if (v.rule === 'good') { state.rule = GOOD.map((r) => r.slice()); renderRules(); }
    if (num(v.sp)) state.sp = num(v.sp);
    if (num(v.gap)) state.gap = num(v.gap);
    reset();
  }
  update();
});
