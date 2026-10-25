'use strict';

/*
 * 順列と円順列（数A (1) 場合の数）
 * nPr ＝ n! ÷ (n − r)!、円順列 (n − 1)!、じゅず順列 (n − 1)! ÷ 2（n ≧ 3）。
 * 小さい n では並べ方をすべて書き出し、回す（・裏返す）と重なるものを同じなかま（同じ色）にまとめる。なかまの代表は辞書順で最初のもの。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const NAMES = 'ABCDEFGH', COLS = ['#d0402b', '#1f7ad1', '#23885b', '#e2a23a', '#8a4fd1', '#e2703a', '#3aa3a3', '#a35a8a'];
const state = { mode: 'line', n: 4, r: 3, idx: 0, rot: 0, flip: false, anim: 0 };
const lesson = { answer: 'show', lock: false };
const fact = (k) => (k <= 1 ? 1 : k * fact(k - 1));
function perms(items, r) { if (r === 0) return [[]]; const out = []; items.forEach((x, i) => { for (const p of perms(items.filter((_, j) => j !== i), r - 1)) out.push([x, ...p]); }); return out; }
const r = () => (state.mode === 'line' ? state.r : state.n);
function canon(p) {
  if (state.mode === 'line') return p.join('');
  const vs = [];
  for (let k = 0; k < p.length; k++) { const q = [...p.slice(k), ...p.slice(0, k)]; vs.push(q.join('')); if (state.mode === 'bead') vs.push([q[0], ...q.slice(1).reverse()].join('')); }
  return vs.sort()[0];
}
let list = [];
function rebuild() { list = state.n <= 6 ? perms([...NAMES.slice(0, state.n)], r()) : []; if (state.idx >= list.length) state.idx = 0; }
function current() { return list[state.idx] || [...NAMES.slice(0, r())]; }

const cv = $('plane'), ctx = cv.getContext('2d');
function draw() {
  const rr = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = Math.max(1, rr.width * dpr); cv.height = Math.max(1, rr.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = rr.width, H = rr.height, p = current(), m = p.length;
  ctx.clearRect(0, 0, W, H);
  const person = (x, y, ch, s = 1) => { const i = NAMES.indexOf(ch); ctx.fillStyle = COLS[i]; ctx.beginPath(); ctx.arc(x, y, 22 * s, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `700 ${20 * s}px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ch, x, y + 1); };
  if (state.mode === 'line') {
    const gap = Math.min(90, (W - 60) / m);
    for (let k = 0; k < m; k++) { const x = W / 2 + (k - (m - 1) / 2) * gap; ctx.fillStyle = '#eef1f4'; ctx.fillRect(x - 30, H / 2 + 26, 60, 10); ctx.fillStyle = '#5b6672'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(`${k + 1} 番目`, x, H / 2 + 52); person(x, H / 2, p[k]); }
    const rest = [...NAMES.slice(0, state.n)].filter((c) => !p.includes(c));
    rest.forEach((c, k) => person(30 + k * 40, 30, c, 0.6));
    if (rest.length) { ctx.fillStyle = '#5b6672'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText('← 選ばれなかった人', 30 + rest.length * 40, 34); }
  } else {
    const R = Math.min(W, H) * 0.32, cx = W / 2, cy = H / 2, a0 = -Math.PI / 2 + (state.rot + state.anim) * (2 * Math.PI / m);
    ctx.fillStyle = '#f3e8d4'; ctx.beginPath(); ctx.arc(cx, cy, R * 0.62, 0, Math.PI * 2); ctx.fill();
    for (let k = 0; k < m; k++) { const kk = state.flip ? (m - k) % m : k, a = a0 + kk * (2 * Math.PI / m); person(cx + Math.cos(a) * R, cy + Math.sin(a) * R, p[k]); }
    ctx.fillStyle = '#5b6672'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(state.mode === 'bead' ? 'じゅず（裏返しても同じ）' : '円いテーブル（回しても同じ）', cx, cy);
  }
}
const redraw = redrawer(draw);

function update() {
  const hidden = lesson.answer !== 'show', n = state.n, R = r();
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('nR').value = n; $('nV').textContent = n; $('rRow').hidden = state.mode !== 'line';
  $('rR').max = n; if (state.r > n) state.r = n; $('rR').value = state.r; $('rV').textContent = state.r;
  $('nR').disabled = $('rR').disabled = lesson.lock;
  $('rotBtn').hidden = state.mode === 'line'; $('flipBtn').hidden = state.mode !== 'bead';
  const cur = current(), key = canon(cur), groups = new Map();
  list.forEach((p, i) => { const k = canon(p); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(i); });
  $('list').innerHTML = list.length ? list.map((p, i) => `<span class="${i === state.idx ? 'cur' : canon(p) === key && state.mode !== 'line' ? 'same' : ''}" data-i="${i}">${p.join('')}</span>`).join('') : '（数が多いので書き出しません）';
  $('list').querySelectorAll('span').forEach((s) => s.addEventListener('click', () => { state.idx = Number(s.dataset.i); state.rot = 0; state.flip = false; update(); }));
  const nPr = fact(n) / fact(n - R);
  let html = `書き出した並べ方：${list.length || nPr} 通り（${state.idx + 1} 番目を表示）<br>`;
  if (state.mode === 'line') html += `<sub>${n}</sub>P<sub>${R}</sub> ＝ ${Array.from({ length: R }, (_, i) => n - i).join(' × ')} ＝ <b></b>`;
  else if (state.mode === 'circle') html += `同じなかま（回すと重なる）：${n} 個ずつ → ${n}! ÷ ${n} ＝ (${n} − 1)! ＝ <b></b><br>なかまの数：<span></span>`;
  else html += `同じなかま（回す・裏返す）：${n >= 3 ? 2 * n : n} 個ずつ → (${n} − 1)! ÷ 2 ＝ <b></b><br>なかまの数：<span></span>`;
  $('calc').innerHTML = html;
  const ans = state.mode === 'line' ? nPr : state.mode === 'circle' ? fact(n - 1) : n >= 3 ? fact(n - 1) / 2 : 1;
  hideable($('calc').querySelector('b'), `${ans} 通り`, hidden);
  if ($('calc').querySelector('span')) hideable($('calc').querySelector('span'), `${groups.size || ans} 種類`, hidden);
  redraw();
}
let animating = false;
function animate(to) { if (animating) return; animating = true; const start = performance.now(); const step = (now) => { const t = Math.min(1, (now - start) / 500); state.anim = t * to; draw(); if (t < 1) requestAnimationFrame(step); else { state.anim = 0; state.rot += to; animating = false; update(); } }; requestAnimationFrame(step); }
$('nextBtn').addEventListener('click', () => { state.idx = (state.idx + 1) % Math.max(1, list.length); state.rot = 0; state.flip = false; update(); });
$('prevBtn').addEventListener('click', () => { state.idx = (state.idx - 1 + Math.max(1, list.length)) % Math.max(1, list.length); state.rot = 0; state.flip = false; update(); });
$('rotBtn').addEventListener('click', () => animate(1));
$('flipBtn').addEventListener('click', () => { state.flip = !state.flip; update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.idx = 0; state.rot = 0; rebuild(); update(); }));
$('nR').addEventListener('input', (e) => { state.n = Number(e.target.value); rebuild(); update(); });
$('rR').addEventListener('input', (e) => { state.r = Number(e.target.value); rebuild(); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
rebuild(); update();

window.Steps.init('permutations', (v, { entered }) => {
  if (entered) {
    if (['line', 'circle', 'bead'].includes(v.mode)) state.mode = v.mode;
    const n = Number(v.n), rr = Number(v.r);
    if (v.n !== null && v.n !== '' && Number.isFinite(n)) state.n = Math.max(2, Math.min(8, Math.round(n)));
    if (v.r !== null && v.r !== '' && Number.isFinite(rr)) state.r = Math.max(1, Math.min(state.n, Math.round(rr)));
    state.idx = 0; state.rot = 0; state.flip = false; rebuild();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
