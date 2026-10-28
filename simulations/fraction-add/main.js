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
 * 分数のたし算・ひき算（通分）（算数 小5）
 * 左 a/b はたての線で b 等分、右 c/d は横の線で d 等分した 1 の正方形。step 1 で両方にもう一方の線を足して b×d 等分のマスにそろえる。
 * 式の通分は最小公倍数 L でも示す。
 */

const state = { a: 1, b: 2, c: 1, d: 3, op: 'add', step: 0 };
const lesson = { answer: 'show', lock: false };
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), { a, b, c, d, op, step } = state, L = lcm(b, d), boxes = Math.max(1, Math.ceil(a / b), Math.ceil(c / d)), S = Math.min((W - 110) / (2 * boxes + (step >= 2 ? Math.max(1, Math.ceil(Math.abs(op === 'add' ? a / b + c / d : a / b - c / d))) : 0) + 0.3), H - 100), y0 = 50;
  // 1 つの分数を 1 の正方形いくつかにかく。マスは cols 列 × rows 行、byRow なら横の行から順にぬる
  const tile = (x0, n, den, col, lab, cols, rows, byRow) => {
    const need = Math.max(1, Math.ceil(n / den));
    for (let k = 0; k < need; k++) {
      const x = x0 + k * (S + 6); ctx.fillStyle = '#fff'; ctx.fillRect(x, y0, S, S);
      // マスは cols × rows、den＝cols×rows。番号は たての列ごとに上から
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const idx = k * den + (byRow ? j * cols + i : i * rows + j); if (idx < n) { ctx.fillStyle = col; ctx.fillRect(x + (i * S) / cols, y0 + (j * S) / rows, S / cols, S / rows); } }
      ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 1; for (let i = 1; i < cols; i++) { ctx.beginPath(); ctx.moveTo(x + (i * S) / cols, y0); ctx.lineTo(x + (i * S) / cols, y0 + S); ctx.stroke(); }
      ctx.setLineDash([3, 3]); for (let j = 1; j < rows; j++) { ctx.beginPath(); ctx.moveTo(x, y0 + (j * S) / rows); ctx.lineTo(x + S, y0 + (j * S) / rows); ctx.stroke(); } ctx.setLineDash([]); ctx.lineWidth = 2.5; ctx.strokeRect(x, y0, S, S);
    }
    ctx.fillStyle = '#1f2933'; ctx.font = `700 ${Math.min(22, S * 0.16)}px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText(lab, x0, y0 + S + 30);
    return x0 + need * (S + 6);
  };
  let x = 20;
  if (step === 0) { x = tile(x, a, b, 'rgba(208,64,43,0.55)', fr(a, b), b, 1); } else { x = tile(x, a * d, b * d, 'rgba(208,64,43,0.55)', `${fr(a, b)} ＝ ${fr(a * d, b * d)}`, b, d); }
  ctx.fillStyle = '#1f2933'; ctx.font = `700 26px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(op === 'add' ? '＋' : '−', x + 12, y0 + S / 2); x += 30;
  if (step === 0) { x = tile(x, c, d, 'rgba(31,122,209,0.5)', fr(c, d), 1, d, true); } else { x = tile(x, c * b, b * d, 'rgba(31,122,209,0.5)', `${fr(c, d)} ＝ ${fr(c * b, b * d)}`, b, d, true); }
  if (step >= 2) { const n = op === 'add' ? a * d + c * b : a * d - c * b; ctx.fillStyle = '#1f2933'; ctx.font = `700 26px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('＝', x + 12, y0 + S / 2); x += 30; if (n >= 0) tile(x, n, b * d, 'rgba(124,77,184,0.5)', hidden ? '？' : fr(n, b * d), b, d); else { ctx.font = `15px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText('ひかれる数の方が小さい', x, y0 + S / 2); } }
}
const redraw = redrawer(draw);
const LABELS = ['① そのまま', '② 通分する', '③ 計算する'];
function update() {
  const hidden = lesson.answer !== 'show', { a, b, c, d, op, step } = state, L = lcm(b, d), A = a * (L / b), C = c * (L / d), n = op === 'add' ? A + C : A - C, [rn, rd] = red(Math.abs(n), L), s = op === 'add' ? '＋' : '−';
  for (const k of ['a', 'b', 'c', 'd']) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = state[k]; $(`${k}R`).disabled = lesson.lock; }
  $('opSel').value = op; $('opSel').disabled = lesson.lock; $('stepLbl').textContent = LABELS[step]; $('prevBtn').disabled = step === 0; $('nextBtn').disabled = step === 2;
  $('calc').innerHTML = `しき：${fr(a, b)} ${s} ${fr(c, d)}<br>通分：<b></b><br>答え：<span></span>`;
  hideable($('calc').querySelector('b'), `${b} と ${d} の最小公倍数は ${L}。${fr(a, b)} ${s} ${fr(c, d)} ＝ ${fr(A, L)} ${s} ${fr(C, L)}${L !== b * d ? `（図は ${b} × ${d} ＝ ${b * d} 等分）` : ''}`, hidden && step < 1);
  hideable($('calc').querySelector('span'), n < 0 ? '（ひけない）' : `${fr(A, L)} ${s} ${fr(C, L)} ＝ ${fr(n, L)}${rd !== L ? ` ＝ ${fr(rn, rd)}（約分）` : ''}${rn > rd && rd > 1 ? `（＝ ${Math.floor(rn / rd)} と ${fr(rn % rd, rd)}）` : ''}`, hidden && step < 2);
  redraw();
}
for (const k of ['a', 'b', 'c', 'd']) slider(`${k}R`, k, state, () => { state.step = 0; update(); }, Math.round);
$('opSel').addEventListener('change', (e) => { state.op = e.target.value; state.step = 0; update(); });
$('nextBtn').addEventListener('click', () => { state.step = Math.min(2, state.step + 1); update(); });
$('prevBtn').addEventListener('click', () => { state.step = Math.max(0, state.step - 1); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('fraction-add', (v, { entered }) => {
  if (entered) { for (const k of ['a', 'b', 'c', 'd']) if (num(v[k]) !== null) state[k] = Math.max(k === 'a' || k === 'c' ? 0 : 1, Math.min(12, Math.round(num(v[k])))); if (v.op === 'add' || v.op === 'sub') state.op = v.op; state.step = 0; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
