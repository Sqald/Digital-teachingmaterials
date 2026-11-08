'use strict';

/*
 * 答えを見せずに知っていると証明する（ゼロ知識証明）。ほら穴のたとえ（だます確率 1/2 ずつ）と、3 色ぬりの対話証明（毎回色を入れかえ、SHA-256 のハッシュで約束し、選んだ線の両はしだけ開く）を本当に行う。
 */
const { $, canvas, seg, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const { sha256, hex } = window.Crypt;
const V = [[0.15, 0.3], [0.4, 0.12], [0.65, 0.3], [0.85, 0.55], [0.55, 0.8], [0.25, 0.75]], E = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [0, 2], [2, 4], [1, 5]];
const GOOD = [0, 1, 2, 0, 1, 2], BAD = [0, 1, 2, 0, 1, 1];
const CC = ['#e8694a', '#23885b', '#1f7ad1'], CN = ['赤', '緑', '青'];
const state = { mode: 'cave', know: true, n: 0, caught: 0, last: null, seed: 1 };
const lesson = { answer: 'show' };
const cv = $('cv');
let R = rng(state.seed);
function caveRound(ask) {
  const went = R() < 0.5 ? 'A' : 'B', out = state.know ? ask : went === ask ? ask : null;
  state.n++; if (!out) state.caught++;
  state.last = { mode: 'cave', ask, went, out };
}
function graphRound(ei) {
  const col = state.know ? GOOD : BAD, perm = R.shuffle([0, 1, 2]), c = col.map((x) => perm[x]), nonce = c.map(() => hex(Uint8Array.from({ length: 4 }, () => R.int(256)))), com = c.map((x, i) => hex(sha256(`${CN[x]}|${nonce[i]}`)).slice(0, 16));
  const e = ei === undefined ? R.int(E.length) : ei, [u, w] = E[e], bad = c[u] === c[w];
  state.n++; if (bad) state.caught++;
  state.last = { mode: 'graph', c, nonce, com, e, u, w, bad };
}
function draw() {
  const { ctx, W, H } = canvas(cv), L = state.last;
  if (state.mode === 'cave') {
    const cx = W / 2, top = H * 0.12, bot = H * 0.85, r = Math.min(W * 0.35, (bot - top) * 0.9);
    ctx.strokeStyle = '#9aa5b1'; ctx.lineWidth = 34; ctx.beginPath(); ctx.moveTo(cx - r, bot); ctx.lineTo(cx - r, top + r); ctx.arc(cx, top + r, r, Math.PI, 0); ctx.lineTo(cx + r, bot); ctx.stroke(); ctx.lineWidth = 1;
    ctx.fillStyle = '#e2703a'; ctx.fillRect(cx - 8, top - 18, 16, 36); ctx.fillStyle = COLORS.ink; ctx.font = '700 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('合い言葉のとびら', cx, top - 26);
    ctx.fillText('A の道', cx - r, bot + 18); ctx.fillText('B の道', cx + r, bot + 18); ctx.fillText('入り口（あなたはここで待つ）', cx, bot + 4);
    if (L) { const x = L.out ? (L.out === 'A' ? cx - r : cx + r) : (L.went === 'A' ? cx - r : cx + r), y = L.out ? bot - 20 : top + r * 0.6; ctx.fillStyle = L.out ? COLORS.main : '#c0392b'; ctx.beginPath(); ctx.arc(x, y, 12, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText('ペ', x, y + 4); }
    return;
  }
  const X = (p) => 30 + p[0] * (W - 60), Y = (p) => 20 + p[1] * (H - 40);
  E.forEach(([a, b], k) => { const sel = L && L.mode === 'graph' && L.e === k; ctx.strokeStyle = sel ? (L.bad ? '#c0392b' : '#23885b') : '#9aa5b1'; ctx.lineWidth = sel ? 5 : 2.5; ctx.beginPath(); ctx.moveTo(X(V[a]), Y(V[a])); ctx.lineTo(X(V[b]), Y(V[b])); ctx.stroke(); });
  ctx.lineWidth = 1;
  V.forEach((p, i) => { const open = L && L.mode === 'graph' && (i === L.u || i === L.w); ctx.fillStyle = open ? CC[L.c[i]] : '#3b4652'; ctx.beginPath(); ctx.arc(X(p), Y(p), 16, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '700 12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(open ? CN[L.c[i]] : '？', X(p), Y(p)); });
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', L = state.last, pCheat = state.mode === 'cave' ? 0.5 : 1 - 1 / E.length;
  $('caveRow').hidden = state.mode !== 'cave'; $('graphRow').hidden = state.mode !== 'graph'; $('commitPanel').hidden = state.mode !== 'graph';
  $('sN').textContent = `${state.n} 回`; $('sCaught').textContent = `${state.caught} 回`; $('sCaught').className = `v ${state.caught ? 'bad' : ''}`;
  $('msg').innerHTML = !L ? (state.mode === 'cave' ? 'ペギーは道に入った。どちらから出てきてほしいか言おう。' : '色はふうとうに入っている。線を選んで、両はしだけ開けてもらおう。') : L.mode === 'cave' ? (L.out ? `<span class="pill ok">成功</span> ペギーは ${L.out} から出てきた。${hide ? '' : `（入ったのは ${L.went} の道${L.went !== L.ask ? '。とびらを通った' : ''}）`}` : `<span class="pill warn">見破った！</span> ${L.ask} から出られなかった。合い言葉を知らない。`) : L.bad ? `<span class="pill warn">見破った！</span> 線の両はしが同じ ${CN[L.c[L.u]]}。正しい色ぬりではない。` : `<span class="pill ok">成功</span> 両はしは ${CN[L.c[L.u]]} と ${CN[L.c[L.w]]} でちがう色。ほかの点の色はわからない。`;
  $('calc').innerHTML = hide ? 'うそつきが n 回続けてごまかせる確率は？ 予想してから開こう。' : `うそつきが 1 回ごまかせる確率 ＝ ${state.mode === 'cave' ? '1/2' : `${E.length - 1}/${E.length}（悪い線を選ばれない）`}<br>${state.n} 回続けてごまかせる確率 ＝ (${pCheat.toFixed(3)})<sup>${state.n}</sup> ＝ <b>${(pCheat ** state.n * 100).toPrecision(3)}%</b><br>${state.mode === 'cave' ? '20 回なら 約 0.0000954%（約 100 万分の 1）' : `ごまかせる確率を 1% 以下にするには ${Math.ceil(Math.log(0.01) / Math.log(pCheat))} 回`}`;
  if (L && L.mode === 'graph') $('commit').innerHTML = V.map((_, i) => `点 ${i + 1}：${L.com[i]}${i === L.u || i === L.w ? ` ← 開けると「${CN[L.c[i]]}|${L.nonce[i]}」→ ハッシュが一致` : ''}`).join('<br>');
  else $('commit').textContent = '線を調べると、点ごとのハッシュ（ふうとう）が出る。';
  redraw();
}
document.querySelectorAll('[data-ask]').forEach((b) => b.addEventListener('click', () => { caveRound(b.dataset.ask); render(); }));
$('edgeBtn').addEventListener('click', () => { graphRound(); render(); });
cv.addEventListener('pointerdown', (e) => { if (state.mode !== 'graph') return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, W = r.width, H = r.height, X = (p) => 30 + p[0] * (W - 60), Y = (p) => 20 + p[1] * (H - 40); let best = -1, bd = 18; E.forEach(([a, b], k) => { const ax = X(V[a]), ay = Y(V[a]), bx = X(V[b]), by = Y(V[b]), t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2))), d = Math.hypot(x - (ax + t * (bx - ax)), y - (ay + t * (by - ay))); if (d < bd) { bd = d; best = k; } }); if (best >= 0) { graphRound(best); render(); } });
$('autoBtn').addEventListener('click', () => { for (let i = 0; i < 20; i++) { if (state.mode === 'cave') caveRound(R() < 0.5 ? 'A' : 'B'); else graphRound(); } render(); });
function reset() { state.n = 0; state.caught = 0; state.last = null; R = rng(++state.seed); render(); }
$('resetBtn').addEventListener('click', reset);
const setMode = seg('modeSeg', (v) => { state.mode = v; reset(); });
const setKnow = seg('knowSeg', (v) => { state.know = v === '1'; reset(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('zero-knowledge', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.mode) { state.mode = v.mode; setMode(v.mode); } if (v.know) { state.know = v.know === 'yes'; setKnow(state.know ? '1' : '0'); } reset(); }
  render();
});
