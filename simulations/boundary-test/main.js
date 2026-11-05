'use strict';

/*
 * テストケースと境界値（情報Ⅱ (4)）。文部科学省の研修用教材の題材（点数から成績を判定）を使い、バグのあるプログラムを DNCL で実際に実行してテストする。
 */
const { $, canvas, num, esc } = window.Kit;
const { Session } = window.DNCL;
const { redrawer, COLORS, FONT } = window.Plot;
const OK = `もし ten < 0 または ten > 100 ならば:\n  表示する("エラー")\nそうでなくもし ten >= 80 ならば:\n  表示する("A")\nそうでなくもし ten >= 60 ならば:\n  表示する("B")\nそうでなくもし ten >= 40 ならば:\n  表示する("C")\nそうでなければ:\n  表示する("D")`;
const Q = [
  { name: 'プログラム 1', bug: '80 が B になる（＞ と ≧ のまちがい）', src: OK.replace('ten >= 80', 'ten > 80'), key: 'b80' },
  { name: 'プログラム 2', bug: '範囲の外を調べていない（101 でも A）', src: `もし ten >= 80 ならば:\n  表示する("A")\nそうでなくもし ten >= 60 ならば:\n  表示する("B")\nそうでなくもし ten >= 40 ならば:\n  表示する("C")\nそうでなければ:\n  表示する("D")`, key: 'range' },
  { name: 'プログラム 3', bug: '100 がエラーになる（≧ 100 のまちがい）', src: OK.replace('ten > 100', 'ten >= 100'), key: 'b100' },
  { name: 'プログラム 4', bug: '60 が C になる', src: OK.replace('ten >= 60', 'ten > 60'), key: 'b60' },
  { name: 'プログラム 5', bug: '条件の順番がまちがい（どの点も C か D）', src: `もし ten < 0 または ten > 100 ならば:\n  表示する("エラー")\nそうでなくもし ten >= 40 ならば:\n  表示する("C")\nそうでなくもし ten >= 60 ならば:\n  表示する("B")\nそうでなくもし ten >= 80 ならば:\n  表示する("A")\nそうでなければ:\n  表示する("D")`, key: 'order' },
  { name: 'プログラム 6', bug: 'バグなし！', src: OK, key: 'none' },
];
const CHOICES = [['b80', '80 点のあたり'], ['b60', '60 点のあたり'], ['b100', '100 点のあたり'], ['range', '範囲の外'], ['order', '条件の順番'], ['none', 'バグなし']];
const expected = (x) => (x < 0 || x > 100 ? 'エラー' : x >= 80 ? 'A' : x >= 60 ? 'B' : x >= 40 ? 'C' : 'D');
const BOUND = [-1, 0, 39, 40, 59, 60, 79, 80, 100, 101];
const state = { q: 0, tests: [], code: false };
const cv = $('cv');
function exec(src, x) { const s = new Session(`ten = ${x}\n${src}`); s.run(); return s.error ? `エラーで止まった：${s.error.message}` : s.output.join(''); }
function draw() {
  const { ctx, W, H } = canvas(cv), L = 16, R = W - 16, X = (v) => L + ((v + 10) / 120) * (R - L), y = H * 0.5;
  [[0, 40, 'D', '#eef1f4'], [40, 60, 'C', '#e3effb'], [60, 80, 'B', '#d3e7f8'], [80, 101, 'A', '#bcd6ef']].forEach(([a, b, t, c]) => { ctx.fillStyle = c; ctx.fillRect(X(a), y - 16, X(b) - X(a), 32); ctx.fillStyle = COLORS.soft; ctx.font = `700 12px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(t, (X(a) + X(b)) / 2, y - 22); });
  ctx.strokeStyle = COLORS.soft; ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(R, y); ctx.stroke();
  BOUND.forEach((v) => { const t = state.tests.some((q) => q.x === v); ctx.strokeStyle = t ? COLORS.second : '#d0a2a2'; ctx.beginPath(); ctx.moveTo(X(v), y - 16); ctx.lineTo(X(v), y + 16); ctx.stroke(); ctx.fillStyle = COLORS.ink; ctx.font = `10px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(v, X(v), y + 28); });
  state.tests.forEach((q) => { ctx.fillStyle = q.ok ? COLORS.second : COLORS.red; ctx.beginPath(); ctx.arc(X(q.x), y, 5.5, 0, 7); ctx.fill(); });
}
const redraw = redrawer(draw);
function update() {
  const q = Q[state.q];
  $('n').textContent = `${state.tests.length} 回`; const bad = state.tests.filter((t) => !t.ok); $('found').textContent = `${bad.length} 件`;
  $('cov').textContent = `${BOUND.filter((v) => state.tests.some((t) => t.x === v)).length} / ${BOUND.length}`;
  $('log').innerHTML = `<tr><th>入力</th><th>結果</th><th>仕様の答え</th><th>判定</th></tr>${state.tests.slice().reverse().map((t) => `<tr><td>${t.x}</td><td>${esc(t.got)}</td><td>${esc(t.exp)}</td><td class="${t.ok ? 'good' : 'bad'}">${t.ok ? '○' : '× バグ！'}</td></tr>`).join('')}`;
  $('codeChk').checked = state.code; $('code').hidden = !state.code;
  $('code').innerHTML = q.src.split('\n').map((l) => `<span class="ln">${esc(l)}</span>`).join('');
  redraw();
}
function run() { const v = $('val').value.trim(); if (v === '') return; const x = Number(v); if (!Number.isFinite(x) || state.tests.some((t) => t.x === x)) { $('val').select(); return; } const got = exec(Q[state.q].src, x), exp = expected(x); state.tests.push({ x, got, exp, ok: got === exp }); $('val').value = ''; $('val').focus(); update(); }
$('qSel').innerHTML = Q.map((q, i) => `<option value="${i}">${q.name}</option>`).join('');
$('qSel').addEventListener('change', (e) => { state.q = Number(e.target.value); state.tests = []; $('res').innerHTML = ''; update(); });
$('runBtn').addEventListener('click', run); $('val').addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); });
$('codeChk').addEventListener('change', (e) => { state.code = e.target.checked; update(); });
$('resetBtn').addEventListener('click', () => { state.tests = []; $('res').innerHTML = ''; update(); });
$('guess').innerHTML = CHOICES.map(([k, n]) => `<button class="btn" data-k="${k}">${n}</button>`).join('');
$('guess').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const q = Q[state.q], ok = b.dataset.k === q.key; $('res').innerHTML = ok ? `<span class="pill ok">正解！</span> ${esc(q.bug)}（テスト ${state.tests.length} 回）` : '<span class="pill warn">ちがうようです</span> もっとテストしてみよう。'; });
new ResizeObserver(redraw).observe(cv);
update();
window.Steps.init('boundary-test', (v, { entered }) => {
  if (entered) { if (num(v.q)) { state.q = num(v.q) - 1; $('qSel').value = String(state.q); state.tests = []; $('res').innerHTML = ''; } state.code = !!v.code; update(); }
});
