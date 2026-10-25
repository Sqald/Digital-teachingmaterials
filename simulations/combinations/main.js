'use strict';

/*
 * 組合せとパスカルの三角形（数A (1) 場合の数）
 * nCr ＝ nPr ÷ r! ＝ n! ÷ (r! (n − r)!)。パスカルの三角形の n 段目 r 番目（0 から数える）が nCr。
 * nCr ＝ (n−1)C(r−1) ＋ (n−1)C(r)。n ≦ 6 では、並べ方 nPr を同じ組合せごとにまとめて表示する。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { n: 5, r: 2 };
const lesson = { answer: 'show', lock: false };
const C = (n, r) => { if (r < 0 || r > n) return 0; let v = 1; for (let i = 1; i <= r; i++) v = (v * (n - r + i)) / i; return Math.round(v); };
const fact = (k) => (k <= 1 ? 1 : k * fact(k - 1));
const NAMES = 'ABCDEF';
const ROWS = 12;
const cv = $('plane'), ctx = cv.getContext('2d');
let cells = [];
function draw() {
  const rr = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = Math.max(1, rr.width * dpr); cv.height = Math.max(1, rr.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = rr.width, H = rr.height, hidden = lesson.answer !== 'show', dy = Math.max(1, (H - 20) / (ROWS + 1)), dx = Math.max(1, Math.min(W / (ROWS + 2), dy * 1.25));
  ctx.clearRect(0, 0, W, H); cells = [];
  for (let n = 0; n <= ROWS; n++) for (let r = 0; r <= n; r++) {
    const x = W / 2 + (r - n / 2) * dx, y = 14 + dy * (n + 0.5);
    const sel = n === state.n && r === state.r, par = n === state.n - 1 && (r === state.r - 1 || r === state.r);
    ctx.fillStyle = sel ? '#e2703a' : par ? '#cfe2f6' : '#f4f6f8';
    ctx.beginPath(); ctx.arc(x, y, Math.min(dx, dy) * 0.46, 0, Math.PI * 2); ctx.fill();
    const v = C(n, r);
    ctx.fillStyle = sel ? '#fff' : '#1f2933'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `${sel ? '700 ' : ''}${Math.min(14, dx * (v > 99 ? 0.3 : 0.4))}px ${Plot.FONT}`;
    ctx.fillText(sel && hidden ? '？' : String(v), x, y + 1);
    cells.push({ n, r, x, y, rad: Math.min(dx, dy) * 0.46 });
    if (par && state.n > 0) { ctx.strokeStyle = '#1f7ad1'; ctx.lineWidth = 2; const xs = W / 2 + (state.r - state.n / 2) * dx, ys = 14 + dy * (state.n + 0.5); ctx.beginPath(); ctx.moveTo(x, y + 8); ctx.lineTo(xs, ys - 8); ctx.stroke(); }
  }
  ctx.fillStyle = '#5b6672'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'left';
  for (let n = 0; n <= ROWS; n += 2) ctx.fillText(`n＝${n}`, 4, 14 + dy * (n + 0.5) + 4);
}
const redraw = redrawer(draw);

function combos(items, r) { if (r === 0) return [[]]; if (items.length < r) return []; const [h, ...t] = items; return [...combos(t, r - 1).map((c) => [h, ...c]), ...combos(t, r)]; }
function perms(items) { if (items.length <= 1) return [items]; return items.flatMap((x, i) => perms(items.filter((_, j) => j !== i)).map((p) => [x, ...p])); }
function update() {
  const hidden = lesson.answer !== 'show', { n } = state;
  if (state.r > n) state.r = n;
  $('nR').value = n; $('rR').max = n; $('rR').value = state.r; $('nV').textContent = n; $('rV').textContent = state.r;
  $('nR').disabled = $('rR').disabled = lesson.lock;
  const r = state.r, nPr = fact(n) / fact(n - r), v = C(n, r);
  $('calc').innerHTML = `<sub>${n}</sub>C<sub>${r}</sub> ＝ <sub>${n}</sub>P<sub>${r}</sub> ÷ ${r}! ＝ ${nPr} ÷ ${fact(r)} ＝ <b></b><br>${n > 0 && r > 0 && r < n ? `<sub>${n - 1}</sub>C<sub>${r - 1}</sub> ＋ <sub>${n - 1}</sub>C<sub>${r}</sub> ＝ ${C(n - 1, r - 1)} ＋ ${C(n - 1, r)} ＝ <span></span><br>` : ''}<sub>${n}</sub>C<sub>${n - r}</sub> ＝ ${C(n, n - r)}（選ばない ${n - r} 個を決めても同じ）`;
  hideable($('calc').querySelector('b'), String(v), hidden);
  if ($('calc').querySelector('span')) hideable($('calc').querySelector('span'), String(v), hidden);
  if (n <= 6 && n >= 1 && r >= 1) {
    const cs = combos([...NAMES.slice(0, n)], r);
    $('gLabel').textContent = `${n} 個から ${r} 個を並べる ${nPr} 通りを、同じ組合せごとにまとめると ${cs.length} 組（1 組に ${fact(r)} 通りずつ）`;
    $('groups').innerHTML = cs.map((c) => `<div><b>{${c.join(', ')}}</b>　${perms(c).map((p) => p.join('')).join(' ')}</div>`).join('');
    if (hidden) $('groups').innerHTML = cs.slice(0, 2).map((c) => `<div><b>{${c.join(', ')}}</b>　${perms(c).map((p) => p.join('')).join(' ')}</div>`).join('') + '<div>…</div>';
  } else { $('gLabel').textContent = 'n を 6 以下、r を 1 以上にすると、並べ方を組合せごとにまとめて表示します'; $('groups').innerHTML = ''; }
  redraw();
}
$('nR').addEventListener('input', (e) => { state.n = Number(e.target.value); update(); });
$('rR').addEventListener('input', (e) => { state.r = Number(e.target.value); update(); });
cv.addEventListener('pointerdown', (e) => { if (lesson.lock) return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; const c = cells.find((q) => Math.hypot(q.x - x, q.y - y) < q.rad); if (c) { state.n = c.n; state.r = c.r; update(); } });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('combinations', (v, { entered }) => {
  if (entered) {
    const n = Number(v.n), r = Number(v.r);
    if (v.n !== null && v.n !== '' && Number.isFinite(n)) state.n = Math.max(0, Math.min(12, Math.round(n)));
    if (v.r !== null && v.r !== '' && Number.isFinite(r)) state.r = Math.max(0, Math.min(state.n, Math.round(r)));
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
