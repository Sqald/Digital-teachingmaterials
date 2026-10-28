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
 * 拡大図と縮図・縮尺（算数 小6）
 * 図形：四角形 ABCD（cm）と倍率 k の図。中心 O を使うときは O から各頂点を k 倍。地図：1：n の縮尺で、地図の m cm → 実際 m×n cm。
 */

const state = { k: 2, mode: 'fig', o: false, n: 25000, m: 4 };
const lesson = { answer: 'show', lock: false };
const Q = [[0, 0], [3, 0], [3.6, 2], [1, 2.4]];
const f2 = (v) => String(Math.round(v * 100) / 100);
const len = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
const ang = (a, b, c) => { const u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]]; return (Math.acos((u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v))) * 180) / Math.PI; };
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup();
  if (state.mode === 'map') {
    const { n, m } = state, real = m * n; ctx.fillStyle = '#eef6ea'; ctx.fillRect(20, 20, W - 40, H - 80);
    ctx.strokeStyle = '#c9b48a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(40, H - 120); ctx.bezierCurveTo(W * 0.3, H * 0.2, W * 0.6, H * 0.8, W - 60, 60); ctx.stroke();
    const px = Math.min(40, (W - 100) / 10), x0 = 60, y0 = H * 0.55; ctx.strokeStyle = COLORS.red; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 + m * px, y0); ctx.stroke(); for (const x of [x0, x0 + m * px]) { ctx.fillStyle = COLORS.red; ctx.beginPath(); ctx.arc(x, y0, 6, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#1f2933'; ctx.font = `700 14px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(`地図の上で ${f2(m)} cm`, x0 + (m * px) / 2, y0 - 12); ctx.fillText(hidden ? '実際は？' : `実際は ${real >= 100000 ? `${f2(real / 100000)} km` : `${f2(real / 100)} m`}`, x0 + (m * px) / 2, y0 + 26);
    // 縮尺のものさし
    const yb = H - 36; ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(30, yb); ctx.lineTo(30 + 5 * px, yb); ctx.stroke(); ctx.font = `12px ${FONT}`; for (let k = 0; k <= 5; k++) { ctx.beginPath(); ctx.moveTo(30 + k * px, yb - 6); ctx.lineTo(30 + k * px, yb); ctx.stroke(); } ctx.textAlign = 'left'; ctx.fillText(`1：${n.toLocaleString()}　（この絵の 1 目もり ＝ 地図の 1 cm）`, 30 + 5 * px + 10, yb);
    return;
  }
  const k = state.k, O = [-0.8, -0.6], base = Q, big = state.o ? Q.map(([x, y]) => [O[0] + (x - O[0]) * k, O[1] + (y - O[1]) * k]) : Q.map(([x, y]) => [x * k + 4.6, y * k]);
  const xs = [...base, ...big, O].map((p) => p[0]), ys = [...base, ...big, O].map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), U = Math.min((W - 80) / (x1 - x0 || 1), (H - 60) / (y1 - y0 || 1)), S = ([x, y]) => [40 + (x - x0) * U, H - 30 - (y - y0) * U];
  const poly = (P, fill, stroke) => { ctx.beginPath(); P.forEach((p, i) => (i ? ctx.lineTo(...S(p)) : ctx.moveTo(...S(p)))); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = 2.5; ctx.stroke(); };
  if (state.o) { ctx.strokeStyle = 'rgba(46,158,91,0.7)'; ctx.setLineDash([5, 4]); ctx.lineWidth = 1.2; for (const p of big) { ctx.beginPath(); ctx.moveTo(...S(O)); ctx.lineTo(...S(p)); ctx.stroke(); } ctx.setLineDash([]); ctx.fillStyle = '#2e9e5b'; ctx.beginPath(); ctx.arc(...S(O), 4, 0, 7); ctx.fill(); ctx.font = `700 13px ${FONT}`; ctx.fillText('O', S(O)[0] - 14, S(O)[1] + 4); }
  poly(big, 'rgba(31,122,209,0.25)', COLORS.main); poly(base, 'rgba(208,64,43,0.35)', '#1f2933');
  const lab = (P, names, col, hide) => { ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = col; P.forEach((p, i) => { const c = P.reduce((s, q) => [s[0] + q[0] / 4, s[1] + q[1] / 4], [0, 0]), d = [p[0] - c[0], p[1] - c[1]], r = Math.hypot(...d) || 1; ctx.fillText(names[i], ...S([p[0] + (d[0] / r) * (14 / U), p[1] + (d[1] / r) * (14 / U)])); }); ctx.font = `12px ${FONT}`; for (let i = 0; i < 4; i++) { const p = P[i], q = P[(i + 1) % 4]; ctx.fillText(hide ? '？' : `${f2(len(p, q))}`, (S(p)[0] + S(q)[0]) / 2, (S(p)[1] + S(q)[1]) / 2 - 4); } };
  lab(base, ['A', 'B', 'C', 'D'], '#1f2933', false); lab(big, ['E', 'F', 'G', 'H'], COLORS.main, hidden);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', { k, mode, n, m } = state;
  $('modeSel').value = mode; $('kRow').hidden = mode !== 'fig'; $('oLbl').hidden = mode !== 'fig'; $('nRow').hidden = $('mRow').hidden = mode !== 'map'; $('oChk').checked = state.o;
  $('kR').value = k; $('kV').textContent = `${f2(k)} 倍`; $('nR').value = n; $('nV').textContent = n.toLocaleString(); $('mR').value = m; $('mV').textContent = `${f2(m)} cm`; $('kR').disabled = $('nR').disabled = lesson.lock;
  if (mode === 'fig') { const kind = k > 1 ? `${f2(k)} 倍の拡大図` : k < 1 ? `${f2(k)} 倍（1/${f2(1 / k)}）の縮図` : '合同な図形'; const AB = len(Q[0], Q[1]); $('calc').innerHTML = `四角形 EFGH は ABCD の ${kind}<br>辺：<b></b><br>角：<span></span>`; hideable($('calc').querySelector('b'), `EF ＝ AB × ${f2(k)} ＝ ${f2(AB)} × ${f2(k)} ＝ ${f2(AB * k)} cm（どの辺も ${f2(k)} 倍）`, hidden); hideable($('calc').querySelector('span'), `角 F ＝ 角 B ＝ ${Math.round(ang(Q[0], Q[1], Q[2]))}°（対応する角は等しい）`, hidden); }
  else { const real = m * n; $('calc').innerHTML = `縮尺 1：${n.toLocaleString()}、地図で ${f2(m)} cm<br>実際の長さ：<b></b>`; hideable($('calc').querySelector('b'), `${f2(m)} × ${n.toLocaleString()} ＝ ${real.toLocaleString()} cm ＝ ${f2(real / 100)} m${real >= 100000 ? ` ＝ ${f2(real / 100000)} km` : ''}`, hidden); }
  redraw();
}
slider('kR', 'k', state, update, (v) => Math.round(v * 100) / 100); slider('nR', 'n', state, update, Math.round); slider('mR', 'm', state, update, (v) => Math.round(v * 10) / 10);
$('modeSel').addEventListener('change', (e) => { state.mode = e.target.value; update(); });
$('oChk').addEventListener('change', (e) => { state.o = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('scale-drawing', (v, { entered }) => {
  if (entered) { if (v.mode === 'fig' || v.mode === 'map') state.mode = v.mode; if (num(v.k) !== null) state.k = Math.max(0.25, Math.min(3, num(v.k))); if (num(v.n) !== null) state.n = Math.round(num(v.n)); if (num(v.m) !== null) state.m = num(v.m); if (v.center !== undefined && v.center !== null) state.o = !!v.center; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
