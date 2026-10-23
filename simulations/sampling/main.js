'use strict';

/*
 * 標本調査（中3 D(1) 標本調査）
 * 袋の中の 1200 個の碁石（母集団）から無作為に標本を取り出し、黒の割合から全体の黒の個数を推定する。
 * 何回もくり返すと推定値は散らばるが、標本を大きくすると散らばりが小さくなり、本当の値の近くに集まる。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const COLS = 40, ROWS = 30, N = COLS * ROWS;
const state = { p: 0.3, black: [], n: 30, sample: null, history: [], seed: 7 };
const lesson = { truth: 'show', bag: 'open' };

function makeBag() {
  const rand = window.Stats.rng(state.seed);
  const k = Math.round(N * state.p);
  const arr = Array.from({ length: N }, (_, i) => i < k);
  for (let i = N - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  state.black = arr;
  state.sample = null;
  state.history = [];
}

function drawSample(n) {
  const idx = new Set();
  while (idx.size < n) idx.add(Math.floor(Math.random() * N));
  const list = [...idx];
  const k = list.filter((i) => state.black[i]).length;
  state.sample = { n, list, k };
  state.history.push({ n, r: k / n });
}

// ---------- 袋（母集団） ----------

function drawPop() {
  const c = $('pop');
  const rect = c.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  c.width = Math.round(rect.width * dpr);
  c.height = Math.round(rect.height * dpr);
  const ctx = c.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, rect.width, rect.height);
  const cell = Math.min(rect.width / COLS, rect.height / ROWS);
  const ox = (rect.width - cell * COLS) / 2, oy = (rect.height - cell * ROWS) / 2;
  const rr = cell * 0.4;
  const stone = (x, y, black, ring) => {
    ctx.beginPath();
    ctx.arc(x, y, rr, 0, Math.PI * 2);
    ctx.fillStyle = black ? '#1f2933' : '#fff';
    ctx.fill();
    ctx.strokeStyle = ring ? COLORS.red : '#b9c4cf';
    ctx.lineWidth = ring ? 2.5 : 1;
    ctx.stroke();
  };
  const inSample = new Set(state.sample ? state.sample.list : []);
  if (lesson.bag === 'open') {
    for (let i = 0; i < N; i++) {
      const x = ox + (i % COLS + 0.5) * cell, y = oy + (Math.floor(i / COLS) + 0.5) * cell;
      stone(x, y, state.black[i], inSample.has(i));
    }
    // 取り出した石をもう一度上にかいて目立たせる
    for (const i of inSample) stone(ox + (i % COLS + 0.5) * cell, oy + (Math.floor(i / COLS) + 0.5) * cell, state.black[i], true);
  } else {
    ctx.fillStyle = '#e9dfc9';
    ctx.strokeStyle = '#a99f88';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(ox, oy, cell * COLS, cell * ROWS, 18);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7a6f58';
    ctx.font = `bold 16px ${window.Plot.FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`袋の中（碁石 ${N} 個）は見えません`, rect.width / 2, oy + 28);
    if (state.sample) {
      const list = [...state.sample.list].sort((a, b) => state.black[b] - state.black[a]);
      const per = Math.min(20, list.length);
      const big = Math.min(cell * 1.8, (cell * COLS - 40) / per);
      list.forEach((i, j) => {
        const x = rect.width / 2 + ((j % per) - (per - 1) / 2) * big;
        const y = oy + 70 + Math.floor(j / per) * big;
        ctx.beginPath();
        ctx.arc(x, y, big * 0.42, 0, Math.PI * 2);
        ctx.fillStyle = state.black[i] ? '#1f2933' : '#fff';
        ctx.fill();
        ctx.strokeStyle = '#7a6f58';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      });
      ctx.fillStyle = '#7a6f58';
      ctx.font = `14px ${window.Plot.FONT}`;
      ctx.fillText('取り出した標本', rect.width / 2, oy + 52);
    }
  }
}

// ---------- 推定値の散らばり ----------

const est = new Plane($('est'), { equal: false, xmin: 0, xmax: 1, ymin: 0, ymax: 3.6, xStep: 0.1, yStep: 1, xLabel: '黒の割合', yLabel: '', pad: { l: 64, r: 10, t: 10, b: 26 } });
const ROW = { 10: 3, 30: 2, 100: 1 };

function drawEst() {
  est.begin();
  est.grid();
  const { ctx, r } = est;
  // x 軸
  ctx.strokeStyle = COLORS.ink;
  est.segment(0, 0.2, r.xmax, 0.2, { color: COLORS.ink, width: 1.5 });
  for (let x = 0; x <= r.xmax + 1e-9; x += 0.1) est.text(fmt(x, 1), x, 0.2, { dy: 12, align: 'center', size: 12, color: COLORS.soft, bg: false });
  for (const n of [10, 30, 100]) {
    est.text(`${n} 個`, 0, ROW[n], { dx: -8, align: 'right', bold: true, size: 13 });
    est.segment(0, ROW[n] - 0.35, r.xmax, ROW[n] - 0.35, { color: COLORS.grid, width: 1 });
  }
  // 同じくらいの値は上に積む
  const stacks = {};
  for (const h of state.history) {
    const key = `${h.n}-${Math.round(h.r * 100)}`;
    const k = (stacks[key] = (stacks[key] || 0) + 1) - 1;
    const y = ROW[h.n] - 0.3 + k * 0.08;
    est.point(h.r, Math.min(y, ROW[h.n] + 0.5), { r: 4, color: h === state.history[state.history.length - 1] ? COLORS.red : COLORS.main });
  }
  if (lesson.truth === 'show') {
    est.segment(state.p, 0.2, state.p, 3.55, { color: COLORS.red, width: 2, dash: [6, 4] });
    est.text('本当の割合', state.p, 3.55, { dx: 6, size: 12, color: COLORS.red, bold: true, baseline: 'top' });
  }
}

function redrawAll() { drawPop(); drawEst(); }
const redraw = redrawer(redrawAll);

function update() {
  document.querySelectorAll('#nSeg button').forEach((b) => b.classList.toggle('active', Number(b.dataset.n) === state.n));
  $('task').textContent = lesson.bag === 'open'
    ? `袋の中に白と黒の碁石が合わせて ${N} 個あります。全部数えずに、黒い碁石の個数を推定しよう。`
    : `袋の中に白と黒の碁石が合わせて ${N} 個あります（中は見えません）。標本を取り出して、黒い碁石の個数を推定しよう。`;
  const s = state.sample;
  $('readout').innerHTML = s
    ? `取り出した ${s.n} 個のうち、黒は <b>${s.k}</b> 個<br>黒の割合 ＝ ${s.k} ÷ ${s.n} ＝ <b>${fmt(s.k / s.n, 3)}</b><br>袋全体の黒は　${N} × ${fmt(s.k / s.n, 3)} ≒ <b>${Math.round((N * s.k) / s.n)}</b> 個と推定`
    : '「無作為に取り出す」を押して、標本を取り出そう。';
  const black = state.black.filter(Boolean).length;
  $('truth').innerHTML = '本当の黒の個数（全数調査）：<b></b>';
  hideable($('truth').querySelector('b'), `${black} 個（割合 ${fmt(black / N, 3)}）`, lesson.truth !== 'show');
  const lines = [10, 30, 100].map((n) => {
    const v = state.history.filter((h) => h.n === n).map((h) => h.r);
    return v.length ? `${n} 個：${v.length} 回、${fmt(Math.min(...v), 2)} 〜 ${fmt(Math.max(...v), 2)}` : null;
  }).filter(Boolean);
  $('spread').textContent = lines.length ? `推定した割合の範囲　${lines.join('　／　')}` : '標本の大きさを変えて何回も取り出すと、点の散らばり方はどうなるかな？';
  redraw();
}

// ---------- 操作 ----------

document.querySelectorAll('#nSeg button').forEach((b) => b.addEventListener('click', () => { state.n = Number(b.dataset.n); update(); }));
$('drawBtn').addEventListener('click', () => { drawSample(state.n); update(); });
$('draw20Btn').addEventListener('click', () => { for (let i = 0; i < 20; i++) drawSample(state.n); update(); });
$('clearBtn').addEventListener('click', () => { state.history = []; state.sample = null; update(); });
$('newBagBtn').addEventListener('click', () => {
  state.seed = Math.floor(Math.random() * 1e6);
  state.p = Math.round((0.15 + Math.random() * 0.4) * 100) / 100;
  makeBag();
  update();
});

makeBag();
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('sampling', (v, { entered }) => {
  if (entered) {
    const n = Number(v.n);
    if ([10, 30, 100].includes(n)) state.n = n;
    if (v.reset) { state.history = []; state.sample = null; }
  }
  document.querySelectorAll('#nSeg button').forEach((b) => { b.disabled = !!v.nLock && Number(b.dataset.n) !== state.n; });
  $('newBagBtn').disabled = !!v.nLock;
  lesson.truth = v.truth;
  lesson.bag = v.bag;
  update();
});
