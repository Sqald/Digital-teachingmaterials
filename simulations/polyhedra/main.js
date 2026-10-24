'use strict';

/*
 * 正多面体とオイラーの多面体定理（中1 B(2) 空間図形・数A 発展）
 * 5 つの正多面体や角柱・角錐を回しながら、面・辺・頂点の数を数え、（頂点）−（辺）＋（面）＝ 2 を確かめる。
 * 頂点を切り落とす量を無段階で変えると切頂多面体になり、数は変わっても v − e ＋ f ＝ 2 のまま。
 * 立体の面は、頂点の集まりの凸包（全部の点を包む最小の立体）として自動で求める。
 */

const { hideable, fmt } = window.Plot;
const S3 = window.Solid3D;
const $ = (id) => document.getElementById(id);
const PHI = (1 + Math.sqrt(5)) / 2;

const sgn = [-1, 1];
const cyc = (a, b, c) => [[a, b, c], [b, c, a], [c, a, b]];
const all3 = (fn) => { const out = []; for (const x of sgn) for (const y of sgn) for (const z of sgn) out.push(fn(x, y, z)); return out; };
const ngon = (n, r, z, rot = 0) => Array.from({ length: n }, (_, i) => { const t = (2 * Math.PI * i) / n + rot; return [r * Math.cos(t), r * Math.sin(t), z]; });
const SOLIDS = {
  tetra: { name: '正四面体', regular: true, pts: () => [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]] },
  cube: { name: '立方体（正六面体）', regular: true, pts: () => all3((x, y, z) => [x, y, z]) },
  octa: { name: '正八面体', regular: true, pts: () => [[1.4, 0, 0], [-1.4, 0, 0], [0, 1.4, 0], [0, -1.4, 0], [0, 0, 1.4], [0, 0, -1.4]] },
  dodeca: { name: '正十二面体', regular: true, pts: () => [...all3((x, y, z) => [x, y, z]), ...sgn.flatMap((a) => sgn.flatMap((b) => cyc(0, a / PHI, b * PHI)))].map((p) => p.map((x) => x * 0.85)) },
  icosa: { name: '正二十面体', regular: true, pts: () => sgn.flatMap((a) => sgn.flatMap((b) => cyc(0, a, b * PHI))).map((p) => p.map((x) => x * 0.8)) },
  tri: { name: '三角柱', pts: () => [...ngon(3, 1.2, -1), ...ngon(3, 1.2, 1)] },
  pent: { name: '五角柱', pts: () => [...ngon(5, 1.2, -0.9), ...ngon(5, 1.2, 0.9)] },
  sqpyr: { name: '四角錐', pts: () => [...ngon(4, 1.3, -0.8, Math.PI / 4), [0, 0, 1.2]] },
  hexpyr: { name: '六角錐', pts: () => [...ngon(6, 1.3, -0.8), [0, 0, 1.2]] },
};

// ---------- 凸包（点が少ないので、すべての3点の組を調べる） ----------
function hull(pts) {
  const n = pts.length, faces = [], seen = new Set();
  const span = Math.max(...pts.flat().map(Math.abs)) || 1, eps = 1e-6 * span;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
    const nrm = S3.cross(S3.sub(pts[j], pts[i]), S3.sub(pts[k], pts[i]));
    const L = Math.hypot(...nrm);
    if (L < 1e-9) continue;
    const u = nrm.map((x) => x / L), d = S3.dot(u, pts[i]);
    let pos = 0, neg = 0;
    const on = [];
    for (let m = 0; m < n; m++) { const s = S3.dot(u, pts[m]) - d; if (s > eps) pos++; else if (s < -eps) neg++; else on.push(m); }
    if (pos && neg) continue;
    const key = on.slice().sort((a, b) => a - b).join(',');
    if (seen.has(key)) continue;
    seen.add(key);
    // 面の上の点を角度の順に
    const c = S3.avg(on.map((m) => pts[m]));
    const e1 = S3.norm(S3.sub(pts[on[0]], c)), e2 = S3.cross(u, e1);
    on.sort((a, b) => Math.atan2(S3.dot(S3.sub(pts[a], c), e2), S3.dot(S3.sub(pts[a], c), e1)) - Math.atan2(S3.dot(S3.sub(pts[b], c), e2), S3.dot(S3.sub(pts[b], c), e1)));
    faces.push(on);
  }
  return faces;
}
function truncate(pts, s) {
  if (s <= 1e-9) return pts;
  const m = S3.mesh(pts, hull(pts));
  const out = [];
  for (const e of m.e) {
    const a = pts[e.a], b = pts[e.b];
    for (const [p, q] of [[a, b], [b, a]]) {
      const r = p.map((x, i) => x + (q[i] - x) * s);
      if (!out.some((o) => Math.hypot(...S3.sub(o, r)) < 1e-6)) out.push(r);
    }
  }
  return out;
}

const state = { solid: 'cube', cut: 0, vnum: false, fnum: false, spin: true };
const lesson = { answer: 'show', lock: false };
let cache = {};
function build(id, cut) {
  const key = `${id}-${cut}`;
  if (cache[key]) return cache[key];
  const pts = truncate(SOLIDS[id].pts(), cut);
  const m = S3.mesh(pts, hull(pts));
  const shapes = {};
  for (const f of m.f) shapes[f.idx.length] = (shapes[f.idx.length] || 0) + 1;
  const deg = new Map();
  for (const e of m.e) { deg.set(e.a, (deg.get(e.a) || 0) + 1); deg.set(e.b, (deg.get(e.b) || 0) + 1); }
  cache[key] = { m, v: pts.length, e: m.e.length, f: m.f.length, shapes, deg: [...new Set(deg.values())] };
  return cache[key];
}
const NAMES = { 3: '三角形', 4: '四角形', 5: '五角形', 6: '六角形', 8: '八角形', 10: '十角形' };

const view = new S3.View($('view'), { yaw: 30, pitch: 22, onChange: () => draw() });
function draw() {
  const d = build(state.solid, state.cut);
  view.begin(1.9, [0, 0, 0]);
  const pv = view.drawMesh(d.m, { fill: (f) => ['', '', '', 'rgba(226,112,58,0.22)', 'rgba(31,122,209,0.18)', 'rgba(35,136,91,0.2)', 'rgba(138,79,209,0.2)'][f.idx.length] || 'rgba(91,102,114,0.18)', stroke: '#1f2933' });
  const { ctx } = view;
  ctx.font = '700 12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (state.vnum) d.m.v.forEach((p, i) => { const q = pv[i]; ctx.fillStyle = '#d0402b'; ctx.beginPath(); ctx.arc(q.x, q.y, 9, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillText(String(i + 1), q.x, q.y + 0.5); });
  if (state.fnum) d.m.f.forEach((f, i) => { if (!view.facing(f.n)) return; const q = view.project(f.c); ctx.fillStyle = '#1f2933'; ctx.fillText(String(i + 1), q.x, q.y); });
}

function update() {
  const hidden = lesson.answer !== 'show';
  $('polySel').value = state.solid; $('polySel').disabled = lesson.lock;
  $('cutR').value = state.cut; $('cutV').textContent = state.cut ? fmt(state.cut, 2) : 'なし';
  $('vChk').checked = state.vnum; $('fChk').checked = state.fnum; $('spinChk').checked = state.spin;
  const d = build(state.solid, state.cut), S = SOLIDS[state.solid];
  const faceTxt = Object.entries(d.shapes).map(([k, n]) => `${NAMES[k] || `${k}角形`} ${n} 枚`).join('、');
  $('info').innerHTML = `<b style="font-size:1.2rem;color:inherit">${S.name}${state.cut ? '（頂点を切り落とした形）' : ''}</b><br>面の形：${faceTxt}${S.regular && !state.cut ? '（すべて合同な正多角形）' : ''}<br>`
    + `1 つの頂点に集まる辺の数：${d.deg.join('・')}<br>面の数 f ＝ <b></b>、辺の数 e ＝ <b></b>、頂点の数 v ＝ <b></b><br>v − e ＋ f ＝ <b></b>`;
  const bs = $('info').querySelectorAll('b');
  hideable(bs[1], String(d.f), hidden);
  hideable(bs[2], String(d.e), hidden);
  hideable(bs[3], String(d.v), hidden);
  hideable(bs[4], `${d.v} − ${d.e} ＋ ${d.f} ＝ ${d.v - d.e + d.f}`, hidden);
  $('tbl').innerHTML = '<tr><th>立体</th><th>面</th><th>辺</th><th>頂点</th><th>v−e＋f</th></tr>' + Object.entries(SOLIDS).map(([k, s]) => { const x = build(k, 0); return `<tr data-k="${k}" class="${k === state.solid ? 'cur' : ''}"><td>${s.name}</td><td class="n">${x.f}</td><td class="n">${x.e}</td><td class="n">${x.v}</td><td class="n">${x.v - x.e + x.f}</td></tr>`; }).join('');
  $('tbl').querySelectorAll('td.n').forEach((td) => hideable(td, td.textContent, hidden));
  $('tbl').querySelectorAll('tr[data-k]').forEach((tr) => tr.addEventListener('click', (e) => { if (lesson.lock || e.target.classList.contains('reveal')) return; state.solid = tr.dataset.k; update(); }));
  draw();
}

for (const [k, s] of Object.entries(SOLIDS)) { const o = document.createElement('option'); o.value = k; o.textContent = s.name; $('polySel').append(o); }
$('polySel').addEventListener('change', (e) => { state.solid = e.target.value; update(); });
$('cutR').addEventListener('input', (e) => { state.cut = Number(e.target.value); update(); });
$('vChk').addEventListener('change', (e) => { state.vnum = e.target.checked; draw(); });
$('fChk').addEventListener('change', (e) => { state.fnum = e.target.checked; draw(); });
$('spinChk').addEventListener('change', (e) => { state.spin = e.target.checked; });
let last = performance.now();
function tick(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
  if (state.spin) { view.yaw += dt * 12; draw(); }
  requestAnimationFrame(tick);
}
new ResizeObserver(() => draw()).observe(document.querySelector('.sim'));
update();
requestAnimationFrame(tick);

window.Steps.init('polyhedra', (v, { entered }) => {
  if (entered) {
    if (v.solid && SOLIDS[v.solid]) state.solid = v.solid;
    const c = Number(v.cut);
    state.cut = v.cut !== null && v.cut !== '' && Number.isFinite(c) ? Math.min(0.5, Math.max(0, c)) : 0;
    if (v.numbers === 'on') { state.vnum = true; state.fnum = true; }
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
