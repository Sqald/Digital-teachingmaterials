'use strict';

/*
 * 整数の割り算と余り（数A (4) 数学と人間の活動）
 * a mod n ＝ ((a % n) ＋ n) % n。たし算・かけ算は余りだけで計算できる。べき乗 aᵏ mod n は、前の値に a をかけて余りをとることをくり返す。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { mode: 'rem', n: 7, a: 23, b: 12 };
const lesson = { answer: 'show', lock: false };
const mod = (a, n) => ((a % n) + n) % n;
function powSeq() { const out = []; let x = 1 % state.n; const seen = new Map(); for (let k = 0; k <= 40; k++) { if (k > 0) x = (x * mod(state.a, state.n)) % state.n; out.push(x); } let start = -1, per = 0; for (let k = 1; k < out.length; k++) { if (seen.has(out[k])) { start = seen.get(out[k]); per = k - start; break; } seen.set(out[k], k); } return { out, start, per }; }
const cv = $('plane'), ctx = cv.getContext('2d');
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, cx = W / 2, cy = H / 2, R = Math.min(W, H) * 0.38, n = state.n, hidden = lesson.answer !== 'show';
  ctx.clearRect(0, 0, W, H);
  const P = (k, rr = R) => { const a = -Math.PI / 2 + (2 * Math.PI * k) / n; return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]; };
  ctx.strokeStyle = '#c3cad2'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
  for (let k = 0; k < n; k++) { const [x, y] = P(k), [tx, ty] = P(k, R + 22); ctx.fillStyle = '#5b6672'; ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill(); ctx.font = `700 15px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#1f2933'; ctx.fillText(String(k), tx, ty); }
  const mark = (k, col, label, rr = R) => { const [x, y] = P(k, rr); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 12, 0, Math.PI * 2); ctx.fill(); if (label) { ctx.fillStyle = '#fff'; ctx.font = `700 11px ${Plot.FONT}`; ctx.fillText(label, x, y); } };
  if (state.mode === 'rem') {
    // a までの歩み（周回ごとに内側へ）
    const a = state.a;
    ctx.strokeStyle = 'rgba(31,122,209,0.35)'; ctx.lineWidth = 2; ctx.beginPath();
    const steps = Math.min(Math.abs(a), 400);
    // 1 周するごとに少し内側を通る（らせん）
    const total = Math.max(1, Math.ceil(steps / n));
    for (let t = 0; t <= steps; t++) { const v = Math.sign(a) * t, rr = R - 10 - (t / n) * ((R * 0.6) / total); const [x, y] = P(v, rr); if (t === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
    ctx.stroke();
    if (!hidden) mark(mod(a, n), COLORS.red, String(mod(a, n)));
    ctx.fillStyle = '#1f2933'; ctx.font = `700 20px ${Plot.FONT}`; ctx.fillText(`a ＝ ${a}`, cx, cy);
  } else if (state.mode === 'ops') {
    const ra = mod(state.a, n), rb = mod(state.b, n);
    mark(ra, COLORS.main, 'a'); mark(rb, COLORS.second, 'b', R - 30);
    if (!hidden) { mark(mod(ra + rb, n), COLORS.red, '＋', R - 60); mark(mod(ra * rb, n), COLORS.third, '×', R - 90); }
  } else {
    const { out, start, per } = powSeq();
    const show = out.slice(0, start >= 0 ? start + per + 1 : 12);
    ctx.strokeStyle = 'rgba(138,79,209,0.6)'; ctx.lineWidth = 2.5; ctx.beginPath();
    show.forEach((v, i) => { const [x, y] = P(v, R - 16); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }); if (!hidden) ctx.stroke();
    show.forEach((v, i) => { if (!hidden || i < 2) mark(v, i === 0 ? COLORS.soft : COLORS.third, i === 0 ? '1' : '', R - 16); });
  }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', { n, a, b } = state;
  document.querySelectorAll('#modeSeg button').forEach((x) => { x.classList.toggle('active', x.dataset.m === state.mode); x.disabled = lesson.lock && x.dataset.m !== state.mode; });
  $('bRow').hidden = state.mode !== 'ops';
  for (const k of ['n', 'a', 'b']) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = state[k]; $(`${k}R`).disabled = lesson.lock && k === 'n'; }
  $('aR').min = state.mode === 'pow' ? 0 : -30; $('aR').max = state.mode === 'pow' ? 30 : 200;
  let html;
  if (state.mode === 'rem') { const q = Math.floor(a / n); html = `${a} ＝ ${n} × ${q} ＋ <b></b><br>${a} ≡ <span></span> (mod ${n})`; }
  else if (state.mode === 'ops') { const ra = mod(a, n), rb = mod(b, n); html = `a ＝ ${a} ≡ ${ra}、b ＝ ${b} ≡ ${rb} (mod ${n})<br>a ＋ b ＝ ${a + b} ≡ <b></b><br>　（余りどうし：${ra} ＋ ${rb} ＝ ${ra + rb} ≡ ${mod(ra + rb, n)}）<br>ab ＝ ${a * b} ≡ <span></span><br>　（余りどうし：${ra} × ${rb} ＝ ${ra * rb} ≡ ${mod(ra * rb, n)}）`; }
  else { const { out, start, per } = powSeq(); html = `${a}ᵏ を ${n} でわった余り（k ＝ 0, 1, 2, …）<br>${out.slice(0, 13).map((v, k) => (hidden && k > 1 ? '？' : v)).join(', ')} …<br>周期：<b></b>`; void start; void per; }
  $('calc').innerHTML = html;
  if (state.mode === 'rem') { hideable($('calc').querySelector('b'), String(mod(a, n)), hidden); hideable($('calc').querySelector('span'), String(mod(a, n)), hidden); }
  else if (state.mode === 'ops') { hideable($('calc').querySelector('b'), String(mod(a + b, n)), hidden); hideable($('calc').querySelector('span'), String(mod(a * b, n)), hidden); }
  else { const { start, per } = powSeq(); hideable($('calc').querySelector('b'), per ? `${per}（k ＝ ${start} から同じ並びをくり返す）` : 'なし', hidden); }
  redraw();
}
document.querySelectorAll('#modeSeg button').forEach((x) => x.addEventListener('click', () => { state.mode = x.dataset.m; if (state.mode === 'pow') { state.a = Math.min(30, Math.max(0, state.a)); if (state.a < 2) state.a = 3; } update(); }));
for (const k of ['n', 'a', 'b']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('modular', (v, { entered }) => {
  if (entered) {
    if (['rem', 'ops', 'pow'].includes(v.mode)) state.mode = v.mode;
    for (const k of ['n', 'a', 'b']) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = Math.round(x); }
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
