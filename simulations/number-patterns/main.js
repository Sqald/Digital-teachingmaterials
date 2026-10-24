'use strict';

/*
 * 文字式で説明する（中2 A(1) 文字を用いた式）
 * カレンダーの枠（3×3・十字・縦3つ・2×2）を動かすと、和がいつも中央の数の何倍かになる。中央を n として式で説明する。
 * 2けたの数と入れかえた数の和は 11 の倍数、差は 9 の倍数。連続する3つの整数の和は中央の数の3倍、連続する2つの奇数の和は4の倍数。
 */

const { hideable } = window.Plot;
const $ = (id) => document.getElementById(id);

// カレンダー：1日が水曜日、31日まで
const START = 3, DAYS = 31;
const SHAPES = {
  sq: { name: '3×3', cells: [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 0], [0, 1], [1, -1], [1, 0], [1, 1]] },
  cross: { name: '十字', cells: [[-1, 0], [0, -1], [0, 0], [0, 1], [1, 0]] },
  col: { name: 'たて3つ', cells: [[-1, 0], [0, 0], [1, 0]] },
  row: { name: '横3つ', cells: [[0, -1], [0, 0], [0, 1]] },
  diag: { name: '2×2（ななめの和）', cells: [[0, 0], [0, 1], [1, 0], [1, 1]] },
};
const state = { mode: 'cal', shape: 'sq', center: 17, a: 7, b: 3, op: 'sum', n: 5, consec: 'three' };
const lesson = { answer: 'show', lock: false };
const pos = (d) => { const k = d - 1 + START; return [Math.floor(k / 7), k % 7]; };
const dayAt = (r, c) => { const d = r * 7 + c - START + 1; return d >= 1 && d <= DAYS ? d : null; };
const offs = (dr, dc) => dr * 7 + dc;
const term = (k) => (k === 0 ? 'n' : `n ${k > 0 ? '＋' : '−'} ${Math.abs(k)}`);

function cellsOf(center) {
  const [r, c] = pos(center), S = SHAPES[state.shape];
  const ds = S.cells.map(([dr, dc]) => (c + dc < 0 || c + dc > 6 ? null : dayAt(r + dr, c + dc)));
  return ds.every((d) => d !== null) ? ds : null;
}

function update() {
  const hidden = lesson.answer !== 'show', m = state.mode;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === m); b.disabled = lesson.lock && b.dataset.m !== m; });
  $('calPane').hidden = m !== 'cal'; $('numPane').hidden = m === 'cal'; $('numCtl').hidden = m === 'cal';
  let obs = '', lines = [];
  if (m === 'cal') {
    $('shapeRow').innerHTML = Object.entries(SHAPES).map(([k, s]) => `<button class="btn" type="button" data-s="${k}" aria-pressed="${k === state.shape}" ${lesson.lock ? 'disabled' : ''}>${s.name}</button>`).join('');
    $('shapeRow').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { state.shape = b.dataset.s; fixCenter(); update(); }));
    const cs = cellsOf(state.center) || [];
    const S = SHAPES[state.shape];
    let html = '日月火水木金土'.split('').map((w) => `<div class="h">${w}</div>`).join('');
    for (let i = 0; i < START; i++) html += '<div class="empty"></div>';
    for (let d = 1; d <= DAYS; d++) {
      const k = cs.indexOf(d);
      const lab = k >= 0 && !hidden ? `<small>${state.shape === 'diag' ? ['n', 'n＋1', 'n＋7', 'n＋8'][k] : term(offs(...S.cells[k])).replace(/ /g, '')}</small>` : '';
      html += `<div data-d="${d}" class="${k >= 0 ? 'in' : ''}${d === state.center && state.shape !== 'diag' ? ' c' : ''}">${d}${lab}</div>`;
    }
    $('cal').innerHTML = html;
    $('cal').querySelectorAll('[data-d]').forEach((el) => el.addEventListener('click', () => {
      const d = Number(el.dataset.d);
      if (cellsOf(d)) { state.center = d; update(); }
    }));
    if (state.shape === 'diag') {
      const [a, b, c, d] = cs;
      obs = `${a} ＋ ${d} ＝ ${a + d}、${b} ＋ ${c} ＝ ${b + c}`;
      lines = ['左上を n とすると、右上は n＋1、左下は n＋7、右下は n＋8', 'n ＋ (n＋8) ＝ 2n＋8、(n＋1) ＋ (n＋7) ＝ 2n＋8', 'だから、ななめの数の和はいつも等しい'];
    } else {
      const sum = cs.reduce((s, x) => s + x, 0), k = S.cells.length;
      obs = `和 ＝ ${cs.join(' ＋ ')} ＝ ${sum}<br>${sum} ÷ ${state.center}（中央）＝ <b></b>`;
      const ts = S.cells.map(([dr, dc]) => term(offs(dr, dc)));
      lines = [`中央の数を n とすると、枠の数は ${ts.map((t) => `(${t})`).join('、')}`, `和 ＝ ${ts.map((t) => `(${t})`).join(' ＋ ')} ＝ ${k}n`, `${k}n は中央の数 n の ${k} 倍。だから和はいつも中央の数の ${k} 倍`];
      state._k = k;
    }
  } else if (m === 'swap') {
    const { a, b } = state, x = 10 * a + b, y = 10 * b + a;
    $('n1').textContent = '十の位 a'; $('n2').textContent = '一の位 b';
    $('aR').min = 1; $('aR').max = 9; $('bR').min = 1;
    $('opSeg').innerHTML = `<button type="button" data-o="sum">和</button><button type="button" data-o="diff">差（大きい方 − 小さい方）</button>`;
    $('digits').innerHTML = `<span style="color:#1f7ad1">${a}${b}</span><span>${state.op === 'sum' ? '＋' : '−'}</span><span style="color:#e2703a">${b}${a}</span><span>＝</span><span>${state.op === 'sum' ? x + y : Math.abs(x - y)}</span>`;
    if (state.op === 'sum') {
      obs = `${x} ＋ ${y} ＝ ${x + y} ＝ 11 × <b></b>`;
      lines = ['2けたの数は 10a ＋ b、入れかえた数は 10b ＋ a', '(10a ＋ b) ＋ (10b ＋ a) ＝ 11a ＋ 11b ＝ 11(a ＋ b)', 'a ＋ b は整数なので、和は 11 の倍数'];
    } else {
      obs = `${Math.max(x, y)} − ${Math.min(x, y)} ＝ ${Math.abs(x - y)} ＝ 9 × <b></b>`;
      lines = ['(10a ＋ b) − (10b ＋ a) ＝ 9a − 9b ＝ 9(a − b)', 'a − b は整数なので、差は 9 の倍数', '（9 でわった商は、もとの数の位の数の差になっている）'];
    }
  } else {
    const { n } = state;
    $('n1').textContent = 'n'; $('aR').min = 1; $('aR').max = 50;
    $('opSeg').innerHTML = `<button type="button" data-o="three">連続する3つの整数</button><button type="button" data-o="odd">連続する2つの奇数</button>`;
    if (state.consec === 'three') {
      $('digits').innerHTML = `<span>${n - 1}</span><span>＋</span><span style="color:#e2703a">${n}</span><span>＋</span><span>${n + 1}</span><span>＝</span><span>${3 * n}</span>`;
      obs = `${3 * n} ÷ ${n}（中央）＝ <b></b>`;
      lines = ['中央の数を n とすると、3つの整数は n − 1、n、n ＋ 1', '(n − 1) ＋ n ＋ (n ＋ 1) ＝ 3n', 'だから和は中央の数の3倍（3の倍数）'];
    } else {
      const o = 2 * n - 1;
      $('digits').innerHTML = `<span>${o}</span><span>＋</span><span>${o + 2}</span><span>＝</span><span>${2 * o + 2}</span>`;
      obs = `${2 * o + 2} ＝ 4 × <b></b>`;
      lines = ['n を整数とすると、奇数は 2n − 1、次の奇数は 2n ＋ 1', '(2n − 1) ＋ (2n ＋ 1) ＝ 4n', 'だから和は4の倍数'];
    }
  }
  if (m !== 'cal') {
    $('row2').hidden = m !== 'swap';
    $('aR').value = m === 'swap' ? state.a : state.n; $('aV').textContent = m === 'swap' ? state.a : state.n;
    $('bR').value = state.b; $('bV').textContent = state.b;
    $('aR').disabled = $('bR').disabled = lesson.lock;
    const cur = m === 'swap' ? state.op : state.consec;
    $('opSeg').querySelectorAll('button').forEach((b) => { b.classList.toggle('active', b.dataset.o === cur); b.addEventListener('click', () => { if (m === 'swap') state.op = b.dataset.o; else state.consec = b.dataset.o; update(); }); });
  }
  $('obs').innerHTML = obs;
  const b = $('obs').querySelector('b');
  if (b) {
    let v;
    if (m === 'cal') v = String(state._k);
    else if (m === 'swap') v = state.op === 'sum' ? String(state.a + state.b) : String(Math.abs(state.a - state.b));
    else v = state.consec === 'three' ? '3' : String(state.n);
    hideable(b, v, hidden);
  }
  $('proof').innerHTML = lines.map(() => '<span class="ln"></span>').join('<br>');
  $('proof').querySelectorAll('.ln').forEach((s, i) => hideable(s, lines[i], hidden));
}
function fixCenter() {
  if (cellsOf(state.center)) return;
  for (let d = 1; d <= DAYS; d++) if (cellsOf(d)) { state.center = d; return; }
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
$('aR').addEventListener('input', (e) => { if (state.mode === 'swap') state.a = Number(e.target.value); else state.n = Number(e.target.value); update(); });
$('bR').addEventListener('input', (e) => { state.b = Number(e.target.value); update(); });
update();

window.Steps.init('number-patterns', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    if (v.shape && SHAPES[v.shape]) { state.shape = v.shape; fixCenter(); }
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
