'use strict';

/*
 * 命令網羅と分岐網羅。小さなプログラム（JavaScript の関数として本当に動かす）に、行ごとと分かれ道ごとの記録を入れ、テストのデータを実行して、通った命令・分かれ道で真と偽のどちらを通ったかを集計する。命令網羅率・分岐網羅率と、実行した結果を出す。
 */
const { $, num, esc } = window.Kit;
// プログラム：lines は表示する行、run は (入力, hit(行), br(分岐番号, 真偽)) を受けて結果を返す
const PRG = {
  sign: { name: '正・負・0 を答える', args: ['x'], lines: ['○文字列型: sign(整数型: x)', '  if (x > 0)', '    return "正"', '  elseif (x < 0)', '    return "負"', '  endif', '  return "0"'], brLines: { 0: 1, 1: 3 }, run: (a, hit, br) => { hit(0); hit(1); if (br(0, a.x > 0)) { hit(2); return '正'; } hit(3); if (br(1, a.x < 0)) { hit(4); return '負'; } hit(6); return '0'; }, tests: [[5]] },
  grade: { name: '点数から合否', args: ['点', '出席'], lines: ['○文字列型: judge(整数型: 点, 整数型: 出席)', '  文字列型: r ← "不合格"', '  if (点 ≧ 60 and 出席 ≧ 10)', '    r ← "合格"', '  endif', '  if (点 ≧ 90)', '    r ← r + "（優）"', '  endif', '  return r'], brLines: { 0: 2, 1: 5 }, run: (a, hit, br) => { hit(0); hit(1); let r = '不合格'; hit(2); if (br(0, a['点'] >= 60 && a['出席'] >= 10)) { hit(3); r = '合格'; } hit(5); if (br(1, a['点'] >= 90)) { hit(6); r += '（優）'; } hit(8); return r; }, tests: [[95, 12]] },
  sum: { name: '1 から n までの和', args: ['n'], lines: ['○整数型: total(整数型: n)', '  整数型: s ← 0, i ← 1', '  while (i ≦ n)', '    s ← s + i', '    i ← i + 1', '  endwhile', '  if (s > 100)', '    s ← 100', '  endif', '  return s'], brLines: { 0: 2, 1: 6 }, run: (a, hit, br) => { hit(0); hit(1); let s = 0, i = 1; while ((hit(2), br(0, i <= a.n))) { hit(3); s += i; hit(4); i++; } hit(6); if (br(1, s > 100)) { hit(7); s = 100; } hit(9); return s; }, tests: [[3]] },
};
const state = { prg: 'grade', tests: PRG.grade.tests.map((t) => t.slice()) };
const lesson = { answer: 'show' };
function cover() {
  const P = PRG[state.prg], hitSet = new Set(), brs = {}, results = [];
  state.tests.forEach((t) => { const a = Object.fromEntries(P.args.map((n, i) => [n, Number(t[i]) || 0])); const r = P.run(a, (l) => hitSet.add(l), (k, v) => { (brs[k] = brs[k] || new Set()).add(!!v); return v; }); results.push(r); });
  const exec = P.lines.map((l, i) => i).filter((i) => !/^\s*(endif|endwhile|else|endfor)\s*$/.test(P.lines[i]));
  const nb = Object.keys(P.brLines).length * 2, bHit = Object.values(brs).reduce((a, s) => a + s.size, 0);
  return { P, hitSet, brs, results, exec, c0: exec.filter((i) => hitSet.has(i)).length / exec.length, c1: bHit / nb, bHit, nb };
}
function render() {
  const hide = lesson.answer !== 'show', R = cover(), P = R.P, brOf = Object.fromEntries(Object.entries(P.brLines).map(([k, l]) => [l, Number(k)]));
  $('code').innerHTML = P.lines.map((l, i) => { const ex = R.exec.includes(i), cls = !ex || !state.tests.length ? '' : R.hitSet.has(i) ? 'hit' : 'miss'; const b = brOf[i]; const tag = b === undefined ? '' : ['T', 'F'].map((s, j) => `<span class="br ${hide || !state.tests.length ? 'x' : R.brs[b] && R.brs[b].has(j === 0) ? (j === 0 ? 'y' : 'n') : 'x'}">${s}</span>`).join(''); return `<div class="${hide ? '' : cls}"><span class="ln">${i + 1}</span>${esc(l)}${tag}</div>`; }).join('');
  if (!document.activeElement?.closest?.('#tests')) $('tests').innerHTML = `<tr><th>#</th>${P.args.map((a) => `<th>${esc(a)}</th>`).join('')}<th>結果</th><th></th></tr>${state.tests.map((t, i) => `<tr><td>${i + 1}</td>${P.args.map((_, j) => `<td><input class="text mono" type="number" data-i="${i}" data-j="${j}" value="${t[j]}"></td>`).join('')}<td class="mono">${esc(String(R.results[i]))}</td><td><button class="btn" data-del="${i}" aria-label="消す" style="padding:0 6px">✕</button></td></tr>`).join('')}`;
  else [...$('tests').rows].slice(1).forEach((tr, i) => { tr.cells[P.args.length + 1].textContent = String(R.results[i]); });
  $('sS').textContent = hide ? '？' : `${(R.c0 * 100).toFixed(0)}%`; $('sB').textContent = hide ? '？' : `${(R.c1 * 100).toFixed(0)}%`; $('sN').textContent = `${state.tests.length} 個`;
  $('sS').className = `v ${hide ? '' : R.c0 === 1 ? 'good' : 'bad'}`; $('sB').className = `v ${hide ? '' : R.c1 === 1 ? 'good' : 'bad'}`;
  const missB = Object.entries(P.brLines).flatMap(([k, l]) => [true, false].filter((v) => !(R.brs[k] && R.brs[k].has(v))).map((v) => `${l + 1} 行目の${v ? '真' : '偽'}`));
  $('calc').innerHTML = hide ? '網羅率を予想してから開こう。' : `命令網羅 ＝ 通った命令 ${R.exec.filter((i) => R.hitSet.has(i)).length} ÷ 命令 ${R.exec.length}<br>分岐網羅 ＝ 通った分かれ道 ${R.bHit} ÷ ${R.nb}（分かれ道 ${R.nb / 2} 個 × 真偽）${missB.length ? `<br>まだ通っていない：${missB.join('、')}` : '<br>全部の分かれ道の真偽を通った！'}`;
}
$('tests').addEventListener('input', (e) => { const el = e.target; if (el.dataset.i === undefined) return; state.tests[Number(el.dataset.i)][Number(el.dataset.j)] = num(el.value) ?? 0; render(); });
$('tests').addEventListener('click', (e) => { const d = e.target.closest('[data-del]'); if (d) { state.tests.splice(Number(d.dataset.del), 1); render(); } });
$('addBtn').addEventListener('click', () => { state.tests.push(PRG[state.prg].args.map(() => 0)); render(); });
$('clrBtn').addEventListener('click', () => { state.tests = []; render(); });
$('prgSel').innerHTML = Object.entries(PRG).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join('');
$('prgSel').addEventListener('change', (e) => { state.prg = e.target.value; state.tests = PRG[state.prg].tests.map((t) => t.slice()); render(); });
$('prgSel').value = state.prg; render();
window.Steps.init('coverage-test', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.prg && PRG[v.prg]) { state.prg = v.prg; $('prgSel').value = v.prg; state.tests = PRG[v.prg].tests.map((t) => t.slice()); } if (v.tests) state.tests = String(v.tests).split('/').map((s) => s.trim().split(/[\s,]+/).map(Number)).filter((t) => t.every(Number.isFinite)); }
  render();
});
