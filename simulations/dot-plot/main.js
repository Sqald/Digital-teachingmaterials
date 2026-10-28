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
 * ドットプロットと代表値（算数 小6）
 * 整数データ。目もりの上のクリックでドットをふやし、ドットのクリックで消す。平均値・中央値・最頻値の位置を線でしめす。
 */

const SETS = {
  ball: { lo: 10, hi: 40, unit: 'm', v: [18, 22, 25, 25, 27, 20, 31, 24, 25, 29, 16, 22, 26, 33, 21, 25, 28, 19, 23, 27] },
  jump: { lo: 30, hi: 60, unit: '回', v: [42, 45, 47, 45, 50, 38, 44, 46, 45, 52, 48, 41, 43, 47, 49, 45, 40, 51, 44, 46] },
  skew: { lo: 0, hi: 60, unit: '分', v: [0, 5, 5, 10, 10, 10, 10, 15, 15, 20, 20, 25, 30, 30, 40, 55, 60, 60, 5, 10] },
};
const state = { set: 'ball', v: [...SETS.ball.v], mean: true, med: true, mode: true };
const lesson = { answer: 'show', lock: false };
const f2 = (x) => String(Math.round(x * 100) / 100);
let geo = null;
function stats() { const v = [...state.v].sort((a, b) => a - b), n = v.length; if (!n) return null; const mean = v.reduce((s, x) => s + x, 0) / n, med = n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2, cnt = {}; v.forEach((x) => (cnt[x] = (cnt[x] || 0) + 1)); const mx = Math.max(...Object.values(cnt)), modes = Object.keys(cnt).filter((k) => cnt[k] === mx).map(Number); return { v, n, mean, med, modes, mx }; }
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), S = SETS[state.set], X = (x) => 30 + ((x - S.lo) / (S.hi - S.lo)) * (W - 60), yb = H - 50, cnt = {}, r = Math.min(8, (W - 60) / (S.hi - S.lo) / 2.2), st = stats();
  geo = { X, yb, r, S };
  ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(20, yb); ctx.lineTo(W - 20, yb); ctx.stroke();
  const step = S.hi - S.lo > 40 ? 5 : 1; ctx.fillStyle = '#1f2933'; ctx.font = `11px ${FONT}`; ctx.textAlign = 'center'; for (let x = S.lo; x <= S.hi; x += step) { const big = x % (step * 5 === 25 ? 10 : 5) === 0; ctx.lineWidth = big ? 1.5 : 0.8; ctx.beginPath(); ctx.moveTo(X(x), yb); ctx.lineTo(X(x), yb + (big ? 8 : 4)); ctx.stroke(); if (big) ctx.fillText(String(x), X(x), yb + 20); } ctx.fillText(`（${S.unit}）`, W - 30, yb + 34);
  state.v.forEach((x) => { cnt[x] = (cnt[x] || 0) + 1; ctx.fillStyle = COLORS.main; ctx.beginPath(); ctx.arc(X(x), yb - (cnt[x] - 0.5) * r * 2.1, r, 0, 7); ctx.fill(); });
  if (!st || hidden) return;
  const line = (x, col, lab, row) => { ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(X(x), 30 + row * 16); ctx.lineTo(X(x), yb); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = col; ctx.font = `700 12px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(lab, X(x), 24 + row * 16); };
  if (state.mean) line(st.mean, COLORS.red, `平均値 ${f2(st.mean)}`, 0); if (state.med) line(st.med, '#2e9e5b', `中央値 ${f2(st.med)}`, 1); if (state.mode && st.modes.length <= 3) st.modes.forEach((m) => line(m, '#7c4db8', `最頻値 ${m}`, 2));
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', st = stats(), S = SETS[state.set];
  $('setSel').value = state.set; $('setSel').disabled = lesson.lock; $('meanChk').checked = state.mean; $('medChk').checked = state.med; $('modeChk').checked = state.mode;
  if (!st) { $('calc').textContent = 'データがありません'; redraw(); return; }
  const mid = st.n % 2 ? `${(st.n + 1) / 2} 番目の ${st.med}` : `${st.n / 2} 番目と ${st.n / 2 + 1} 番目の平均 (${st.v[st.n / 2 - 1]} ＋ ${st.v[st.n / 2]}) ÷ 2 ＝ ${f2(st.med)}`;
  $('calc').innerHTML = `データの数：${st.n}　（${S.unit}）<br>平均値：<b></b><br>中央値：<i></i><br>最頻値：<span></span><br>はんい：${st.v[0]}〜${st.v[st.n - 1]}`;
  hideable($('calc').querySelector('b'), `${st.v.reduce((s, x) => s + x, 0)} ÷ ${st.n} ＝ ${f2(st.mean)}`, hidden); hideable($('calc').querySelector('i'), mid, hidden); hideable($('calc').querySelector('span'), `${st.modes.join('・')}（${st.mx} こ）`, hidden);
  redraw();
}
cv.addEventListener('click', (e) => { if (!geo || lesson.lock) return; const r = cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, { X, yb, S } = geo; let best = S.lo, bd = 1e9; for (let x = S.lo; x <= S.hi; x++) { const d = Math.abs(X(x) - mx); if (d < bd) { bd = d; best = x; } } if (bd > 12 || my > yb + 24) return; const c = state.v.filter((x) => x === best).length, k = Math.round((yb - my) / (geo.r * 2.1) + 0.5); if (k >= 1 && k <= c) state.v.splice(state.v.lastIndexOf(best), 1); else state.v.push(best); update(); });
$('setSel').addEventListener('change', (e) => { state.set = e.target.value; state.v = [...SETS[state.set].v]; update(); });
for (const [id, k] of [['meanChk', 'mean'], ['medChk', 'med'], ['modeChk', 'mode']]) $(id).addEventListener('change', (e) => { state[k] = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('dot-plot', (v, { entered }) => {
  if (entered && SETS[v.set]) { state.set = v.set; state.v = [...SETS[v.set].v]; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
