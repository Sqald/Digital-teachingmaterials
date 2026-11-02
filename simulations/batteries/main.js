'use strict';

/*
 * 乾電池のつなぎ方（小4 理科 電流の働き）
 * 乾電池 1 個：電圧 1.5 V、内部の抵抗 0.2 Ω。つなぐ物（モーター・豆電球）は 2 Ω の抵抗とみなす。
 *   直列 n 個：電圧 1.5n V（1 個を逆にすると 1.5(n − 2) V）、内部の抵抗 0.2n Ω
 *   へい列 n 個：電圧 1.5 V、内部の抵抗 0.2 ÷ n Ω（1 個を逆にすると電池どうしで大きな電流が流れる＝ショート）
 *   電流 ＝ 電圧 ÷ (2 ＋ 内部の抵抗)。モーターの速さは電流に、豆電球の明るさは電流の 2 乗に比例させた。
 */

const { hideable, COLORS, FONT, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const cv = $('scene');
const fit = () => { const c = cv.getContext('2d'), r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, r.width, r.height); return [c, r.width, r.height]; };
const E1 = 1.5, R1 = 0.2, RL = 2;
const state = { conn: 'one', n: 2, load: 'motor', rev: false, ang: 0, phase: 0, guess: null };
const lesson = { answer: 'show', lock: false };
const hidden = () => lesson.answer !== 'show' && !state.guess;
const count = () => (state.conn === 'one' ? 1 : state.n);
function circuit() {
  const n = count(), rev = state.rev && n > 1;
  if (state.conn === 'parallel') return { E: E1, r: R1 / n, short: rev };
  return { E: E1 * (rev ? n - 2 : n), r: R1 * n, short: false };
}
const current = () => { const c = circuit(); return c.short ? 0 : c.E / (RL + c.r); };
const I1 = E1 / (RL + R1);

function cell(c, x, y, w, h, flip) {
  c.save(); c.translate(x, y); if (flip) c.scale(-1, 1);
  c.fillStyle = '#2f3b47'; c.fillRect(-w / 2, -h / 2, w * 0.72, h); c.fillStyle = '#c9a227'; c.fillRect(-w / 2 + w * 0.72, -h / 2, w * 0.28, h); c.fillStyle = '#8d99a6'; c.fillRect(w / 2, -h * 0.18, 6, h * 0.36);
  c.strokeStyle = COLORS.ink; c.lineWidth = 1.5; c.strokeRect(-w / 2, -h / 2, w, h); c.restore();
  c.fillStyle = flip ? '#fff' : COLORS.ink; c.font = `700 ${Math.round(h * 0.55)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = '#fff'; c.fillText(flip ? '' : '−', x - w / 2 + 10, y); c.fillStyle = COLORS.ink; c.fillText(flip ? '' : '＋', x + w / 2 - 12, y);
  if (flip) { c.fillStyle = COLORS.ink; c.fillText('＋', x - w / 2 + 12, y); c.fillStyle = '#fff'; c.fillText('−', x + w / 2 - 10, y); }
}
function draw() {
  const [c, W, H] = fit(), n = count(), I = hidden() ? 0 : current(), cc = circuit();
  c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, H);
  const L = W * 0.1, R = W * 0.84, T = H * 0.16, B = H * 0.84, cw = W * 0.16, ch = H * 0.09;
  c.strokeStyle = '#c0392b'; c.lineWidth = 3;
  // 回路のわく（電池は下の辺）
  c.beginPath(); c.moveTo(L, B); c.lineTo(L, T); c.lineTo(R, T); c.lineTo(R, B); c.stroke();
  if (state.conn === 'parallel') {
    const bx0 = W * 0.47 - cw / 2 - 20, bx1 = W * 0.47 + cw / 2 + 20, gap = ch * 1.5, top = B - ((n - 1) * gap) / 2;
    c.beginPath(); c.moveTo(L, B); c.lineTo(bx0, B); c.moveTo(bx0, top); c.lineTo(bx0, top + (n - 1) * gap); c.moveTo(bx1, top); c.lineTo(bx1, top + (n - 1) * gap); c.moveTo(bx1, B); c.lineTo(R, B); c.stroke();
    for (let i = 0; i < n; i++) { const y = top + i * gap; c.strokeStyle = '#c0392b'; c.beginPath(); c.moveTo(bx0, y); c.lineTo(W * 0.47 - cw / 2, y); c.moveTo(W * 0.47 + cw / 2 + 6, y); c.lineTo(bx1, y); c.stroke(); cell(c, W * 0.47, y, cw, ch, state.rev && i === n - 1); }
  } else {
    const total = n * (cw + 14), x0 = W * 0.47 - total / 2;
    c.beginPath(); c.moveTo(L, B); c.lineTo(x0, B); c.moveTo(x0 + total, B); c.lineTo(R, B); c.stroke();
    for (let i = 0; i < n; i++) cell(c, x0 + i * (cw + 14) + cw / 2, B, cw, ch, state.rev && n > 1 && i === n - 1);
  }
  // 検流計
  const gx = W * 0.3, gy = T; c.fillStyle = '#fff'; c.strokeStyle = COLORS.ink; c.lineWidth = 2; c.beginPath(); c.arc(gx, gy, H * 0.1, 0, 7); c.fill(); c.stroke();
  c.fillStyle = COLORS.soft; c.font = `11px ${FONT}`; c.textAlign = 'center'; c.fillText('検流計', gx, gy + H * 0.1 + 12);
  const a = -Math.PI / 2 + Math.max(-1.2, Math.min(1.2, (I / 1.5) * 1.2)); c.strokeStyle = COLORS.red; c.lineWidth = 2.5; c.beginPath(); c.moveTo(gx, gy + H * 0.05); c.lineTo(gx + Math.cos(a) * H * 0.085, gy + H * 0.05 + Math.sin(a) * H * 0.12); c.stroke();
  // モーターまたは豆電球（右の辺）
  const mx = R, my = (T + B) / 2;
  if (state.load === 'motor') {
    c.fillStyle = '#b8c2cc'; c.fillRect(mx - 20, my - 22, 40, 44); c.strokeStyle = COLORS.ink; c.lineWidth = 1.5; c.strokeRect(mx - 20, my - 22, 40, 44);
    c.save(); c.translate(mx + 40, my); c.rotate(state.ang); c.fillStyle = 'rgba(31,122,209,0.75)'; for (let k = 0; k < 3; k++) { c.rotate((Math.PI * 2) / 3); c.beginPath(); c.ellipse(0, -H * 0.1, 8, H * 0.1, 0, 0, 7); c.fill(); } c.restore();
    c.strokeStyle = COLORS.ink; c.beginPath(); c.moveTo(mx + 20, my); c.lineTo(mx + 40, my); c.stroke();
  } else {
    const b = Math.min(1, (I / 1.5) ** 2); if (b > 0) { const g = c.createRadialGradient(mx, my, 2, mx, my, 70); g.addColorStop(0, `rgba(255,214,64,${b})`); g.addColorStop(1, 'rgba(255,214,64,0)'); c.fillStyle = g; c.beginPath(); c.arc(mx, my, 70, 0, 7); c.fill(); }
    c.fillStyle = b > 0 ? '#fff3b0' : '#eef4f8'; c.strokeStyle = COLORS.ink; c.lineWidth = 2; c.beginPath(); c.arc(mx, my, 18, 0, 7); c.fill(); c.stroke();
  }
  // 電流の点（＋極から出る向き）
  if (I > 0.01) {
    const pts = [[L, B], [L, T], [R, T], [R, B]], dir = cc.E >= 0 ? -1 : 1, seg = [B - T, R - L, B - T], tot = seg.reduce((s, v) => s + v, 0);
    c.fillStyle = '#f2b51d';
    for (let d0 = ((state.phase * 60 * I * dir) % 26 + 26) % 26; d0 < tot; d0 += 26) { let s = d0, i = 0; while (i < 2 && s > seg[i]) { s -= seg[i]; i++; } const p = pts[i], q = pts[i + 1], k = s / seg[i]; c.beginPath(); c.arc(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k, 3.5, 0, 7); c.fill(); }
  }
  if (cc.short && !hidden()) { c.fillStyle = COLORS.red; c.font = `700 15px ${FONT}`; c.textAlign = 'center'; c.fillText('⚠ 電池どうしで大きな電流が流れ、電池が熱くなって危ない（ショート）', W / 2, H * 0.06); }
}
const redraw = redrawer(draw);

function update() {
  const n = count(), cc = circuit(), I = current(), ratio = I / I1;
  document.querySelectorAll('#connSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.c === state.conn); b.disabled = lesson.lock && b.dataset.c !== state.conn; });
  document.querySelectorAll('#loadSeg button').forEach((b) => b.classList.toggle('active', b.dataset.l === state.load));
  $('nRow').hidden = state.conn === 'one'; $('nR').value = state.n; $('nV').textContent = `${state.n} 個`; $('nR').disabled = lesson.lock;
  $('revChk').checked = state.rev; $('revChk').disabled = state.conn === 'one';
  const key = cc.short || ratio < 0.8 ? 'slow' : ratio > 1.2 ? 'fast' : 'same';
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = state.guess ? (state.guess === key ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === key ? 'ok' : 'ng') : ''}`;
  const life = state.conn === 'parallel' && !cc.short ? `電池の長もち：1 個のときの約 ${n} 倍` : state.conn === 'series' ? '電池の長もち：1 個のときより短い' : '';
  $('calc').innerHTML = `電流：<b></b><br><span></span>${life ? `<br>${life}` : ''}`;
  hideable($('calc').querySelector('b'), cc.short ? 'ショート（危ない）' : `${fmt(Math.abs(cc.E), 1)} V ÷ (2 ＋ ${fmt(cc.r, 2)}) Ω ≒ ${fmt(Math.abs(I), 2)} A`, hidden());
  hideable($('calc').querySelector('span'), cc.short ? 'モーターはほとんど回らない' : I === 0 ? '電池どうしが打ち消し合って電流が流れない' : `1 個のときの ${fmt(Math.abs(ratio), 2)} 倍${state.load === 'motor' ? '（モーターの速さ）' : `（豆電球の明るさは約 ${fmt(ratio ** 2, 1)} 倍）`}${cc.E < 0 ? '。電流の向きが逆なので反対に回る' : ''}`, hidden());
  redraw();
}
let last = performance.now();
function tick(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; const I = hidden() ? 0 : current(); state.phase += dt; state.ang += dt * I * 14 * (circuit().E >= 0 ? 1 : -1); redraw(); requestAnimationFrame(tick); }
requestAnimationFrame(tick);
document.querySelectorAll('#connSeg button').forEach((b) => b.addEventListener('click', () => { state.conn = b.dataset.c; state.guess = null; update(); }));
document.querySelectorAll('#loadSeg button').forEach((b) => b.addEventListener('click', () => { state.load = b.dataset.l; update(); }));
$('nR').addEventListener('input', (e) => { state.n = Math.round(Number(e.target.value)); state.guess = null; update(); });
$('revChk').addEventListener('change', (e) => { state.rev = e.target.checked; state.guess = null; update(); });
document.querySelectorAll('#guess button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('batteries', (v, { entered }) => {
  if (entered) {
    if (['one', 'series', 'parallel'].includes(v.conn)) state.conn = v.conn;
    if (num(v.n) !== null) state.n = Math.max(2, Math.min(3, Math.round(num(v.n))));
    if (['motor', 'bulb'].includes(v.load)) state.load = v.load;
    if (typeof v.rev === 'boolean') state.rev = v.rev;
    state.guess = null;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
