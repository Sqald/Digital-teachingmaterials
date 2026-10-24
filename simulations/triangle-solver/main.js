'use strict';

/*
 * 三角形の計算機（中3 三平方の定理〜数Ⅰ 図形と計量・計算ツール）
 * 3辺、2辺と間の角、1辺と両端の角、1辺と2角、2辺と間でない角のどれかを入れると、
 * 残りの辺・角、面積、外接円・内接円の半径を、余弦定理・正弦定理で求める（途中の計算も見せる）。
 * 2辺と間でない角のときは、三角形が2つできる場合・できない場合がある。
 */

const { Plane, hideable, COLORS, fmt } = window.Plot;
const G = window.Geom;
const $ = (id) => document.getElementById(id);
const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;

const GIVEN = { sss: ['a', 'b', 'c'], sas: ['b', 'c', 'A'], asa: ['a', 'B', 'C'], aas: ['a', 'A', 'B'], ssa: ['a', 'b', 'A'] };
const state = { mode: 'sss', v: { a: 7, b: 5, c: 8, A: 60, B: 45, C: 75 }, sol: 0, circ: false, incircle: false, h: false };
const lesson = { answer: 'show', calc: 'show', modeLock: false, valLock: false };

const f3 = (x) => fmt(x, 3);
const fd = (x) => `${fmt(x, 2)}°`;

// ---------- 解く ----------
function solve() {
  const { a, b, c, A, B, C } = state.v;
  const steps = [];
  const out = [];
  const tri = (a, b, c, A, B, C) => ({ a, b, c, A, B, C });
  switch (state.mode) {
    case 'sss': {
      if (a >= b + c || b >= a + c || c >= a + b) {
        const m = Math.max(a, b, c);
        return { error: `いちばん長い辺（${f3(m)}）が、ほかの2辺の和（${f3(a + b + c - m)}）より小さくないので、三角形はできません。` };
      }
      const cA = (b * b + c * c - a * a) / (2 * b * c), cB = (a * a + c * c - b * b) / (2 * a * c);
      const A1 = deg(Math.acos(cA)), B1 = deg(Math.acos(cB));
      steps.push(['余弦定理で角 A', `cos A ＝ (b² ＋ c² − a²) ÷ 2bc ＝ (${f3(b * b)} ＋ ${f3(c * c)} − ${f3(a * a)}) ÷ ${f3(2 * b * c)} ＝ ${fmt(cA, 4)}　→　A ＝ ${fd(A1)}`]);
      steps.push(['余弦定理で角 B', `cos B ＝ (a² ＋ c² − b²) ÷ 2ac ＝ ${fmt(cB, 4)}　→　B ＝ ${fd(B1)}`]);
      steps.push(['内角の和で角 C', `C ＝ 180° − A − B ＝ ${fd(180 - A1 - B1)}`]);
      out.push(tri(a, b, c, A1, B1, 180 - A1 - B1));
      break;
    }
    case 'sas': {
      const a2 = b * b + c * c - 2 * b * c * Math.cos(rad(A)), a1 = Math.sqrt(a2);
      const cB = (a2 + c * c - b * b) / (2 * a1 * c), B1 = deg(Math.acos(Math.max(-1, Math.min(1, cB))));
      steps.push(['余弦定理で辺 a', `a² ＝ b² ＋ c² − 2bc cos A ＝ ${f3(b * b)} ＋ ${f3(c * c)} − ${f3(2 * b * c)} × ${fmt(Math.cos(rad(A)), 4)} ＝ ${f3(a2)}　→　a ＝ ${f3(a1)}`]);
      steps.push(['余弦定理で角 B', `cos B ＝ (a² ＋ c² − b²) ÷ 2ac ＝ ${fmt(cB, 4)}　→　B ＝ ${fd(B1)}`]);
      steps.push(['内角の和で角 C', `C ＝ 180° − A − B ＝ ${fd(180 - A - B1)}`]);
      out.push(tri(a1, b, c, A, B1, 180 - A - B1));
      break;
    }
    case 'asa':
    case 'aas': {
      const [P, Q] = state.mode === 'asa' ? [B, C] : [A, B];
      if (P + Q >= 180) return { error: `2つの角の和が ${fd(P + Q)} で、180° 以上なので三角形はできません。` };
      const A1 = state.mode === 'asa' ? 180 - B - C : A, B1 = state.mode === 'asa' ? B : B, C1 = state.mode === 'asa' ? C : 180 - A - B;
      const k = a / Math.sin(rad(A1));
      if (state.mode === 'asa') steps.push(['内角の和で角 A', `A ＝ 180° − B − C ＝ ${fd(A1)}`]);
      else steps.push(['内角の和で角 C', `C ＝ 180° − A − B ＝ ${fd(C1)}`]);
      steps.push(['正弦定理', `a ÷ sin A ＝ ${f3(a)} ÷ ${fmt(Math.sin(rad(A1)), 4)} ＝ ${f3(k)}（＝ 2R）`]);
      steps.push(['辺 b・c', `b ＝ ${f3(k)} × sin B ＝ ${f3(k * Math.sin(rad(B1)))}　　c ＝ ${f3(k)} × sin C ＝ ${f3(k * Math.sin(rad(C1)))}`]);
      out.push(tri(a, k * Math.sin(rad(B1)), k * Math.sin(rad(C1)), A1, B1, C1));
      break;
    }
    case 'ssa': {
      const sB = (b * Math.sin(rad(A))) / a;
      steps.push(['正弦定理で sin B', `sin B ＝ b sin A ÷ a ＝ ${f3(b)} × ${fmt(Math.sin(rad(A)), 4)} ÷ ${f3(a)} ＝ ${fmt(sB, 4)}`]);
      if (sB > 1 + 1e-12) return { error: `sin B ＝ ${fmt(sB, 4)} が 1 より大きいので、三角形はできません（辺 a が短すぎて、届きません）。`, steps };
      const Bs = Math.abs(sB - 1) < 1e-9 ? [90] : [deg(Math.asin(sB)), 180 - deg(Math.asin(sB))];
      const ok = Bs.filter((x) => A + x < 180 - 1e-9);
      if (!ok.length) return { error: 'A ＋ B が 180° 以上になるので、三角形はできません。', steps };
      steps.push(['角 B の候補', Bs.length === 1 ? 'B ＝ 90°' : `B ＝ ${fd(Bs[0])} または 180° − ${fd(Bs[0])} ＝ ${fd(Bs[1])}　→　A ＋ B ＜ 180° になるのは ${ok.map(fd).join('・')}`]);
      for (const B1 of ok) {
        const C1 = 180 - A - B1, c1 = (a * Math.sin(rad(C1))) / Math.sin(rad(A));
        out.push(tri(a, b, c1, A, B1, C1));
      }
      steps.push(['できる三角形', out.map((t, i) => `${ok.length === 2 ? `${i + 1}つ目：` : ''}C ＝ ${fd(t.C)}、c ＝ a sin C ÷ sin A ＝ ${f3(t.c)}`).join('<br>')]);
      break;
    }
  }
  return { steps, out };
}

function extras(t) {
  const S = 0.5 * t.b * t.c * Math.sin(rad(t.A));
  const R = t.a / (2 * Math.sin(rad(t.A)));
  const r = (2 * S) / (t.a + t.b + t.c);
  return { S, R, r, L: t.a + t.b + t.c, h: (2 * S) / t.a };
}

// ---------- かく ----------
const plane = new Plane($('plane'), { xmin: -1, xmax: 10, ymin: -1, ymax: 8, pad: { l: 10, r: 10, t: 10, b: 10 } });

function draw(res) {
  plane.begin();
  if (!res.out || !res.out.length) {
    plane.setView({ xmin: -1, xmax: 10, ymin: -1, ymax: 8 });
    plane.begin();
    plane.text('三角形はできません', 4.5, 3.5, { align: 'center', size: 18, bold: true, color: COLORS.red });
    return;
  }
  const t = res.out[Math.min(state.sol, res.out.length - 1)];
  // A を原点、AC を x 軸の向きにおく（2辺と間でない角のとき、2つの三角形が A・C・辺 AB の向きを共有する）
  const Ap = { x: 0, y: 0 }, Cp = { x: t.b, y: 0 }, Bp = { x: t.c * Math.cos(rad(t.A)), y: t.c * Math.sin(rad(t.A)) };
  const other = res.out.length === 2 && lesson.answer === 'show' ? res.out[1 - Math.min(state.sol, 1)] : null;
  const B2 = other ? { x: other.c * Math.cos(rad(other.A)), y: other.c * Math.sin(rad(other.A)) } : null;
  const ex = extras(t);
  let pts = [Ap, Bp, Cp];
  if (B2) pts.push(B2);
  const O = G.circumcenter(Ap, Bp, Cp), I = G.incenter(Ap, Bp, Cp);
  if (state.circ) pts = pts.concat([{ x: O.x - ex.R, y: O.y - ex.R }, { x: O.x + ex.R, y: O.y + ex.R }]);
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) || 1;
  const m = span * 0.14;
  plane.setView({ xmin: Math.min(...xs) - m, xmax: Math.max(...xs) + m, ymin: Math.min(...ys) - m, ymax: Math.max(...ys) + m });
  plane.begin();
  if (state.mode === 'ssa') {
    // C を中心に半径 a の円（辺 AB の向きの直線と交わる所が B）
    const far = Math.max(t.c, other ? other.c : 0) * 1.25 + 1;
    plane.segment(0, 0, far * Math.cos(rad(t.A)), far * Math.sin(rad(t.A)), { color: 'rgba(91,102,114,0.5)', width: 1.5, dash: [5, 4] });
    plane.circle(Cp.x, Cp.y, t.a * plane.sx, { px: true, color: 'rgba(208,64,43,0.45)', width: 1.5 });
  }
  if (B2) plane.poly([Ap, B2, Cp].map((p) => [p.x, p.y]), { close: true, color: 'rgba(91,102,114,0.5)', width: 1.5 });
  if (state.circ) plane.circle(O.x, O.y, ex.R * plane.sx, { px: true, color: COLORS.third, width: 1.5 });
  if (state.incircle) plane.circle(I.x, I.y, ex.r * plane.sx, { px: true, color: COLORS.second, width: 1.5 });
  plane.poly([Ap, Bp, Cp].map((p) => [p.x, p.y]), { close: true, fill: 'rgba(31,122,209,0.1)', color: COLORS.ink, width: 2.5 });
  if (state.h) {
    const H = G.foot(Ap, Bp, Cp);
    const u = ((H.x - Bp.x) * (Cp.x - Bp.x) + (H.y - Bp.y) * (Cp.y - Bp.y)) / (t.a * t.a);
    plane.segment(Ap.x, Ap.y, H.x, H.y, { color: COLORS.warm, width: 2, dash: [6, 4] });
    if (u < 0 || u > 1) { const E = u < 0 ? Bp : Cp; plane.segment(H.x, H.y, E.x, E.y, { color: COLORS.warm, width: 1.5, dash: [3, 3] }); }
    G.angleMark(plane, Ap, H, u < 0.5 ? Cp : Bp, { r: 10, color: COLORS.warm });
  }
  const cen = G.centroid(Ap, Bp, Cp);
  const given = GIVEN[state.mode];
  const hidden = lesson.answer !== 'show';
  const show = (k, txt) => (given.includes(k) || !hidden ? txt : '？');
  G.angleMark(plane, Bp, Ap, Cp, { r: 22, color: given.includes('A') ? COLORS.red : COLORS.soft, label: show('A', fd(t.A)), size: 12 });
  G.angleMark(plane, Ap, Bp, Cp, { r: 22, color: given.includes('B') ? COLORS.red : COLORS.soft, label: show('B', fd(t.B)), size: 12 });
  G.angleMark(plane, Ap, Cp, Bp, { r: 22, color: given.includes('C') ? COLORS.red : COLORS.soft, label: show('C', fd(t.C)), size: 12 });
  G.vertexLabel(plane, 'A', Ap, cen);
  G.vertexLabel(plane, 'B', Bp, cen);
  G.vertexLabel(plane, 'C', Cp, cen);
  G.edgeLabel(plane, `a ＝ ${show('a', f3(t.a))}`, Bp, Cp, cen, { color: given.includes('a') ? COLORS.red : COLORS.ink, bold: given.includes('a') });
  G.edgeLabel(plane, `b ＝ ${show('b', f3(t.b))}`, Cp, Ap, cen, { color: given.includes('b') ? COLORS.red : COLORS.ink, bold: given.includes('b') });
  G.edgeLabel(plane, `c ＝ ${show('c', f3(t.c))}`, Ap, Bp, cen, { color: given.includes('c') ? COLORS.red : COLORS.ink, bold: given.includes('c') });
}

// ---------- 表示 ----------
function update() {
  const given = GIVEN[state.mode];
  $('modeSel').value = state.mode;
  $('modeSel').disabled = lesson.modeLock;
  for (const k of ['a', 'b', 'c', 'A', 'B', 'C']) {
    const on = given.includes(k);
    $(`row-${k}`).hidden = !on;
    $(`${k}Range`).value = state.v[k];
    $(`${k}Range`).disabled = lesson.valLock;
    $(`row-${k}`).classList.toggle('locked', lesson.valLock);
    $(`${k}Val`).textContent = k === k.toUpperCase() ? fd(state.v[k]) : f3(state.v[k]);
  }
  $('circChk').checked = state.circ;
  $('inChk').checked = state.incircle;
  $('hChk').checked = state.h;

  const res = solve();
  const hidden = lesson.answer !== 'show';
  $('msg').hidden = !res.error;
  $('msg').textContent = res.error || '';
  $('solSeg').hidden = !(res.out && res.out.length === 2) || hidden;
  if (res.out && state.sol >= res.out.length) state.sol = 0;
  document.querySelectorAll('#solSeg button').forEach((b) => b.classList.toggle('active', Number(b.dataset.k) === state.sol));

  const t = res.out && res.out[state.sol];
  const tb = $('result');
  if (!t) tb.innerHTML = '';
  else {
    const ex = extras(t);
    const cell = (k, txt) => (given.includes(k) ? `<td>${txt}</td>` : '<td><b></b></td>');
    tb.innerHTML = `<tr><th>a</th><th>b</th><th>c</th></tr><tr>${cell('a', f3(t.a))}${cell('b', f3(t.b))}${cell('c', f3(t.c))}</tr>`
      + `<tr><th>A</th><th>B</th><th>C</th></tr><tr>${cell('A', fd(t.A))}${cell('B', fd(t.B))}${cell('C', fd(t.C))}</tr>`
      + '<tr><th>面積 S</th><th>外接円の半径 R</th><th>内接円の半径 r</th></tr><tr><td><b></b></td><td><b></b></td><td><b></b></td></tr>'
      + '<tr><th>周の長さ</th><th>高さ（A から）</th><th></th></tr><tr><td><b></b></td><td><b></b></td><td></td></tr>';
    const vals = [];
    for (const k of ['a', 'b', 'c']) if (!given.includes(k)) vals.push(f3(t[k]));
    for (const k of ['A', 'B', 'C']) if (!given.includes(k)) vals.push(fd(t[k]));
    vals.push(f3(ex.S), f3(ex.R), f3(ex.r), f3(ex.L), f3(ex.h));
    [...tb.querySelectorAll('b')].forEach((b, i) => hideable(b, vals[i], hidden));
  }
  // 途中の計算
  $('calcPanel').hidden = lesson.calc === 'hide';
  const steps = (res.steps || []).slice();
  if (t) {
    const ex = extras(t);
    steps.push(['面積', `S ＝ ½ bc sin A ＝ ½ × ${f3(t.b)} × ${f3(t.c)} × ${fmt(Math.sin(rad(t.A)), 4)} ＝ ${f3(ex.S)}`]);
    steps.push(['外接円の半径（正弦定理）', `2R ＝ a ÷ sin A ＝ ${f3(2 * ex.R)}　→　R ＝ ${f3(ex.R)}`]);
    steps.push(['内接円の半径', `r ＝ 2S ÷ (a ＋ b ＋ c) ＝ ${f3(2 * ex.S)} ÷ ${f3(ex.L)} ＝ ${f3(ex.r)}`]);
  }
  const calc = $('calc');
  calc.innerHTML = steps.map(([h]) => `<div class="h">${h}</div><div class="s"></div>`).join('');
  [...calc.querySelectorAll('.s')].forEach((d, i) => hideable(d, steps[i][1], hidden && lesson.calc !== 'show-always'));
  draw(res);
}

// ---------- 操作 ----------
$('modeSel').addEventListener('change', (e) => { state.mode = e.target.value; state.sol = 0; update(); });
for (const k of ['a', 'b', 'c', 'A', 'B', 'C']) $(`${k}Range`).addEventListener('input', (e) => { state.v[k] = Number(e.target.value); update(); });
$('circChk').addEventListener('change', (e) => { state.circ = e.target.checked; update(); });
$('inChk').addEventListener('change', (e) => { state.incircle = e.target.checked; update(); });
$('hChk').addEventListener('change', (e) => { state.h = e.target.checked; update(); });
document.querySelectorAll('#solSeg button').forEach((b) => b.addEventListener('click', () => { state.sol = Number(b.dataset.k); update(); }));
new ResizeObserver(() => update()).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('triangle-solver', (v, { entered }) => {
  if (entered) {
    if (v.mode && GIVEN[v.mode]) state.mode = v.mode;
    for (const k of ['a', 'b', 'c']) { const n = Number(v[k]); if (v[k] !== null && v[k] !== '' && Number.isFinite(n) && n > 0) state.v[k] = Math.min(20, n); }
    for (const k of ['A', 'B', 'C']) { const n = Number(v[k]); if (v[k] !== null && v[k] !== '' && Number.isFinite(n) && n > 0) state.v[k] = Math.min(179, n); }
    state.sol = 0;
    if (v.circles === 'on') { state.circ = true; state.incircle = true; }
  }
  lesson.modeLock = !!v.modeLock;
  lesson.valLock = !!v.valLock;
  lesson.answer = v.answer;
  lesson.calc = v.calc;
  update();
});
