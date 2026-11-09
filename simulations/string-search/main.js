'use strict';

/*
 * 文字列の探索。力まかせ法（前から比べ、1 文字ずらす）と、BM 法を簡単にしたホースプール法（後ろから比べ、文章側の窓の最後の文字でずらす表を引く）を本当に動かし、位置合わせごとの比べた文字と合否を記録して見せる。全部の出現を探し、比べた回数を数える。
 */
const { $, seg, num, esc } = window.Kit;
const PRE = [['英語', 'HERE IS A SIMPLE EXAMPLE OF STRING SEARCHING', 'EXAMPLE'], ['日本語', 'すもももももももものうち。もももすももももものうち。', 'すもも'], ['力まかせ法が苦手', 'AAAAAAAAAAAAAAAAAAAAAAAAB', 'AAAAB'], ['BM 法が苦手', 'AAAAAAAAAAAAAAAAAAAAAAAAA', 'BAAAA'], ['遺伝子', 'GATCGATCAAGCTTGGCAAGCTTCCATG', 'AAGCTT']];
const state = { t: PRE[0][1], p: PRE[0][2], alg: 'bm', k: 999 };
const lesson = { answer: 'show' };
function shiftTable(p) { const m = p.length, T = new Map(); for (let i = 0; i < m - 1; i++) T.set(p[i], m - 1 - i); return T; }
function naive(t, p) { const n = t.length, m = p.length, steps = [], found = []; let cmp = 0; for (let s = 0; s + m <= n; s++) { const marks = []; let j = 0; for (; j < m; j++) { cmp++; const ok = t[s + j] === p[j]; marks.push([j, ok]); if (!ok) break; } if (j === m) found.push(s); steps.push({ s, marks, hit: j === m, shift: 1 }); } return { steps, found, cmp }; }
function bm(t, p) { const n = t.length, m = p.length, T = shiftTable(p), steps = [], found = []; let cmp = 0, s = 0; while (s + m <= n) { const marks = []; let j = m - 1; for (; j >= 0; j--) { cmp++; const ok = t[s + j] === p[j]; marks.push([j, ok]); if (!ok) break; } const hit = j < 0; if (hit) found.push(s); const c = t[s + m - 1], sh = T.has(c) ? T.get(c) : m; steps.push({ s, marks, hit, shift: sh, c }); s += sh; } return { steps, found, cmp }; }
function render() {
  const hide = lesson.answer !== 'show', t = [...state.t], p = [...state.p];
  if (document.activeElement !== $('tIn')) $('tIn').value = state.t; if (document.activeElement !== $('pIn')) $('pIn').value = state.p;
  if (!p.length || p.length > t.length) { $('ss').textContent = '探す言葉は 1 文字以上、文章より短く。'; return; }
  const N = naive(t, p), B = bm(t, p), R = state.alg === 'bm' ? B : N, k = Math.min(state.k, R.steps.length);
  $('kR').max = R.steps.length; $('kR').value = k; $('kV').textContent = `${k} ／ ${R.steps.length}`;
  const pad = (n) => ' '.repeat(n), hitPos = new Set(R.found.flatMap((s) => p.map((_, j) => s + j)));
  let h = `${t.map((c, i) => `<span class="${k === R.steps.length && hitPos.has(i) && !hide ? 'hit' : ''}">${esc(c)}</span>`).join('')}\n`;
  R.steps.slice(0, k).forEach((st, n) => { const mk = new Map(st.marks); h += pad(st.s) + p.map((c, j) => `<span class="${mk.has(j) ? (mk.get(j) ? 'm' : 'x') : 'u'}">${esc(c)}</span>`).join('') + `  <span class="u">${n + 1} 回目${st.hit ? ' 見つかった' : ''}${state.alg === 'bm' && !hide ? `（窓の最後「${esc(st.c)}」→ ${st.shift} ずらす）` : ''}</span>\n`; });
  $('ss').innerHTML = h;
  const T = shiftTable(p); $('shift').innerHTML = `<tr><th>文字</th>${[...T.keys()].map((c) => `<th>${esc(c)}</th>`).join('')}<th>ほか</th></tr><tr><th>ずらす</th>${[...T.values()].map((v) => `<td>${hide ? '?' : v}</td>`).join('')}<td>${hide ? '?' : p.length}</td></tr>`;
  $('shiftNote').textContent = `言葉の最後の文字をのぞいて、その文字が最後から何文字目にあるか（同じ文字は一番右のもの）。言葉にない文字は長さ ${p.length}。`;
  $('sN').textContent = hide ? '？' : `${N.cmp} 回`; $('sB').textContent = hide ? '？' : `${B.cmp} 回`; $('sF').textContent = hide ? '？' : R.found.length ? R.found.map((s) => s + 1).join('・') + ' 文字目' : 'なし';
  $('calc').innerHTML = hide ? '比べる回数を予想してから開こう。' : `文章 ${t.length} 文字、言葉 ${p.length} 文字<br>力まかせ法：位置合わせ ${N.steps.length} 回・比べた ${N.cmp} 回<br>BM 法：位置合わせ ${B.steps.length} 回・比べた ${B.cmp} 回（力まかせ法の ${(B.cmp / N.cmp * 100).toFixed(0)}%）`;
}
const setAlg = seg('algSeg', (v) => { state.alg = v; state.k = 999; render(); });
$('tIn').addEventListener('input', (e) => { state.t = e.target.value; state.k = 999; render(); });
$('pIn').addEventListener('input', (e) => { state.p = e.target.value; state.k = 999; render(); });
$('kR').addEventListener('input', (e) => { state.k = Math.round(Number(e.target.value)); render(); });
$('pre').innerHTML = PRE.map(([n], i) => `<button class="btn" data-i="${i}">${n}</button>`).join('');
$('pre').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (!b) return; const [, t, p] = PRE[Number(b.dataset.i)]; state.t = t; state.p = p; state.k = 999; render(); });
render();
window.Steps.init('string-search', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (num(v.pre)) { const [, t, p] = PRE[Math.max(0, Math.min(PRE.length - 1, Math.round(num(v.pre)) - 1))]; state.t = t; state.p = p; } if (v.alg) { state.alg = v.alg; setAlg(v.alg); } state.k = v.at === 'start' ? 0 : 999; }
  render();
});
