'use strict';

const { hideable, COLORS, FONT, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const cv = $('plane'), ctx = cv.getContext('2d');
const setup = () => { const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, r.width, r.height); return [r.width, r.height]; };
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const slider = (id, key, state, upd, f = Number) => $(id).addEventListener('input', (e) => { state[key] = f(Number(e.target.value)); upd(); });

/*
 * 分数の大きさ（テープ図）（算数 小3〜小4）
 * 1 m のテープを 3 本まで（0〜3 m）。上のテープを d 等分して n こ分ぬる。下のテープは d×k 等分で同じ長さをぬる。
 */

const state = { d: 4, n: 3, eq: false, k: 2 };
const lesson = { answer: 'show', lock: false };
let geo = null;
const frac = (n, d) => `${n}/${d}`;
const mixed = (n, d) => { const w = Math.floor(n / d), r = n % d; return w === 0 ? frac(n, d) : r === 0 ? String(w) : `${w} と ${frac(r, d)}`; };
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), wholes = Math.max(1, Math.ceil(state.n / state.d)), L = Math.min((W - 40) / wholes, (W - 40) / 1.2), x0 = 20, th = Math.min(46, H * 0.18);
  geo = { x0, L, y: H * 0.18, th };
  const tape = (y, d, n, col, label) => {
    for (let w = 0; w < wholes; w++) { const xs = x0 + w * L; ctx.fillStyle = '#fff'; ctx.fillRect(xs, y, L, th); for (let i = 0; i < d; i++) { const idx = w * d + i; if (idx < n) { ctx.fillStyle = col; ctx.fillRect(xs + (i * L) / d, y, L / d, th); } }
      ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 1; for (let i = 1; i < d; i++) { ctx.beginPath(); ctx.moveTo(xs + (i * L) / d, y); ctx.lineTo(xs + (i * L) / d, y + th); ctx.stroke(); } ctx.lineWidth = 2.5; ctx.strokeRect(xs, y, L, th);
      if (d <= 12 && L / d > 24) { ctx.fillStyle = '#5b6672'; ctx.font = `${Math.min(12, L / d / 3)}px ${FONT}`; ctx.textAlign = 'center'; for (let i = 0; i < d; i++) ctx.fillText(frac(1, d), xs + ((i + 0.5) * L) / d, y + th + 14); } }
    ctx.fillStyle = '#1f2933'; ctx.font = `700 15px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText(label, x0, y - 8);
  };
  tape(geo.y, state.d, state.n, 'rgba(208,64,43,0.55)', hidden ? '？ m' : `${frac(state.n, state.d)} m`);
  if (state.eq) tape(geo.y + th + 70, state.d * state.k, state.n * state.k, 'rgba(31,122,209,0.5)', hidden ? '？ m' : `${frac(state.n * state.k, state.d * state.k)} m`);
  const yb = H - 30; ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x0, yb); ctx.lineTo(x0 + wholes * L, yb); ctx.stroke();
  ctx.fillStyle = '#1f2933'; ctx.font = `13px ${FONT}`; ctx.textAlign = 'center'; for (let w = 0; w <= wholes; w++) { ctx.beginPath(); ctx.moveTo(x0 + w * L, yb - 8); ctx.lineTo(x0 + w * L, yb + 8); ctx.stroke(); ctx.fillText(`${w} m`, x0 + w * L, yb + 22); }
  const xe = x0 + (state.n / state.d) * L; ctx.strokeStyle = COLORS.red; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(xe, geo.y); ctx.lineTo(xe, yb); ctx.stroke(); ctx.setLineDash([]);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', { d, n, k } = state, kind = n < d ? '真分数（1 より小さい）' : n === d ? '1 と同じ大きさ' : '仮分数（1 より大きい）';
  $('dR').value = d; $('dV').textContent = d; $('nR').value = n; $('nV').textContent = n; $('nR').max = d * 3; $('kR').value = k; $('kV').textContent = `${k} 倍`; $('kRow').hidden = !state.eq; $('eqChk').checked = state.eq; $('dR').disabled = lesson.lock;
  $('calc').innerHTML = `${frac(1, d)} m の ${n} こ分<br>大きさ：<b></b>${n > d && n % d ? '<br>帯分数：<span></span>' : ''}${state.eq ? '<br>同じ大きさ：<i></i>' : ''}`;
  hideable($('calc').querySelector('b'), `${frac(n, d)} m（${kind}）`, hidden);
  if ($('calc').querySelector('span')) hideable($('calc').querySelector('span'), `${frac(n, d)} ＝ ${mixed(n, d)} m（${frac(1, d)} が ${n} こ ＝ 1 が ${Math.floor(n / d)} こと ${frac(1, d)} が ${n % d} こ）`, hidden);
  if (state.eq) hideable($('calc').querySelector('i'), `${frac(n, d)} ＝ ${frac(n * k, d * k)}（分母も分子も ${k} 倍）`, hidden);
  redraw();
}
slider('dR', 'd', state, () => { state.n = Math.min(state.n, state.d * 3); update(); }, Math.round); slider('nR', 'n', state, update, Math.round); slider('kR', 'k', state, update, Math.round);
$('eqChk').addEventListener('change', (e) => { state.eq = e.target.checked; update(); });
cv.addEventListener('click', (e) => { if (!geo) return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; if (y < geo.y - 10 || y > geo.y + geo.th + 10) return; const n = Math.round(((x - geo.x0) / geo.L) * state.d); if (n >= 0 && n <= state.d * 3) { state.n = n; update(); } });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('fraction-bar', (v, { entered }) => {
  if (entered) { if (num(v.d) !== null) state.d = Math.max(1, Math.min(12, Math.round(num(v.d)))); if (num(v.n) !== null) state.n = Math.max(0, Math.min(state.d * 3, Math.round(num(v.n)))); if (num(v.k) !== null) state.k = Math.max(2, Math.min(6, Math.round(num(v.k)))); if (v.eq !== undefined && v.eq !== null) state.eq = !!v.eq; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
