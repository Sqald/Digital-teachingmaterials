'use strict';

/*
 * 転写と翻訳（生物基礎 (1) 遺伝情報とタンパク質の合成）
 * 標準の遺伝暗号表。入力した配列の最初の ATG から読みはじめる（なければ先頭から）。
 */

const { hideable } = window.Plot;
const $ = (id) => document.getElementById(id);
const AA = { F: 'Phe', L: 'Leu', I: 'Ile', M: 'Met', V: 'Val', S: 'Ser', P: 'Pro', T: 'Thr', A: 'Ala', Y: 'Tyr', H: 'His', Q: 'Gln', N: 'Asn', K: 'Lys', D: 'Asp', E: 'Glu', C: 'Cys', W: 'Trp', R: 'Arg', G: 'Gly', '*': '終止' };
const B = 'UCAG', CODE = 'FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG';
const tr = (c) => CODE[B.indexOf(c[0]) * 16 + B.indexOf(c[1]) * 4 + B.indexOf(c[2])];
const COMP = { A: 'T', T: 'A', G: 'C', C: 'G' };
const state = { orig: 'ATGGCTTTCGGAAAGTGGCTTTAA', seq: 'ATGGCTTTCGGAAAGTGGCTTTAA', mut: 'sub', marks: [] };
const lesson = { answer: 'show', lock: false };
function translate(s) { const m = s.replace(/T/g, 'U'); let st = m.indexOf('AUG'); if (st < 0) st = 0; const cods = []; for (let i = st; i + 3 <= m.length; i += 3) { const c = m.slice(i, i + 3), a = tr(c); cods.push([i, c, a]); if (a === '*') break; } return { m, st, cods }; }
function render() {
  const hidden = lesson.answer !== 'show', s = state.seq, T = translate(s), O = translate(state.orig);
  const tmpl = s.split('').map((b) => COMP[b]).join('');
  const bases = (str, cls) => str.split('').map((b, i) => `<span class="b ${b} ${state.marks.includes(i) ? 'mut' : ''}" data-i="${i}">${b}</span>`).join('');
  const pad = (n) => '<span class="b"></span>'.repeat(n);
  const mrna = hidden ? s.split('').map(() => '<span class="b">？</span>').join('') : T.m.split('').map((b) => `<span class="b ${b}">${b}</span>`).join('');
  const aas = T.cods.map(([i, c, a], k) => { const o = O.cods[k]; const chg = !o || o[2] !== a; return `<span class="cod ${a === '*' ? 'stop' : ''} ${chg && state.marks.length ? 'chg' : ''}">${hidden ? '？' : AA[a]}</span>`; }).join('');
  $('seqs').innerHTML = `<div><span class="lab">DNA（センス鎖）5′</span>${bases(s)}</div><div><span class="lab">DNA（鋳型鎖）3′</span>${tmpl.split('').map((b) => `<span class="b ${b}">${b}</span>`).join('')}</div><div><span class="lab">mRNA 5′</span>${mrna}</div><div><span class="lab">アミノ酸</span>${pad(T.st)}${aas}</div>`;
  $('seqs').querySelectorAll('div:first-child .b[data-i]').forEach((el) => el.addEventListener('click', () => mutate(Number(el.dataset.i))));
  const prot = T.cods.map((c) => c[2]).join(''), op = O.cods.map((c) => c[2]).join('');
  let kind = '突然変異なし';
  if (state.marks.length) { if (prot === op) kind = '同義置換：アミノ酸は変わらない'; else if (prot.indexOf('*') >= 0 && prot.indexOf('*') < op.length - 1) kind = 'ナンセンス変異：途中で終止コドンになり、タンパク質が短くなる'; else if (s.length !== state.orig.length && (s.length - state.orig.length) % 3 !== 0) kind = 'フレームシフト：読みわくがずれて、その後のアミノ酸がすべて変わる'; else kind = 'ミスセンス変異：アミノ酸が変わる'; }
  $('calc').innerHTML = `コドン ${T.cods.length} 個 → アミノ酸 ${T.cods.filter((c) => c[2] !== '*').length} 個<br>開始コドン AUG：${T.m.indexOf('AUG') >= 0 ? `${T.st + 1} 番目の塩基から` : 'なし（先頭から読んだ）'}<br>変化：<b></b>`;
  hideable($('calc').querySelector('b'), kind, hidden);
}
function mutate(i) {
  if (lesson.lock) return;
  const s = state.seq, b = 'ATGC'; let ns = s;
  if (state.mut === 'sub') { const nb = b[(b.indexOf(s[i]) + 1) % 4]; ns = s.slice(0, i) + nb + s.slice(i + 1); state.marks = [...new Set([...state.marks, i])]; }
  else if (state.mut === 'ins') { ns = s.slice(0, i) + 'A' + s.slice(i); state.marks = [i]; }
  else { ns = s.slice(0, i) + s.slice(i + 1); state.marks = [Math.max(0, i - 1)]; }
  state.seq = ns; render();
}
document.querySelectorAll('#mutSeg button').forEach((b) => b.addEventListener('click', () => { state.mut = b.dataset.m; document.querySelectorAll('#mutSeg button').forEach((x) => x.classList.toggle('active', x === b)); }));
document.querySelector('#mutSeg [data-m=sub]').classList.add('active');
$('undoBtn').addEventListener('click', () => { state.seq = state.orig; state.marks = []; render(); });
$('seqIn').addEventListener('input', (e) => { const v = e.target.value.toUpperCase().replace(/U/g, 'T').replace(/[^ATGC]/g, ''); state.orig = state.seq = v; state.marks = []; render(); });
render();

window.Steps.init('transcription', (v, { entered }) => {
  if (entered) { if (v.sequence) { const s = String(v.sequence).toUpperCase().replace(/U/g, 'T').replace(/[^ATGC]/g, ''); if (s) { state.orig = state.seq = s; $('seqIn').value = s; } } state.seq = state.orig; state.marks = []; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  render();
});
