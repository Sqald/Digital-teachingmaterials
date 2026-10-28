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
 * 公倍数と公約数（算数 小5）
 * 倍数：0〜表示はばの数直線に A の倍数（赤）と B の倍数（青）。両方の倍数に紫の丸。表示はばは 最小公倍数の 2 倍と 60 の大きい方（120 まで）。
 * 約数：たて A・よこ B の長方形を 1 辺 s の正方形でしきつめる。
 */

const state = { a: 6, b: 8, s: 2, mode: 'mul' };
const lesson = { answer: 'show', lock: false };
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), { a, b, s, mode } = state;
  if (mode === 'mul') {
    const L = lcm(a, b), M = Math.min(120, Math.max(60, L * 2)), X = (v) => 40 + (v / M) * (W - 70), rows = [[a, COLORS.red, H * 0.3], [b, COLORS.main, H * 0.55]];
    for (const [n, col, y] of rows) { ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(30, y); ctx.lineTo(W - 20, y); ctx.stroke(); for (let v = 0; v <= M; v++) { if (v % 5 === 0) { ctx.lineWidth = v % 10 ? 0.8 : 1.4; ctx.beginPath(); ctx.moveTo(X(v), y - 4); ctx.lineTo(X(v), y + 4); ctx.stroke(); } }
      ctx.fillStyle = col; ctx.font = `700 14px ${FONT}`; ctx.textAlign = 'right'; ctx.fillText(`${n}`, 24, y + 5);
      for (let v = n; v <= M; v += n) { const common = v % a === 0 && v % b === 0; ctx.fillStyle = common && !hidden ? '#7c4db8' : col; ctx.beginPath(); ctx.arc(X(v), y, common && !hidden ? 7 : 5, 0, 7); ctx.fill(); if (M <= 60 || n >= 4) { ctx.font = `11px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(String(v), X(v), y - 10); } } }
    if (!hidden) for (let v = L; v <= M; v += L) { ctx.strokeStyle = '#7c4db8'; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(X(v), H * 0.3); ctx.lineTo(X(v), H * 0.55); ctx.stroke(); ctx.setLineDash([]); }
    const yl = H * 0.8; ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(30, yl); ctx.lineTo(W - 20, yl); ctx.stroke(); ctx.fillStyle = '#1f2933'; ctx.font = `11px ${FONT}`; ctx.textAlign = 'center'; for (let v = 0; v <= M; v += 10) { ctx.beginPath(); ctx.moveTo(X(v), yl - 5); ctx.lineTo(X(v), yl + 5); ctx.stroke(); ctx.fillText(String(v), X(v), yl + 18); }
  } else {
    const U = Math.min((W - 60) / b, (H - 60) / a), x0 = (W - b * U) / 2, y0 = (H - a * U) / 2, ok = a % s === 0 && b % s === 0;
    ctx.fillStyle = '#fff'; ctx.fillRect(x0, y0, b * U, a * U);
    for (let i = 0; i * s < b; i++) for (let j = 0; j * s < a; j++) { const w = Math.min(s, b - i * s), h = Math.min(s, a - j * s), full = w === s && h === s; ctx.fillStyle = full ? ((i + j) % 2 ? 'rgba(46,158,91,0.45)' : 'rgba(46,158,91,0.3)') : 'rgba(208,64,43,0.25)'; ctx.fillRect(x0 + i * s * U, y0 + j * s * U, w * U, h * U); ctx.strokeStyle = full ? '#2e9e5b' : COLORS.red; ctx.lineWidth = 1.5; ctx.strokeRect(x0 + i * s * U, y0 + j * s * U, w * U, h * U); }
    ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 3; ctx.strokeRect(x0, y0, b * U, a * U);
    ctx.fillStyle = '#1f2933'; ctx.font = `700 14px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(`よこ ${b} cm`, x0 + (b * U) / 2, y0 + a * U + 22); ctx.save(); ctx.translate(x0 - 14, y0 + (a * U) / 2); ctx.rotate(-Math.PI / 2); ctx.fillText(`たて ${a} cm`, 0, 0); ctx.restore();
    ctx.textAlign = 'left'; ctx.fillStyle = ok ? '#2e9e5b' : COLORS.red; ctx.fillText(ok ? `1 辺 ${s} cm の正方形でぴったりしきつめられた` : `1 辺 ${s} cm ではすきま・はみ出しができる`, 10, 20);
  }
}
const redraw = redrawer(draw);
const divs = (n) => { const r = []; for (let i = 1; i <= n; i++) if (n % i === 0) r.push(i); return r; };
function update() {
  const hidden = lesson.answer !== 'show', { a, b, mode } = state, L = lcm(a, b), G = gcd(a, b);
  for (const k of ['a', 'b', 's']) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = state[k]; } $('aR').disabled = $('bR').disabled = lesson.lock; $('sR').max = Math.min(a, b); $('sRow').hidden = mode !== 'div'; $('modeSel').value = mode;
  if (mode === 'mul') { $('calc').innerHTML = `${a} の倍数：${[1, 2, 3, 4, 5].map((k) => a * k).join('、')}…<br>${b} の倍数：${[1, 2, 3, 4, 5].map((k) => b * k).join('、')}…<br>公倍数：<b></b><br>最小公倍数：<span></span>`; hideable($('calc').querySelector('b'), `${[1, 2, 3].map((k) => L * k).join('、')}…（${L} の倍数）`, hidden); hideable($('calc').querySelector('span'), String(L), hidden); }
  else { $('calc').innerHTML = `${a} の約数：${divs(a).join('、')}<br>${b} の約数：${divs(b).join('、')}<br>公約数：<b></b><br>最大公約数：<span></span>`; hideable($('calc').querySelector('b'), divs(G).join('、'), hidden); hideable($('calc').querySelector('span'), String(G), hidden); }
  redraw();
}
for (const k of ['a', 'b', 's']) slider(`${k}R`, k, state, () => { state.s = Math.min(state.s, state.a, state.b); update(); }, Math.round);
$('modeSel').addEventListener('change', (e) => { state.mode = e.target.value; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('lcm-gcd', (v, { entered }) => {
  if (entered) { for (const k of ['a', 'b', 's']) if (num(v[k]) !== null) state[k] = Math.max(1, Math.min(30, Math.round(num(v[k])))); if (v.mode === 'mul' || v.mode === 'div') state.mode = v.mode; state.s = Math.min(state.s, state.a, state.b); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
