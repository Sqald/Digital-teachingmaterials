'use strict';

/*
 * 物質量（mol）と粒子の数（化学基礎 (3) 物質量と化学反応式）
 * 6.02 × 10²³ 個の粒子の集まりを 1 mol とする（アボガドロ定数 N_A）。
 * 1 mol の質量はモル質量 M〔g/mol〕（原子量・分子量・式量に g/mol をつけたもの）。
 * 気体 1 mol の体積は、標準状態（0 ℃、1.013 × 10⁵ Pa）で種類によらず 22.4 L。
 *   n〔mol〕＝ m/M ＝ N/N_A ＝ V/22.4
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const NA = 6.02, VM = 22.4;
const AW = { H: 1.0, C: 12, N: 14, O: 16, Na: 23, Cl: 35.5, Fe: 56, Cu: 63.5 };

const SUBS = {
  H2O: { name: '水', comp: [['H', 2], ['O', 1]], st: 'liquid', unit: '分子', color: 'rgba(80,160,230,0.6)' },
  CO2: { name: '二酸化炭素', comp: [['C', 1], ['O', 2]], st: 'gas', unit: '分子', color: 'rgba(91,102,114,0.35)' },
  O2: { name: '酸素', comp: [['O', 2]], st: 'gas', unit: '分子', color: 'rgba(224,71,58,0.25)' },
  H2: { name: '水素', comp: [['H', 2]], st: 'gas', unit: '分子', color: 'rgba(31,122,209,0.18)' },
  NH3: { name: 'アンモニア', comp: [['N', 1], ['H', 3]], st: 'gas', unit: '分子', color: 'rgba(138,79,209,0.22)' },
  NaCl: { name: '塩化ナトリウム', comp: [['Na', 1], ['Cl', 1]], st: 'solid', unit: '組（Na⁺ と Cl⁻ が 1 個ずつ）', color: '#eef1f4' },
  Fe: { name: '鉄', comp: [['Fe', 1]], st: 'solid', unit: '原子', color: '#8a9096' },
  C6H12O6: { name: 'ブドウ糖', comp: [['C', 6], ['H', 12], ['O', 6]], st: 'solid', unit: '分子', color: '#fbf6e9' },
};
const formula = (k) => SUBS[k].comp.map(([e, n]) => e + (n > 1 ? String(n).split('').map((c) => '₀₁₂₃₄₅₆₇₈₉'[c]).join('') : '')).join('');
const M = (k) => SUBS[k].comp.reduce((s, [e, n]) => s + AW[e] * n, 0);

const RANGE = { n: [0.1, 5, 0.1, 'n', 'mol'], m: [1, 300, 1, 'm', 'g'], N: [0.5, 30, 0.5, 'N', '× 10²³ 個'], V: [1, 112, 1, 'V', 'L'] };
const state = { mode: 'convert', sub: 'H2O', from: 'n', val: 1 };
const lesson = { answer: 'show' };
const scene = new Plane($('scene'), { equal: false, xmin: 0, xmax: 16, ymin: 0, ymax: 9, pad: { l: 0, r: 0, t: 0, b: 0 } });

function amount() {
  const v = state.val, k = state.sub;
  if (state.from === 'n') return v;
  if (state.from === 'm') return v / M(k);
  if (state.from === 'N') return v / NA;
  return v / VM;
}
const sci = (n) => {
  const x = n * NA; // × 10²³
  const e = Math.floor(Math.log10(x));
  return `${fmt(x / 10 ** e, 2)} × 10${String(23 + e).split('').map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('')} 個`;
};

function drawConvert() {
  scene.setView({ xmin: 0, xmax: 16, ymin: 0, ymax: 9 });
  scene.begin();
  const k = state.sub, s = SUBS[k], n = amount(), show = lesson.answer === 'show';
  const hid = (key, text) => (key === state.from || show ? text : '？');
  // まん中：物質量
  scene.circle(8, 6.6, 1.25, { fill: '#fdeee6', color: COLORS.warm, width: 3 });
  scene.text(hid('n', `${fmt(n, 3)} mol`), 8, 6.6, { align: 'center', size: 18, bold: true, color: '#b4471a', bg: false });
  scene.text('物質量', 8, 8.1, { align: 'center', size: 13, bold: true, color: COLORS.soft });
  // 左：はかり
  const mass = n * M(k);
  scene.rect(0.8, 0.6, 5.2, 1.3, { fill: '#d9dee3', stroke: COLORS.ink, width: 2 });
  scene.rect(1.6, 0.75, 4.4, 1.15, { fill: '#203040' });
  scene.text(hid('m', `${fmt(mass, 1)} g`), 3, 0.95, { align: 'center', size: 15, bold: true, color: '#7dffb0', bg: false });
  const h = Math.min(3.2, 0.5 + Math.cbrt(mass) * 0.35);
  scene.poly([[1.4, 1.3], [4.6, 1.3], [3 + h * 0.5, 1.3 + h], [3 - h * 0.5, 1.3 + h]], { close: true, fill: s.st === 'gas' ? 'rgba(200,210,220,0.5)' : s.color, color: COLORS.soft, width: 1.5 });
  if (s.st === 'gas') scene.text('（容器ごと）', 3, 1.3 + h / 2, { align: 'center', size: 11, color: COLORS.soft });
  scene.text('質量', 3, 5.2, { align: 'center', size: 13, bold: true, color: COLORS.soft });
  scene.segment(5, 4.5, 6.8, 6, { color: COLORS.warm, width: 2 });
  scene.text(`× ${fmt(M(k), 1)} g/mol`, 5.4, 5.5, { align: 'center', size: 12, bold: true, color: COLORS.warm });
  // 中央下：粒子
  const dots = Math.min(120, Math.round(n * 24));
  scene.rect(6.3, 0.6, 9.7, 4.4, { stroke: COLORS.ink, width: 1.5, fill: '#fff' });
  for (let i = 0; i < dots; i++) {
    const x = 6.5 + ((i * 0.618034) % 1) * 3, y = 0.8 + ((i * 0.41421 + i * i * 0.0037) % 1) * 3.4;
    scene.circle(x, y, 3, { px: true, fill: COLORS.main });
  }
  scene.text(hid('N', sci(n)), 8, 0.6, { dy: -12, align: 'center', size: 14, bold: true, color: COLORS.main });
  scene.text(`粒子（${s.unit.split('（')[0]}）の数`, 8, 4.4, { dy: -10, align: 'center', size: 12, bold: true, color: COLORS.soft });
  scene.text('1 点 ≒ 0.25 × 10²³ 個', 8, 4.4, { dy: 10, align: 'center', size: 10, color: COLORS.soft });
  scene.segment(8, 5.3, 8, 4.6, { color: COLORS.warm, width: 2 });
  // 右：気体の体積
  scene.text('気体の体積（標準状態）', 13, 5.2, { align: 'center', size: 13, bold: true, color: COLORS.soft });
  scene.segment(11, 4.5, 9.2, 6, { color: COLORS.warm, width: 2 });
  if (s.st === 'gas') {
    const V = n * VM, side = Math.min(3.6, Math.cbrt(V) * 0.75);
    scene.rect(13 - side / 2, 0.6, 13 + side / 2, 0.6 + side, { fill: s.color, stroke: COLORS.ink, width: 1.5 });
    scene.text(hid('V', `${fmt(V, 1)} L`), 13, 0.6 + side, { dy: -12, align: 'center', size: 15, bold: true });
    scene.text('× 22.4 L/mol', 10.6, 5.5, { align: 'center', size: 12, bold: true, color: COLORS.warm });
  } else {
    scene.text(`${s.name}は${s.st === 'liquid' ? '液体' : '固体'}（0 ℃）`, 13, 2.5, { align: 'center', size: 13, color: COLORS.soft });
  }
}

function drawCompare() {
  const list = ['H2', 'O2', 'CO2', 'H2O', 'Fe'];
  scene.setView({ xmin: 0, xmax: 15, ymin: -1.2, ymax: 9 });
  scene.begin();
  const show = lesson.answer === 'show';
  list.forEach((k, i) => {
    const x = 1.5 + i * 3, s = SUBS[k], mass = M(k);
    scene.text(`${formula(k)}`, x, 8.4, { align: 'center', size: 18, bold: true });
    scene.text(`1 mol`, x, 7.7, { align: 'center', size: 12, color: COLORS.soft });
    // 体積（気体は 22.4 L の立方体）
    if (s.st === 'gas') {
      scene.rect(x - 1.1, 4.6, x + 1.1, 6.8, { fill: s.color, stroke: COLORS.ink, width: 1.5 });
      scene.text(show ? '22.4 L' : '？ L', x, 5.7, { align: 'center', size: 14, bold: true, bg: false });
    } else {
      scene.text(s.st === 'liquid' ? '液体' : '固体', x, 5.7, { align: 'center', size: 13, color: COLORS.soft });
    }
    // 質量の棒
    const hh = mass / 15;
    scene.rect(x - 0.6, 0, x + 0.6, hh, { fill: 'rgba(226,112,58,0.5)', stroke: COLORS.warm, width: 1.5 });
    scene.text(show ? `${fmt(mass, 1)} g` : '？ g', x, hh, { dy: -10, align: 'center', size: 13, bold: true, color: '#b4471a' });
    scene.text('6.02×10²³ 個', x, -0.6, { align: 'center', size: 11, color: COLORS.main, bold: true });
  });
  scene.segment(0, 0, 15, 0, { color: COLORS.ink, width: 1.5 });
}

function draw() { if (state.mode === 'convert') drawConvert(); else drawCompare(); }
const redraw = redrawer(draw);

function update() {
  const s = state, k = s.sub, sub = SUBS[k], gas = sub.st === 'gas', hidden = lesson.answer !== 'show';
  if (!gas && s.from === 'V') { s.from = 'n'; s.val = 1; }
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.m === s.mode));
  document.querySelectorAll('#fromSeg button').forEach((b) => {
    b.classList.toggle('active', b.dataset.f === s.from);
    b.hidden = b.dataset.f === 'V' && !gas;
    b.disabled = !!lesson.fromLock && b.dataset.f !== s.from;
  });
  const conv = s.mode === 'convert';
  $('fromRow').hidden = !conv;
  $('valRow').hidden = !conv;
  const [lo, hi, st, sym, unit] = RANGE[s.from];
  const r = $('valRange');
  r.min = lo; r.max = hi; r.step = st;
  s.val = Math.max(lo, Math.min(hi, s.val));
  r.value = s.val;
  r.disabled = !!lesson.lock;
  $('valName').textContent = sym;
  $('valVal').textContent = `${fmt(s.val, 2)} ${unit}`;
  $('subSel').value = k;
  $('subSel').disabled = !!lesson.subLock;
  $('subSel').parentElement.hidden = !conv;
  const parts = sub.comp.map(([e, n]) => `${fmt(AW[e], 1)}${n > 1 ? ` × ${n}` : ''}`).join(' ＋ ');
  $('molar').innerHTML = `${formula(k)}：${parts} ＝ ${fmt(M(k), 1)}<br><span style="font-size:0.8em">モル質量 ${fmt(M(k), 1)} g/mol</span>`;
  if (conv) {
    const n = amount();
    const rows = [['n', '物質量', `${fmt(n, 3)} mol`], ['m', '質量', `${fmt(n * M(k), 2)} g`], ['N', `${sub.unit}の数`, sci(n)]];
    if (gas) rows.push(['V', '体積（標準状態）', `${fmt(n * VM, 2)} L`]);
    $('readout').innerHTML = rows.map(([key, name]) => `${name}：${key === s.from ? `<strong>${rows.find((x) => x[0] === key)[2]}</strong>` : '<b></b>'}`).join('<br>');
    const bs = [...$('readout').querySelectorAll('b')];
    rows.filter(([key]) => key !== s.from).forEach(([, , text], i) => hideable(bs[i], text, hidden));
  } else {
    $('readout').innerHTML = '1 mol ずつの質量はちがうが、粒子の数はどれも 6.02 × 10²³ 個。<br>気体なら体積も：<b></b>';
    hideable($('readout').querySelector('b'), '種類によらず 22.4 L（標準状態）', hidden);
  }
  redraw();
}

// ---------- 操作 ----------
$('subSel').innerHTML = Object.entries(SUBS).map(([k, s]) => `<option value="${k}">${s.name} ${formula(k)}</option>`).join('');
$('subSel').addEventListener('change', (e) => { state.sub = e.target.value; update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
document.querySelectorAll('#fromSeg button').forEach((b) => b.addEventListener('click', () => {
  const n = amount();
  state.from = b.dataset.f;
  // 同じ量のまま、もとにする値を切りかえる
  state.val = { n, m: n * M(state.sub), N: n * NA, V: n * VM }[state.from];
  const st = RANGE[state.from][2];
  state.val = Math.round(state.val / st) * st;
  update();
}));
$('valRange').addEventListener('input', (e) => { state.val = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe($('scene'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('mole', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    if (v.sub && SUBS[v.sub]) state.sub = v.sub;
    if (v.from) state.from = v.from;
    const x = Number(v.val);
    if (v.val !== null && v.val !== '' && Number.isFinite(x)) state.val = x;
  }
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.modeLock && b.dataset.m !== state.mode; });
  lesson.subLock = !!v.subLock;
  lesson.fromLock = !!v.fromLock;
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
