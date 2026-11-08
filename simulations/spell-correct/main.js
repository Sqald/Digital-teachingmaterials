'use strict';

/*
 * 打ちまちがいを直す（レーベンシュタイン距離）。動的計画法の表を本当に作って、たどった道（どの操作をしたか）を色で示す。入れかえを 1 回と数える版（制限付きダメラウ距離）も選べる。辞書は教材用の英単語約 150 語（よく使う順）。
 */
const { $, esc, num } = window.Kit;
const DICT = 'the,be,to,of,and,a,in,that,have,it,for,not,on,with,he,as,you,do,at,this,but,his,by,from,they,we,say,her,she,or,will,my,one,all,would,there,their,what,so,up,out,if,about,who,get,which,go,me,when,make,can,like,time,no,just,him,know,take,people,into,year,your,good,some,could,them,see,other,than,then,now,look,only,come,its,over,think,also,back,after,use,two,how,our,work,first,well,way,even,new,want,because,any,these,give,day,most,us,school,student,teacher,friend,family,water,music,computer,science,history,english,japan,japanese,receive,believe,beautiful,different,important,because,library,tomorrow,yesterday,necessary,separate,definitely,weird,friendly,environment,government,information,technology,network,internet,program,keyboard,mouse,question,answer,hello,world,apple,banana,orange,summer,winter,spring,autumn,morning,evening,breakfast,lunch,dinner,sport,soccer,baseball,tennis,basketball,piano,guitar,animal,elephant,giraffe'.split(',').filter((w, i, a) => a.indexOf(w) === i);
const state = { a: 'recieve', b: 'receive', tr: false };
const lesson = { answer: 'show' };
function dist(a, b, tr, full) {
  const n = a.length, m = b.length, D = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) { const c = a[i - 1] === b[j - 1] ? 0 : 1; let v = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + c); if (tr && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, D[i - 2][j - 2] + 1); D[i][j] = v; }
  if (!full) return D[n][m];
  // 道をさかのぼる
  const path = [], ops = []; let i = n, j = m;
  while (i > 0 || j > 0) {
    path.push([i, j]);
    if (tr && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1] && D[i][j] === D[i - 2][j - 2] + 1) { ops.push(`「${a[i - 2]}${a[i - 1]}」を入れかえる`); i -= 2; j -= 2; continue; }
    if (i > 0 && j > 0 && D[i][j] === D[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) { if (a[i - 1] !== b[j - 1]) ops.push(`「${a[i - 1]}」を「${b[j - 1]}」にかえる`); i--; j--; continue; }
    if (i > 0 && D[i][j] === D[i - 1][j] + 1) { ops.push(`「${a[i - 1]}」を消す`); i--; continue; }
    ops.push(`「${b[j - 1]}」を入れる`); j--;
  }
  path.push([0, 0]);
  return { d: D[n][m], D, path, ops: ops.reverse() };
}
function render() {
  const hide = lesson.answer !== 'show', a = state.a, b = state.b, R = dist(a, b, state.tr, true), P = new Set(R.path.map(([i, j]) => `${i},${j}`));
  $('trC').checked = state.tr;
  $('dp').innerHTML = `<tr><th></th><th>ε</th>${[...b].map((c) => `<th>${esc(c)}</th>`).join('')}</tr>${R.D.map((row, i) => `<tr><th>${i ? esc(a[i - 1]) : 'ε'}</th>${row.map((v, j) => `<td class="${hide ? '' : i === a.length && j === b.length ? 'end' : P.has(`${i},${j}`) ? 'path' : ''}">${hide && (i > 0 && j > 0) ? '' : v}</td>`).join('')}</tr>`).join('')}`;
  $('sD').textContent = hide ? '？' : `${R.d} 回`; $('sCells').textContent = `${(a.length + 1) * (b.length + 1)} マス`;
  $('ops').innerHTML = hide ? '表をうめてから開こう。' : R.ops.length ? `直し方：${R.ops.map(esc).join(' → ')}` : '同じ言葉。';
  $('calc').innerHTML = `マス (i, j) ＝ 次の中で一番小さい数<br>・上のマス ＋ 1（消す）<br>・左のマス ＋ 1（入れる）<br>・左上のマス ＋（同じ文字なら 0、ちがえば 1）${state.tr ? '<br>・2 つ左上 ＋ 1（となりを入れかえる）' : ''}`;
  const sug = DICT.map((w, rank) => ({ w, d: dist(a.toLowerCase(), w, state.tr), rank })).sort((x, y) => x.d - y.d || x.rank - y.rank).slice(0, 5);
  $('sugs').innerHTML = hide ? '？' : sug.map((s) => `<button class="btn" data-w="${s.w}">${s.w}（${s.d}）</button>`).join('');
}
$('aIn').addEventListener('input', (e) => { state.a = e.target.value.slice(0, 14); render(); });
$('bIn').addEventListener('input', (e) => { state.b = e.target.value.slice(0, 14); render(); });
$('trC').addEventListener('change', (e) => { state.tr = e.target.checked; render(); });
$('sugs').addEventListener('click', (e) => { const b = e.target.closest('[data-w]'); if (b) { state.b = b.dataset.w; $('bIn').value = state.b; render(); } });
$('dictN').textContent = DICT.length;
$('aIn').value = state.a; $('bIn').value = state.b;
render();
window.Steps.init('spell-correct', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.a) { state.a = v.a; $('aIn').value = v.a; } if (v.b) { state.b = v.b; $('bIn').value = v.b; } if (v.tr) state.tr = v.tr === 'on'; }
  render();
});
