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
 * 割合と百分率（算数 小5）
 * 上：量の数直線（0・比べる量・もとにする量）、下：割合の数直線（0・割合・1）。テープ図もかさねる。
 * mode：cmp（もとにする量と割合から比べる量）、rate（比べる量ともとにする量から割合）、base（比べる量と割合からもとにする量）、off（ねだんと ○% 引き）。
 */

const state = { mode: 'cmp', b: 800, p: 30, c: 240 };
const lesson = { answer: 'show', lock: false };
const f2 = (x) => String(Math.round(x * 100) / 100);
const vals = () => { const { mode, b, p, c } = state; if (mode === 'rate') return { b, c, r: c / b }; if (mode === 'base') return { b: p > 0 ? c / (p / 100) : 0, c, r: p / 100 }; if (mode === 'off') return { b, c: b * (1 - p / 100), r: 1 - p / 100, off: p / 100 }; return { b, c: b * (p / 100), r: p / 100 }; };
const wari = (r) => { const t = Math.round(r * 1000); const a = Math.floor(t / 100), b = Math.floor(t / 10) % 10, c = t % 10; return `${a ? `${a} 割` : ''}${b ? `${b} 分` : ''}${c ? `${c} 厘` : ''}` || '0'; };
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), { b, c, r } = vals(), m = state.mode, mx = Math.max(1, r) * 1.1, X = (q) => 50 + (q / mx) * (W - 90), yQ = H * 0.35, yR = H * 0.7;
  ctx.fillStyle = 'rgba(31,122,209,0.18)'; ctx.fillRect(X(0), yQ - 34, X(1) - X(0), 22); ctx.strokeStyle = COLORS.main; ctx.lineWidth = 1.5; ctx.strokeRect(X(0), yQ - 34, X(1) - X(0), 22);
  ctx.fillStyle = 'rgba(208,64,43,0.45)'; ctx.fillRect(X(0), yQ - 30, X(r) - X(0), 14);
  ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; for (const y of [yQ, yR]) { ctx.beginPath(); ctx.moveTo(40, y); ctx.lineTo(W - 20, y); ctx.stroke(); }
  ctx.fillStyle = '#1f2933'; ctx.font = `13px ${FONT}`; ctx.textAlign = 'right'; ctx.fillText('量', 34, yQ + 4); ctx.fillText('割合', 34, yR + 4);
  const unit = m === 'off' ? '円' : '';
  const mark = (q, top, bot, hT, hB, col) => { ctx.strokeStyle = '#9aa5b1'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(q), yQ - 8); ctx.lineTo(X(q), yR + 8); ctx.stroke(); ctx.setLineDash([]); ctx.font = `700 14px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = hT ? COLORS.red : col; ctx.fillText(hT && hidden ? '□' : top, X(q), yQ + 22); ctx.fillStyle = hB ? COLORS.red : col; ctx.fillText(hB && hidden ? '□' : bot, X(q), yR + 24); };
  mark(0, '0', '0', false, false, '#1f2933');
  mark(1, `${f2(b)}${unit}`, '1（100%）', m === 'base', false, COLORS.main);
  mark(r, `${f2(c)}${unit}`, `${f2(r)}（${f2(r * 100)}%）`, m === 'cmp' || m === 'off', m === 'rate', COLORS.red);
  ctx.font = `12px ${FONT}`; ctx.fillStyle = '#5b6672'; ctx.textAlign = 'left'; ctx.fillText(m === 'off' ? 'もとのねだん（青）とはらうねだん（赤）' : 'もとにする量（青）と比べる量（赤）', 50, 18);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', { mode, p } = state, { b, c, r } = vals();
  $('modeSel').value = mode; $('modeSel').disabled = lesson.lock; $('bRow').hidden = mode === 'base'; $('pRow').hidden = mode === 'rate'; $('cRow').hidden = mode === 'cmp' || mode === 'off';
  $('bName').textContent = mode === 'off' ? 'もとのねだん' : 'もとにする量'; $('bR').value = state.b; $('bV').textContent = state.b; $('pR').value = p; $('pV').textContent = `${f2(p)}%`; $('cR').value = state.c; $('cV').textContent = state.c; $('pR').max = mode === 'off' ? 100 : 200;
  let q, a;
  if (mode === 'cmp') { q = `${f2(b)} の ${f2(p)}% は？`; a = `比べる量 ＝ もとにする量 × 割合 ＝ ${f2(b)} × ${f2(p / 100)} ＝ ${f2(c)}`; }
  else if (mode === 'rate') { q = `${f2(c)} は ${f2(b)} の何%？`; a = `割合 ＝ 比べる量 ÷ もとにする量 ＝ ${f2(c)} ÷ ${f2(b)} ＝ ${f2(r)}（${f2(r * 100)}%、${wari(r)}）`; }
  else if (mode === 'base') { q = `${f2(p)}% が ${f2(c)} のとき、もとにする量は？`; a = p > 0 ? `もとにする量 ＝ 比べる量 ÷ 割合 ＝ ${f2(c)} ÷ ${f2(p / 100)} ＝ ${f2(b)}` : '割合が 0 では求められない'; }
  else { q = `${f2(b)} 円の ${f2(p)}% 引きのねだんは？`; a = `${f2(b)} × (1 − ${f2(p / 100)}) ＝ ${f2(b)} × ${f2(r)} ＝ ${f2(c)} 円（${f2(b - c)} 円安い）`; }
  $('calc').innerHTML = `${q}<br><b></b>`; hideable($('calc').querySelector('b'), a, hidden);
  redraw();
}
slider('bR', 'b', state, update, Math.round); slider('pR', 'p', state, update, (x) => Math.round(x * 2) / 2); slider('cR', 'c', state, update, Math.round);
$('modeSel').addEventListener('change', (e) => { state.mode = e.target.value; if (state.mode === 'off') state.p = Math.min(state.p, 100); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('percent', (v, { entered }) => {
  if (entered) { if (['cmp', 'rate', 'base', 'off'].includes(v.mode)) state.mode = v.mode; for (const k of ['b', 'p', 'c']) if (num(v[k]) !== null) state[k] = num(v[k]); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
