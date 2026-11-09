'use strict';

/*
 * 回転する暗号機（エニグマ型）。教材用に作った 3 枚の円板（乱数の置換）と反射板（ペアの入れかえ）で、キーを押すたびに右の円板を回し（くり上がりつき）、行き・反射・帰りの置換を本当に計算する。歴史的なエニグマの配線とはちがう。
 */
const { $, canvas, rng, num, esc } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const ROT = (() => { const R = rng(1918); return [0, 1, 2].map(() => R.shuffle([...Array(26).keys()])); })();
const INV = ROT.map((r) => { const v = Array(26); r.forEach((x, i) => { v[x] = i; }); return v; });
const REF = (() => { const R = rng(1932), p = R.shuffle([...Array(26).keys()]), m = Array(26); for (let i = 0; i < 26; i += 2) { m[p[i]] = p[i + 1]; m[p[i + 1]] = p[i]; } return m; })();
const state = { pos: [0, 0, 0], start: [0, 0, 0], inT: '', outT: '', last: null };
const lesson = { answer: 'show' };
const cv = $('cv'), cv2 = $('cv2');
const md = (x) => ((x % 26) + 26) % 26;
function step() { state.pos[2] = md(state.pos[2] + 1); if (state.pos[2] === 0) { state.pos[1] = md(state.pos[1] + 1); if (state.pos[1] === 0) state.pos[0] = md(state.pos[0] + 1); } }
function through(c) {
  const path = [c]; let x = c;
  for (let r = 2; r >= 0; r--) { x = md(ROT[r][md(x + state.pos[r])] - state.pos[r]); path.push(x); }
  x = REF[x]; path.push(x);
  for (let r = 0; r <= 2; r++) { x = md(INV[r][md(x + state.pos[r])] - state.pos[r]); path.push(x); }
  return { out: x, path };
}
function press(ch) { const c = A.indexOf(ch); if (c < 0) return; step(); const r = through(c); state.inT += ch; state.outT += A[r.out]; state.last = { c, ...r }; }
function draw() {
  const { ctx, W, H } = canvas(cv), L = state.last, cols = [W * 0.12, W * 0.32, W * 0.52, W * 0.72, W * 0.9], names = ['キー／ランプ', '右の円板', '真ん中', '左の円板', '反射板'];
  ctx.font = '700 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = COLORS.ink;
  names.forEach((n, i) => { ctx.fillText(n, cols[i], 14); if (i >= 1 && i <= 3) { ctx.fillStyle = '#eef5fc'; ctx.strokeStyle = '#1f7ad1'; ctx.beginPath(); ctx.roundRect?.(cols[i] - 26, 22, 52, H - 30, 8); ctx.fill(); ctx.stroke(); ctx.fillStyle = COLORS.warm; ctx.font = '700 20px ui-monospace, monospace'; ctx.fillText(A[state.pos[3 - i]], cols[i], H / 2 + 7); ctx.font = '700 12px sans-serif'; ctx.fillStyle = COLORS.ink; } });
  if (!L || lesson.answer !== 'show') return;
  const ys = (k) => 34 + (k / 25) * (H - 50), go = [0, 1, 2, 3, 4], back = [4, 3, 2, 1, 0];
  ctx.lineWidth = 2.5; ctx.strokeStyle = COLORS.main; ctx.beginPath(); go.forEach((ci, j) => { const y = ys(L.path[j]); if (j) ctx.lineTo(cols[ci], y); else ctx.moveTo(cols[ci], y); }); ctx.stroke();
  ctx.strokeStyle = COLORS.warm; ctx.beginPath(); back.forEach((ci, j) => { const y = ys(L.path[4 + j]); if (j) ctx.lineTo(cols[ci], y); else ctx.moveTo(cols[ci], y); }); ctx.stroke(); ctx.lineWidth = 1;
  ctx.fillStyle = COLORS.ink; ctx.font = '700 13px ui-monospace, monospace'; ctx.fillText(`${A[L.c]} →`, cols[0] - 30, ys(L.c) + 4); ctx.fillText(`→ ${A[L.out]}`, cols[0] - 30, ys(L.out) + 4);
}
function drawFreq() {
  const { ctx, W, H } = canvas(cv2), cnt = Array(26).fill(0); [...state.outT].forEach((c) => { cnt[A.indexOf(c)]++; }); const mx = Math.max(1, ...cnt), bw = (W - 10) / 26;
  cnt.forEach((v, i) => { const h = (v / mx) * (H - 22); ctx.fillStyle = COLORS.main; ctx.fillRect(5 + i * bw + 1, H - 14 - h, bw - 2, h); ctx.fillStyle = '#5b6672'; ctx.font = '9px ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.fillText(A[i], 5 + (i + 0.5) * bw, H - 3); });
}
const redraw = redrawer(() => { draw(); drawFreq(); });
function render() {
  const hide = lesson.answer !== 'show';
  ['p0', 'p1', 'p2'].forEach((id, i) => { $(id).value = state.pos[i]; });
  $('lamps').innerHTML = [...A].map((c, i) => `<span class="${state.last && state.last.out === i && !hide ? 'on' : ''}">${c}</span>`).join('');
  $('inT').textContent = state.inT || '—'; $('outT').textContent = hide ? '？' : state.outT || '—';
  const L = state.last;
  $('calc').innerHTML = `今の円板の位置：${state.pos.map((p) => A[p]).join(' ')}（はじめ ${state.start.map((p) => A[p]).join(' ')}）<br>${L && !hide ? `${A[L.c]} → ${L.path.slice(1, 4).map((x) => A[x]).join(' → ')} → 反射 ${A[L.path[4]]} → ${L.path.slice(5).map((x) => A[x]).join(' → ')}<br>` : ''}円板の位置の組み合わせ ＝ 26 × 26 × 26 ＝ 17,576 通り<br><span class="note">もどすには：円板をはじめの位置にして、暗号の文字を打つ</span>`;
  const same = [...state.inT].some((c, i) => c === state.outT[i]);
  $('freqNote').textContent = state.outT.length ? `${state.outT.length} 文字。${same ? '' : '打った文字と同じ文字は 1 回も出ていない（反射板の弱点）。'}` : '';
  redraw();
}
['p0', 'p1', 'p2'].forEach((id, i) => { $(id).innerHTML = [...A].map((c, k) => `<option value="${k}">${c}</option>`).join(''); $(id).addEventListener('change', (e) => { state.pos[i] = Number(e.target.value); state.start = state.pos.slice(); render(); }); });
$('kb').innerHTML = [...A].map((c) => `<button class="btn" data-k="${c}">${c}</button>`).join('');
$('kb').addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) { press(b.dataset.k); render(); } });
document.addEventListener('keydown', (e) => { if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) return; const k = e.key.toUpperCase(); if (k.length === 1 && A.includes(k)) { press(k); render(); } });
$('resetBtn').addEventListener('click', () => { state.pos = state.start.slice(); state.last = null; render(); });
$('typeBtn').addEventListener('click', () => { [...$('msgIn').value.toUpperCase()].forEach(press); render(); });
$('clrBtn').addEventListener('click', () => { state.inT = ''; state.outT = ''; state.last = null; render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('rotor-cipher', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.key && /^[A-Za-z]{3}$/.test(v.key)) { state.pos = [...v.key.toUpperCase()].map((c) => A.indexOf(c)); state.start = state.pos.slice(); } if (v.clear) { state.inT = ''; state.outT = ''; state.last = null; } if (v.msg) $('msgIn').value = v.msg; }
  render();
});
