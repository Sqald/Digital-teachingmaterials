'use strict';

/*
 * 三角形の合同条件（中2 B(2) 図形の合同）
 * 辺や角の大きさの条件をあたえて三角形 ABC を作図し、三角形が1つに決まるかを調べる。
 * 3辺・2辺とその間の角・1辺とその両端の角なら1つに決まる。
 * 2辺とその間にない角では2つできることがあり、3つの角だけでは大きさが決まらない。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const G = window.Geom;
const $ = (id) => document.getElementById(id);

const CONDS = {
  sss: { name: '3辺（BC・CA・AB）', vars: ['a', 'b', 'c'], text: 'BC・CA・AB の長さがわかっています。' },
  sas: { name: '2辺とその間の角（BC・AB・∠B）', vars: ['a', 'c', 'B'], text: 'BC・AB の長さと、その間の角 ∠B がわかっています。' },
  asa: { name: '1辺とその両端の角（BC・∠B・∠C）', vars: ['a', 'B', 'C'], text: 'BC の長さと、その両はしの角 ∠B・∠C がわかっています。' },
  ssa: { name: '2辺と、その間にない角（BC・CA・∠B）', vars: ['a', 'b', 'B'], text: 'BC・CA の長さと ∠B がわかっています（∠B は2辺の間の角ではありません）。' },
  aaa: { name: '3つの角（∠A・∠B・∠C）', vars: ['B', 'C'], text: '∠A・∠B・∠C の大きさがわかっています（辺の長さはわかりません）。' },
};
const VARS = {
  a: { label: 'BC', min: 3, max: 7, step: 0.5, unit: 'cm' },
  b: { label: 'CA', min: 2, max: 7, step: 0.5, unit: 'cm' },
  c: { label: 'AB', min: 2, max: 7, step: 0.5, unit: 'cm' },
  B: { label: '∠B', min: 25, max: 120, step: 5, unit: '°' },
  C: { label: '∠C', min: 25, max: 120, step: 5, unit: '°' },
};
const DEFAULTS = {
  sss: { a: 6, b: 4.5, c: 5 },
  sas: { a: 6, c: 4.5, B: 55 },
  asa: { a: 6, B: 50, C: 65 },
  ssa: { a: 6, b: 4.5, B: 40 },
  aaa: { B: 55, C: 65 },
};

const state = { cond: 'sss', v: { ...DEFAULTS.sss }, step: 3, guess: null };
const lesson = { answer: 'show', lock: false };

const plane = new Plane($('plane'), { xmin: -4.5, xmax: 10, ymin: -1.2, ymax: 7.2 });
const B = { x: 0, y: 0 };
const C = () => ({ x: state.v.a ?? 6, y: 0 });

// 条件から頂点 A の候補を求める
function solve() {
  const v = state.v;
  const c = C();
  switch (state.cond) {
    case 'sss': return G.circleCircle(B, v.c, c, v.b).filter((p) => p.y > 1e-6);
    case 'sas': return [G.polar(B, v.c, G.rad(v.B))];
    case 'asa': {
      if (v.B + v.C >= 180) return [];
      const p = G.intersect(B, G.polar(B, 1, G.rad(v.B)), c, G.polar(c, 1, Math.PI - G.rad(v.C)));
      return p && p.y > 0 ? [p] : [];
    }
    case 'ssa': return G.rayCircle(B, G.rad(v.B), c, v.b).filter((p) => p.y > 1e-6);
    case 'aaa': {
      if (v.B + v.C >= 180) return [];
      // 大きさのちがう三角形をいくつか
      return [0.55, 0.8, 1.05].map((k) => {
        const cc = { x: 6 * k, y: 0 };
        return { A: G.intersect(B, G.polar(B, 1, G.rad(v.B)), cc, G.polar(cc, 1, Math.PI - G.rad(v.C))), C: cc };
      });
    }
    default: return [];
  }
}

function verdict(sol) {
  if (state.cond === 'aaa') return sol.length ? 'many' : 'none';
  if (!sol.length) return 'none';
  return sol.length === 1 ? 'one' : 'two';
}
const VERDICT_TEXT = {
  one: '三角形は <b>1つに決まる</b>',
  two: '三角形が <b>2つ</b> できる → 1つに決まらない',
  many: '形は同じでも大きさのちがう三角形が <b>いくつも</b> できる → 1つに決まらない',
  none: 'この条件では三角形が <b>できない</b>',
};

const STEP_TEXT = {
  sss: ['辺 BC をひく', 'B を中心に半径 AB、C を中心に半径 CA の円をかく', '2つの円の交点が A'],
  sas: ['辺 BC をひく', 'B で ∠B の大きさの半直線をひく', '半直線の上に BA の長さをとると A'],
  asa: ['辺 BC をひく', 'B で ∠B、C で ∠C の大きさの半直線をひく', '2本の半直線の交点が A'],
  ssa: ['辺 BC をひく', 'B で ∠B の半直線をひき、C を中心に半径 CA の円をかく', '半直線と円の交点が A'],
  aaa: ['（辺の長さがわからないので）BC を好きな長さでひく', 'B で ∠B、C で ∠C の大きさの半直線をひく', '交点が A。BC の長さを変えても同じ角の三角形ができる'],
};

function draw() {
  plane.begin();
  const v = state.v;
  const c = C();
  const st = state.step;
  const sol = solve();
  const given = COLORS.red;
  const aid = COLORS.third;
  const isAAA = state.cond === 'aaa';

  // 手順2：作図の線
  if (st >= 2) {
    const ray = (P, ang) => plane.segment(P.x, P.y, P.x + Math.cos(ang) * 12, P.y + Math.sin(ang) * 12, { color: aid, width: 1.6, dash: [6, 5] });
    if (state.cond === 'sss') {
      plane.circle(B.x, B.y, v.c, { color: aid, width: 1.6, dash: [6, 5] });
      plane.circle(c.x, c.y, v.b, { color: aid, width: 1.6, dash: [6, 5] });
    }
    if (state.cond === 'sas') {
      ray(B, G.rad(v.B));
      plane.circle(B.x, B.y, v.c, { color: aid, width: 1.2, dash: [3, 5] });
    }
    if (state.cond === 'asa') { ray(B, G.rad(v.B)); ray(c, Math.PI - G.rad(v.C)); }
    if (state.cond === 'ssa') {
      ray(B, G.rad(v.B));
      plane.circle(c.x, c.y, v.b, { color: aid, width: 1.6, dash: [6, 5] });
    }
    if (isAAA) {
      ray(B, G.rad(v.B));
      for (const s of sol) if (s.A) ray(s.C, Math.PI - G.rad(v.C));
    }
  }

  // 手順3：三角形
  const FILLS = ['rgba(31,122,209,0.16)', 'rgba(226,112,58,0.18)', 'rgba(35,136,91,0.16)'];
  const STROKES = [COLORS.main, COLORS.warm, COLORS.second];
  if (st >= 3) {
    sol.forEach((s, i) => {
      const A = isAAA ? s.A : s;
      const cc = isAAA ? s.C : c;
      if (!A) return;
      plane.poly([[A.x, A.y], [B.x, B.y], [cc.x, cc.y]], { close: true, fill: FILLS[i], color: STROKES[i], width: 2.5 });
      const g = G.centroid(A, B, cc);
      G.vertexLabel(plane, sol.length > 1 ? `A${'₁₂₃'[i]}` : 'A', A, g, { color: STROKES[i] });
      if (isAAA) G.vertexLabel(plane, sol.length > 1 ? `C${'₁₂₃'[i]}` : 'C', cc, { x: cc.x - 1, y: 1 }, { color: STROKES[i] });
    });
  }

  // 手順1：辺 BC
  if (st >= 1) {
    const cc = isAAA ? { x: 6 * 1.05, y: 0 } : c;
    plane.segment(B.x, B.y, cc.x, cc.y, { color: isAAA ? COLORS.ink : given, width: 4 });
    plane.point(B.x, B.y, { r: 5, color: COLORS.ink });
    plane.point(cc.x, cc.y, { r: 5, color: COLORS.ink });
    G.vertexLabel(plane, 'B', B, { x: 3, y: 2 });
    if (!isAAA || st < 3) G.vertexLabel(plane, 'C', cc, { x: 3, y: 2 });
    if (!isAAA) plane.text(`${fmt(v.a, 1)} cm`, c.x / 2, 0, { dy: 16, align: 'center', bold: true, color: given });
  }

  // わかっている角・辺のしるし
  if (st >= 2) {
    const s0 = isAAA ? sol[sol.length - 1] : null;
    const A0 = isAAA ? (s0 && s0.A) : sol[0];
    const cc = isAAA ? (s0 ? s0.C : c) : c;
    if ('B' in v) G.angleMark(plane, G.polar(B, 1, G.rad(v.B)), B, { x: 1, y: 0 }, { r: 30, color: given, label: `${v.B}°` });
    if ('C' in v) G.angleMark(plane, { x: cc.x - 1, y: 0 }, cc, G.polar(cc, 1, Math.PI - G.rad(v.C)), { r: 30, color: given, label: `${v.C}°` });
    if (isAAA && A0 && st >= 3) G.angleMark(plane, B, A0, cc, { r: 26, color: given, label: `${180 - v.B - v.C}°` });
    if (st >= 3 && !isAAA) {
      for (const A of sol) {
        if ('c' in v) G.edgeLabel(plane, `${fmt(v.c, 1)} cm`, A, B, G.centroid(A, B, c), { bold: true, color: given });
        if ('b' in v) G.edgeLabel(plane, `${fmt(v.b, 1)} cm`, A, c, G.centroid(A, B, c), { bold: true, color: given });
      }
    }
  }
}
const redraw = redrawer(draw);

function buildSliders() {
  const box = $('sliders');
  box.innerHTML = '';
  for (const k of CONDS[state.cond].vars) {
    const d = VARS[k];
    const row = document.createElement('div');
    row.className = 'slider';
    row.innerHTML = `<span class="name">${d.label}</span><input type="range" min="${d.min}" max="${d.max}" step="${d.step}" aria-label="${d.label}"><span class="val"></span>`;
    const input = row.querySelector('input');
    input.value = state.v[k];
    input.disabled = lesson.lock;
    input.addEventListener('input', () => { state.v[k] = Number(input.value); update(); });
    box.append(row);
  }
}

function update() {
  const cond = CONDS[state.cond];
  $('condSel').value = state.cond;
  $('task').textContent = `${cond.text}この条件で三角形 ABC をかくと、1つに決まるかな？`;
  [...$('sliders').querySelectorAll('.slider')].forEach((row, i) => {
    const k = cond.vars[i];
    row.querySelector('.val').textContent = `${fmt(state.v[k], 1)}${VARS[k].unit}`;
  });
  const steps = STEP_TEXT[state.cond];
  $('stepNote').textContent = state.step === 0 ? '「次の手順」で作図を始めます' : `手順 ${state.step}/3：${steps[state.step - 1]}`;
  $('nextBtn').disabled = state.step >= 3;
  $('allBtn').disabled = state.step >= 3;

  const vd = verdict(solve());
  const right = vd === 'one' ? 'one' : 'many';
  const done = state.step >= 3;
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.guess === state.guess)));
  const gr = $('guessResult');
  gr.className = 'result';
  gr.textContent = '';
  if (state.guess && done && vd !== 'none') {
    const ok = state.guess === right;
    gr.textContent = ok ? '予想どおり！' : '予想とちがった';
    gr.classList.add(ok ? 'ok' : 'ng');
  } else if (state.guess) {
    // まだ確かめられないときも、押したことがわかるようにする
    gr.textContent = done ? 'この長さ・角では三角形ができない。値を変えて確かめよう' : '作図を最後まで進めて確かめよう';
  }
  if (!done) {
    $('result').innerHTML = '作図を最後まで進めると、結果がわかります。';
  } else {
    $('result').innerHTML = '結果：<span></span>';
    hideable($('result').querySelector('span'), VERDICT_TEXT[vd], lesson.answer !== 'show');
  }
  // 合同条件の一覧で、いまの条件を目立たせる
  const idx = { sss: 0, sas: 1, asa: 2 }[state.cond];
  [...$('conds').children].forEach((li, i) => { li.style.fontWeight = i === idx && done && lesson.answer === 'show' ? '700' : ''; });
  redraw();
}

// ---------- 操作 ----------

for (const [id, c] of Object.entries(CONDS)) {
  const o = document.createElement('option');
  o.value = id;
  o.textContent = c.name;
  $('condSel').append(o);
}
function setCond(id) {
  state.cond = id;
  state.v = { ...DEFAULTS[id] };
  state.guess = null;
  buildSliders();
}
$('condSel').addEventListener('change', (e) => { setCond(e.target.value); state.step = 0; update(); });
$('nextBtn').addEventListener('click', () => { state.step = Math.min(3, state.step + 1); update(); });
$('resetBtn').addEventListener('click', () => { state.step = 0; update(); });
$('allBtn').addEventListener('click', () => { state.step = 3; update(); });
document.querySelectorAll('#guess button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.guess; update(); }));

setCond('sss');
new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('congruence', (v, { entered }) => {
  lesson.lock = !!v.lock;
  if (entered) {
    if (v.cond) setCond(v.cond);
    state.step = v.start === 'all' ? 3 : 0;
    state.guess = null;
  }
  buildSliders();
  $('condSel').disabled = !!v.condLock;
  lesson.answer = v.answer;
  update();
});
