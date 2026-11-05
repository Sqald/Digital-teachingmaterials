'use strict';

/*
 * デバッグに挑戦（情報Ⅰ (3)）。まちがいのある DNCL のプログラムをテスト入力で実行し、期待する結果と比べる。1 行ずつ実行して変数を見られる。
 */
const { $, esc, num } = window.Kit;
const { Session, show } = window.DNCL;
const Q = [
  { name: '① 合計がおかしい', spec: '配列 Data の合計を表示する（入力：Data）', tests: [['Data = [3, 5, 2]', '10'], ['Data = [10]', '10'], ['Data = [1, 2, 3, 4]', '10']], src: 'goukei = 0\ni を 0 から 要素数(Data) - 1 まで 1 ずつ増やしながら,繰り返す:\n  goukei = Data[i]\n表示する(goukei)', hint: 'goukei に足していない。今までの合計はどこへ？', kind: '代入のまちがい' },
  { name: '② 範囲の外', spec: '配列 Data の値を順に 1 行ずつ表示する', tests: [['Data = [7, 8, 9]', '7|8|9'], ['Data = [1]', '1']], src: 'i を 0 から 要素数(Data) まで 1 ずつ増やしながら,繰り返す:\n  表示する(Data[i])', hint: '添字は 0 から始まるので、最後の添字は要素数 − 1。', kind: '添字の範囲' },
  { name: '③ 終わらない', spec: 'x を 1 から始めて、2 倍していき、100 をこえた最初の値を表示する', tests: [['x = 1', '128']], src: 'x < 100 の間,繰り返す:\n  y = x * 2\n表示する(x)', hint: 'x は変わっている？ 条件がずっと成り立つと終わらない。', kind: '無限ループ' },
  { name: '④ 字下げ', spec: '1 から 3 までの数を足し、最後に合計を 1 回だけ表示する', tests: [['s = 0', '6']], src: 'i を 1 から 3 まで 1 ずつ増やしながら,繰り返す:\n  s = s + i\n  表示する(s)', hint: '「表示する」はくり返しの中にある？ 外にある？', kind: '字下げ' },
  { name: '⑤ 最大値', spec: '配列 Data の最大値を表示する（負の数もある）', tests: [['Data = [3, 9, 2]', '9'], ['Data = [-4, -2, -7]', '-2']], src: 'saidai = 0\ni を 0 から 要素数(Data) - 1 まで 1 ずつ増やしながら,繰り返す:\n  もし Data[i] > saidai ならば:\n    saidai = Data[i]\n表示する(saidai)', hint: '全部が負の数だと 0 が答えになってしまう。はじめの値はどうする？', kind: '初期値' },
  { name: '⑥ 入れかえ', spec: 'a と b の値を入れかえて、a, b の順に表示する', tests: [['a = 1, b = 2', '2 1'], ['a = 5, b = 9', '9 5']], src: 'a = b\nb = a\n表示する(a, " ", b)', hint: 'a = b のあと、もとの a の値はどこにある？', kind: '一時変数' },
  { name: '⑦ 条件の順番', spec: '点数 ten が 80 以上なら A、60 以上なら B、それ以外は C と表示する', tests: [['ten = 90', 'A'], ['ten = 70', 'B'], ['ten = 40', 'C']], src: 'もし ten >= 60 ならば:\n  表示する("B")\nそうでなくもし ten >= 80 ならば:\n  表示する("A")\nそうでなければ:\n  表示する("C")', hint: '90 点は最初の条件で B になってしまう。', kind: '条件の順番' },
];
const state = { q: 0, src: Q[0].src, sess: null, cleared: new Set() };
const LIMIT = 20000;
function runCase(pre, src) { const s = new Session(`${pre}\n${src}`); s.run(LIMIT); return s.error ? { err: s.error, out: s.output } : { out: s.output }; }
function test() {
  state.src = $('ed').value; const q = Q[state.q]; let all = true; const rows = q.tests.map(([pre, exp]) => { let got, ok; try { const r = runCase(pre, state.src); got = r.err ? `エラー：${r.err.message}` : r.out.join('|') || '（なにも表示されない）'; ok = !r.err && r.out.join('|') === exp; } catch (e) { got = `エラー：${e.message}`; ok = false; } if (!ok) all = false; return `<tr><td class="mono">${esc(pre)}</td><td class="mono">${esc(exp.replace(/\|/g, ' / '))}</td><td class="mono ${ok ? 'good' : 'bad'}" style="white-space:normal">${esc(got.replace(/\|/g, ' / '))}</td></tr>`; });
  $('res').innerHTML = `<tr><th>入力</th><th>正しい結果</th><th>今の結果</th></tr>${rows.join('')}`;
  $('verdict').innerHTML = all ? `<span class="pill ok">クリア！</span> まちがいの種類：${esc(q.kind)}` : '<span class="pill warn">まだ合わない</span> 何がおきているか、1 行ずつ追ってみよう。';
  if (all) state.cleared.add(state.q); $('clear').textContent = `${state.cleared.size} / ${Q.length}`;
}
function setQ(i) { state.q = i; state.src = Q[i].src; $('qSel').value = i; $('ed').value = state.src; $('spec').innerHTML = `<b>やりたいこと：</b>${esc(Q[i].spec)}`; $('hint').hidden = true; $('hint').textContent = Q[i].hint; state.sess = null; $('code').hidden = true; $('ed').hidden = false; $('res').innerHTML = ''; $('verdict').textContent = '「テスト実行」を押そう。'; renderVars(); }
function renderVars() { const s = state.sess; if (!s) { $('vars').innerHTML = '<div class="note" style="padding:6px 8px">「1 行進む」で始まります。</div>'; $('out').textContent = ''; return; } const lines = (`${Q[state.q].tests[0][0]}\n${state.src}`).split('\n'); $('code').innerHTML = lines.map((l, i) => `<span class="ln ${s.line === i + 1 ? 'now' : ''}">${esc(l) || ' '}</span>`).join(''); const v = Object.entries(s.frames[0].vars); $('vars').innerHTML = `<table class="dt"><tr>${v.map(([k]) => `<th class="mono">${esc(k)}</th>`).join('')}</tr><tr>${v.map(([k, x]) => `<td class="mono ${s.written === k ? 'good' : ''}">${esc(show(x))}</td>`).join('')}</tr></table>`; $('out').textContent = s.output.join('\n'); }
$('stepBtn').addEventListener('click', () => { state.src = $('code').hidden ? $('ed').value : state.src; if (!state.sess || state.sess.done) { try { state.sess = new Session(`${Q[state.q].tests[0][0]}\n${state.src}`); } catch (e) { $('verdict').innerHTML = `<span class="pill warn">${esc(e.message)}</span>`; return; } $('ed').hidden = true; $('code').hidden = false; } else { state.sess.step(); if (state.sess.steps > 300) { state.sess.done = true; $('verdict').innerHTML = '<span class="pill warn">300 行進んでも終わらない！ 終わる条件を確かめよう。</span>'; } } if (state.sess.done && !state.sess.error) { $('ed').hidden = false; $('code').hidden = true; } if (state.sess.error) { $('verdict').innerHTML = `<span class="pill warn">エラー</span> ${esc(state.sess.error.message)}`; $('ed').hidden = false; $('code').hidden = true; } renderVars(); });
$('testBtn').addEventListener('click', () => { $('ed').hidden = false; $('code').hidden = true; state.sess = null; renderVars(); test(); });
$('resetBtn').addEventListener('click', () => setQ(state.q));
$('hintBtn').addEventListener('click', () => { $('hint').hidden = false; });
$('qSel').innerHTML = Q.map((q, i) => `<option value="${i}">${q.name}</option>`).join('');
$('qSel').addEventListener('change', (e) => setQ(Number(e.target.value)));
setQ(0); $('clear').textContent = `0 / ${Q.length}`;
window.Steps.init('debug-challenge', (v, { entered }) => {
  if (entered && num(v.q)) setQ(num(v.q) - 1);
});
