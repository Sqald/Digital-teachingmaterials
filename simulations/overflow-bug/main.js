'use strict';

/*
 * ゲームの桁あふれバグ。n ビット（8・16・32）の値を本当に 2^n で割ったあまりとして足し引きし、同じビットを 0 以上の数と 2 の補数の数の両方で読む。足し算の筆算（くり上がりと、はみ出したけた）も出す。
 */
const { $, canvas, seg, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const state = { n: 8, sgn: 'u', v: 250n, over: 0, last: null };
const lesson = { answer: 'show' };
const cv = $('cv');
const MOD = () => 1n << BigInt(state.n);
const toS = (v) => (v >= MOD() / 2n ? v - MOD() : v);
const bin = (v, n = state.n) => v.toString(2).padStart(n, '0');
const grp = (s) => s.replace(/(.{4})(?=.)/g, '$1 ');
function add(d) {
  const M = MOD(), before = state.v, raw = before + BigInt(d), after = ((raw % M) + M) % M;
  const sb = toS(before), sraw = sb + BigInt(d), sOver = sraw !== toS(after), uOver = raw !== after;
  if (state.sgn === 'u' ? uOver : sOver) state.over++;
  state.last = { before, d, raw, after, uOver, sOver }; state.v = after; render();
}
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', M = Number(MOD()), u = Number(state.v), s = Number(toS(state.v)), shown = state.sgn === 'u' ? u : s;
  // 左：ゲームの画面（コインと体力）
  const w1 = W * 0.55; ctx.fillStyle = '#0b1d33'; ctx.fillRect(0, 0, w1, H);
  ctx.fillStyle = '#ffd34d'; ctx.beginPath(); ctx.arc(30, 34, 12, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '700 22px ui-monospace, monospace'; ctx.textAlign = 'left'; ctx.fillText(hide ? '× ？' : `× ${shown}`, 50, 42);
  ctx.fillStyle = '#9aa5b1'; ctx.font = '11px sans-serif'; ctx.fillText('体力', 14, 76); ctx.strokeStyle = '#fff'; ctx.strokeRect(50, 66, w1 - 70, 14); const f = state.sgn === 'u' ? u / (M - 1) : (s + M / 2) / (M - 1); if (!hide) { ctx.fillStyle = f > 0.3 ? '#6fcf97' : '#c0392b'; ctx.fillRect(51, 67, (w1 - 72) * f, 12); }
  ctx.fillStyle = '#9aa5b1'; ctx.fillText(`おぼえている数：${state.n} ビット（${M.toLocaleString()} 通り）`, 14, H - 12);
  // 右：時計のような円
  const cx = w1 + (W - w1) / 2, cy = H / 2, r = Math.min(W - w1, H) / 2 - 22;
  ctx.strokeStyle = '#c4ccd4'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke(); ctx.lineWidth = 1;
  const ang = (x) => (x / M) * 2 * Math.PI - Math.PI / 2; ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center';
  const labels = state.sgn === 'u' ? [[0, '0'], [M / 4, `${M / 4}`], [M / 2, `${M / 2}`], [M - 1, `${M - 1}`]] : [[0, '0'], [M / 4, `${M / 4}`], [M / 2 - 1, `${M / 2 - 1}`], [M / 2, `−${M / 2}`], [M - 1, '−1']];
  labels.forEach(([x, t]) => { const a = ang(x), dx = x === 0 ? 12 : x === M - 1 ? -14 : x === M / 2 - 1 ? 16 : x === M / 2 && state.sgn === 's' ? -18 : 0; ctx.fillText(t, cx + Math.cos(a) * (r + 14) + dx, cy + Math.sin(a) * (r + 14) + 3); });
  ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 2; const seam = state.sgn === 'u' ? 0 : M / 2, sa = ang(seam - 0.5); ctx.beginPath(); ctx.moveTo(cx + Math.cos(sa) * (r - 10), cy + Math.sin(sa) * (r - 10)); ctx.lineTo(cx + Math.cos(sa) * (r + 6), cy + Math.sin(sa) * (r + 6)); ctx.stroke(); ctx.lineWidth = 1;
  const a = ang(u); ctx.strokeStyle = COLORS.main; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * (r - 8), cy + Math.sin(a) * (r - 8)); ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = COLORS.main; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 7, 0, 7); ctx.fill();
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', b = bin(state.v);
  $('bits').innerHTML = [...b].map((c, i) => `${i && i % 4 === 0 ? '<span class="gap"></span>' : ''}<button data-b="${state.n - 1 - i}" class="${c === '1' ? 'on' : ''}" aria-label="${state.n - 1 - i} 番目のビット">${c}${state.n === 8 ? `<span class="w">${2 ** (state.n - 1 - i) * (state.sgn === 's' && i === 0 ? -1 : 1)}</span>` : ''}</button>`).join('');
  $('vR').max = Number(MOD()) - 1; $('vR').value = Number(state.v); $('vV').textContent = state.v.toString();
  $('sU').textContent = hide ? '？' : state.v.toLocaleString(); $('sS').textContent = hide ? '？' : toS(state.v).toLocaleString(); $('sO').textContent = `${state.over} 回`; $('sO').className = `v ${state.over ? 'bad' : ''}`;
  const L = state.last; let t = '';
  if (L && !hide) {
    const w = state.n + 1, A = L.before, D = BigInt(L.d) < 0n ? MOD() + BigInt(L.d) : BigInt(L.d), S = A + D;
    t = `${L.d > 0 ? '足し算' : `引き算は「${MOD()} − ${-L.d} ＝ ${D}」を足すのと同じ`}<br>　${grp(bin(A)).padStart(w + 2)}<br>＋${grp(bin(D % MOD()))}<br>＝<span style="color:#c0392b">${S >= MOD() ? '1' : ' '}</span>${grp(bin(S % MOD()))}${S >= MOD() ? '<br>　<span style="color:#c0392b">↑ ' + (state.n + 1) + ' けた目は入らないので消える</span>' : ''}<br>`;
    t += state.sgn === 'u' ? (L.uOver ? `${L.before} ${L.d > 0 ? '＋' : '−'} ${Math.abs(L.d)} ＝ ${L.raw} は 0〜${MOD() - 1n} に入らない → ${L.after}（あふれた！）` : `${L.before} ${L.d > 0 ? '＋' : '−'} ${Math.abs(L.d)} ＝ ${L.after}`) : (L.sOver ? `${toS(L.before)} ${L.d > 0 ? '＋' : '−'} ${Math.abs(L.d)} ＝ ${toS(L.before) + BigInt(L.d)} は −${MOD() / 2n}〜${MOD() / 2n - 1n} に入らない → ${toS(L.after)}（あふれた！）` : `${toS(L.before)} ${L.d > 0 ? '＋' : '−'} ${Math.abs(L.d)} ＝ ${toS(L.after)}`);
  }
  $('calc').innerHTML = hide ? 'どうなると思う？ 予想してから開こう。' : t || `${grp(b)}<br>＝ ${state.v}（0 以上として）＝ ${toS(state.v)}（マイナスありとして）<br><span class="note">ボタンを押して足し引きしよう。ビットを押すと 0 と 1 が入れかわる</span>`;
  redraw();
}
$('bits').addEventListener('click', (e) => { const b = e.target.closest('[data-b]'); if (!b) return; state.v ^= 1n << BigInt(b.dataset.b); state.last = null; render(); });
document.querySelectorAll('[data-add]').forEach((b) => b.addEventListener('click', () => add(Number(b.dataset.add))));
$('vR').addEventListener('input', (e) => { state.v = BigInt(Math.round(Number(e.target.value))); state.last = null; render(); });
const setBits = seg('bitSeg', (v) => { state.n = Number(v); state.v %= MOD(); state.last = null; render(); });
const setSgn = seg('sgnSeg', (v) => { state.sgn = v; state.last = null; render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('overflow-bug', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.bits) { state.n = Number(v.bits); setBits(v.bits); } if (v.sgn) { state.sgn = v.sgn; setSgn(v.sgn); } if (num(v.v) !== null) { state.v = ((BigInt(Math.round(num(v.v))) % MOD()) + MOD()) % MOD(); state.last = null; } if (num(v.add)) add(num(v.add)); }
  render();
});
