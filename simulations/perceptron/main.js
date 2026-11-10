'use strict';

/*
 * パーセプトロンで線を引く。座標は −1〜1。出力 ＝ sign(w₁x ＋ w₂y ＋ b)。
 * 学習：点を順番に 1 つずつ見て、まちがえたら w ← w ＋ η·t·x（t ＝ ＋1 か −1）、b ← b ＋ η·t。
 * 例の点は種を決めた乱数で作る（分けられる・近い 2 つの集団・XOR）。「自分で置く」では図を押して点を置く。
 */
const { $, canvas, seg, loop, num, rng } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const state = { set: 'easy', col: 1, eta: 0.1, w: [-0.5, 0.3, 0.4], pts: [], idx: 0, epochs: 0, updates: 0, last: null, cleanEpoch: false };
const lesson = { answer: 'show' };
const cv = $('cv');
function makeSet(k) {
  const R = rng({ easy: 3, close: 5, xor: 7, mine: 1 }[k]), P = [];
  if (k === 'mine') return P;
  for (let i = 0; i < 40; i++) {
    let x, y, t;
    if (k === 'easy') { t = i % 2 ? 1 : -1; x = (R() * 2 - 1) * 0.9; y = (R() * 2 - 1) * 0.9; const d = 0.6 * x - y + 0.1; if (Math.abs(d) < 0.15) { i--; continue; } t = d > 0 ? 1 : -1; }
    else if (k === 'close') { t = i % 2 ? 1 : -1; x = 0.25 * t + R.normal() * 0.25; y = 0.2 * t + R.normal() * 0.25; }
    else { const qx = R() < 0.5 ? -1 : 1, qy = R() < 0.5 ? -1 : 1; x = qx * (0.2 + R() * 0.6); y = qy * (0.2 + R() * 0.6); t = qx * qy; }
    P.push([Math.max(-0.98, Math.min(0.98, x)), Math.max(-0.98, Math.min(0.98, y)), t]);
  }
  return P;
}
const out = (p) => state.w[0] * p[0] + state.w[1] * p[1] + state.w[2];
const wrong = () => state.pts.filter((p) => Math.sign(out(p) || -1) !== p[2]).length;
function learnOne() {
  if (!state.pts.length) return;
  const p = state.pts[state.idx], s = out(p), y = s > 0 ? 1 : -1, before = state.w.slice();
  if (y !== p[2]) { state.w = [state.w[0] + state.eta * p[2] * p[0], state.w[1] + state.eta * p[2] * p[1], state.w[2] + state.eta * p[2]]; state.updates++; state.cleanEpoch = false; }
  state.last = { p, s, y, before, changed: y !== p[2] };
  state.idx++;
  if (state.idx >= state.pts.length) { state.idx = 0; state.epochs++; }
}
function learnEpoch() { const n = state.pts.length; for (let i = 0; i < n; i++) learnOne(); }
function draw() {
  const { ctx, W, H } = canvas(cv); if (W < 40) return;
  const hide = lesson.answer !== 'show', S = Math.min(W, H), X = (x) => (W - S) / 2 + ((x + 1) / 2) * S, Y = (y) => (H - S) / 2 + ((1 - y) / 2) * S;
  // 色の領域
  const n = 40;
  if (!hide) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = -1 + (2 * (i + 0.5)) / n, y = -1 + (2 * (j + 0.5)) / n, s = out([x, y]); ctx.fillStyle = s > 0 ? 'rgba(226,112,58,0.12)' : 'rgba(31,122,209,0.12)'; ctx.fillRect(X(-1 + (2 * i) / n), Y(-1 + (2 * (j + 1)) / n), S / n + 0.5, S / n + 0.5); }
  ctx.strokeStyle = '#d5dae1'; ctx.beginPath(); ctx.moveTo(X(-1), Y(0)); ctx.lineTo(X(1), Y(0)); ctx.moveTo(X(0), Y(-1)); ctx.lineTo(X(0), Y(1)); ctx.stroke();
  ctx.strokeStyle = '#5b6672'; ctx.strokeRect(X(-1), Y(1), S, S);
  // 境目の直線
  const [a, b, c] = state.w;
  if (!hide && (Math.abs(a) > 1e-9 || Math.abs(b) > 1e-9)) {
    ctx.save(); ctx.beginPath(); ctx.rect(X(-1), Y(1), S, S); ctx.clip(); ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2.5; ctx.beginPath();
    if (Math.abs(b) > Math.abs(a)) { ctx.moveTo(X(-1), Y((-c + a) / b)); ctx.lineTo(X(1), Y((-c - a) / b)); } else { ctx.moveTo(X((-c + b) / a), Y(-1)); ctx.lineTo(X((-c - b) / a), Y(1)); }
    ctx.stroke(); ctx.restore(); ctx.lineWidth = 1;
    // 重みの向き（オレンジの側を指す）
    const l = Math.hypot(a, b), mx = (-c * a) / (l * l), my = (-c * b) / (l * l);
    if (Math.abs(mx) < 1 && Math.abs(my) < 1) { ctx.strokeStyle = COLORS.warm; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X(mx), Y(my)); ctx.lineTo(X(mx + (a / l) * 0.2), Y(my + (b / l) * 0.2)); ctx.stroke(); ctx.lineWidth = 1; }
  }
  state.pts.forEach((p) => {
    const ok = Math.sign(out(p) || -1) === p[2];
    ctx.fillStyle = p[2] > 0 ? COLORS.warm : COLORS.main; ctx.beginPath(); ctx.arc(X(p[0]), Y(p[1]), 6, 0, 7); ctx.fill();
    if (!hide && !ok) { ctx.strokeStyle = '#d0402b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X(p[0]) - 9, Y(p[1]) - 9); ctx.lineTo(X(p[0]) + 9, Y(p[1]) + 9); ctx.moveTo(X(p[0]) + 9, Y(p[1]) - 9); ctx.lineTo(X(p[0]) - 9, Y(p[1]) + 9); ctx.stroke(); ctx.lineWidth = 1; }
  });
  if (state.last) { const p = state.last.p; ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X(p[0]), Y(p[1]), 11, 0, 7); ctx.stroke(); ctx.lineWidth = 1; }
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', wr = wrong(), n = state.pts.length, [a, b, c] = state.w, f = (v) => (v >= 0 ? `＋${v.toFixed(2)}` : `−${Math.abs(v).toFixed(2)}`);
  $('etaR').value = state.eta; $('etaV').textContent = state.eta.toFixed(2);
  $('runBtn').textContent = anim.running ? '■ 止める' : '▶ 自動で学ぶ';
  $('stats').innerHTML = [['点の数', `${n} こ`], ['まちがい', hide ? '？' : `${wr} こ`], ['正解率', hide ? '？' : n ? `${Math.round(((n - wr) / n) * 100)}%` : '—'], ['学んだ周回', `${state.epochs} 周（直した回数 ${state.updates}）`]].map(([k, v]) => `<div class="stat"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
  const L = state.last;
  $('calc').innerHTML = `今の線：${a.toFixed(2)}x ${f(b)}y ${f(c)} ＝ 0${L ? `<br>見た点 (${L.p[0].toFixed(2)}, ${L.p[1].toFixed(2)})、正解 ${L.p[2] > 0 ? 'オレンジ' : '青'}：s ＝ ${L.before[0].toFixed(2)}×${L.p[0].toFixed(2)} ${f(L.before[1])}×${L.p[1].toFixed(2)} ${f(L.before[2])} ＝ ${L.s.toFixed(2)} → ${L.y > 0 ? 'オレンジ' : '青'}と答えた${L.changed ? `。まちがい！ w₁ ＝ ${L.before[0].toFixed(2)} ${f(state.eta * L.p[2] * L.p[0])} ＝ ${a.toFixed(2)}、w₂ ＝ ${L.before[1].toFixed(2)} ${f(state.eta * L.p[2] * L.p[1])} ＝ ${b.toFixed(2)}、b ＝ ${L.before[2].toFixed(2)} ${f(state.eta * L.p[2])} ＝ ${c.toFixed(2)}` : '。正解なので、そのまま'}` : '<br>「1 つ学ぶ」を押すと、点を 1 つ見て線を直す。'}${state.set === 'xor' && state.epochs >= 10 && wr > 0 ? '<br><b>何周しても全部は正しくならない。1 本の直線では分けられない。</b>' : ''}${wr === 0 && n ? '<br>全部正しく分けられた！' : ''}`;
  redraw();
}
const anim = loop(() => { learnOne(); render(); if (wrong() === 0 && state.idx === 0) { render(); return false; } if (state.epochs > 300) return false; });
function reset(set) { state.set = set; state.pts = makeSet(set); state.w = [-0.5, 0.3, 0.4]; state.idx = 0; state.epochs = 0; state.updates = 0; state.last = null; }
const setSet = seg('setSeg', (v) => { anim.stop(); reset(v); render(); });
seg('colSeg', (v) => { state.col = Number(v); });
$('stepBtn').addEventListener('click', () => { anim.stop(); learnOne(); render(); });
$('epochBtn').addEventListener('click', () => { anim.stop(); learnEpoch(); render(); });
$('runBtn').addEventListener('click', () => { if (anim.running) anim.stop(); else anim.start(); render(); });
$('resetBtn').addEventListener('click', () => { anim.stop(); state.w = [-0.5, 0.3, 0.4]; state.idx = 0; state.epochs = 0; state.updates = 0; state.last = null; render(); });
$('etaR').addEventListener('input', (e) => { state.eta = Number(e.target.value); render(); });
cv.addEventListener('pointerdown', (e) => {
  const r = cv.getBoundingClientRect(), S = Math.min(r.width, r.height), x = ((e.clientX - r.left - (r.width - S) / 2) / S) * 2 - 1, y = 1 - ((e.clientY - r.top - (r.height - S) / 2) / S) * 2;
  if (Math.abs(x) > 1 || Math.abs(y) > 1) return;
  state.pts.push([x, y, state.col]); render();
});
new ResizeObserver(redraw).observe(cv);
reset('easy'); render();
window.Steps.init('perceptron', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    anim.stop();
    if (['easy', 'close', 'xor', 'mine'].includes(v.set)) { reset(v.set); setSet(v.set); }
    if (num(v.eta) !== null) state.eta = num(v.eta);
    if (num(v.epochs) !== null) for (let i = 0; i < num(v.epochs); i++) learnEpoch();
  }
  render();
});
