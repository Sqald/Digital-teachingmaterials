'use strict';

/*
 * 三角比の利用（数Ⅰ (2) 図形と計量）
 * 仰角：木の高さ H ＝ 目の高さ ＋ d tan θ。俯角：がけの高さ h、俯角 θ のとき船までの水平距離 ＝ h ÷ tan θ。
 * 2 地点：A から仰角 α、山に d 近づいた B から仰角 β（α ＜ β）。H ＝ d tan α tan β ÷ (tan β − tan α)。
 * 空間：地面の 2 点 A・B（AB ＝ d）から塔の根もと C を見て ∠CAB ＝ α、∠CBA ＝ β。正弦定理で AC ＝ d sin β ÷ sin(α ＋ β)、
 *       A から塔の先 P の仰角 θ で、PC ＝ AC tan θ。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const rad = (d) => (d * Math.PI) / 180;
const DEF = {
  elev: [['d', '木までの距離', 2, 50, 0.5, 'm', 12], ['th', '仰角 θ', 1, 80, 1, '°', 35], ['h0', '目の高さ', 0, 2, 0.05, 'm', 1.5]],
  dep: [['h', 'がけの高さ', 5, 200, 1, 'm', 60], ['th', '俯角 θ', 1, 80, 1, '°', 20]],
  two: [['d', 'AB の距離', 10, 1000, 10, 'm', 300], ['al', '仰角 α（A）', 1, 80, 0.5, '°', 25], ['be', '仰角 β（B）', 1, 85, 0.5, '°', 40]],
  space: [['d', 'AB の距離', 10, 300, 1, 'm', 100], ['al', '∠CAB ＝ α', 5, 120, 1, '°', 60], ['be', '∠CBA ＝ β', 5, 120, 1, '°', 75], ['th', '仰角 θ（A から）', 1, 80, 1, '°', 30]],
};
const state = { mode: 'elev', v: {} };
for (const [m, list] of Object.entries(DEF)) { state.v[m] = {}; for (const [k, , , , , , d] of list) state.v[m][k] = d; }
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: 0, xmax: 10, ymin: 0, ymax: 6, pad: { l: 10, r: 10, t: 10, b: 10 } });
const V = () => state.v[state.mode];
function arc(P, a0, a1, r, label, col) {
  const { ctx } = plane, X = plane.X(P.x), Y = plane.Y(P.y);
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X, Y, r, -Math.max(a0, a1), -Math.min(a0, a1)); ctx.stroke(); ctx.restore();
  const m = -(a0 + a1) / 2; plane.text(label, P.x, P.y, { dx: Math.cos(m) * (r + 16), dy: Math.sin(m) * (r + 10), align: 'center', size: 13, bold: true, color: col });
}
function result() {
  const v = V();
  if (state.mode === 'elev') return { H: v.h0 + v.d * Math.tan(rad(v.th)) };
  if (state.mode === 'dep') return { x: v.h / Math.tan(rad(v.th)) };
  if (state.mode === 'two') { if (v.be <= v.al) return { bad: 'β は α より大きくしよう（山に近づくと見上げる角は大きくなる）' }; const ta = Math.tan(rad(v.al)), tb = Math.tan(rad(v.be)); const H = (v.d * ta * tb) / (tb - ta); return { H, x: H / tb }; }
  if (v.al + v.be >= 180) return { bad: 'α ＋ β が 180° 以上では三角形ができない' };
  const AC = (v.d * Math.sin(rad(v.be))) / Math.sin(rad(v.al + v.be)); return { AC, H: AC * Math.tan(rad(v.th)) };
}
function draw() {
  const v = V(), r = result(), hidden = lesson.answer !== 'show';
  if (r.bad) { plane.setView({ xmin: 0, xmax: 10, ymin: 0, ymax: 6 }); plane.begin(); plane.text(r.bad, 5, 3, { align: 'center', size: 15, bold: true, color: COLORS.red }); return; }
  if (state.mode === 'elev') {
    const W = v.d * 1.25, Hh = Math.max(r.H * 1.15, 3);
    plane.setView({ xmin: -W * 0.08, xmax: W, ymin: -Hh * 0.08, ymax: Hh });
    plane.begin();
    plane.rect(-W, -Hh, W * 2, 0, { fill: '#cfe0b4' });
    plane.rect(v.d - 0.15, 0, v.d + 0.15, r.H, { fill: '#8a6a4a' }); plane.circle(v.d, r.H, Math.min(W, Hh) * 0.06, { fill: '#3f8f4a' });
    plane.segment(0, 0, 0, v.h0, { color: COLORS.ink, width: 3 }); plane.point(0, v.h0, { r: 5, color: COLORS.ink });
    plane.segment(0, v.h0, v.d, v.h0, { color: COLORS.soft, width: 1.5, dash: [5, 4] });
    plane.segment(0, v.h0, v.d, r.H, { color: COLORS.warm, width: 2.5 });
    arc({ x: 0, y: v.h0 }, 0, rad(v.th), 40, `θ ＝ ${fmt(v.th, 1)}°`, COLORS.warm);
    plane.text(`d ＝ ${fmt(v.d, 1)} m`, v.d / 2, 0, { dy: 14, align: 'center', size: 13, bold: true });
    plane.text(hidden ? '高さ ？' : `高さ ${fmt(r.H, 2)} m`, v.d, r.H / 2, { dx: 10, size: 14, bold: true, color: COLORS.red });
  } else if (state.mode === 'dep') {
    const W = Math.max(r.x * 1.2, v.h), Hh = v.h * 1.3;
    plane.setView({ xmin: -W * 0.15, xmax: W, ymin: -Hh * 0.15, ymax: Hh });
    plane.begin();
    plane.rect(-W, -Hh, 3 * W, 0, { fill: '#9cc6ea' });
    plane.poly([[-W, 0], [0, 0], [0, v.h], [-W, v.h]], { close: true, fill: '#b9a27a' });
    plane.point(0, v.h, { r: 5, color: COLORS.ink });
    plane.segment(0, v.h, W, v.h, { color: COLORS.soft, width: 1.5, dash: [5, 4] });
    plane.segment(0, v.h, r.x, 0, { color: COLORS.warm, width: 2.5 });
    arc({ x: 0, y: v.h }, -rad(v.th), 0, 46, `俯角 ${fmt(v.th, 1)}°`, COLORS.warm);
    plane.text('⛵', r.x, 0, { align: 'center', baseline: 'bottom', size: 22, bg: false });
    plane.text(`h ＝ ${fmt(v.h, 0)} m`, 0, v.h / 2, { dx: -8, align: 'right', size: 13, bold: true });
    plane.text(hidden ? '距離 ？' : `距離 ${fmt(r.x, 1)} m`, r.x / 2, 0, { dy: 16, align: 'center', size: 14, bold: true, color: COLORS.red });
  } else if (state.mode === 'two') {
    const top = { x: v.d + r.x, y: r.H }, W = top.x * 1.12, Hh = r.H * 1.2;
    plane.setView({ xmin: -W * 0.05, xmax: W, ymin: -Hh * 0.12, ymax: Hh });
    plane.begin();
    plane.rect(-W, -Hh, 3 * W, 0, { fill: '#cfe0b4' });
    plane.poly([[top.x - r.H * 1.6, 0], [top.x, r.H], [top.x + r.H * 1.4, 0]], { close: true, fill: '#9aa67a' });
    plane.segment(top.x, 0, top.x, r.H, { color: COLORS.red, width: 2, dash: [5, 4] });
    for (const [x, a, n] of [[0, v.al, 'A'], [v.d, v.be, 'B']]) { plane.segment(x, 0, top.x, r.H, { color: COLORS.warm, width: 2 }); plane.point(x, 0, { r: 5, color: COLORS.ink, label: n, dy: 22 }); arc({ x, y: 0 }, 0, rad(a), n === 'A' ? 50 : 36, `${fmt(a, 1)}°`, COLORS.warm); }
    plane.text(`d ＝ ${fmt(v.d, 0)} m`, v.d / 2, 0, { dy: 16, align: 'center', size: 13, bold: true });
    plane.text(hidden ? 'H ？' : `H ＝ ${fmt(r.H, 1)} m`, top.x, r.H / 2, { dx: 8, size: 14, bold: true, color: COLORS.red });
  } else {
    // ななめから見た図（地面は平行四辺形にゆがめる）
    const A = { x: 0, y: 0 }, B = { x: v.d, y: 0 }, AC = r.AC, Cx = AC * Math.cos(rad(v.al)), Cy = AC * Math.sin(rad(v.al));
    const pr = (x, y, z) => [x + y * 0.55, y * 0.35 + z];
    const pts = [pr(0, 0, 0), pr(v.d, 0, 0), pr(Cx, Cy, 0), pr(Cx, Cy, r.H)];
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    plane.setView({ xmin: Math.min(...xs) - span * 0.15, xmax: Math.max(...xs) + span * 0.15, ymin: Math.min(...ys) - span * 0.12, ymax: Math.max(...ys) + span * 0.1 });
    plane.begin();
    const [pa, pb, pc, pp] = pts;
    plane.poly([pa, pb, pc], { close: true, fill: 'rgba(120,170,90,0.2)', color: COLORS.ink, width: 2 });
    plane.segment(...pc, ...pp, { color: COLORS.red, width: 4 });
    plane.segment(...pa, ...pp, { color: COLORS.warm, width: 2, dash: [6, 4] });
    for (const [p, n] of [[pa, 'A'], [pb, 'B'], [pc, 'C'], [pp, 'P']]) plane.point(p[0], p[1], { r: 5, color: COLORS.ink, label: n });
    plane.text(`d ＝ ${fmt(v.d, 0)} m`, (pa[0] + pb[0]) / 2, 0, { dy: 16, align: 'center', size: 13, bold: true });
    plane.text(`α ＝ ${fmt(v.al, 0)}°`, pa[0], pa[1], { dx: 30, dy: -6, size: 12, bold: true, color: COLORS.main });
    plane.text(`β ＝ ${fmt(v.be, 0)}°`, pb[0], pb[1], { dx: -60, dy: -6, size: 12, bold: true, color: COLORS.main });
    plane.text(`仰角 θ ＝ ${fmt(v.th, 0)}°`, (pa[0] + pp[0]) / 2, (pa[1] + pp[1]) / 2, { dx: -10, align: 'right', size: 12, bold: true, color: COLORS.warm });
    plane.text(hidden ? 'PC ？' : `PC ＝ ${fmt(r.H, 1)} m`, pp[0], (pc[1] + pp[1]) / 2, { dx: 8, size: 14, bold: true, color: COLORS.red });
    void A; void B;
  }
}
const redraw = redrawer(draw);

function build() {
  $('sliders').innerHTML = DEF[state.mode].map(([k, n, lo, hi, st, u]) => `<div class="slider"><span class="name">${n}</span><input type="range" id="s_${k}" min="${lo}" max="${hi}" step="${st}"${u === '°' ? ' data-snap="30,45,60"' : ''} aria-label="${n}"><span class="val" id="v_${k}"></span></div>`).join('');
  for (const [k] of DEF[state.mode]) $(`s_${k}`).addEventListener('input', (e) => { V()[k] = Number(e.target.value); update(); });
}
function update() {
  const v = V(), r = result(), hidden = lesson.answer !== 'show';
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  for (const [k, , , , , u] of DEF[state.mode]) { $(`s_${k}`).value = v[k]; $(`v_${k}`).textContent = `${fmt(v[k], 2)} ${u}`; $(`s_${k}`).disabled = lesson.lock; }
  const t = (a) => fmt(Math.tan(rad(a)), 4);
  let html;
  if (r.bad) html = r.bad;
  else if (state.mode === 'elev') html = `高さ ＝ 目の高さ ＋ d × tan θ<br>＝ ${fmt(v.h0, 2)} ＋ ${fmt(v.d, 1)} × tan ${fmt(v.th, 1)}°<br>＝ ${fmt(v.h0, 2)} ＋ ${fmt(v.d, 1)} × ${t(v.th)} ＝ <b></b>`;
  else if (state.mode === 'dep') html = `水平距離 ＝ h ÷ tan θ ＝ ${fmt(v.h, 0)} ÷ tan ${fmt(v.th, 1)}°<br>＝ ${fmt(v.h, 0)} ÷ ${t(v.th)} ＝ <b></b>`;
  else if (state.mode === 'two') html = `B から山のふもとまで x とすると<br>H ＝ x tan β ＝ (x ＋ d) tan α<br>H ＝ d tan α tan β ÷ (tan β − tan α)<br>＝ ${fmt(v.d, 0)} × ${t(v.al)} × ${t(v.be)} ÷ (${t(v.be)} − ${t(v.al)}) ＝ <b></b><br>x ＝ <span></span>`;
  else html = `∠ACB ＝ 180° − ${fmt(v.al, 0)}° − ${fmt(v.be, 0)}° ＝ ${fmt(180 - v.al - v.be, 0)}°<br>正弦定理：AC ＝ d sin β ÷ sin ∠ACB ＝ <span></span><br>PC ＝ AC × tan θ ＝ <b></b>`;
  $('calc').innerHTML = html;
  const b = $('calc').querySelector('b'), s = $('calc').querySelector('span');
  if (b) hideable(b, state.mode === 'dep' ? `${fmt(r.x, 2)} m` : `${fmt(r.H, 2)} m`, hidden);
  if (s) hideable(s, state.mode === 'two' ? `${fmt(r.x, 1)} m` : `${fmt(r.AC, 2)} m`, hidden);
  redraw();
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; build(); update(); }));
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
build(); update();

window.Steps.init('surveying', (v, { entered }) => {
  if (entered) {
    if (DEF[v.mode]) { state.mode = v.mode; build(); }
    const th = Number(v.angle);
    if (v.angle !== null && v.angle !== '' && Number.isFinite(th) && 'th' in V()) V().th = th;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
