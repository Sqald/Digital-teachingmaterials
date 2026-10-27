'use strict';

/*
 * 核反応と結合エネルギー（物理 (4) 原子核）
 * 質量は原子の質量（u、電子をふくむ。水素原子 1.007825、中性子 1.008665 を使うと電子の分が打ち消し合う）。1 u ＝ 931.5 MeV。
 * 曲線はワイツゼッカーの質量公式（安定な Z）で、点は実際の値。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const MH = 1.007825, MN = 1.008665, UMEV = 931.494, U = 1.66054e-27, MEV = 1.602e-13;
const NUC = [['²H（重水素）', 1, 2, 2.014102], ['³H（三重水素）', 1, 3, 3.016049], ['⁴He', 2, 4, 4.002603], ['⁶Li', 3, 6, 6.015123], ['¹²C', 6, 12, 12], ['¹⁶O', 8, 16, 15.994915], ['⁵⁶Fe', 26, 56, 55.934936], ['⁹²Kr', 36, 92, 91.926156], ['¹⁴¹Ba', 56, 141, 140.914411], ['²³⁵U', 92, 235, 235.04393], ['²³⁸U', 92, 238, 238.050788]];
const by = (name) => NUC.find((n) => n[0].startsWith(name));
const BA = ([, Z, A, M]) => ((Z * MH + (A - Z) * MN - M) * UMEV) / A;
const state = { mode: 'defect', nuc: 2 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 250, ymin: 0, ymax: 10, pad: { l: 44, r: 10, t: 8, b: 24 } });
$('nucSel').innerHTML = NUC.map((n, i) => `<option value="${i}">${n[0]}</option>`).join('');
function semf(A) { const Z = A / (2 + 0.0155 * A ** (2 / 3)), B = 15.75 * A - 17.8 * A ** (2 / 3) - 0.711 * (Z * (Z - 1)) / A ** (1 / 3) - 23.7 * ((A - 2 * Z) ** 2) / A; return B / A; }
function draw() {
  const hidden = lesson.answer !== 'show';
  plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0, xFormat: (v) => `${v}`, yFormat: (v) => `${v} MeV` });
  plane.func((A) => semf(A), { color: 'rgba(31,122,209,0.45)', width: 2, from: 8, to: 250 });
  NUC.forEach((n) => { plane.point(n[2], BA(n), { r: 4, color: COLORS.main }); plane.text(n[0].replace(/（.*/, ''), n[2], BA(n), { dy: -8, align: 'center', size: 10, bg: false }); });
  plane.rect(50, 0, 66, 10, { fill: 'rgba(226,112,58,0.08)' }); plane.text('いちばん安定', 58, 9.5, { align: 'center', size: 11, bold: true, color: COLORS.warm, bg: false });
  if (state.mode === 'defect') { const n = NUC[state.nuc]; plane.point(n[2], BA(n), { r: 7, color: COLORS.red }); }
  if (!hidden && state.mode === 'fusion') { const a = by('²H'), b = by('⁴He'); plane.vector(a[2], BA(a), b[2], BA(b), { color: COLORS.red, width: 3 }); plane.text('核融合', 6, 4.5, { size: 12, bold: true, color: COLORS.red, bg: false }); }
  if (!hidden && state.mode === 'fission') { const u = by('²³⁵U'), ba = by('¹⁴¹Ba'), kr = by('⁹²Kr'); plane.vector(u[2], BA(u), ba[2], BA(ba), { color: COLORS.red, width: 3 }); plane.vector(u[2], BA(u), kr[2], BA(kr), { color: COLORS.red, width: 3 }); plane.text('核分裂', 200, 7, { size: 12, bold: true, color: COLORS.red, bg: false }); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show';
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('nucRow').hidden = state.mode !== 'defect'; $('nucSel').value = state.nuc;
  if (state.mode === 'defect') {
    const [name, Z, A, M] = NUC[state.nuc], parts = Z * MH + (A - Z) * MN, dm = parts - M;
    $('calc').innerHTML = `${name}：陽子 ${Z} 個・中性子 ${A - Z} 個<br>ばらばらの質量 ${Z} × ${MH} ＋ ${A - Z} × ${MN} ＝ ${fmt(parts, 6)} u<br>原子核（原子）の質量 ${M} u<br>質量欠損 Δm ＝ <b></b><br>結合エネルギー Δmc² ＝ <span></span>`;
    hideable($('calc').querySelector('b'), `${fmt(dm, 6)} u（${(dm * U).toExponential(3)} kg）`, hidden);
    hideable($('calc').querySelector('span'), `${fmt(dm * UMEV, 2)} MeV、核子 1 個あたり ${fmt((dm * UMEV) / A, 3)} MeV`, hidden);
  } else {
    let lhs, rhs, eq;
    if (state.mode === 'fusion') { lhs = [by('²H')[3], by('³H')[3]]; rhs = [by('⁴He')[3], MN]; eq = '²H ＋ ³H → ⁴He ＋ n'; }
    else { lhs = [by('²³⁵U')[3], MN]; rhs = [by('¹⁴¹Ba')[3], by('⁹²Kr')[3], 3 * MN]; eq = '²³⁵U ＋ n → ¹⁴¹Ba ＋ ⁹²Kr ＋ 3n'; }
    const L = lhs.reduce((a, b) => a + b, 0), R = rhs.reduce((a, b) => a + b, 0), dm = L - R, Q = dm * UMEV, fuel = state.mode === 'fusion' ? by('²H')[3] + by('³H')[3] : by('²³⁵U')[3];
    const perKg = (Q * MEV) / (fuel * U);
    $('calc').innerHTML = `${eq}<br>反応前の質量 ${fmt(L, 6)} u → 反応後 ${fmt(R, 6)} u<br>減った質量 Δm ＝ <b></b><br>出るエネルギー Q ＝ Δm × 931.5 MeV ＝ <span></span><br>燃料 1 kg あたり：<i></i>`;
    hideable($('calc').querySelector('b'), `${fmt(dm, 6)} u`, hidden);
    hideable($('calc').querySelector('span'), `${fmt(Q, 1)} MeV（1 回の反応で）`, hidden);
    hideable($('calc').querySelector('i'), `${perKg.toExponential(2)} J（石炭を燃やす約 3 × 10⁷ J/kg の ${fmt(perKg / 3e7 / 1e6, 1)} 百万倍）`, hidden);
  }
  redraw();
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
$('nucSel').addEventListener('change', (e) => { state.nuc = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('nuclear-energy', (v, { entered }) => {
  if (entered) { if (['defect', 'fusion', 'fission'].includes(v.mode)) state.mode = v.mode; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
