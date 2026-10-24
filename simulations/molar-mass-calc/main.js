'use strict';

/*
 * 式量・物質量の計算機（化学基礎 (2)(3)・計算ツール）
 * 化学式を入れると、原子量×個数の和で式量（分子量）を求め、成分元素の質量パーセントを示す。
 * 質量・物質量・粒子の数・気体の体積のどれか1つを無段階で変えると、ほかの3つを換算する（途中の式つき）。
 */

const { hideable, fmt } = window.Plot;
const C = window.Chem;
const $ = (id) => document.getElementById(id);

const EXAMPLES = [
  ['H2O', '水'], ['CO2', '二酸化炭素'], ['O2', '酸素'], ['NH3', 'アンモニア'], ['NaCl', '塩化ナトリウム'],
  ['CaCO3', '炭酸カルシウム'], ['H2SO4', '硫酸'], ['Ca(OH)2', '水酸化カルシウム'], ['C6H12O6', 'グルコース'],
  ['C2H5OH', 'エタノール'], ['CuSO4・5H2O', '硫酸銅(II)五水和物'], ['Al2(SO4)3', '硫酸アルミニウム'],
];
const COLS = ['#1f7ad1', '#d0402b', '#23885b', '#8a4fd1', '#e2703a', '#5b6672', '#b88a00'];
const Q = {
  m: { name: 'm', label: '質量', unit: 'g', max: 500, step: 1 },
  n: { name: 'n', label: '物質量', unit: 'mol', max: 10, step: 0.1 },
  N: { name: 'N', label: '粒子の数', unit: '× 10²³ 個', max: 60, step: 1 },
  V: { name: 'V', label: '気体の体積', unit: 'L', max: 224, step: 1 },
};

const state = { f: 'H2O', aw: 'round', from: 'm', val: { m: 36, n: 2, N: 12.04, V: 44.8 } };
const lesson = { answer: 'show', formulaLock: false, fromLock: false };

const sig = (x) => {
  if (!Number.isFinite(x)) return '—';
  if (x !== 0 && (Math.abs(x) >= 1e6 || Math.abs(x) < 1e-3)) {
    const e = Math.floor(Math.log10(Math.abs(x)));
    return `${fmt(x / 10 ** e, 3)} × 10${String(e).replace('-', '⁻').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d])}`;
  }
  return fmt(x, 4);
};

function update() {
  const hidden = lesson.answer !== 'show';
  if (document.activeElement !== $('fIn')) $('fIn').value = state.f;
  $('fIn').disabled = lesson.formulaLock;
  $('exSel').disabled = lesson.formulaLock;
  document.querySelectorAll('#awSeg button').forEach((b) => b.classList.toggle('active', b.dataset.a === state.aw));
  document.querySelectorAll('#fromSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.q === state.from); b.disabled = lesson.fromLock && b.dataset.q !== state.from; });

  const p = C.parse(state.f);
  $('err').textContent = p.error ? `読めません：${p.error}` : '';
  $('fml').innerHTML = p.error ? '' : C.html(state.f);
  const M = p.error ? NaN : C.mass(p.atoms, state.aw);
  const els = Object.entries(p.atoms);

  // 式量
  if (p.error) { $('mw').textContent = ''; $('atoms').innerHTML = ''; $('bar').innerHTML = ''; }
  else {
    const terms = els.map(([e, n]) => `${C.ELEMENTS[e][state.aw]} × ${n}`).join(' ＋ ');
    $('mw').innerHTML = `式量（分子量） ＝ ${terms} ＝ <b></b>　→　モル質量 <b></b>`;
    const bs = $('mw').querySelectorAll('b');
    hideable(bs[0], fmt(M, 3), hidden);
    hideable(bs[1], `${fmt(M, 3)} g/mol`, hidden);
    $('atoms').innerHTML = '<tr><th>元素</th><th>原子量</th><th>個数</th><th>原子量 × 個数</th><th>質量パーセント</th></tr>'
      + els.map(([e, n], i) => `<tr><td><b style="color:${COLS[i % COLS.length]}">${e}</b> ${C.ELEMENTS[e].name}</td><td>${C.ELEMENTS[e][state.aw]}</td><td>${n}</td><td class="a"></td><td class="a"></td></tr>`).join('');
    const cells = [...$('atoms').querySelectorAll('td.a')];
    els.forEach(([e, n], i) => {
      const part = C.ELEMENTS[e][state.aw] * n;
      hideable(cells[i * 2], fmt(part, 3), hidden);
      hideable(cells[i * 2 + 1], `${fmt((part / M) * 100, 2)} ％`, hidden);
    });
    $('bar').innerHTML = hidden ? '<div style="background:#c3cad1;flex:1">（答えを開くと表示）</div>' : els.map(([e, n], i) => {
      const pct = ((C.ELEMENTS[e][state.aw] * n) / M) * 100;
      return `<div style="background:${COLS[i % COLS.length]};flex:${pct}" title="${e} ${fmt(pct, 1)}％">${pct > 7 ? `${e} ${fmt(pct, 1)}％` : ''}</div>`;
    }).join('');
  }

  // 換算
  const q = Q[state.from];
  const r = $('qRange');
  r.max = q.max; r.step = q.step;
  r.value = state.val[state.from];
  $('qName').textContent = q.name;
  $('qVal').textContent = fmt(state.val[state.from], 3);
  const x = state.val[state.from];
  let n;
  if (state.from === 'm') n = x / M;
  else if (state.from === 'n') n = x;
  else if (state.from === 'N') n = (x * 1e23) / C.NA;
  else n = x / C.VM;
  const vals = { m: n * M, n, N: n * C.NA, V: n * C.VM };
  const show = { m: `${sig(vals.m)} g`, n: `${sig(vals.n)} mol`, N: `${sig(vals.N)} 個`, V: `${sig(vals.V)} L` };
  $('qgrid').innerHTML = Object.entries(Q).map(([k, d]) => `<span class="k">${d.label} ${d.name}</span><span class="${k === state.from ? 'given' : ''}">${k === state.from ? show[k] : '<b></b>'}</span>`).join('');
  const others = Object.keys(Q).filter((k) => k !== state.from);
  [...$('qgrid').querySelectorAll('b')].forEach((b, i) => hideable(b, Number.isFinite(n) ? show[others[i]] : '—', hidden));
  // 途中の式
  const nTxt = Number.isFinite(n) ? sig(n) : '？';
  const first = {
    m: `n ＝ m ÷ M ＝ ${fmt(x, 3)} g ÷ ${fmt(M, 3)} g/mol ＝ <b></b>`,
    n: `n ＝ ${fmt(x, 3)} mol`,
    N: `n ＝ N ÷ 6.02×10²³ ＝ ${fmt(x, 3)}×10²³ ÷ 6.02×10²³ ＝ <b></b>`,
    V: `n ＝ V ÷ 22.4 L/mol ＝ ${fmt(x, 3)} L ÷ 22.4 ＝ <b></b>`,
  }[state.from];
  const rest = others.map((k) => ({
    m: 'm ＝ n × M ＝ <b></b>',
    n: '',
    N: 'N ＝ n × 6.02×10²³ ＝ <b></b>',
    V: 'V ＝ n × 22.4 ＝ <b></b>（気体のとき）',
  }[k])).filter(Boolean);
  $('chain').innerHTML = [first, ...rest].join('<br>');
  const cb = [...$('chain').querySelectorAll('b')];
  const answers = [];
  if (state.from !== 'n') answers.push(`${nTxt} mol`);
  for (const k of others) if (k !== 'n') answers.push(Number.isFinite(n) ? show[k] : '—');
  cb.forEach((b, i) => hideable(b, answers[i], hidden));
}

// ---------- 操作 ----------
for (const [f, name] of EXAMPLES) {
  const o = document.createElement('option');
  o.value = f; o.textContent = `${name}（${f}）`;
  $('exSel').append(o);
}
$('exSel').addEventListener('change', (e) => { if (e.target.value) { state.f = e.target.value; e.target.value = ''; update(); } });
$('fIn').addEventListener('input', (e) => { state.f = e.target.value; update(); });
document.querySelectorAll('#awSeg button').forEach((b) => b.addEventListener('click', () => { state.aw = b.dataset.a; update(); }));
document.querySelectorAll('#fromSeg button').forEach((b) => b.addEventListener('click', () => { state.from = b.dataset.q; update(); }));
$('qRange').addEventListener('input', (e) => { state.val[state.from] = Number(e.target.value); update(); });
update();

// ---------- 授業の流れ ----------
window.Steps.init('molar-mass-calc', (v, { entered }) => {
  if (entered) {
    if (v.formula) state.f = v.formula;
    if (v.from && Q[v.from]) state.from = v.from;
    const x = Number(v.val);
    if (v.val !== null && v.val !== '' && Number.isFinite(x) && x >= 0) state.val[state.from] = Math.min(Q[state.from].max, x);
    if (v.aw) state.aw = v.aw;
  }
  lesson.formulaLock = !!v.formulaLock;
  lesson.fromLock = !!v.fromLock;
  lesson.answer = v.answer;
  update();
});
