'use strict';

/*
 * 気体反応の法則とアボガドロの法則（化学基礎 (3) 物質量と化学反応式）
 * 2H₂ ＋ O₂ → 2H₂O（気体）、H₂ ＋ Cl₂ → 2HCl、N₂ ＋ 3H₂ → 2NH₃。体積は係数の比で反応し、余りが残る（同温・同圧）。
 * 1 L に分子 2 個のモデルをかく。原子の色：H 白、O 赤、Cl 緑、N 青。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const RX = {
  water: { eq: '2H₂ ＋ O₂ → 2H₂O', A: ['水素', 'HH', 2], B: ['酸素', 'OO', 1], P: [['水蒸気', 'HOH', 2]], a: 4, b: 3 },
  hcl: { eq: 'H₂ ＋ Cl₂ → 2HCl', A: ['水素', 'HH', 1], B: ['塩素', 'CC', 1], P: [['塩化水素', 'HC', 2]], a: 3, b: 3 },
  nh3: { eq: 'N₂ ＋ 3H₂ → 2NH₃', A: ['窒素', 'NN', 1], B: ['水素', 'HH', 3], P: [['アンモニア', 'NHHH', 2]], a: 2, b: 6 },
};
const COL = { H: '#f4f1e8', O: '#d0402b', C: '#23885b', N: '#1f7ad1' };
const state = { r: 'water', a: 4, b: 3, done: false, mol: true };
const lesson = { answer: 'show', lock: false };
function result() { const X = RX[state.r], k = Math.min(state.a / X.A[2], state.b / X.B[2]); return { k, A: state.a - k * X.A[2], B: state.b - k * X.B[2], P: X.P.map((p) => k * p[2]) }; }
const cv = $('plane'), ctx = cv.getContext('2d');
function molecule(x, y, atoms, s) { const n = atoms.length; atoms.split('').forEach((c, i) => { const a = (2 * Math.PI * i) / n, rr = n > 1 ? s * 0.7 : 0, cx = x + (n === 2 ? (i - 0.5) * s * 1.1 : Math.cos(a) * rr), cy = y + (n === 2 ? 0 : Math.sin(a) * rr); ctx.fillStyle = COL[c]; ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, s * (c === 'H' ? 0.6 : 0.8), 0, 7); ctx.fill(); ctx.stroke(); }); }
function box(x, y, w, cells, label, atoms, mol, hiddenVal) {
  const cs = w / 2, rows = Math.max(1, Math.ceil(cells / 2));
  ctx.strokeStyle = '#9aa5b1'; ctx.lineWidth = 1.5;
  for (let i = 0; i < Math.ceil(cells); i++) { const cx = x + (i % 2) * cs, cy = y - Math.floor(i / 2) * cs - cs; ctx.strokeRect(cx, cy, cs, cs); if (mol) { molecule(cx + cs * 0.3, cy + cs * 0.35, atoms, cs * 0.09); molecule(cx + cs * 0.7, cy + cs * 0.68, atoms, cs * 0.09); } }
  ctx.fillStyle = '#1f2933'; ctx.font = `700 12px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(label, x + cs, y + 16); ctx.font = `12px ${Plot.FONT}`; ctx.fillText(hiddenVal ? '？ L' : `${fmt(cells, 1)} L`, x + cs, y + 32);
  void rows;
}
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, X = RX[state.r], R = result(), base = H - 46, w = Math.max(30, Math.min(W * 0.19, ((base - 30) / 3) * 2));
  ctx.clearRect(0, 0, W, H);
  if (!state.done) {
    box(W * 0.08, base, w, state.a, X.A[0], X.A[1], state.mol);
    ctx.fillStyle = '#1f2933'; ctx.font = `700 22px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText('＋', W * 0.08 + w + W * 0.04, base - 40);
    box(W * 0.08 + w + W * 0.08, base, w, state.b, X.B[0], X.B[1], state.mol);
    ctx.fillText('→', W * 0.58, base - 40); ctx.font = `13px ${Plot.FONT}`; ctx.fillText('反応させると？', W * 0.78, base - 40);
  } else {
    let x = W * 0.05;
    X.P.forEach((p, i) => { box(x, base, w, R.P[i], p[0], p[1], state.mol, false); x += w + W * 0.06; });
    if (R.A > 1e-9) { box(x, base, w, R.A, `${X.A[0]}（余り）`, X.A[1], state.mol); x += w + W * 0.06; }
    if (R.B > 1e-9) { box(x, base, w, R.B, `${X.B[0]}（余り）`, X.B[1], state.mol); }
  }
  ctx.fillStyle = '#5b6672'; ctx.font = `13px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText(hidden && !state.done ? '反応式：？' : X.eq, 10, 18);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', X = RX[state.r], R = result();
  document.querySelectorAll('#rxSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.r === state.r); b.disabled = lesson.lock && b.dataset.r !== state.r; });
  $('aName').textContent = X.A[0]; $('bName').textContent = X.B[0];
  for (const [id, k] of [['aR', 'a'], ['bR', 'b']]) { $(id).value = state[k]; $(id.replace(/R$/, 'V')).textContent = `${state[k]} L`; $(id).disabled = lesson.lock || state.done; }
  $('molChk').checked = state.mol; $('goBtn').disabled = state.done;
  $('calc').innerHTML = `反応する体積の比 ${X.A[0]} : ${X.B[0]} : ${X.P[0][0]} ＝ <b></b><br>反応後：<span></span>`;
  hideable($('calc').querySelector('b'), `${X.A[2]} : ${X.B[2]} : ${X.P[0][2]}（化学反応式の係数の比）`, hidden);
  hideable($('calc').querySelector('span'), `${X.P[0][0]} ${fmt(R.P[0], 2)} L${R.A > 1e-9 ? `、${X.A[0]} ${fmt(R.A, 2)} L 余る` : ''}${R.B > 1e-9 ? `、${X.B[0]} ${fmt(R.B, 2)} L 余る` : ''}`, hidden && !state.done);
  redraw();
}
$('goBtn').addEventListener('click', () => { state.done = true; update(); });
$('resetBtn').addEventListener('click', () => { state.done = false; update(); });
$('molChk').addEventListener('change', (e) => { state.mol = e.target.checked; update(); });
document.querySelectorAll('#rxSeg button').forEach((b) => b.addEventListener('click', () => { state.r = b.dataset.r; state.a = RX[state.r].a; state.b = RX[state.r].b; state.done = false; update(); }));
for (const [id, k] of [['aR', 'a'], ['bR', 'b']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('gas-reaction-volume', (v, { entered }) => {
  if (entered) { if (RX[v.reaction]) { state.r = v.reaction; state.a = RX[state.r].a; state.b = RX[state.r].b; } for (const k of ['a', 'b']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x; } state.done = false; if (v.molecules !== undefined) state.mol = !!v.molecules; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
