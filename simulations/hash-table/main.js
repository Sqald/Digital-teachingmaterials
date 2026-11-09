'use strict';

/*
 * ハッシュ表と衝突。h(k) ＝ k mod m で、チェイン法と線形探査のオープンアドレス法で本当にしまい・探し、見た場所（比較の回数）を数える。成功探索の平均比較回数を、理論（チェイン：1＋α/2、線形探査：(1＋1/(1−α))/2）とくらべる。
 */
const { $, canvas, seg, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const state = { mode: 'chain', m: 11, keys: [15, 22, 31, 4, 26], last: null, seed: 1 };
const lesson = { answer: 'show' };
const cv = $('cv');
const h = (k) => ((k % state.m) + state.m) % state.m;
function build() {
  const T = state.mode === 'chain' ? Array.from({ length: state.m }, () => []) : Array(state.m).fill(null); let coll = 0; const cost = new Map(), drop = [];
  state.keys.forEach((k) => { const i = h(k); if (state.mode === 'chain') { if (T[i].length) coll++; T[i].push(k); cost.set(k, T[i].length); } else { let j = i, n = 1; while (T[j] !== null && n <= state.m) { j = (j + 1) % state.m; n++; } if (n > state.m) { drop.push(k); return; } if (n > 1) coll++; T[j] = k; cost.set(k, n); } });
  return { T, coll, cost, drop };
}
function find(B, k) { const i = h(k), path = []; if (state.mode === 'chain') { const L = B.T[i]; for (let n = 0; n < L.length; n++) { path.push([i, n]); if (L[n] === k) return { ok: true, path }; } return { ok: false, path, i }; } let j = i; for (let n = 0; n < state.m; n++) { path.push([j]); if (B.T[j] === null) return { ok: false, path }; if (B.T[j] === k) return { ok: true, path }; j = (j + 1) % state.m; } return { ok: false, path }; }
let B = null;
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', L = 40, R = W - 10, T = 10, Bt = H - 22, mxY = 6, X = (a) => L + a * (R - L), Y = (v) => Bt - ((Math.min(mxY, v) - 1) / (mxY - 1)) * (Bt - T);
  ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(L, T); ctx.lineTo(L, Bt); ctx.lineTo(R, Bt); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; [1, 2, 4, 6].forEach((v) => ctx.fillText(`${v} 回`, L - 3, Y(v) + 3)); ctx.textAlign = 'center'; [0, 0.25, 0.5, 0.75, 1].forEach((a) => ctx.fillText(a, X(a), H - 8)); ctx.fillText('負荷率 α', X(0.5), H);
  const curve = (f, col, mx) => { ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i <= 200; i++) { const a = (i / 200) * mx; if (i) ctx.lineTo(X(a), Y(f(a))); else ctx.moveTo(X(a), Y(f(a))); } ctx.stroke(); ctx.lineWidth = 1; };
  curve((a) => 1 + a / 2, state.mode === 'chain' ? COLORS.main : '#c4ccd4', 1); curve((a) => (1 + 1 / (1 - a)) / 2, state.mode === 'open' ? COLORS.main : '#c4ccd4', 0.97);
  ctx.textAlign = 'left'; ctx.fillStyle = '#5b6672'; ctx.fillText('チェイン法 1＋α/2', X(0.62), Y(1.31) - 6); ctx.fillText('オープンアドレス法', X(0.7), Y(3.2));
  if (!hide && state.keys.length) { const st = stats(); ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.arc(X(Math.min(1, st.a)), Y(st.avg), 6, 0, 7); ctx.fill(); }
}
const redraw = redrawer(draw);
function stats() { const n = state.keys.length - B.drop.length, a = n / state.m, avg = n ? [...B.cost.values()].reduce((x, y) => x + y, 0) / n : 0; return { n, a, avg, th: state.mode === 'chain' ? 1 + a / 2 : a < 1 ? (1 + 1 / (1 - a)) / 2 : Infinity }; }
function render() {
  B = build(); const hide = lesson.answer !== 'show', S = stats(), last = state.last, hl = new Map();
  if (last) last.path.forEach((p, n) => hl.set(p.join(':'), n === last.path.length - 1 && last.ok ? 'hit' : 'probe'));
  $('ht').innerHTML = B.T.map((v, i) => `<div class="slot"><span class="ix">${i}</span>${state.mode === 'chain' ? (v.length ? v.map((k, n) => `${n ? '<span class="arrow">→</span>' : ''}<span class="cell ${hl.get(`${i}:${n}`) || ''}">${k}</span>`).join('') : `<span class="cell empty ${hl.get(`${i}:0`) || ''}">空</span>`) : `<span class="cell ${v === null ? 'empty' : ''} ${hl.get(`${i}`) || ''}">${v === null ? '空' : v}</span>${v !== null && h(v) !== i ? `<span class="arrow">（本当は ${h(v)} 番）</span>` : ''}`}</div>`).join('');
  $('mR').value = state.m; $('mV').textContent = state.m;
  $('sA').textContent = `${S.a.toFixed(2)}`; $('sS').textContent = hide ? '？' : `${S.avg.toFixed(2)} 回`; $('sC').textContent = `${B.coll} 回`;
  $('calc').innerHTML = hide ? '探す手間を予想してから開こう。' : `負荷率 ＝ しまった数 ÷ 表の大きさ ＝ ${S.n} ÷ ${state.m} ＝ ${S.a.toFixed(2)}<br>理論の平均 ＝ ${state.mode === 'chain' ? `1 ＋ α÷2 ＝ ${S.th.toFixed(2)}` : `(1 ＋ 1÷(1−α))÷2 ＝ ${Number.isFinite(S.th) ? S.th.toFixed(2) : '∞（満ぱい）'}`} 回、この表の実際 ${S.avg.toFixed(2)} 回<br>1 列にならべて順に探すと平均 ${((S.n + 1) / 2).toFixed(1)} 回${B.drop.length ? `<br><span style="color:#c0392b">表がいっぱいで ${B.drop.join('・')} がしまえない</span>` : ''}`;
  redraw();
}
function say(t) { $('msg').innerHTML = t; }
$('insBtn').addEventListener('click', () => { const k = num($('kIn').value); if (k === null || k < 0) return say('0 以上の整数を入れよう。'); const kk = Math.round(k); if (state.keys.includes(kk)) return say(`${kk} はもうしまってある。`); state.keys.push(kk); render(); const f = find(B, kk); state.last = f; say(`${kk} ÷ ${state.m} ＝ ${Math.floor(kk / state.m)} あまり <b>${h(kk)}</b> → ${h(kk)} 番${f.path.length > 1 ? `は使われていたので、${state.mode === 'chain' ? 'うしろにつなげた' : `${f.path[f.path.length - 1][0]} 番の空きへ`}（衝突）` : 'にしまった'}`); render(); });
$('findBtn').addEventListener('click', () => { const k = num($('kIn').value); if (k === null) return; const kk = Math.round(k), f = find(B, kk); state.last = f; render(); say(`${kk} → ${h(kk)} 番から探す：${f.path.length} か所見て、${f.ok ? '<b>見つかった</b>' : '<b>ない</b>（' + (state.mode === 'chain' ? 'リストの最後まで見た' : '空きに着いた') + '）'}`); });
$('rndBtn').addEventListener('click', () => { const R = rng(state.seed++ * 31); let n = 0; while (n < 5) { const k = R.int(100); if (!state.keys.includes(k)) { state.keys.push(k); n++; } } state.last = null; say('ランダムに 5 個しまった。'); render(); });
$('clrBtn').addEventListener('click', () => { state.keys = []; state.last = null; say(''); render(); });
const setMode = seg('mSeg', (v) => { state.mode = v; state.last = null; render(); });
$('mR').addEventListener('input', (e) => { state.m = Math.round(Number(e.target.value)); state.last = null; render(); });
$('kIn').value = 37; new ResizeObserver(redraw).observe(cv);
render(); say('番号を入れて「しまう」・「探す」。');
window.Steps.init('hash-table', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.mode) { state.mode = v.mode; setMode(v.mode); } if (num(v.m)) state.m = num(v.m); if (v.keys !== undefined && v.keys !== '') state.keys = String(v.keys).split(/[\s,、]+/).map(Number).filter((x) => Number.isFinite(x) && x >= 0); state.last = null; }
  render();
});
