'use strict';

/*
 * 相似な図形の面積比・体積比（中3 B(1) 図形の相似）
 * 相似比が 1 : k のとき、周の長さの比は 1 : k、面積の比は 1 : k²、体積の比は 1 : k³。
 * k が整数のときは、大きい図形の中にもとの図形が k² 個（立体なら k³ 個）入ることを線で見せる。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const state = { mode: 'plane', k: 2, tile: true, guess: null };
const lesson = { ratio: 'show' };

const plane = new Plane($('plane'), { xmin: 0, xmax: 10, ymin: 0, ymax: 8 });

// もとの三角形
const T = [[0, 0], [2, 0], [0.7, 1.6]];

function drawPlane() {
  const k = state.k;
  const ox = 3; // 大きい三角形の左はし
  plane.setView({ xmin: -0.6, xmax: ox + 2 * 4 + 0.6, ymin: -0.9, ymax: 1.6 * 4 + 0.6 });
  plane.begin();
  const small = T;
  const big = T.map(([x, y]) => [ox + x * k, y * k]);
  plane.poly(small, { close: true, fill: 'rgba(31,122,209,0.3)', color: COLORS.main, width: 2.5 });
  plane.poly(big, { close: true, fill: 'rgba(226,112,58,0.18)', color: COLORS.warm, width: 3 });
  if (state.tile && Number.isInteger(k)) {
    // 3辺に平行な線で k² 個の小さい三角形に区切る
    const [A, B, C] = big;
    const at = (P, Q, t) => [P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t];
    for (let i = 1; i < k; i++) {
      const t = i / k;
      const seg = (p, q) => plane.segment(p[0], p[1], q[0], q[1], { color: COLORS.warm, width: 1.5 });
      seg(at(C, A, t), at(C, B, t)); // AB に平行
      seg(at(A, B, t), at(A, C, t)); // BC に平行
      seg(at(B, C, t), at(B, A, t)); // CA に平行
    }
    // 1つだけもとの三角形と同じ色に
    plane.poly([A, at(A, B, 1 / k), at(A, C, 1 / k)], { close: true, fill: 'rgba(31,122,209,0.3)' });
  }
  plane.text('もとの図形', 1, 0, { dy: 18, align: 'center', bold: true, color: COLORS.main });
  plane.text(`${fmt(k, 1)} 倍に拡大`, ox + k, 0, { dy: 18, align: 'center', bold: true, color: COLORS.warm });
  plane.text('2 cm', 1, 0, { dy: -10, align: 'center', size: 12, color: COLORS.main });
  plane.text(`${fmt(2 * k, 1)} cm`, ox + k, 0, { dy: -10, align: 'center', size: 12, color: COLORS.warm });
}

// 立方体を等角図で（x 右奥、y 左奥、z 上）
function iso(x, y, z) {
  return [(x - y) * 0.866, z + (x + y) * 0.5];
}
function cube(ox, oy, s, fillTop, fillL, fillR, stroke, grid) {
  const P = (x, y, z) => { const [u, v] = iso(x, y, z); return [ox + u, oy + v]; };
  const faces = [
    [[P(0, 0, s), P(s, 0, s), P(s, s, s), P(0, s, s)], fillTop],
    [[P(0, 0, 0), P(s, 0, 0), P(s, 0, s), P(0, 0, s)], fillR],
    [[P(0, 0, 0), P(0, s, 0), P(0, s, s), P(0, 0, s)], fillL],
  ];
  for (const [pts, fill] of faces) plane.poly(pts, { close: true, fill, color: stroke, width: 2.5 });
  if (grid > 1) {
    const g = s / grid;
    for (let i = 1; i < grid; i++) {
      const t = i * g;
      const seg = (a, b) => plane.segment(a[0], a[1], b[0], b[1], { color: stroke, width: 1 });
      seg(P(t, 0, s), P(t, s, s)); seg(P(0, t, s), P(s, t, s)); // 上の面
      seg(P(t, 0, 0), P(t, 0, s)); seg(P(0, 0, t), P(s, 0, t)); // 右の面
      seg(P(0, t, 0), P(0, t, s)); seg(P(0, 0, t), P(0, s, t)); // 左の面
    }
  }
}

function drawSolid() {
  const k = state.k;
  plane.setView({ xmin: -1.2, xmax: 10.2, ymin: -0.9, ymax: 8.2 });
  plane.begin();
  const s = 0.95;
  cube(0.3, 0.3, s, 'rgba(31,122,209,0.45)', 'rgba(31,122,209,0.25)', 'rgba(31,122,209,0.35)', COLORS.main, 0);
  const grid = state.tile && Number.isInteger(k) ? k : 0;
  cube(5.4, 0.3, s * k, 'rgba(226,112,58,0.35)', 'rgba(226,112,58,0.15)', 'rgba(226,112,58,0.25)', COLORS.warm, grid);
  plane.text('もとの立方体', 0.3, 0, { dy: 18, align: 'center', bold: true, color: COLORS.main });
  plane.text(`${fmt(k, 1)} 倍に拡大`, 5.4, 0, { dy: 18, align: 'center', bold: true, color: COLORS.warm });
}

function draw() {
  if (state.mode === 'plane') drawPlane();
  else drawSolid();
}
const redraw = redrawer(draw);

const pow = (k, n) => fmt(k ** n, 3);

function update() {
  const k = state.k;
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.mode === state.mode));
  $('kRange').value = k;
  $('kVal').textContent = fmt(k, 1);
  $('tileChk').checked = state.tile;
  const hidden = lesson.ratio !== 'show';
  const solid = state.mode === 'solid';
  const rows = solid
    ? [['相似比（辺の長さの比）', `1 : ${fmt(k, 1)}`, false], ['表面積の比', `1 : ${pow(k, 2)}`, true], ['体積の比', `1 : ${pow(k, 3)}`, true]]
    : [['相似比（辺の長さの比）', `1 : ${fmt(k, 1)}`, false], ['周の長さの比', `1 : ${fmt(k, 1)}`, true], ['面積の比', `1 : ${pow(k, 2)}`, true]];
  $('readout').innerHTML = rows.map(([name]) => `${name}　<b></b>`).join('<br>');
  [...$('readout').querySelectorAll('b')].forEach((b, i) => hideable(b, rows[i][1], hidden && rows[i][2]));
  if (Number.isInteger(k) && state.tile && k > 1) {
    $('readout').innerHTML += `<br><span class="note">${solid ? `小さい立方体が ${k}×${k}×${k} ＝ ` : `もとの三角形が `}<b></b> 個入る</span>`;
    hideable($('readout').querySelector('.note b'), `${k ** (solid ? 3 : 2)}`, hidden);
  }
  // 予想
  $('guessQ').textContent = `予想：相似比が 1 : k のとき、${solid ? '体積' : '面積'}の比は？`;
  const right = solid ? 'k3' : 'k2';
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.g === state.guess)));
  const gr = $('guessResult');
  gr.className = 'result';
  gr.textContent = '';
  if (state.guess && !hidden) {
    const ok = state.guess === right;
    gr.textContent = ok ? '正解！' : 'ちがうよ。数えて確かめよう';
    gr.classList.add(ok ? 'ok' : 'ng');
  } else if (state.guess) gr.textContent = '予想しました';
  // 表
  const t = $('table');
  t.innerHTML = '<tr><th>相似比</th><th>面積比</th><th>体積比</th></tr>';
  for (const kk of [1, 2, 3, 4]) {
    const tr = document.createElement('tr');
    [`1 : ${kk}`, `1 : ${kk * kk}`, `1 : ${kk ** 3}`].forEach((c, j) => {
      const td = document.createElement('td');
      td.textContent = c;
      if (hidden && j > 0) {
        td.classList.add('hidden', 'reveal');
        td.addEventListener('click', () => td.classList.remove('hidden', 'reveal'));
      }
      if (kk === k) td.classList.add('now');
      tr.append(td);
    });
    t.append(tr);
  }
  redraw();
}

// ---------- 操作 ----------

document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.mode; state.guess = null; update(); }));
$('kRange').addEventListener('input', (e) => { state.k = Number(e.target.value); update(); });
$('tileChk').addEventListener('change', (e) => { state.tile = e.target.checked; update(); });
document.querySelectorAll('#guess button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));

new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('similarity', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    const k = Number(v.k);
    if (v.k !== null && v.k !== '' && Number.isFinite(k)) state.k = Math.max(1, Math.min(4, Math.round(k * 2) / 2));
    state.tile = v.tile !== false;
    state.guess = null;
  }
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.mode && !!v.lock && b.dataset.mode !== v.mode; });
  $('kRange').disabled = !!v.lock;
  lesson.ratio = v.ratio;
  update();
});
