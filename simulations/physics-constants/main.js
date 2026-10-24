'use strict';

/*
 * 物理の公式電卓（中学理科〜物理基礎・物理・計算ツール）
 * 公式を選び、求める量を1つ選ぶと、ほかの量（無段階のスライダー・数値入力）から値を求める。
 * 公式に数を代入した式と、ほかの量を横軸にしたグラフ（比例・反比例・2乗に比例 などの関係）を見せる。
 * どの量を求めるときも、公式の「左辺 − 右辺 ＝ 0」を数値的に解く（二分法）。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const G = 9.8;
const rad = (d) => (d * Math.PI) / 180;

// 変数：[キー, 記号（HTML）, 名前, 単位, 最小, 最大, 目もり, はじめの値, 解く範囲（最小, 最大）]
const V = (k, sym, name, unit, min, max, step, def, smin = min, smax = max) => ({ k, sym, name, unit, min, max, step, def, smin, smax });
const FORMULAS = [
  { id: 'v-v0at', group: '等加速度直線運動', name: '速度 v ＝ v₀ ＋ at', html: '<i>v</i> ＝ <i>v</i>₀ ＋ <i>at</i>',
    vars: [V('v', '<i>v</i>', '速度', 'm/s', -40, 40, 1, 12, -1e5, 1e5), V('v0', '<i>v</i>₀', '初速度', 'm/s', -30, 30, 1, 2, -1e5, 1e5), V('a', '<i>a</i>', '加速度', 'm/s²', -10, 10, 0.5, 2.5, -1e5, 1e5), V('t', '<i>t</i>', '時間', 's', 0, 20, 0.5, 4, 0, 1e5)],
    f: (s) => s.v - (s.v0 + s.a * s.t), sub: (s) => `${s.v} ＝ ${s.v0} ＋ ${s.a} × ${s.t}` },
  { id: 'x-v0t', group: '等加速度直線運動', name: '変位 x ＝ v₀t ＋ ½at²', html: '<i>x</i> ＝ <i>v</i>₀<i>t</i> ＋ ½<i>at</i>²',
    vars: [V('x', '<i>x</i>', '変位', 'm', -200, 200, 5, 28, -1e6, 1e6), V('v0', '<i>v</i>₀', '初速度', 'm/s', -30, 30, 1, 2, -1e5, 1e5), V('a', '<i>a</i>', '加速度', 'm/s²', -10, 10, 0.5, 2.5, -1e5, 1e5), V('t', '<i>t</i>', '時間', 's', 0, 20, 0.5, 4, 0, 1e4)],
    f: (s) => s.x - (s.v0 * s.t + 0.5 * s.a * s.t * s.t), sub: (s) => `${s.x} ＝ ${s.v0} × ${s.t} ＋ ½ × ${s.a} × ${s.t}²` },
  { id: 'v2-2ax', group: '等加速度直線運動', name: 'v² − v₀² ＝ 2ax', html: '<i>v</i>² − <i>v</i>₀² ＝ 2<i>ax</i>',
    vars: [V('v', '<i>v</i>', '速度', 'm/s', 0, 40, 1, 12, 0, 1e5), V('v0', '<i>v</i>₀', '初速度', 'm/s', 0, 30, 1, 2, 0, 1e5), V('a', '<i>a</i>', '加速度', 'm/s²', -10, 10, 0.5, 2.5, -1e5, 1e5), V('x', '<i>x</i>', '変位', 'm', 0, 200, 5, 28, 0, 1e6)],
    f: (s) => s.v * s.v - s.v0 * s.v0 - 2 * s.a * s.x, sub: (s) => `${s.v}² − ${s.v0}² ＝ 2 × ${s.a} × ${s.x}` },
  { id: 'fall', group: '落体の運動', name: '自由落下 h ＝ ½gt²', html: '<i>h</i> ＝ ½<i>gt</i>²（<i>g</i> ＝ 9.8 m/s²）',
    vars: [V('h', '<i>h</i>', '落ちた距離', 'm', 0, 500, 5, 44.1, 0, 1e7), V('t', '<i>t</i>', '時間', 's', 0, 10, 0.1, 3, 0, 1e4)],
    f: (s) => s.h - 0.5 * G * s.t * s.t, sub: (s) => `${s.h} ＝ ½ × 9.8 × ${s.t}²` },
  { id: 'fma', group: '運動の法則', name: '運動方程式 F ＝ ma', html: '<i>F</i> ＝ <i>ma</i>',
    vars: [V('F', '<i>F</i>', '力', 'N', 0, 100, 1, 12, -1e6, 1e6), V('m', '<i>m</i>', '質量', 'kg', 0.1, 50, 0.5, 4, 1e-6, 1e6), V('a', '<i>a</i>', '加速度', 'm/s²', 0, 20, 0.5, 3, -1e6, 1e6)],
    f: (s) => s.F - s.m * s.a, sub: (s) => `${s.F} ＝ ${s.m} × ${s.a}` },
  { id: 'w-mg', group: '運動の法則', name: '重力 W ＝ mg', html: '<i>W</i> ＝ <i>mg</i>（<i>g</i> ＝ 9.8 m/s²）',
    vars: [V('W', '<i>W</i>', '重力の大きさ', 'N', 0, 500, 5, 49, 0, 1e7), V('m', '<i>m</i>', '質量', 'kg', 0, 50, 0.5, 5, 0, 1e6)],
    f: (s) => s.W - s.m * G, sub: (s) => `${s.W} ＝ ${s.m} × 9.8` },
  { id: 'circ', group: '円運動・単振動', name: '向心力 F ＝ mv²/r', html: '<i>F</i> ＝ <i>m</i><i>v</i>² ÷ <i>r</i>',
    vars: [V('F', '<i>F</i>', '向心力', 'N', 0, 200, 5, 32, 0, 1e7), V('m', '<i>m</i>', '質量', 'kg', 0.1, 10, 0.1, 2, 1e-6, 1e6), V('v', '<i>v</i>', '速さ', 'm/s', 0, 20, 0.5, 4, 0, 1e5), V('r', '<i>r</i>', '半径', 'm', 0.1, 10, 0.1, 1, 1e-6, 1e6)],
    f: (s) => s.F * s.r - s.m * s.v * s.v, sub: (s) => `${s.F} ＝ ${s.m} × ${s.v}² ÷ ${s.r}` },
  { id: 'pend', group: '円運動・単振動', name: '単振り子 T ＝ 2π√(L/g)', html: '<i>T</i> ＝ 2π√(<i>L</i> ÷ <i>g</i>)',
    vars: [V('T', '<i>T</i>', '周期', 's', 0, 10, 0.1, 2.0, 0, 1e4), V('L', '<i>L</i>', '糸の長さ', 'm', 0.1, 10, 0.1, 1, 1e-6, 1e6)],
    f: (s) => s.T - 2 * Math.PI * Math.sqrt(s.L / G), sub: (s) => `${s.T} ＝ 2π × √(${s.L} ÷ 9.8)` },
  { id: 'spring-T', group: '円運動・単振動', name: 'ばね振り子 T ＝ 2π√(m/k)', html: '<i>T</i> ＝ 2π√(<i>m</i> ÷ <i>k</i>)',
    vars: [V('T', '<i>T</i>', '周期', 's', 0, 10, 0.1, 1.26, 0, 1e4), V('m', '<i>m</i>', '質量', 'kg', 0.1, 10, 0.1, 1, 1e-6, 1e6), V('k', '<i>k</i>', 'ばね定数', 'N/m', 1, 100, 1, 25, 1e-6, 1e7)],
    f: (s) => s.T - 2 * Math.PI * Math.sqrt(s.m / s.k), sub: (s) => `${s.T} ＝ 2π × √(${s.m} ÷ ${s.k})` },
  { id: 'K', group: 'エネルギー', name: '運動エネルギー K ＝ ½mv²', html: '<i>K</i> ＝ ½<i>mv</i>²',
    vars: [V('K', '<i>K</i>', '運動エネルギー', 'J', 0, 1000, 10, 100, 0, 1e9), V('m', '<i>m</i>', '質量', 'kg', 0.1, 50, 0.5, 2, 1e-6, 1e6), V('v', '<i>v</i>', '速さ', 'm/s', 0, 30, 0.5, 10, 0, 1e5)],
    f: (s) => s.K - 0.5 * s.m * s.v * s.v, sub: (s) => `${s.K} ＝ ½ × ${s.m} × ${s.v}²` },
  { id: 'U', group: 'エネルギー', name: '重力による位置エネルギー U ＝ mgh', html: '<i>U</i> ＝ <i>mgh</i>（<i>g</i> ＝ 9.8 m/s²）',
    vars: [V('U', '<i>U</i>', '位置エネルギー', 'J', 0, 1000, 10, 98, 0, 1e9), V('m', '<i>m</i>', '質量', 'kg', 0.1, 50, 0.5, 2, 1e-6, 1e6), V('h', '<i>h</i>', '高さ', 'm', 0, 50, 0.5, 5, -1e6, 1e6)],
    f: (s) => s.U - s.m * G * s.h, sub: (s) => `${s.U} ＝ ${s.m} × 9.8 × ${s.h}` },
  { id: 'Ue', group: 'エネルギー', name: '弾性エネルギー U ＝ ½kx²', html: '<i>U</i> ＝ ½<i>kx</i>²',
    vars: [V('U', '<i>U</i>', '弾性エネルギー', 'J', 0, 50, 0.5, 2.5, 0, 1e9), V('k', '<i>k</i>', 'ばね定数', 'N/m', 1, 500, 5, 125, 1e-6, 1e8), V('x', '<i>x</i>', 'のび', 'm', 0, 1, 0.01, 0.2, 0, 1e4)],
    f: (s) => s.U - 0.5 * s.k * s.x * s.x, sub: (s) => `${s.U} ＝ ½ × ${s.k} × ${s.x}²` },
  { id: 'cons', group: 'エネルギー', name: '力学的エネルギー保存 ½mv² ＝ mgh', html: '½<i>mv</i>² ＝ <i>mgh</i>（落ちた高さと速さ）',
    vars: [V('v', '<i>v</i>', '速さ', 'm/s', 0, 40, 0.5, 9.9, 0, 1e5), V('h', '<i>h</i>', '落ちた高さ', 'm', 0, 80, 0.5, 5, 0, 1e7)],
    f: (s) => 0.5 * s.v * s.v - G * s.h, sub: (s) => `½ × ${s.v}² ＝ 9.8 × ${s.h}` },
  { id: 'work', group: 'エネルギー', name: '仕事 W ＝ Fx cos θ', html: '<i>W</i> ＝ <i>Fx</i> cos θ',
    vars: [V('W', '<i>W</i>', '仕事', 'J', -500, 1000, 10, 100, -1e9, 1e9), V('F', '<i>F</i>', '力', 'N', 0, 100, 1, 20, 0, 1e7), V('x', '<i>x</i>', '移動距離', 'm', 0, 20, 0.5, 5, 0, 1e6), V('th', 'θ', '力と移動の向きの角', '°', 0, 180, 5, 0, 0, 180)],
    f: (s) => s.W - s.F * s.x * Math.cos(rad(s.th)), sub: (s) => `${s.W} ＝ ${s.F} × ${s.x} × cos ${s.th}°` },
  { id: 'power', group: 'エネルギー', name: '仕事率 P ＝ W/t', html: '<i>P</i> ＝ <i>W</i> ÷ <i>t</i>',
    vars: [V('P', '<i>P</i>', '仕事率', 'W', 0, 1000, 10, 50, 0, 1e9), V('W', '<i>W</i>', '仕事', 'J', 0, 5000, 50, 500, 0, 1e10), V('t', '<i>t</i>', '時間', 's', 0.1, 100, 1, 10, 1e-6, 1e7)],
    f: (s) => s.P * s.t - s.W, sub: (s) => `${s.P} ＝ ${s.W} ÷ ${s.t}` },
  { id: 'p-mv', group: '運動量', name: '運動量 p ＝ mv', html: '<i>p</i> ＝ <i>mv</i>',
    vars: [V('p', '<i>p</i>', '運動量', 'kg·m/s', -200, 200, 5, 20, -1e7, 1e7), V('m', '<i>m</i>', '質量', 'kg', 0.1, 50, 0.5, 2, 1e-6, 1e6), V('v', '<i>v</i>', '速度', 'm/s', -30, 30, 0.5, 10, -1e5, 1e5)],
    f: (s) => s.p - s.m * s.v, sub: (s) => `${s.p} ＝ ${s.m} × ${s.v}` },
  { id: 'heat', group: '熱', name: '熱量 Q ＝ mcΔT', html: '<i>Q</i> ＝ <i>mc</i>Δ<i>T</i>',
    vars: [V('Q', '<i>Q</i>', '熱量', 'J', 0, 100000, 1000, 41860, 0, 1e10), V('m', '<i>m</i>', '質量', 'g', 1, 1000, 10, 200, 1e-6, 1e8), V('c', '<i>c</i>', '比熱', 'J/(g·K)', 0.1, 5, 0.01, 4.186, 1e-6, 1e3), V('dT', 'Δ<i>T</i>', '温度変化', 'K', 0, 100, 1, 50, -1e5, 1e5)],
    f: (s) => s.Q - s.m * s.c * s.dT, sub: (s) => `${s.Q} ＝ ${s.m} × ${s.c} × ${s.dT}` },
  { id: 'wave', group: '波', name: '波の速さ v ＝ fλ', html: '<i>v</i> ＝ <i>f</i>λ',
    vars: [V('v', '<i>v</i>', '波の速さ', 'm/s', 0, 1000, 10, 340, 0, 1e9), V('f', '<i>f</i>', '振動数', 'Hz', 1, 2000, 10, 440, 1e-6, 1e12), V('lam', 'λ', '波長', 'm', 0.01, 10, 0.01, 0.773, 1e-9, 1e6)],
    f: (s) => s.v - s.f * s.lam, sub: (s) => `${s.v} ＝ ${s.f} × ${s.lam}` },
  { id: 'sound', group: '波', name: '音の速さ V ＝ 331.5 ＋ 0.6t', html: '<i>V</i> ＝ 331.5 ＋ 0.6<i>t</i>（<i>t</i>：気温〔℃〕）',
    vars: [V('V', '<i>V</i>', '音の速さ', 'm/s', 300, 370, 1, 343.5, 0, 1e4), V('t', '<i>t</i>', '気温', '℃', -20, 40, 1, 20, -273, 1e4)],
    f: (s) => s.V - (331.5 + 0.6 * s.t), sub: (s) => `${s.V} ＝ 331.5 ＋ 0.6 × ${s.t}` },
  { id: 'snell', group: '波', name: '屈折の法則 n₁ sin θ₁ ＝ n₂ sin θ₂', html: '<i>n</i>₁ sin θ₁ ＝ <i>n</i>₂ sin θ₂',
    vars: [V('n1', '<i>n</i>₁', '入射側の屈折率', '', 1, 2.5, 0.01, 1, 1e-3, 10), V('t1', 'θ₁', '入射角', '°', 0, 89, 1, 45, 0, 90), V('n2', '<i>n</i>₂', '屈折側の屈折率', '', 1, 2.5, 0.01, 1.33, 1e-3, 10), V('t2', 'θ₂', '屈折角', '°', 0, 89, 1, 32.1, 0, 90)],
    f: (s) => s.n1 * Math.sin(rad(s.t1)) - s.n2 * Math.sin(rad(s.t2)), sub: (s) => `${s.n1} × sin ${s.t1}° ＝ ${s.n2} × sin ${s.t2}°` },
  { id: 'ohm', group: '電気', name: 'オームの法則 V ＝ RI', html: '<i>V</i> ＝ <i>RI</i>',
    vars: [V('V', '<i>V</i>', '電圧', 'V', 0, 100, 1, 6, -1e7, 1e7), V('R', '<i>R</i>', '抵抗', 'Ω', 0.1, 100, 1, 20, 1e-9, 1e9), V('I', '<i>I</i>', '電流', 'A', 0, 5, 0.05, 0.3, -1e6, 1e6)],
    f: (s) => s.V - s.R * s.I, sub: (s) => `${s.V} ＝ ${s.R} × ${s.I}` },
  { id: 'elec-P', group: '電気', name: '電力 P ＝ VI', html: '<i>P</i> ＝ <i>VI</i>',
    vars: [V('P', '<i>P</i>', '電力', 'W', 0, 2000, 10, 1200, 0, 1e9), V('Vv', '<i>V</i>', '電圧', 'V', 0, 200, 1, 100, 0, 1e7), V('I', '<i>I</i>', '電流', 'A', 0, 20, 0.1, 12, 0, 1e6)],
    f: (s) => s.P - s.Vv * s.I, sub: (s) => `${s.P} ＝ ${s.Vv} × ${s.I}` },
  { id: 'rho', group: '圧力・密度', name: '密度 ρ ＝ m/V', html: 'ρ ＝ <i>m</i> ÷ <i>V</i>',
    vars: [V('rho', 'ρ', '密度', 'g/cm³', 0.1, 20, 0.1, 2.7, 1e-6, 1e4), V('m', '<i>m</i>', '質量', 'g', 0, 1000, 5, 270, 0, 1e9), V('Vol', '<i>V</i>', '体積', 'cm³', 0.1, 500, 1, 100, 1e-9, 1e9)],
    f: (s) => s.rho * s.Vol - s.m, sub: (s) => `${s.rho} ＝ ${s.m} ÷ ${s.Vol}` },
  { id: 'pressure', group: '圧力・密度', name: '圧力 p ＝ F/S', html: '<i>p</i> ＝ <i>F</i> ÷ <i>S</i>',
    vars: [V('p', '<i>p</i>', '圧力', 'Pa', 0, 20000, 100, 2500, 0, 1e12), V('F', '<i>F</i>', '力', 'N', 0, 1000, 5, 500, 0, 1e9), V('S', '<i>S</i>', '面積', 'm²', 0.01, 2, 0.01, 0.2, 1e-9, 1e6)],
    f: (s) => s.p * s.S - s.F, sub: (s) => `${s.p} ＝ ${s.F} ÷ ${s.S}` },
];

const state = { f: 'v-v0at', unk: {}, vals: {}, ax: {} };
const lesson = { answer: 'show', fLock: false, unkLock: false };
const cur = () => FORMULAS.find((x) => x.id === state.f);
for (const F of FORMULAS) {
  state.unk[F.id] = F.vars[0].k;
  state.vals[F.id] = Object.fromEntries(F.vars.map((v) => [v.k, v.def]));
}
const sig4 = (x) => (Number.isFinite(x) ? fmt(Number(x.toPrecision(4)), 6) : '—');

// 求める量 u について f ＝ 0 を解く（いまの値に近い解を選ぶ）
function solveFor(F, u, vals) {
  const def = F.vars.find((v) => v.k === u);
  const s = { ...vals };
  const g = (x) => { s[u] = x; return F.f(s); };
  const lo = def.smin, hi = def.smax;
  // 対数的に細かく調べる（0 の近くも、大きい値も）
  const xs = [];
  const N = 1500;
  if (lo >= 0) { xs.push(lo); for (let i = 0; i <= N; i++) xs.push(lo + (hi - lo) * (i / N) ** 3); }
  else { for (let i = -N; i <= N; i++) { const t = i / N; xs.push(t < 0 ? lo * (-t) ** 3 : hi * t ** 3); } }
  xs.sort((a, b) => a - b);
  const roots = [];
  let px = xs[0], py = g(px);
  if (py === 0) roots.push(px);
  for (let i = 1; i < xs.length; i++) {
    const x = xs[i], y = g(x);
    if (Number.isFinite(py) && Number.isFinite(y) && ((py < 0 && y > 0) || (py > 0 && y < 0))) {
      let a = px, b = x, ga = py;
      for (let k = 0; k < 80; k++) { const m = (a + b) / 2, gm = g(m); if ((gm < 0) === (ga < 0)) { a = m; ga = gm; } else b = m; }
      roots.push((a + b) / 2);
    } else if (y === 0) roots.push(x);
    px = x; py = y;
  }
  if (!roots.length) return NaN;
  const prev = vals[u];
  return roots.reduce((best, r) => (Math.abs(r - prev) < Math.abs(best - prev) ? r : best), roots[0]);
}

// ---------- 表示 ----------
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 10, ymin: 0, ymax: 10, pad: { l: 52, r: 16, t: 14, b: 30 } });

function build() {
  const F = cur();
  $('vars').innerHTML = F.vars.map((v) => `<div class="slider" id="row-${v.k}"><span class="name" style="font-size:1.05rem">${v.sym}</span><input type="range" id="r-${v.k}" min="${v.min}" max="${v.max}" step="${v.step}" aria-label="${v.name}" ${v.k === 'th' || v.k === 't1' || v.k === 't2' ? 'data-snap="30,45,60,90"' : ''}><span class="val" id="v-${v.k}"></span></div>`).join('');
  for (const v of F.vars) {
    const r = $(`r-${v.k}`);
    Plot.enhanceRange(r);
    r.addEventListener('input', () => { state.vals[F.id][v.k] = Number(r.value); update(); });
  }
}

let built = null;
function update() {
  const F = cur();
  if (built !== F.id) { build(); built = F.id; }
  const u = state.unk[F.id];
  const vals = state.vals[F.id];
  const hidden = lesson.answer !== 'show';
  $('fSel').value = F.id;
  $('fSel').disabled = lesson.fLock;
  $('formula').innerHTML = F.html;
  $('chips').innerHTML = F.vars.map((v) => `<button type="button" data-k="${v.k}" class="${v.k === u ? 'on' : ''}" ${lesson.unkLock && v.k !== u ? 'disabled' : ''}>${v.sym} ${v.name}</button>`).join('');
  $('chips').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.k === state.unk[F.id]) return;
    state.unk[F.id] = b.dataset.k;
    if (state.ax[F.id] === b.dataset.k) state.ax[F.id] = null;
    update();
  }));
  for (const v of F.vars) {
    $(`row-${v.k}`).hidden = v.k === u;
    $(`r-${v.k}`).value = vals[v.k];
    $(`v-${v.k}`).textContent = `${sig4(vals[v.k])} ${v.unit}`;
  }
  const ud = F.vars.find((v) => v.k === u);
  const x = solveFor(F, u, vals);
  if (Number.isFinite(x)) vals[u] = x;
  hideable($('res'), Number.isFinite(x) ? `${ud.sym} ＝ ${sig4(x)} ${ud.unit}` : 'この値では成り立ちません', hidden);
  const s = {};
  for (const v of F.vars) s[v.k] = v.k === u ? ud.sym : sig4(vals[v.k]);
  $('sub').innerHTML = `代入すると：${F.sub(s)}<br>→ ${ud.sym} ＝ <b></b> ${ud.unit}`;
  hideable($('sub').querySelector('b'), sig4(x), hidden);
  $('note').innerHTML = `${F.group}。${F.vars.map((v) => `${v.sym}：${v.name}${v.unit ? `〔${v.unit}〕` : ''}`).join('、')}。<br>スライダーは目もりでピタッと止まります（数値を押すと好きな値を入れられます）。`;

  // 横軸の量
  const known = F.vars.filter((v) => v.k !== u);
  if (!state.ax[F.id] || !known.some((v) => v.k === state.ax[F.id])) state.ax[F.id] = known[known.length - 1].k;
  const axk = state.ax[F.id], axd = F.vars.find((v) => v.k === axk);
  $('axSeg').innerHTML = known.map((v) => `<button type="button" data-k="${v.k}" class="${v.k === axk ? 'active' : ''}">${v.sym}</button>`).join('');
  $('axSeg').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { state.ax[F.id] = b.dataset.k; update(); }));
  $('gLabel').innerHTML = `${ud.sym}（${ud.name}）と ${axd.sym}（${axd.name}）の関係（ほかの量はいまの値）`;
  drawGraph(F, u, ud, axd, x, hidden);
}

function drawGraph(F, u, ud, axd, x, hidden) {
  const vals = state.vals[F.id];
  const pts = [];
  const N = 120;
  let prev = vals[u];
  for (let i = 0; i <= N; i++) {
    const X = axd.min + ((axd.max - axd.min) * i) / N;
    const tmp = { ...vals, [axd.k]: X, [u]: prev };
    const y = solveFor(F, u, tmp);
    if (Number.isFinite(y)) prev = y;
    pts.push([X, y]);
  }
  const ys = pts.map((p) => p[1]).filter(Number.isFinite);
  let ymin = Math.min(0, ...ys), ymax = Math.max(0, ...ys);
  if (!(ymax > ymin)) { ymax = ymin + 1; }
  const pad = (ymax - ymin) * 0.08;
  plane.xLabel = `${axd.k === 'lam' ? 'λ' : axd.k.replace(/[0-9]/g, '')}〔${axd.unit}〕`;
  plane.yLabel = `${ud.name}〔${ud.unit}〕`;
  plane.setView({ xmin: axd.min, xmax: axd.max, ymin: ymin - pad, ymax: ymax + pad });
  plane.begin();
  plane.grid();
  plane.axes({ ox: axd.min });
  if (hidden) { plane.text('答えを開くと表示', (axd.min + axd.max) / 2, (ymin + ymax) / 2, { align: 'center', color: COLORS.soft }); return; }
  let seg = [];
  for (const p of pts) {
    if (Number.isFinite(p[1])) seg.push(p);
    else { if (seg.length > 1) plane.poly(seg, { color: COLORS.main, width: 3, clip: true }); seg = []; }
  }
  if (seg.length > 1) plane.poly(seg, { color: COLORS.main, width: 3, clip: true });
  if (Number.isFinite(x)) plane.point(vals[axd.k], x, { r: 6, color: COLORS.warm });
}

for (const F of FORMULAS) {
  let g = [...$('fSel').querySelectorAll('optgroup')].find((o) => o.label === F.group);
  if (!g) { g = document.createElement('optgroup'); g.label = F.group; $('fSel').append(g); }
  const o = document.createElement('option');
  o.value = F.id; o.textContent = F.name;
  g.append(o);
}
$('fSel').addEventListener('change', (e) => { state.f = e.target.value; update(); });
new ResizeObserver(() => update()).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('physics-constants', (v, { entered }) => {
  if (entered) {
    if (v.formula && FORMULAS.some((F) => F.id === v.formula)) state.f = v.formula;
    const F = cur();
    if (v.unknown && F.vars.some((x) => x.k === v.unknown)) state.unk[F.id] = v.unknown;
    for (const [i, key] of ['v1', 'v2', 'v3'].entries()) {
      const n = Number(v[key]);
      const known = F.vars.filter((x) => x.k !== state.unk[F.id]);
      if (known[i] && v[key] !== null && v[key] !== '' && Number.isFinite(n)) state.vals[F.id][known[i].k] = n;
    }
  }
  lesson.fLock = !!v.formulaLock;
  lesson.unkLock = !!v.unknownLock;
  lesson.answer = v.answer;
  update();
});
