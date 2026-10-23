'use strict';

/*
 * 化学結合と分子の形・極性（化学基礎 (2) 物質と化学結合）
 * イオン結合：金属原子から非金属原子へ電子が移って陽イオン・陰イオンができ、静電気的な引力（クーロン力）で結びつく。
 * 共有結合：原子どうしが不対電子を出しあって共有電子対をつくる。分子の形は、中心原子のまわりの電子対
 *   （共有電子対・非共有電子対）がたがいに反発して、できるだけ離れるように決まる（電子対反発則）。
 *   電気陰性度の差があると結合に極性（δ＋・δ−）ができ、分子全体で打ち消しあわなければ極性分子。
 * 金属結合：金属の陽イオンの間を自由電子が動きまわり、全体を結びつける。電圧をかけると自由電子が流れる。
 */

const { Plane, hideable, COLORS, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const EN = { H: 2.2, C: 2.6, N: 3.0, O: 3.4, Cl: 3.2 };
const RAD = { H: 0.32, C: 0.5, N: 0.48, O: 0.46, Cl: 0.62 };
const ACOL = { H: '#f4f6f8', C: '#3a3f45', N: '#3d6fd8', O: '#e0473a', Cl: '#3fb04f' };
// atoms: [元素, x, y, z]、bonds: [i, j, 次数]、lp: { 原子: [[方向], …] }
// lewis: 電子式の平面の配置 [x, y] と、非共有電子対の向き（度）
const MOLS = {
  H2: { name: '水素 H₂', atoms: [['H', -0.37, 0, 0], ['H', 0.37, 0, 0]], bonds: [[0, 1, 1]], lp: {}, shape: '直線形',
    lewis: { pos: [[-0.9, 0], [0.9, 0]], lp: [[], []] } },
  HCl: { name: '塩化水素 HCl', atoms: [['H', -0.7, 0, 0], ['Cl', 0.6, 0, 0]], bonds: [[0, 1, 1]], lp: { 1: [[1, 0, 0], [-0.33, 0.94, 0], [-0.33, -0.47, 0.82]] }, shape: '直線形',
    lewis: { pos: [[-0.9, 0], [0.9, 0]], lp: [[], [0, 90, 270]] } },
  Cl2: { name: '塩素 Cl₂', atoms: [['Cl', -1, 0, 0], ['Cl', 1, 0, 0]], bonds: [[0, 1, 1]], lp: { 0: [[-1, 0, 0], [0.33, 0.94, 0], [0.33, -0.47, 0.82]], 1: [[1, 0, 0], [-0.33, -0.94, 0], [-0.33, 0.47, -0.82]] }, shape: '直線形',
    lewis: { pos: [[-0.9, 0], [0.9, 0]], lp: [[180, 90, 270], [0, 90, 270]] } },
  N2: { name: '窒素 N₂', atoms: [['N', -0.55, 0, 0], ['N', 0.55, 0, 0]], bonds: [[0, 1, 3]], lp: { 0: [[-1, 0, 0]], 1: [[1, 0, 0]] }, shape: '直線形',
    lewis: { pos: [[-0.9, 0], [0.9, 0]], lp: [[180], [0]] } },
  H2O: { name: '水 H₂O', atoms: [['O', 0, 0.15, 0], ['H', -0.76, -0.44, 0], ['H', 0.76, -0.44, 0]], bonds: [[0, 1, 1], [0, 2, 1]], lp: { 0: [[0, 0.58, 0.82], [0, 0.58, -0.82]] }, shape: '折れ線形',
    lewis: { pos: [[0, 0], [-1.3, 0], [1.3, 0]], lp: [[90, 270], [], []] } },
  NH3: { name: 'アンモニア NH₃', atoms: [['N', 0, 0.3, 0], ['H', 0.94, -0.08, 0], ['H', -0.47, -0.08, 0.81], ['H', -0.47, -0.08, -0.81]], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1]], lp: { 0: [[0, 1, 0]] }, shape: '三角錐形',
    lewis: { pos: [[0, 0], [-1.3, 0], [1.3, 0], [0, -1.3]], lp: [[90], [], [], []] } },
  CH4: { name: 'メタン CH₄', atoms: [['C', 0, 0, 0], ['H', 0.63, 0.63, 0.63], ['H', 0.63, -0.63, -0.63], ['H', -0.63, 0.63, -0.63], ['H', -0.63, -0.63, 0.63]], bonds: [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]], lp: {}, shape: '正四面体形',
    lewis: { pos: [[0, 0], [-1.3, 0], [1.3, 0], [0, 1.3], [0, -1.3]], lp: [[], [], [], [], []] } },
  CO2: { name: '二酸化炭素 CO₂', atoms: [['O', -1.16, 0, 0], ['C', 0, 0, 0], ['O', 1.16, 0, 0]], bonds: [[0, 1, 2], [1, 2, 2]], lp: { 0: [[-0.5, 0.87, 0], [-0.5, -0.87, 0]], 2: [[0.5, 0, 0.87], [0.5, 0, -0.87]] }, shape: '直線形',
    lewis: { pos: [[-1.5, 0], [0, 0], [1.5, 0]], lp: [[90, 270], [], [90, 270]] } },
};

const state = { mode: 'covalent', mol: 'H2O', lewis: 'dot', lp: true, dip: false, spin: true, pair: 'NaCl', moved: 0, lattice: false, volt: false };
const lesson = { answer: 'show' };
const scene = new Plane($('scene'), { xmin: -3.2, xmax: 3.2, ymin: -2, ymax: 2, pad: { l: 0, r: 0, t: 0, b: 0 } });
const lewis = new Plane($('lewis'), { xmin: -2.4, xmax: 2.4, ymin: -1.5, ymax: 1.5, pad: { l: 0, r: 0, t: 0, b: 0 } });
let rotY = 0.5, rotX = 0.35;

// ---------- 分子の極性 ----------
function polarity(m) {
  // 結合ごとに、電気陰性度の小さい原子から大きい原子へのベクトル × 差
  let px = 0, py = 0, pz = 0;
  for (const [i, j] of m.bonds) {
    const a = m.atoms[i], b = m.atoms[j];
    const d = EN[b[0]] - EN[a[0]];
    const L = Math.hypot(b[1] - a[1], b[2] - a[2], b[3] - a[3]);
    px += (d * (b[1] - a[1])) / L; py += (d * (b[2] - a[2])) / L; pz += (d * (b[3] - a[3])) / L;
  }
  return { v: [px, py, pz], mag: Math.hypot(px, py, pz) };
}

function proj([x, y, z]) {
  const cy = Math.cos(rotY), sy = Math.sin(rotY), cx = Math.cos(rotX), sx = Math.sin(rotX);
  const x1 = cy * x + sy * z, z1 = -sy * x + cy * z;
  const y2 = cx * y - sx * z1, z2 = sx * y + cx * z1;
  return { x: x1 * 1.9, y: y2 * 1.9, z: z2 };
}

function drawMolecule() {
  scene.setView({ xmin: -3.2, xmax: 3.2, ymin: -2, ymax: 2 });
  scene.begin();
  const m = MOLS[state.mol];
  const P = m.atoms.map((a) => proj([a[1], a[2], a[3]]));
  const { ctx } = scene;
  // 結合（多重結合は少しずらしてかく）
  for (const [i, j, o] of m.bonds) {
    const a = P[i], b = P[j];
    const L = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = -(b.y - a.y) / L, ny = (b.x - a.x) / L;
    for (let k = 0; k < o; k++) {
      const off = (k - (o - 1) / 2) * 0.13;
      scene.segment(a.x + nx * off, a.y + ny * off, b.x + nx * off, b.y + ny * off, { color: '#8a939c', width: 6 });
    }
  }
  // 非共有電子対（ふくらみ）
  const lobes = [];
  if (state.lp) {
    for (const [i, dirs] of Object.entries(m.lp)) {
      const a = m.atoms[i];
      for (const d of dirs) {
        const L = RAD[a[0]] + 0.38;
        lobes.push({ c: proj([a[1] + d[0] * L, a[2] + d[1] * L, a[3] + d[2] * L]), base: P[i] });
      }
    }
  }
  const items = [...P.map((p, i) => ({ kind: 'atom', p, i })), ...lobes.map((l) => ({ kind: 'lp', p: l.c, l }))].sort((a, b) => a.p.z - b.p.z);
  for (const it of items) {
    if (it.kind === 'lp') {
      ctx.save();
      ctx.fillStyle = 'rgba(226,112,58,0.18)';
      ctx.strokeStyle = 'rgba(226,112,58,0.6)';
      ctx.beginPath();
      ctx.arc(scene.X(it.p.x), scene.Y(it.p.y), 0.24 * scene.sx, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.restore();
      for (const dd of [-0.07, 0.07]) scene.circle(it.p.x + dd, it.p.y, 3, { px: true, fill: COLORS.warm });
      continue;
    }
    const a = m.atoms[it.i];
    const r = RAD[a[0]] * 1.05 * (1 + it.p.z * 0.06);
    const g = ctx.createRadialGradient(scene.X(it.p.x) - r * scene.sx * 0.3, scene.Y(it.p.y) - r * scene.sx * 0.3, 2, scene.X(it.p.x), scene.Y(it.p.y), r * scene.sx);
    g.addColorStop(0, '#fff');
    g.addColorStop(1, ACOL[a[0]]);
    ctx.save();
    ctx.fillStyle = g;
    ctx.strokeStyle = '#5b6672';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(scene.X(it.p.x), scene.Y(it.p.y), r * scene.sx, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
    scene.text(a[0], it.p.x, it.p.y, { align: 'center', size: 15, bold: true, color: a[0] === 'C' ? '#fff' : COLORS.ink, bg: false });
  }
  // 結合の極性
  if (state.dip) {
    for (const [i, j] of m.bonds) {
      const A = m.atoms[i], B = m.atoms[j];
      if (Math.abs(EN[A[0]] - EN[B[0]]) < 0.05) continue;
      const [lo, hi] = EN[A[0]] < EN[B[0]] ? [i, j] : [j, i];
      scene.text('δ＋', P[lo].x, P[lo].y, { dx: 16, dy: -20, size: 13, bold: true, color: COLORS.main });
      scene.text('δ−', P[hi].x, P[hi].y, { dx: 16, dy: -20, size: 13, bold: true, color: COLORS.red });
    }
    if (lesson.answer === 'show') {
      const pol = polarity(m);
      if (pol.mag > 0.1) {
        const c = proj([0, 0, 0]), e = proj(pol.v.map((x) => (x / pol.mag) * 1.4));
        scene.vector(c.x - (e.x - c.x) * 0.3, c.y - (e.y - c.y) * 0.3 - 0.02, e.x, e.y, { color: COLORS.third, width: 4, head: 14 });
        scene.text('分子全体の極性', e.x, e.y, { dx: 8, dy: 14, size: 13, bold: true, color: COLORS.third });
      }
    }
  }
}

function drawLewis() {
  lewis.begin();
  const m = MOLS[state.mol], L = m.lewis;
  const dot = (x, y) => lewis.circle(x, y, 3.2, { px: true, fill: COLORS.ink });
  for (const [i, j, o] of m.bonds) {
    const [x1, y1] = L.pos[i], [x2, y2] = L.pos[j];
    const len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len, nx = -uy, ny = ux;
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    for (let k = 0; k < o; k++) {
      const off = (k - (o - 1) / 2) * 0.17;
      if (state.lewis === 'line') lewis.segment(x1 + ux * 0.3 + nx * off, y1 + uy * 0.3 + ny * off, x2 - ux * 0.3 + nx * off, y2 - uy * 0.3 + ny * off, { color: COLORS.ink, width: 2.5 });
      else { dot(mx + nx * off - ux * 0.07, my + ny * off - uy * 0.07); dot(mx + nx * off + ux * 0.07, my + ny * off + uy * 0.07); }
    }
  }
  L.pos.forEach(([x, y], i) => {
    lewis.text(m.atoms[i][0], x, y, { align: 'center', size: 22, bold: true });
    if (state.lewis !== 'dot') return;
    for (const deg of L.lp[i]) {
      const a = (deg * Math.PI) / 180, r = m.atoms[i][0] === 'Cl' ? 0.4 : 0.33;
      const cx = x + Math.cos(a) * r, cy = y + Math.sin(a) * r;
      dot(cx - Math.sin(a) * 0.07, cy + Math.cos(a) * 0.07);
      dot(cx + Math.sin(a) * 0.07, cy - Math.cos(a) * 0.07);
    }
  });
}

// ---------- イオン結合 ----------
function drawIonic() {
  scene.setView({ xmin: -3.2, xmax: 3.2, ymin: -2, ymax: 2 });
  scene.begin();
  const mg = state.pair === 'MgO';
  const nmove = mg ? 2 : 1;
  const [M, X] = mg ? ['Mg', 'O'] : ['Na', 'Cl'];
  const valM = mg ? 2 : 1, valX = mg ? 6 : 7;
  if (state.lattice && state.moved >= 1) {
    for (let i = -4; i <= 4; i++) for (let j = -2; j <= 2; j++) {
      const pos = (i + j) % 2 === 0;
      scene.circle(i * 0.7, j * 0.7, pos ? 0.24 : 0.36, { fill: pos ? '#9aa5b1' : '#3fb04f', color: '#5b6672', width: 1 });
      scene.text(pos ? '＋' : '−', i * 0.7, j * 0.7, { align: 'center', size: 14, bold: true, bg: false, color: pos ? COLORS.ink : '#fff' });
    }
    scene.text(`${M}${mg ? '²⁺' : '⁺'}（灰）と ${X}${mg ? '²⁻' : '⁻'}（緑）が交互にならぶ`, 0, -1.85, { align: 'center', size: 14, bold: true });
    return;
  }
  const t = Math.min(1, state.moved);
  const xm = -1.6 + t * 0.4, xx = 1.6 - t * 0.4, R = 0.95;
  // 最外殻と電子
  for (const [x, el, n0, sign] of [[xm, M, valM, -1], [xx, X, valX, 1]]) {
    scene.circle(x, 0, R, { color: '#c3cad1', width: 2 });
    scene.circle(x, 0, 0.42, { fill: el === M ? '#d4d9de' : '#cdeccf', color: '#5b6672', width: 1.5 });
    const ion = t >= 1;
    const charge = ion ? (sign < 0 ? (mg ? '²⁺' : '⁺') : (mg ? '²⁻' : '⁻')) : '';
    scene.text(`${el}${charge}`, x, 0, { align: 'center', size: 17, bold: true, bg: false, color: ion ? (sign < 0 ? COLORS.main : COLORS.red) : COLORS.ink });
    for (let k = 0; k < n0; k++) {
      if (sign < 0 && k < nmove) continue; // 移る電子は別にかく
      const a = (k / 8) * Math.PI * 2 + Math.PI / 2;
      scene.circle(x + R * Math.cos(a), R * Math.sin(a), 7, { px: true, fill: COLORS.main });
    }
  }
  // 移る電子
  for (let k = 0; k < nmove; k++) {
    const a0 = (k / 8) * Math.PI * 2 + Math.PI / 2;
    const sx = xm + R * Math.cos(a0), sy = R * Math.sin(a0);
    const a1 = ((valX + k) / 8) * Math.PI * 2 + Math.PI / 2;
    const ex = xx + R * Math.cos(a1), ey = R * Math.sin(a1);
    const x = sx + (ex - sx) * t, y = sy + (ey - sy) * t + Math.sin(Math.PI * t) * 0.6;
    scene.circle(x, y, 7, { px: true, fill: COLORS.warm });
  }
  if (t >= 1) {
    scene.vector(-0.4, -1.4, 0.4, -1.4, { color: COLORS.third, width: 3 });
    scene.vector(0.4, -1.4, -0.4, -1.4, { color: COLORS.third, width: 3 });
    scene.text('静電気的な引力（クーロン力）', 0, -1.75, { align: 'center', size: 14, bold: true, color: COLORS.third });
  }
  scene.text('内側の電子は省略（最外殻だけかく）', scene.r.xmin, scene.r.ymax, { dx: 10, dy: 14, size: 12, color: COLORS.soft });
}

// ---------- 金属結合 ----------
const electrons = Array.from({ length: 40 }, (_, i) => ({ x: ((i * 37) % 60) / 10 - 3, y: ((i * 23) % 36) / 10 - 1.8, vx: Math.cos(i * 2.1) * 0.8, vy: Math.sin(i * 2.1) * 0.8 }));
function drawMetal(dt) {
  scene.setView({ xmin: -3.2, xmax: 3.2, ymin: -2, ymax: 2 });
  scene.begin();
  for (let i = -4; i <= 4; i++) for (let j = -2; j <= 2; j++) {
    scene.circle(i * 0.75, j * 0.75, 0.25, { fill: '#c3cad1', color: '#5b6672', width: 1.5 });
    scene.text('＋', i * 0.75, j * 0.75, { align: 'center', size: 14, bold: true, bg: false });
  }
  for (const e of electrons) {
    e.vx += (Math.random() - 0.5) * 2 * dt * 3; e.vy += (Math.random() - 0.5) * 2 * dt * 3;
    const sp = Math.hypot(e.vx, e.vy); if (sp > 1.2) { e.vx *= 1.2 / sp; e.vy *= 1.2 / sp; }
    e.x += (e.vx - (state.volt ? 0.9 : 0)) * dt; e.y += e.vy * dt;
    if (e.x < -3.4) e.x += 6.8; if (e.x > 3.4) e.x -= 6.8;
    if (e.y < -2) { e.y = -2; e.vy = Math.abs(e.vy); } if (e.y > 2) { e.y = 2; e.vy = -Math.abs(e.vy); }
    scene.circle(e.x, e.y, 5, { px: true, fill: COLORS.main });
  }
  if (state.volt) {
    scene.text('－ 極', scene.r.xmax, 0, { dx: -10, align: 'right', size: 15, bold: true, color: COLORS.main });
    scene.text('＋ 極', scene.r.xmin, 0, { dx: 10, size: 15, bold: true, color: COLORS.red });
    scene.vector(1, 1.85, -1, 1.85, { color: COLORS.main, width: 3 });
    scene.text('自由電子の流れ', 0, 1.85, { dy: -14, align: 'center', size: 13, bold: true, color: COLORS.main });
  }
}

function drawScene(dt = 0) {
  if (state.mode === 'covalent') { drawMolecule(); drawLewis(); }
  else if (state.mode === 'ionic') drawIonic();
  else drawMetal(dt);
}
const redraw = redrawer(() => drawScene(0));

function update() {
  const s = state, hidden = lesson.answer !== 'show';
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.m === s.mode));
  document.querySelectorAll('#pairSeg button').forEach((b) => b.classList.toggle('active', b.dataset.p === s.pair));
  document.querySelectorAll('#lewisSeg button').forEach((b) => b.classList.toggle('active', b.dataset.l === s.lewis));
  document.querySelectorAll('#molBtns button').forEach((b) => { b.classList.toggle('primary', b.dataset.k === s.mol); b.disabled = !!lesson.molLock && b.dataset.k !== s.mol; });
  $('ionicCtl').hidden = s.mode !== 'ionic';
  $('covCtl').hidden = s.mode !== 'covalent';
  $('metalCtl').hidden = s.mode !== 'metal';
  $('molBox').hidden = s.mode !== 'covalent';
  $('lpChk').checked = s.lp; $('dipChk').checked = s.dip; $('spinChk').checked = s.spin;
  $('latticeChk').checked = s.lattice; $('voltChk').checked = s.volt;
  $('moveBtn').textContent = s.moved >= 1 ? '↺ もとにもどす' : '電子を移す ▶';
  if (s.mode === 'covalent') {
    const m = MOLS[s.mol];
    const shared = m.bonds.reduce((a, b) => a + b[2], 0), lone = Object.values(m.lp).reduce((a, b) => a + b.length, 0);
    const pol = polarity(m);
    $('readout').innerHTML = `${m.name}<br>共有電子対：${shared} 組　非共有電子対：${lone} 組<br>分子の形：<b></b><br>極性：<b></b>`;
    const bs = $('readout').querySelectorAll('b');
    hideable(bs[0], m.shape, hidden);
    hideable(bs[1], pol.mag > 0.1 ? '極性分子（結合の極性が打ち消しあわない）' : m.bonds.some(([i, j]) => m.atoms[i][0] !== m.atoms[j][0]) ? '無極性分子（結合の極性が打ち消しあう）' : '無極性分子', hidden);
    $('note').textContent = '分子はドラッグで回せます。だいだい色のふくらみは非共有電子対。';
    $('hint').textContent = '中心の原子のまわりの電子対（共有・非共有）は、たがいに反発してできるだけ離れる。だから分子の形が決まる。';
  } else if (s.mode === 'ionic') {
    const mg = s.pair === 'MgO';
    $('readout').innerHTML = `${mg ? 'Mg（価電子 2）→ O（価電子 6）' : 'Na（価電子 1）→ Cl（価電子 7）'}<br>移る電子の数：<b></b><br>できる物質：<b></b>`;
    const bs = $('readout').querySelectorAll('b');
    hideable(bs[0], `${mg ? 2 : 1} 個`, hidden);
    hideable(bs[1], mg ? '酸化マグネシウム MgO（Mg²⁺ と O²⁻ が 1 : 1）' : '塩化ナトリウム NaCl（Na⁺ と Cl⁻ が 1 : 1）', hidden);
    $('note').textContent = '';
    $('hint').textContent = '電子が移ると、どちらも貴ガスと同じ電子配置（最外殻 8 個）になる。';
  } else {
    $('readout').innerHTML = '金属の陽イオン（灰色）のまわりを、自由電子（青）が動きまわる。<br>電気が流れる理由：<b></b>';
    hideable($('readout').querySelector('b'), '電圧をかけると自由電子が ＋ 極の方へ流れるから', hidden);
    $('note').textContent = '';
    $('hint').textContent = '自由電子があるので、金属は電気や熱をよく通し、たたくと広がる（展性・延性）。';
  }
  redraw();
}

// ---------- 操作 ----------
let last = performance.now();
function tick(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  if (state.mode === 'covalent' && state.spin && !dragging) { rotY += dt * 0.6; drawMolecule(); }
  if (state.mode === 'ionic' && state.moved > 0 && state.moved < 1) { state.moved = Math.min(1, state.moved + dt * 0.8); if (state.moved >= 1) update(); else drawIonic(); }
  if (state.mode === 'metal') drawMetal(dt);
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
let dragging = null;
$('scene').addEventListener('pointerdown', (e) => { if (state.mode !== 'covalent') return; dragging = { x: e.clientX, y: e.clientY }; $('scene').setPointerCapture(e.pointerId); });
$('scene').addEventListener('pointermove', (e) => {
  if (!dragging) return;
  rotY += (e.clientX - dragging.x) * 0.01; rotX += (e.clientY - dragging.y) * 0.01;
  dragging = { x: e.clientX, y: e.clientY };
  drawMolecule();
});
$('scene').addEventListener('pointerup', () => { dragging = null; });
$('molBtns').innerHTML = Object.entries(MOLS).map(([k, m]) => `<button class="btn" type="button" data-k="${k}">${m.name.split(' ')[1]}</button>`).join('');
document.querySelectorAll('#molBtns button').forEach((b) => b.addEventListener('click', () => { state.mol = b.dataset.k; update(); }));
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
document.querySelectorAll('#pairSeg button').forEach((b) => b.addEventListener('click', () => { state.pair = b.dataset.p; state.moved = 0; update(); }));
document.querySelectorAll('#lewisSeg button').forEach((b) => b.addEventListener('click', () => { state.lewis = b.dataset.l; update(); }));
$('moveBtn').addEventListener('click', () => { state.moved = state.moved >= 1 ? 0 : 0.001; update(); });
for (const [id, k] of [['lpChk', 'lp'], ['dipChk', 'dip'], ['spinChk', 'spin'], ['latticeChk', 'lattice'], ['voltChk', 'volt']]) $(id).addEventListener('change', (e) => { state[k] = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('chemical-bonds', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    if (v.mol && MOLS[v.mol]) state.mol = v.mol;
    if (v.pair) state.pair = v.pair;
    if (v.lewis) state.lewis = v.lewis;
    state.lp = v.lp !== false;
    state.dip = !!v.dip;
    state.moved = 0;
    state.lattice = false;
    state.volt = false;
  }
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.modeLock && b.dataset.m !== state.mode; });
  lesson.molLock = !!v.molLock;
  lesson.answer = v.answer;
  update();
});
