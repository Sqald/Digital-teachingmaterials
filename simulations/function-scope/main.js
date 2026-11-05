'use strict';

/*
 * 関数と変数の有効範囲（情報Ⅰ (3)）。DNCL の処理系の呼び出しの記録（frames）をそのまま箱にして見せる。共通テストで正答率の低い部分のトレース用。
 */
const { $, esc, num, loop } = window.Kit;
const { Session, show } = window.DNCL;
const EX = {
  basic: ['引数と戻り値', '関数 nijou(a) を定義する:\n  b = a * a\n  返す(b)\nx = 3\ny = nijou(x + 1)\n表示する(y)', '16'],
  scope: ['同じ名前の変数', '関数 henka(x) を定義する:\n  x = x + 100\n  表示する("中の x は ", x)\n  返す(x)\nx = 5\ny = henka(x)\n表示する("外の x は ", x)', '外の x は 5'],
  chain: ['関数から関数を呼ぶ', '関数 tasu(a, b) を定義する:\n  返す(a + b)\n関数 nibai(n) を定義する:\n  返す(tasu(n, n))\nkotae = nibai(4) + tasu(1, 2)\n表示する(kotae)', '11'],
  array: ['配列をわたす', '関数 kaeru(D) を定義する:\n  D[0] = 99\nData = [1, 2, 3]\nkaeru(Data)\n表示する(Data[0])', '99'],
  rec: ['自分を呼ぶ（再帰）', '関数 kaijo(n) を定義する:\n  もし n <= 1 ならば:\n    返す(1)\n  返す(n * kaijo(n - 1))\n表示する(kaijo(4))', '24'],
  noret: ['返すのを忘れると', '関数 tashizan(a, b) を定義する:\n  c = a + b\nd = tashizan(2, 3)\n表示する(d)', '（なし）'],
};
const state = { ex: 'basic', src: EX.basic[1], sess: null, editing: false, maxD: 1 };
$('exSel').innerHTML = Object.entries(EX).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('');
const COL = ['#e3effb', '#fff3b8', '#fbd7c3', '#e7f5ee', '#f1e4fb', '#fde3ea'];
const looper = loop((() => { let acc = 0; return (dt) => { acc += dt; if (acc > 500) { acc = 0; state.sess?.step(); update(); if (state.sess?.done) { $('playBtn').textContent = '▶ 自動'; return false; } } return true; }; })());
const stop = () => { looper.stop(); $('playBtn').textContent = '▶ 自動'; };
function reset() { stop(); try { state.sess = new Session(state.src); state.maxD = 1; $('note').textContent = '光っている行を、これから実行します。'; } catch (e) { state.sess = null; $('note').innerHTML = `<span class="pill warn">${e.line || ''} 行目</span> ${esc(e.message)}`; } update(); }
function update() {
  const s = state.sess, lines = state.src.split('\n');
  $('ed').hidden = !state.editing; $('code').hidden = state.editing; $('editBtn').textContent = state.editing ? '✓ 書き終わった' : '✎ 書きかえる';
  $('code').innerHTML = lines.map((l, i) => `<span class="ln ${s && s.line === i + 1 ? 'now' : ''}"><span style="color:#7c8b99">${String(i + 1).padStart(2)}  </span>${esc(l) || ' '}</span>`).join('');
  if (!s) return;
  state.maxD = Math.max(state.maxD, s.frames.length);
  $('frames').innerHTML = s.frames.map((f, i) => { const vs = Object.entries(f.vars); return `<div style="background:${COL[i % COL.length]};border:${i === s.frames.length - 1 ? '2px solid #1f2933' : '1px solid #c9ced4'};border-radius:10px;padding:6px 10px"><b>${f.name === 'メイン' ? 'メインのプログラム' : `関数 ${esc(f.name)}${f.args ? `(${f.args.map((a) => esc(show(a))).join(', ')})` : ''}`}</b><div class="mono" style="font-size:.86rem">${vs.map(([k, v]) => `<span style="${s.written === k && i === s.frames.length - 1 ? 'background:#fff;font-weight:700' : ''}">${esc(k)} = ${esc(show(v))}</span>`).join('　') || '（変数なし）'}</div></div>`; }).join('');
  $('depth').textContent = `${state.maxD} 個`;
  $('out').textContent = s.output.join('\n');
  if (s.error) $('note').innerHTML = `<span class="pill warn">エラー</span> ${esc(s.error.message)}`;
  else if (s.done) { $('note').innerHTML = '<span class="pill ok">おわり</span>'; const g = $('guess').value.trim(), last = s.output[s.output.length - 1] || ''; if (g) $('gRes').innerHTML = last.includes(g) || g === last ? '<span class="pill ok">予想どおり</span>' : `<span class="pill warn">${esc(last)}</span>`; }
}
$('stepBtn').addEventListener('click', () => { if (state.editing) { state.editing = false; state.src = $('ed').value; reset(); return; } if (!state.sess || state.sess.done) { $('gRes').textContent = ''; reset(); } else { state.sess.step(); update(); } });
$('playBtn').addEventListener('click', () => { if (looper.running) stop(); else { if (state.editing) { state.editing = false; state.src = $('ed').value; } if (!state.sess || state.sess.done) reset(); looper.start(); $('playBtn').textContent = '⏸ 止める'; } });
$('resetBtn').addEventListener('click', () => { $('gRes').textContent = ''; reset(); });
$('editBtn').addEventListener('click', () => { state.editing = !state.editing; if (state.editing) $('ed').value = state.src; else { state.src = $('ed').value; reset(); } update(); });
const load = (k) => { state.ex = k; state.src = EX[k][1]; $('exSel').value = k; state.editing = false; $('guess').value = ''; $('gRes').textContent = ''; reset(); };
$('exSel').addEventListener('change', (e) => load(e.target.value));
load('basic');
window.Steps.init('function-scope', (v, { entered }) => {
  if (entered) { if (v.ex && EX[v.ex]) load(v.ex); if (v.code) { state.src = String(v.code); reset(); } }
});
