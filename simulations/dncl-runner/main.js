'use strict';

/*
 * 共通テスト用プログラム表記を動かす（情報Ⅰ (3)）
 * assets/dncl.js のインタプリタで 1 行ずつ実行し、今の行・変数・配列を見せる。課題は出力を自動で判定する。
 */
const { $, range, num, esc, rng, loop } = window.Kit;
const { Session, Err, show, parse } = window.DNCL;
const EX = {
  sum: ['合計（くり返し）', 'goukei = 0\ni を 1 から 5 まで 1 ずつ増やしながら,繰り返す:\n  goukei = goukei + i\n  表示する("i=", i, " 合計=", goukei)\n表示する("答え ", goukei)'],
  max: ['配列の最大値', 'Tokuten = [65, 82, 74, 91, 58]\nsaidai = Tokuten[0]\ni を 1 から 要素数(Tokuten) - 1 まで 1 ずつ増やしながら,繰り返す:\n  もし Tokuten[i] > saidai ならば:\n    saidai = Tokuten[i]\n表示する("最大は ", saidai)'],
  bubble: ['バブルソート', 'Data = [5, 2, 8, 1, 9, 3]\nn = 要素数(Data)\ni を 0 から n - 2 まで 1 ずつ増やしながら,繰り返す:\n  j を 0 から n - 2 - i まで 1 ずつ増やしながら,繰り返す:\n    もし Data[j] > Data[j + 1] ならば:\n      tmp = Data[j]\n      Data[j] = Data[j + 1]\n      Data[j + 1] = tmp\n表示する(Data)'],
  bsearch: ['二分探索', 'Data = [3, 8, 12, 19, 25, 31, 40, 47]\natai = 25\nhidari = 0\nmigi = 要素数(Data) - 1\nkaisu = 0\nhidari <= migi の間,繰り返す:\n  naka = (hidari + migi) ÷ 2\n  kaisu = kaisu + 1\n  もし Data[naka] == atai ならば:\n    表示する(naka, " 番目にあった（", kaisu, " 回）")\n    hidari = migi + 1\n  そうでなくもし Data[naka] < atai ならば:\n    hidari = naka + 1\n  そうでなければ:\n    migi = naka - 1'],
  func: ['関数（引数と戻り値）', '関数 nijou(x) を定義する:\n  y = x * x\n  返す(y)\nkotae = nijou(3) + nijou(4)\n表示する(kotae)'],
  wait: ['行列の待ち時間（シミュレーション）', '# 2 分ごとに 1 人来て、1 人の対応に 3 分かかる\nKyaku = [0, 2, 4, 6, 8]\ntaiou = 3\naku = 0\ni を 0 から 要素数(Kyaku) - 1 まで 1 ずつ増やしながら,繰り返す:\n  もし Kyaku[i] > aku ならば:\n    kaishi = Kyaku[i]\n  そうでなければ:\n    kaishi = aku\n  表示する(i + 1, " 人目の待ち時間 ", kaishi - Kyaku[i], " 分")\n  aku = kaishi + taiou'],
};
const TASKS = [
  { t: '1 から 100 までの和を表示しよう。', check: (o) => o.join('\n').includes('5050'), hint: 'i を 1 から 100 まで…' },
  { t: '配列 Data = [4, 9, 2, 7] の平均を表示しよう（5.5 と出る）。', check: (o) => o.join('\n').includes('5.5'), hint: '合計 ÷ 要素数。/ を使う' },
  { t: '1 から 20 までの数のうち 3 の倍数を、順に 1 行ずつ表示しよう（6 行）。', check: (o) => o.join(',') === '3,6,9,12,15,18', hint: 'i % 3 == 0' },
  { t: '配列 Data = [4, 9, 2, 7] を逆の順に表示しよう（7, 2, 9, 4 を 1 行ずつ）。', check: (o) => o.join(',') === '7,2,9,4', hint: '減らしながら' },
  { t: '2 倍にして返す関数 baisu(x) を作り、baisu(21) を表示しよう（42）。', check: (o) => o.join('\n').includes('42'), hint: '関数 baisu(x) を定義する:' },
];
const state = { src: EX.sum[1], sess: null, editing: false, sp: 4, task: 0, seed: 1 };
const lesson = { answer: 'show' };
const FIRST = 'sum';
$('exSel').innerHTML = Object.entries(EX).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
const looper = loop((() => { let acc = 0; return (dt) => { acc += dt; if (acc > 1000 / state.sp) { acc = 0; state.sess?.step(); update(); if (state.sess?.done) { playLabel(false); return false; } } return true; }; })());
const playLabel = (on) => { $('playBtn').textContent = on ? '⏸ 止める' : '▶ 自動'; };
function reset() {
  looper.stop(); playLabel(false);
  try { state.sess = new Session(state.src, { rand: rng(state.seed) }); $('msg').textContent = ''; }
  catch (e) { state.sess = null; $('msg').innerHTML = `<span class="pill warn">${e.line || '?'} 行目</span> ${esc(e.message)}`; }
  update();
}
let prev = {};
function update() {
  const s = state.sess, lines = state.src.split('\n');
  $('code').innerHTML = lines.map((l, i) => { const n = i + 1, now = s && s.line === n; return `<span class="ln ${now ? 'now' : ''}${s?.error?.line === n ? ' now' : ''}"><span style="color:#7c8b99;user-select:none">${String(n).padStart(2)}  </span>${esc(l) || ' '}</span>`; }).join('');
  $('ed').hidden = !state.editing; $('code').hidden = state.editing;
  $('editBtn').textContent = state.editing ? '✓ 書き終わって実行へ' : '✎ プログラムを書く';
  $('spR').value = state.sp; $('spV').textContent = `${state.sp}行/秒`;
  if (!s) return;
  $('steps').textContent = s.steps;
  if (s.error) $('msg').innerHTML = `<span class="pill warn">エラー ${s.error.line || ''} 行目</span> ${esc(s.error.message)}`;
  else if (s.done) $('msg').innerHTML = '<span class="pill ok">おわり</span>';
  else $('msg').textContent = '光っている行をこれから実行します。';
  $('out').textContent = s.output.join('\n');
  const rows = [], arrs = [];
  s.frames.forEach((f) => { for (const [k, v] of Object.entries(f.vars)) { if (Array.isArray(v)) arrs.push([f.name, k, v]); else rows.push(`<tr class="${s.written === k ? 'on' : ''}"><td class="mono">${esc(k)}</td><td class="num mono">${esc(show(v))}</td><td class="note">${f.name === 'メイン' ? '' : `関数 ${esc(f.name)}`}</td></tr>`); } });
  $('varBox').innerHTML = rows.length ? `<table class="dt"><tr><th>変数</th><th>値</th><th></th></tr>${rows.join('')}</table>` : '<div class="note" style="padding:8px">まだ変数がありません</div>';
  $('arrBox').innerHTML = arrs.map(([, name, a]) => `<div><div class="note mono">${esc(name)}</div><div style="display:flex;flex-wrap:wrap;gap:2px">${a.slice(0, 40).map((v, i) => `<div style="text-align:center;min-width:2.4em"><div class="note" style="font-size:.7rem">${i}</div><div class="mono" style="border:1px solid var(--line);border-radius:6px;padding:3px 4px;background:#fff">${esc(show(v))}</div></div>`).join('')}</div></div>`).join('') || '<div class="note">配列はありません</div>';
  const g = $('guess').value.trim();
  if (s.done && !s.error && g) { const ok = s.output.join(' ').includes(g); $('guessRes').innerHTML = ok ? '<span class="pill ok">予想どおり！</span>' : '<span class="pill warn">ちがった</span>'; } else $('guessRes').textContent = '';
}
function renderTask() { const t = TASKS[state.task % TASKS.length]; $('taskText').innerHTML = `<b>課題 ${state.task % TASKS.length + 1}：</b>${esc(t.t)}<br><span class="note">ヒント：${esc(t.hint)}</span>`; $('taskRes').textContent = ''; }
$('stepBtn').addEventListener('click', () => { if (state.editing) { state.editing = false; state.src = $('ed').value; reset(); return; } if (!state.sess || state.sess.done) reset(); else { state.sess.step(); update(); } });
$('playBtn').addEventListener('click', () => { if (state.editing) { state.editing = false; state.src = $('ed').value; reset(); } if (looper.running) { looper.stop(); playLabel(false); } else { if (!state.sess || state.sess.done) reset(); looper.start(); playLabel(true); } });
$('runBtn').addEventListener('click', () => { if (state.editing) { state.editing = false; state.src = $('ed').value; reset(); } state.sess?.run(); update(); });
$('resetBtn').addEventListener('click', reset);
$('editBtn').addEventListener('click', () => { state.editing = !state.editing; if (state.editing) $('ed').value = state.src; else { state.src = $('ed').value; reset(); } update(); });
$('exSel').addEventListener('change', (e) => { state.src = EX[e.target.value][1]; state.editing = false; reset(); });
range('spR', (v) => { state.sp = Math.round(v); update(); });
$('guess').addEventListener('input', update);
$('taskBtn').addEventListener('click', () => { state.task++; renderTask(); state.src = '# ここにプログラムを書こう\n'; state.editing = true; $('ed').value = state.src; reset(); });
$('checkBtn').addEventListener('click', () => { if (state.editing) state.src = $('ed').value; try { const t = new Session(state.src, { rand: rng(state.seed) }); t.run(); const ok = !t.error && TASKS[state.task % TASKS.length].check(t.output); $('taskRes').innerHTML = t.error ? `<span class="pill warn">${esc(t.error.message)}</span>` : ok ? '<span class="pill ok">正解！</span>' : '<span class="pill warn">まだちがう</span>'; } catch (e) { $('taskRes').innerHTML = `<span class="pill warn">${esc(e.message)}</span>`; } });
renderTask(); reset();
window.Steps.init('dncl-runner', (v, { entered }) => {
  if (entered) {
    if (v.ex && EX[v.ex]) { state.src = EX[v.ex][1]; $('exSel').value = v.ex; }
    if (v.code) state.src = String(v.code);
    if (num(v.task)) { state.task = num(v.task) - 1; renderTask(); }
    state.editing = !!v.edit;
    if (state.editing) $('ed').value = state.src;
    $('guess').value = '';
    reset();
  }
});
