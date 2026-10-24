'use strict';

/*
 * 空間の直線と平面の位置関係（中1 B(2) 空間図形）
 * 直方体 ABCD−EFGH（上の面 ABCD、E は A の真下）で、もとにする辺（または面）を選ぶと、
 * ほかの辺・面との関係（平行・交わる・ねじれの位置／辺をふくむ・平行・垂直／平行・垂直）を色分けする。
 * 予想モードでは、生徒が辺を押して色をつけ、答え合わせをする。
 */

const { hideable, fmt } = window.Plot;
const S3 = window.Solid3D;
const $ = (id) => document.getElementById(id);
const EDGES = ['AB', 'BC', 'CD', 'DA', 'EF', 'FG', 'GH', 'HE', 'AE', 'BF', 'CG', 'DH'];
const FACES = { ABCD: '上の面 ABCD', EFGH: '下の面 EFGH', ABFE: '前の面 ABFE', DCGH: '奥の面 DCGH', ADHE: '左の面 ADHE', BCGF: '右の面 BCGF' };
const CAT = {
  par: ['平行', '#23885b'], cross: ['交わる', '#1f7ad1'], skew: ['ねじれの位置', '#d0402b'],
  on: ['辺をふくむ', '#1f2933'], perp: ['垂直', '#d0402b'], fpar: ['平行', '#23885b'],
};
const state = { mode: 'ee', ref: 'AB', refF: 'ABCD', a: 6, b: 4, c: 3, guess: false, g: {}, checked: false };
const lesson = { answer: 'show', lock: false };

const V = () => { const { a, b, c } = state; return { A: [0, 0, c], B: [a, 0, c], C: [a, b, c], D: [0, b, c], E: [0, 0, 0], F: [a, 0, 0], G: [a, b, 0], H: [0, b, 0] }; };
const dir = (e, v) => S3.norm(S3.sub(v[e[1]], v[e[0]]));
function edgeRel(e1, e2) {
  if (e1 === e2) return null;
  const v = V();
  if (e1[0] === e2[0] || e1[0] === e2[1] || e1[1] === e2[0] || e1[1] === e2[1]) return 'cross';
  if (Math.abs(Math.abs(S3.dot(dir(e1, v), dir(e2, v))) - 1) < 1e-9) return 'par';
  return 'skew';
}
function faceNormal(f, v) { return S3.norm(S3.cross(S3.sub(v[f[1]], v[f[0]]), S3.sub(v[f[3]], v[f[0]]))); }
function edgeFaceRel(e, f) {
  const v = V();
  if (f.includes(e[0]) && f.includes(e[1])) return 'on';
  const d = S3.dot(dir(e, v), faceNormal(f, v));
  return Math.abs(d) < 1e-9 ? 'fpar' : 'perp';
}
function faceRel(f1, f2) {
  if (f1 === f2) return null;
  const v = V();
  return Math.abs(Math.abs(S3.dot(faceNormal(f1, v), faceNormal(f2, v))) - 1) < 1e-9 ? 'fpar' : 'perp';
}

const view = new S3.View($('view'), { yaw: 30, pitch: 22, onChange: () => draw() });
view.dragHook = (e) => {
  if (!state.guess || state.mode !== 'ee') return false;
  const r = $('view').getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  const v = V(), sh = (p) => [p[0] - state.a / 2, p[1] - state.b / 2, p[2]];
  let best = null, bd = 12;
  for (const ed of EDGES) {
    if (ed === state.ref) continue;
    const p = view.project(sh(v[ed[0]])), q = view.project(sh(v[ed[1]]));
    const dx = q.x - p.x, dy = q.y - p.y, t = Math.max(0, Math.min(1, ((x - p.x) * dx + (y - p.y) * dy) / (dx * dx + dy * dy || 1)));
    const d = Math.hypot(p.x + dx * t - x, p.y + dy * t - y);
    if (d < bd) { bd = d; best = ed; }
  }
  if (!best) return false;
  const order = [undefined, 'par', 'cross', 'skew'];
  state.g[best] = order[(order.indexOf(state.g[best]) + 1) % order.length];
  state.checked = false;
  update();
  return true;
};

function draw() {
  const v = V(), sh = (p) => [p[0] - state.a / 2, p[1] - state.b / 2, p[2]];
  const hidden = lesson.answer !== 'show';
  view.begin(Math.hypot(state.a, state.b, state.c) * 0.6, [0, 0, state.c / 2]);
  const cube = S3.mesh(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map((k) => sh(v[k])), [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [3, 2, 6, 7], [0, 3, 7, 4], [1, 2, 6, 5]]);
  const fkeys = ['ABCD', 'EFGH', 'ABFE', 'DCGH', 'ADHE', 'BCGF'];
  view.drawMesh(cube, {
    fill: (f, i) => {
      const fk = fkeys[i];
      if (state.mode === 'ff') { if (fk === state.refF) return 'rgba(226,112,58,0.35)'; if (hidden) return 'rgba(31,122,209,0.04)'; return faceRel(state.refF, fk) === 'fpar' ? 'rgba(35,136,91,0.25)' : 'rgba(208,64,43,0.15)'; }
      if (state.mode === 'ef') { if (hidden) return 'rgba(31,122,209,0.04)'; const r = edgeFaceRel(state.ref, fk); return r === 'on' ? 'rgba(91,102,114,0.15)' : r === 'fpar' ? 'rgba(35,136,91,0.22)' : 'rgba(208,64,43,0.15)'; }
      return 'rgba(31,122,209,0.04)';
    },
    stroke: 'rgba(31,41,51,0.5)', width: 1.2,
  });
  // 辺の色
  if (state.mode !== 'ff') {
    for (const ed of EDGES) {
      let col = null, w = 4;
      if (ed === state.ref) { col = '#e2703a'; w = 6; }
      else if (state.mode === 'ee') {
        const shown = state.guess ? state.g[ed] : hidden ? null : edgeRel(state.ref, ed);
        if (shown) col = CAT[shown][1];
        if (state.guess && state.checked && state.g[ed] !== edgeRel(state.ref, ed)) {
          const p = view.project(sh(v[ed[0]])), q = view.project(sh(v[ed[1]]));
          view.ctx.fillStyle = '#b4471a'; view.ctx.font = '700 16px sans-serif'; view.ctx.fillText('×', (p.x + q.x) / 2 + 4, (p.y + q.y) / 2 - 4);
        }
      }
      if (col) view.line(sh(v[ed[0]]), sh(v[ed[1]]), { color: col, width: w, dash: state.mode === 'ee' && !state.guess && edgeRel(state.ref, ed) === 'skew' ? [8, 5] : null });
    }
  }
  for (const [k, p] of Object.entries(v)) view.text(k, sh(p), { dx: p[0] ? 9 : -14, dy: p[2] ? -9 : 12, bold: true, color: '#5b6672' });
}

function update() {
  const hidden = lesson.answer !== 'show';
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.m === state.mode));
  const ff = state.mode === 'ff';
  $('refLabel').textContent = ff ? 'もとにする面' : 'もとにする辺';
  const opts = ff ? Object.entries(FACES) : EDGES.map((e) => [e, `辺 ${e}`]);
  if ($('refSel').dataset.mode !== state.mode) { $('refSel').innerHTML = opts.map(([k, l]) => `<option value="${k}">${l}</option>`).join(''); $('refSel').dataset.mode = state.mode; }
  $('refSel').value = ff ? state.refF : state.ref;
  $('refSel').disabled = lesson.lock;
  for (const k of ['a', 'b', 'c']) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = fmt(state[k], 2); }
  $('guessRow').hidden = state.mode !== 'ee';
  $('guessChk').checked = state.guess;
  const keys = state.mode === 'ee' ? ['par', 'cross', 'skew'] : state.mode === 'ef' ? ['on', 'fpar', 'perp'] : ['fpar', 'perp'];
  $('legend').innerHTML = keys.map((k) => `<span><i style="border-color:${CAT[k][1]}"></i>${CAT[k][0]}</span>`).join('') + `<span><i style="border-color:#e2703a"></i>もとにする${ff ? '面' : '辺'}</span>`;
  // 一覧
  let groups;
  if (state.mode === 'ee') groups = keys.map((k) => [k, EDGES.filter((e) => edgeRel(state.ref, e) === k).map((e) => `辺 ${e}`)]);
  else if (state.mode === 'ef') groups = keys.map((k) => [k, Object.keys(FACES).filter((f) => edgeFaceRel(state.ref, f) === k).map((f) => `面 ${f}`)]);
  else groups = keys.map((k) => [k, Object.keys(FACES).filter((f) => faceRel(state.refF, f) === k).map((f) => `面 ${f}`)]);
  const title = { ee: (k) => `辺 ${state.ref} と${CAT[k][0] === '交わる' ? '交わる' : CAT[k][0] === '平行' ? '平行な' : 'ねじれの位置にある'}辺`, ef: (k) => (k === 'on' ? `辺 ${state.ref} をふくむ面` : `辺 ${state.ref} と${CAT[k][0]}な面`), ff: (k) => `面 ${state.refF} と${CAT[k][0]}な面` }[state.mode];
  $('lists').innerHTML = groups.map(([k, list]) => `<div><span style="color:${CAT[k][1]};font-weight:700">${title(k)}</span>：<b></b></div>`).join('');
  [...$('lists').querySelectorAll('b')].forEach((b, i) => hideable(b, `${groups[i][1].join('、') || 'なし'}（${groups[i][1].length}）`, hidden || state.guess));
  if (state.guess && state.checked) {
    const right = EDGES.filter((e) => e !== state.ref && state.g[e] === edgeRel(state.ref, e)).length;
    $('guessRes').innerHTML = `<span class="${right === 11 ? 'res-ok' : 'res-ng'}">11 本中 ${right} 本正解</span>`;
  } else $('guessRes').textContent = state.guess ? '辺を押すたびに 平行 → 交わる → ねじれ → なし と変わる' : '';
  draw();
}

document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
$('refSel').addEventListener('change', (e) => { if (state.mode === 'ff') state.refF = e.target.value; else { state.ref = e.target.value; state.g = {}; state.checked = false; } update(); });
for (const k of ['a', 'b', 'c']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('guessChk').addEventListener('change', (e) => { state.guess = e.target.checked; state.g = {}; state.checked = false; update(); });
$('checkBtn').addEventListener('click', () => { state.checked = true; update(); });
new ResizeObserver(() => draw()).observe(document.querySelector('.sim'));
update();

window.Steps.init('space-lines', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    if (v.ref && EDGES.includes(v.ref)) state.ref = v.ref;
    if (v.refF && FACES[v.refF]) state.refF = v.refF;
    if (v.guess) { state.guess = true; state.g = {}; state.checked = false; } else state.guess = false;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
