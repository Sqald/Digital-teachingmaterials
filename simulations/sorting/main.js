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
 * 整列のアルゴリズム（情報Ⅰ (3)）
 * 各アルゴリズムを実行して「手順のリスト」（比較・交換・確定）をつくり、1 手ずつ再生する。
 * hand：となりの 2 本をクリックで交換（交換回数を数える）。表には同じデータでの各アルゴリズムの回数をならべる。
 */

const state = { n: 10, base: [], alg: 'bubble', k: 0, running: false, hand: [], handSwaps: 0, sel: -1 };
const lesson = { answer: 'show', lock: false };
function trace(alg, a0) {
  const a = [...a0], ev = [], done = new Set(); let cmp = 0, sw = 0;
  const C = (i, j) => { cmp++; ev.push({ t: 'cmp', i, j, a: [...a], cmp, sw, done: [...done] }); return a[i] > a[j]; };
  const S = (i, j) => { [a[i], a[j]] = [a[j], a[i]]; sw++; ev.push({ t: 'swp', i, j, a: [...a], cmp, sw, done: [...done] }); };
  const D = (i) => { done.add(i); };
  if (alg === 'bubble') { for (let e = a.length - 1; e > 0; e--) { for (let i = 0; i < e; i++) if (C(i, i + 1)) S(i, i + 1); D(e); } D(0); }
  else if (alg === 'select') { for (let s = 0; s < a.length - 1; s++) { let m = s; for (let i = s + 1; i < a.length; i++) if (C(m, i)) m = i; if (m !== s) S(s, m); D(s); } D(a.length - 1); }
  else if (alg === 'insert') { for (let s = 1; s < a.length; s++) { let i = s; while (i > 0 && C(i - 1, i)) { S(i - 1, i); i--; } } for (let i = 0; i < a.length; i++) D(i); }
  else if (alg === 'quick') { const q = (lo, hi) => { if (lo >= hi) { if (lo === hi) D(lo); return; } const p = hi; let s = lo; for (let i = lo; i < hi; i++) if (!C(i, p)) { if (i !== s) S(i, s); s++; } if (s !== hi) S(s, hi); D(s); q(lo, s - 1); q(s + 1, hi); }; q(0, a.length - 1); }
  ev.push({ t: 'end', a: [...a], cmp, sw, done: a.map((_, i) => i) });
  return ev;
}
const shuffle = (n) => { const a = Array.from({ length: n }, (_, i) => i + 1); for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
let EV = [], geo = null;
function rebuild() { EV = state.alg === 'hand' ? [] : trace(state.alg, state.base); state.k = 0; state.hand = [...state.base]; state.handSwaps = 0; state.sel = -1; }
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), hand = state.alg === 'hand', e = hand ? null : state.k ? EV[state.k - 1] : null, a = hand ? state.hand : e ? e.a : state.base, n = a.length, bw = (W - 40) / n, U = (H - 70) / Math.max(...a), done = new Set(e ? e.done : []);
  geo = { bw };
  a.forEach((v, i) => { const x = 20 + i * bw, h = v * U, hl = e && (e.i === i || e.j === i); ctx.fillStyle = hand ? (state.sel === i ? COLORS.red : 'rgba(31,122,209,0.6)') : hl ? (e.t === 'swp' ? COLORS.red : '#e8b830') : done.has(i) ? 'rgba(46,158,91,0.65)' : 'rgba(31,122,209,0.55)'; ctx.fillRect(x + 3, H - 40 - h, bw - 6, h); ctx.fillStyle = '#1f2933'; ctx.font = `700 ${Math.min(14, bw * 0.4)}px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(String(v), x + bw / 2, H - 24); });
  ctx.fillStyle = '#1f2933'; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'left';
  const sorted = a.every((v, i) => i === 0 || a[i - 1] <= v);
  ctx.fillText(hand ? (sorted ? `そろった！ 交換 ${state.handSwaps} 回` : 'となりあう 2 本をつづけてクリックすると交換') : !e ? '「1 手すすめる」で始めよう（黄：くらべる、赤：交換、緑：位置が決まった）' : e.t === 'end' ? `完了：くらべた ${e.cmp} 回・交換 ${e.sw} 回` : `${e.t === 'cmp' ? `${a[e.i]} と ${a[e.j]} をくらべる` : `${a[e.j]} と ${a[e.i]} を交換`}`, 12, 20);
  if (!hand && e && !hidden) { ctx.textAlign = 'right'; ctx.fillText(`くらべた ${e.cmp} 回・交換 ${e.sw} 回`, W - 12, 20); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', hand = state.alg === 'hand';
  $('algSel').value = state.alg; $('algSel').disabled = lesson.lock; $('nR').value = state.n; $('nV').textContent = state.n; $('nR').disabled = lesson.lock;
  $('stepBtn').hidden = $('runBtn').hidden = $('prevBtn').hidden = hand; $('stepBtn').disabled = state.k >= EV.length; $('prevBtn').disabled = state.k <= 0; $('runBtn').textContent = state.running ? '❚❚ とめる' : '▶ 自動';
  const names = { bubble: 'バブル', select: '選択', insert: '挿入', quick: 'クイック' }, end = !hand && state.k >= EV.length;
  $('tbl').innerHTML = `<tr><th>方法</th><th>くらべた回数</th><th>交換</th></tr>${Object.keys(names).map((k) => { const t = trace(k, state.base).at(-1); return `<tr${k === state.alg ? ' style="background:#fff3c4"' : ''}><td>${names[k]}</td><td data-c="${k}"></td><td data-s="${k}"></td></tr>`; }).join('')}`;
  for (const k of Object.keys(names)) { const t = trace(k, state.base).at(-1), h = hidden && !(k === state.alg && end); hideable($('tbl').querySelector(`[data-c="${k}"]`), String(t.cmp), h); hideable($('tbl').querySelector(`[data-s="${k}"]`), String(t.sw), h); }
  const n = state.n; $('calc').innerHTML = `${n} こを並べる<br>バブル・選択のくらべる回数：<b></b>`; hideable($('calc').querySelector('b'), `(${n} − 1) ＋ … ＋ 1 ＝ ${(n * (n - 1)) / 2} 回（データが 2 倍で約 4 倍）`, hidden);
  redraw();
}
let timer = null;
const run = () => { if (state.running) { clearInterval(timer); state.running = false; } else { state.running = true; timer = setInterval(() => { if (state.k >= EV.length) { clearInterval(timer); state.running = false; } else state.k++; update(); }, Math.max(40, 2400 / Math.max(1, EV.length))); } update(); };
cv.addEventListener('click', (e) => { if (state.alg !== 'hand' || !geo) return; const r = cv.getBoundingClientRect(), i = Math.floor((e.clientX - r.left - 20) / geo.bw); if (i < 0 || i >= state.n) return; if (state.sel < 0) state.sel = i; else { if (Math.abs(state.sel - i) === 1) { const a = state.hand; [a[state.sel], a[i]] = [a[i], a[state.sel]]; state.handSwaps++; } state.sel = -1; } update(); });
$('algSel').addEventListener('change', (e) => { state.alg = e.target.value; if (state.running) run(); rebuild(); update(); });
$('shufBtn').addEventListener('click', () => { if (state.running) run(); state.base = shuffle(state.n); rebuild(); update(); });
$('stepBtn').addEventListener('click', () => { state.k = Math.min(EV.length, state.k + 1); update(); });
$('prevBtn').addEventListener('click', () => { state.k = Math.max(0, state.k - 1); update(); });
$('runBtn').addEventListener('click', run);
slider('nR', 'n', state, () => { if (state.running) run(); state.base = shuffle(state.n); rebuild(); update(); }, Math.round);
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
state.base = [6, 3, 9, 1, 8, 2, 10, 5, 7, 4]; rebuild(); update();

window.Steps.init('sorting', (v, { entered }) => {
  if (entered) { if (['hand', 'bubble', 'select', 'insert', 'quick'].includes(v.alg)) state.alg = v.alg; if (v.data) { const a = String(v.data).split(/[,、\s]+/).map(Number).filter((x) => Number.isFinite(x) && x > 0); if (a.length >= 3) { state.base = a.slice(0, 20); state.n = state.base.length; } } else if (num(v.n) !== null) { state.n = Math.max(4, Math.min(20, Math.round(num(v.n)))); state.base = shuffle(state.n); } if (state.running) run(); rebuild(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
