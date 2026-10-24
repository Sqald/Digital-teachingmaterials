'use strict';

/*
 * 特別な四角形の関係（中2 B(2) 図形の合同）
 * 2本の対角線の長さ・交わる角・交点で分ける割合を無段階で変えて四角形をつくる。
 * 対角線がそれぞれの中点で交わると平行四辺形、さらに長さが等しいと長方形、垂直だとひし形、両方なら正方形。
 * 包含関係の図（四角形 ⊃ 台形 ⊃ 平行四辺形 ⊃ 長方形・ひし形、重なりが正方形）で今の形の場所を示す。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const G = window.Geom;
const $ = (id) => document.getElementById(id);

const state = { p: 7, q: 5, th: 60, s: 0.5, t: 0.5, goal: null };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { xmin: -6, xmax: 6, ymin: -4.2, ymax: 4.2 });
const eq = (a, b) => Math.abs(a - b) < 1e-6;

function verts() {
  const { p, q, th, s, t } = state;
  const w = { x: Math.cos(G.rad(th)), y: Math.sin(G.rad(th)) };
  let P = [{ x: -s * p, y: 0 }, G.mul(w, -t * q), { x: (1 - s) * p, y: 0 }, G.mul(w, (1 - t) * q)];
  // 辺 BC が下で水平になるように回し、まん中に置く
  const a = -G.dir(P[1], P[2]);
  P = P.map((v) => G.rotate(v, { x: 0, y: 0 }, a));
  const O = G.rotate({ x: 0, y: 0 }, { x: 0, y: 0 }, a);
  const xs = P.map((v) => v.x), ys = P.map((v) => v.y);
  const c = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
  return { P: P.map((v) => G.sub(v, c)), O: G.sub(O, c) };
}

function classify() {
  const { p, q, th, s, t } = state;
  const mid = eq(s, 0.5) && eq(t, 0.5), same = eq(p, q), perp = eq(th, 90);
  const trap = eq(s, t) || eq(s + t, 1);
  const set = new Set(['quad']);
  if (trap) set.add('trap');
  if (mid) set.add('para');
  if (mid && same) set.add('rect');
  if (mid && perp) set.add('rhom');
  let name;
  if (mid && same && perp) name = '正方形';
  else if (mid && same) name = '長方形';
  else if (mid && perp) name = 'ひし形';
  else if (mid) name = '平行四辺形';
  else if (trap && same) name = '等脚台形';
  else if (trap) name = '台形';
  else if (perp && (eq(s, 0.5) || eq(t, 0.5))) name = 'たこ形';
  else name = 'ふつうの四角形';
  return { name, set, mid, same, perp };
}

const GOALS = [['sq', '正方形', 'rect', 'rhom'], ['rect', '長方形', 'rect'], ['rhom', 'ひし形', 'rhom'], ['para', '平行四辺形', 'para'], ['trap', '台形', 'trap']];

function draw() {
  const { P, O } = verts(), c = classify(), hidden = lesson.answer !== 'show';
  const [A, B, C, D] = P;
  plane.begin();
  plane.poly(P.map((v) => [v.x, v.y]), { close: true, fill: 'rgba(31,122,209,0.12)', color: COLORS.ink, width: 2.8 });
  plane.segment(A.x, A.y, C.x, C.y, { color: COLORS.red, width: 2.2 });
  plane.segment(B.x, B.y, D.x, D.y, { color: COLORS.main, width: 2.2 });
  G.angleMark(plane, C, O, D, { r: 20, color: COLORS.third, label: `${fmt(state.th, 1)}°`, labelGap: 16, size: 13 });
  if (c.mid || eq(state.s, 0.5)) { G.ticks(plane, A, O, 1, { color: COLORS.red }); G.ticks(plane, O, C, 1, { color: COLORS.red }); }
  if (c.mid || eq(state.t, 0.5)) { G.ticks(plane, B, O, 2, { color: COLORS.main }); G.ticks(plane, O, D, 2, { color: COLORS.main }); }
  plane.point(O.x, O.y, { r: 4, color: COLORS.third });
  plane.text('O', O.x, O.y, { dx: -12, dy: 10, bold: true, color: COLORS.third });
  const cen = { x: 0, y: 0 };
  P.forEach((v, i) => { plane.point(v.x, v.y, { r: 5, color: COLORS.ink }); G.vertexLabel(plane, 'ABCD'[i], v, cen); });
  if (!hidden) {
    // 辺の長さと内角
    P.forEach((v, i) => {
      const prev = P[(i + 3) % 4], next = P[(i + 1) % 4];
      G.angleMark(plane, prev, v, next, { r: 16, color: COLORS.soft, label: `${fmt(G.angleAt(prev, v, next), 0)}°`, labelGap: 16, size: 12 });
      G.edgeLabel(plane, fmt(G.dist(v, next), 2), v, next, cen, { size: 12, color: COLORS.soft });
    });
  }
  drawVenn(c, hidden);
}

const vc = $('venn'), vctx = vc.getContext('2d');
const REG = [
  ['quad', '四角形', [0.02, 0.04, 0.98, 0.96], '#5b6672'],
  ['trap', '台形', [0.07, 0.17, 0.93, 0.92], '#8a4fd1'],
  ['para', '平行四辺形', [0.12, 0.3, 0.88, 0.88], '#23885b'],
  ['rect', '長方形', [0.18, 0.44, 0.62, 0.84], '#d0402b'],
  ['rhom', 'ひし形', [0.38, 0.44, 0.82, 0.84], '#1f7ad1'],
];
function drawVenn(c, hidden) {
  const r = vc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  vc.width = Math.max(1, r.width * dpr); vc.height = Math.max(1, r.height * dpr);
  const ctx = vctx; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height;
  ctx.clearRect(0, 0, W, H);
  ctx.font = `700 ${Math.max(11, Math.min(15, W / 36))}px ${Plot.FONT}`;
  ctx.textBaseline = 'top';
  for (const [k, label, [x1, y1, x2, y2], col] of REG) {
    const on = !hidden && c.set.has(k);
    ctx.fillStyle = on ? `${col}22` : 'rgba(255,255,255,0)';
    ctx.strokeStyle = col; ctx.lineWidth = on ? 3 : 1.5;
    ctx.beginPath(); ctx.roundRect(x1 * W, y1 * H, (x2 - x1) * W, (y2 - y1) * H, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = col; ctx.textAlign = k === 'rhom' ? 'right' : 'left';
    ctx.fillText(label, k === 'rhom' ? x2 * W - 8 : x1 * W + 8, y1 * H + 6);
  }
  ctx.fillStyle = '#1f2933'; ctx.textAlign = 'center';
  ctx.fillText('正方形', 0.5 * W, 0.6 * H);
  if (hidden) return;
  // 今の形の位置
  const pos = c.set.has('rect') && c.set.has('rhom') ? [0.5, 0.72] : c.set.has('rect') ? [0.28, 0.66] : c.set.has('rhom') ? [0.72, 0.66] : c.set.has('para') ? [0.5, 0.38] : c.set.has('trap') ? [0.5, 0.235] : [0.5, 0.1];
  ctx.fillStyle = '#e2703a';
  ctx.beginPath(); ctx.arc(pos[0] * W, pos[1] * H + 8, 8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
}
const redraw = redrawer(draw);

function update() {
  const c = classify(), hidden = lesson.answer !== 'show';
  for (const k of ['p', 'q', 'th', 's', 't']) { $(`${k}R`).value = state[k]; $(`${k}R`).disabled = lesson.lock; }
  $('pV').textContent = fmt(state.p, 2); $('qV').textContent = fmt(state.q, 2); $('thV').textContent = `${fmt(state.th, 1)}°`;
  $('sV').textContent = fmt(state.s, 3); $('tV').textContent = fmt(state.t, 3);
  $('qR').dataset.snap = String(state.p);
  $('tR').dataset.snap = [0.5, state.s, 1 - state.s].map((v) => Math.round(v * 1000) / 1000).join(',');
  $('name').innerHTML = '<span></span>';
  hideable($('name').firstChild, c.name, hidden);
  const rows = [['平行四辺形', 'para', ['○', '×', '×']], ['長方形', 'rect', ['○', '○', '×']], ['ひし形', 'rhom', ['○', '×', '○']], ['正方形', 'sq', ['○', '○', '○']]];
  const cur = c.name === '正方形' ? 'sq' : c.name === '長方形' ? 'rect' : c.name === 'ひし形' ? 'rhom' : c.name === '平行四辺形' ? 'para' : '';
  const now = [c.mid, c.same, c.perp];
  $('tbl').innerHTML = '<tr><th></th><th>それぞれの中点で交わる</th><th>長さが等しい</th><th>垂直に交わる</th></tr>'
    + rows.map(([n, k, v]) => `<tr><th class="${!hidden && cur === k ? 'cur' : ''}">${n}</th>${v.map((x) => `<td class="${!hidden && cur === k ? 'cur' : ''}">${x}</td>`).join('')}</tr>`).join('')
    + `<tr><th>今の形</th>${now.map((x) => `<td>${x ? '○' : '×'}</td>`).join('')}</tr>`;
  [...$('tbl').querySelectorAll('tr')].slice(1, 5).forEach((tr) => tr.querySelectorAll('td').forEach((td) => hideable(td, td.textContent, hidden)));
  $('goalRow').innerHTML = GOALS.map(([k, n]) => `<button class="btn" type="button" data-g="${k}" aria-pressed="${state.goal === k}">${n}</button>`).join('');
  $('goalRow').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { state.goal = state.goal === b.dataset.g ? null : b.dataset.g; update(); }));
  if (state.goal) {
    const g = GOALS.find((x) => x[0] === state.goal);
    const ok = g.slice(2).every((k) => c.set.has(k));
    const exact = ok && (g[1] === c.name);
    $('goalRes').innerHTML = ok ? `<span style="color:#23885b">${g[1]}ができた！${exact || hidden ? "" : `（${c.name}も${g[1]}のなかま）`}</span>` : `<span style="color:#5b6672">${g[1]}になるように、対角線を変えよう</span>`;
  } else $('goalRes').textContent = '形を選んで、その形になるように対角線を変えよう';
  redraw();
}

for (const k of ['p', 'q', 'th', 's', 't']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('quadrilaterals', (v, { entered }) => {
  if (entered) {
    const PRE = { para: [7, 5, 60, 0.5, 0.5], rect: [7, 7, 60, 0.5, 0.5], rhom: [7, 5, 90, 0.5, 0.5], sq: [6, 6, 90, 0.5, 0.5], trap: [7, 5, 70, 0.6, 0.6], quad: [7, 5, 65, 0.35, 0.6] };
    if (v.shape && PRE[v.shape]) [state.p, state.q, state.th, state.s, state.t] = PRE[v.shape];
    if (v.goal !== undefined) state.goal = v.goal || null;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
