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
 * 平均（ならす）（算数 小5）
 * n この列（0〜12 のブロック、整数）。「ならす」で各列の高さを平均へ近づける（合計は同じ）。平均の線をかく。
 */

const SETS = { juice: { v: [8, 6, 9, 7, 5], name: 'ジュース', unit: '×10 mL' }, egg: { v: [3, 0, 2, 4, 1, 2, 2], name: '卵', unit: 'こ' }, read: { v: [5, 7, 3, 6, 4, 5], name: '本', unit: 'さつ' } };
const state = { v: [3, 7, 5, 4, 6], unit: 'こ', t: 0, playing: false };
const lesson = { answer: 'show', lock: false };
const f2 = (x) => String(Math.round(x * 100) / 100);
const MAX = 12;
let geo = null;
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), n = state.v.length, avg = state.v.reduce((s, x) => s + x, 0) / n, cw = Math.min(70, (W - 80) / n), u = (H - 70) / MAX, x0 = (W - cw * n) / 2, yb = H - 34, t = state.t;
  geo = { x0, cw, u, yb };
  ctx.strokeStyle = '#eef1f4'; ctx.lineWidth = 1; for (let k = 0; k <= MAX; k++) { ctx.beginPath(); ctx.moveTo(x0 - 10, yb - k * u); ctx.lineTo(x0 + cw * n + 10, yb - k * u); ctx.stroke(); }
  ctx.fillStyle = '#5b6672'; ctx.font = `11px ${FONT}`; ctx.textAlign = 'right'; for (let k = 0; k <= MAX; k += 2) ctx.fillText(String(k), x0 - 14, yb - k * u + 4);
  state.v.forEach((v, i) => { const h = v + (avg - v) * t, x = x0 + i * cw + cw * 0.12, w = cw * 0.76;
    for (let k = 0; k < Math.ceil(h - 1e-9); k++) { const hh = Math.min(1, h - k); ctx.fillStyle = k < v ? 'rgba(232,184,48,0.85)' : 'rgba(31,122,209,0.6)'; ctx.fillRect(x, yb - (k + hh) * u + 1, w, hh * u - 2); }
    ctx.fillStyle = '#1f2933'; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(String(v), x + w / 2, yb + 16); });
  if (!hidden || t >= 1) { ctx.strokeStyle = COLORS.red; ctx.lineWidth = 2.5; ctx.setLineDash([8, 5]); ctx.beginPath(); ctx.moveTo(x0 - 10, yb - avg * u); ctx.lineTo(x0 + cw * n + 10, yb - avg * u); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = COLORS.red; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText(`平均 ${f2(avg)}`, x0 + cw * n + 12, yb - avg * u + 4); }
  ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0 - 10, yb); ctx.lineTo(x0 + cw * n + 10, yb); ctx.stroke();
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', n = state.v.length, sum = state.v.reduce((s, x) => s + x, 0), zeros = state.v.filter((x) => x === 0).length;
  $('nR').value = n; $('nV').textContent = n; $('nR').disabled = lesson.lock; $('goBtn').textContent = state.playing ? '❚❚ とめる' : '▶ ならす';
  $('calc').innerHTML = `データ：${state.v.join('、')}（${state.unit}）<br>平均：<b></b>${zeros ? '<br><span></span>' : ''}`;
  hideable($('calc').querySelector('b'), `合計 ÷ 個数 ＝ (${state.v.join(' ＋ ')}) ÷ ${n} ＝ ${sum} ÷ ${n} ＝ ${f2(sum / n)} ${state.unit}`, hidden && state.t < 1);
  if (zeros) hideable($('calc').querySelector('span'), `0 をのぞいて計算すると ${sum} ÷ ${n - zeros} ＝ ${n - zeros ? f2(sum / (n - zeros)) : '―'}（まちがい）`, hidden);
  redraw();
}
let last = 0, drag = -1;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { state.t = Math.min(1, state.t + dt * 0.6); if (state.t >= 1) state.playing = false; update(); } requestAnimationFrame(loop); }
const setAt = (e) => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, i = Math.floor((x - geo.x0) / geo.cw); if (drag < 0) { if (i < 0 || i >= state.v.length) return false; drag = i; } state.v[drag] = Math.max(0, Math.min(MAX, Math.round((geo.yb - y) / geo.u))); state.t = 0; update(); return true; };
cv.addEventListener('pointerdown', (e) => { if (!geo || lesson.lock) return; if (setAt(e)) cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', (e) => { if (drag >= 0) setAt(e); });
const end = () => { drag = -1; }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
$('nR').addEventListener('input', (e) => { const n = Math.round(Number(e.target.value)); while (state.v.length < n) state.v.push(5); state.v.length = n; state.t = 0; update(); });
$('goBtn').addEventListener('click', () => { if (!state.playing && state.t >= 1) state.t = 0; state.playing = !state.playing; update(); });
$('backBtn').addEventListener('click', () => { state.t = 0; state.playing = false; update(); });
$('setSel').addEventListener('change', (e) => { const s = SETS[e.target.value]; if (s) { state.v = [...s.v]; state.unit = s.unit; state.t = 0; } e.target.value = ''; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('average-elem', (v, { entered }) => {
  if (entered) { if (SETS[v.set]) { state.v = [...SETS[v.set].v]; state.unit = SETS[v.set].unit; } if (v.data) { const a = String(v.data).normalize('NFKC').split(/[,、\s]+/).map(Number).filter((x) => Number.isFinite(x)).map((x) => Math.max(0, Math.min(MAX, Math.round(x)))); if (a.length >= 2) state.v = a.slice(0, 10); } state.t = 0; state.playing = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
