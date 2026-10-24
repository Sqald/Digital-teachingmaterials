'use strict';

/*
 * 熱の伝わり方（中3 理1-(7) エネルギー・中2 気象の前提）
 * 伝導：金属の棒の一方のはしを加熱すると、熱は加熱した所から順に伝わり、ろうがとけていく。材料で速さがちがう（銅 ＞ アルミ ＞ 鉄 ＞ ガラス）。
 * 対流：水の下を加熱すると、あたためられた水が上へ動いて全体があたたまる。水面の近くを加熱すると上だけがあたたまる。
 * 放射：電球の光をあてると、黒いかんがいちばん早くあたたまる（黒は光をよく吸収し、よく放射もする）。
 */

const { Plane, hideable, COLORS, fmt, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);
const MATS = { cu: ['銅', 1.0], al: ['アルミニウム', 0.62], fe: ['鉄', 0.2], ss: ['ステンレス', 0.05], gl: ['ガラス', 0.008], wd: ['木', 0.002] };
const CANS = [['黒', 0.95, '#1f2933'], ['白', 0.3, '#f2f2f2'], ['銀', 0.08, '#c0c6cc']];
const N = 40, G = 24, T0 = 20, K = 0.06;
const state = { mode: 'cond', a: 'cu', b: 'fe', pos: 'bottom', d: 20, lamp: true, play: false, t: 0, guess: null };
const lesson = { answer: 'show', lock: false };
let sim;
function reset() {
  state.t = 0;
  sim = { rods: [new Float64Array(N).fill(T0), new Float64Array(N).fill(T0)], wax: [[], []], grid: new Float64Array(G * G).fill(T0), parts: Array.from({ length: 60 }, () => [Math.random(), Math.random()]), cans: [T0, T0, T0], hist: [] };
}
reset();

const WAX = [4, 10, 16, 22, 28, 34];
function stepSim(dt) {
  state.t += dt;
  if (state.mode === 'cond') {
    sim.rods.forEach((rod, r) => {
      const k = MATS[r ? state.b : state.a][1] * 18;
      const sub = Math.ceil(k * dt / 0.4);
      for (let s = 0; s < sub; s++) {
        const h = (k * dt) / sub, nx = rod.slice();
        nx[0] = 100;
        for (let i = 1; i < N - 1; i++) nx[i] = rod[i] + h * (rod[i - 1] - 2 * rod[i] + rod[i + 1]) - 0.002 * dt / sub * (rod[i] - T0);
        nx[N - 1] = nx[N - 2];
        rod.set(nx);
      }
      WAX.forEach((i, j) => { if (!sim.wax[r][j] && rod[i] > 55) sim.wax[r][j] = state.t; });
    });
    sim.hist.push([state.t, sim.rods[0][16], sim.rods[1][16]]);
  } else if (state.mode === 'conv') {
    const g = sim.grid, nx = new Float64Array(G * G), heatB = state.pos === 'bottom';
    const top = (() => { let s = 0; for (let x = 0; x < G; x++) s += g[x]; return s / G; })();
    const bot = (() => { let s = 0; for (let x = 0; x < G; x++) s += g[(G - 1) * G + x]; return s / G; })();
    // A ＞ 0 で、左のかべにそって上がり、右のかべにそって下がる流れ
    const A = heatB ? Math.min(3, 0.8 + Math.max(0, bot - top) * 0.05) : 0;
    const vel = (x, y) => [A * Math.PI * Math.sin(Math.PI * x) * Math.cos(Math.PI * y), -A * Math.PI * Math.cos(Math.PI * x) * Math.sin(Math.PI * y)];
    // 双線形補間（少しの移動も温度に反映させる）
    const at = (x, y) => {
      const fx = Math.max(0, Math.min(G - 1, x * G - 0.5)), fy = Math.max(0, Math.min(G - 1, y * G - 0.5));
      const i = Math.min(G - 2, Math.floor(fx)), j = Math.min(G - 2, Math.floor(fy)), a = fx - i, b = fy - j;
      return g[j * G + i] * (1 - a) * (1 - b) + g[j * G + i + 1] * a * (1 - b) + g[(j + 1) * G + i] * (1 - a) * b + g[(j + 1) * G + i + 1] * a * b;
    };
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
      const x = (i + 0.5) / G, y = (j + 0.5) / G, [u, v] = vel(x, y);
      // y は上から下へ。v＞0 は下向き
      let T = at(x - u * dt * K, y - v * dt * K);
      const nb = (di, dj) => g[Math.max(0, Math.min(G - 1, j + dj)) * G + Math.max(0, Math.min(G - 1, i + di))];
      // 上をあたためたときは、あたたかい水が水面にそって横に広がる（たてにはほとんど混ざらない）
      const dh = heatB ? 0.02 : 0.25, dv = heatB ? 0.02 : 0.004;
      T += dt * (dh * (nb(1, 0) + nb(-1, 0) - 2 * g[j * G + i]) + dv * (nb(0, 1) + nb(0, -1) - 2 * g[j * G + i]));
      nx[j * G + i] = T;
    }
    // 加熱：下は左はし、上は水面近くの左はし
    for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) { const jj = heatB ? G - 1 - j : j; nx[jj * G + i] = Math.min(95, nx[jj * G + i] + 80 * dt); }
    sim.grid = nx;
    sim.parts.forEach((p) => { const [u, v] = vel(p[0], p[1]); p[0] = Math.min(0.98, Math.max(0.02, p[0] + u * dt * K)); p[1] = Math.min(0.98, Math.max(0.02, p[1] + v * dt * K + (A ? 0 : 0.002 * dt))); });
    sim.hist.push([state.t, top, bot]);
  } else {
    const P = state.lamp ? 2400 / (state.d * state.d) : 0;
    sim.cans = sim.cans.map((T, i) => { const a = CANS[i][1]; return T + dt * (P * a - (0.004 + 0.01 * a) * (T - T0)); });
    sim.hist.push([state.t, ...sim.cans]);
  }
  if (sim.hist.length > 4000) sim.hist.splice(0, sim.hist.length - 4000);
}

const scene = $('scene'), sctx = scene.getContext('2d');
const tcol = (T) => { const u = Math.max(0, Math.min(1, (T - T0) / 80)); return `rgb(${Math.round(60 + 195 * u)},${Math.round(120 + 40 * (1 - Math.abs(u - 0.5) * 2) - 60 * u)},${Math.round(220 - 200 * u)})`; };
function drawScene() {
  const r = scene.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  scene.width = r.width * dpr; scene.height = r.height * dpr;
  const c = sctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height;
  c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, H);
  c.font = `700 14px ${FONT}`; c.textBaseline = 'middle';
  if (state.mode === 'cond') {
    sim.rods.forEach((rod, k) => {
      const y = H * (k ? 0.68 : 0.32), x0 = W * 0.14, L = W * 0.78, h = 18;
      for (let i = 0; i < N; i++) { c.fillStyle = tcol(rod[i]); c.fillRect(x0 + (L * i) / N, y - h / 2, L / N + 1, h); }
      c.strokeStyle = '#1f2933'; c.strokeRect(x0, y - h / 2, L, h);
      c.fillStyle = '#1f2933'; c.textAlign = 'left'; c.fillText(MATS[k ? state.b : state.a][0], x0, y - 30);
      WAX.forEach((i, j) => {
        const x = x0 + (L * (i + 0.5)) / N, melted = sim.wax[k][j];
        c.fillStyle = '#f5e6a8'; c.strokeStyle = '#b89b3c';
        c.beginPath();
        if (melted) c.ellipse(x, y + h / 2 + 30, 8, 3, 0, 0, Math.PI * 2); else c.ellipse(x, y + h / 2 + 6, 6, 6, 0, 0, Math.PI * 2);
        c.fill(); c.stroke();
      });
      // 炎
      c.fillStyle = state.play ? '#ff9a3c' : '#ffd2a8';
      c.beginPath(); c.moveTo(x0 - 4, y + 34); c.quadraticCurveTo(x0 - 26, y + 6, x0 - 4, y - 4); c.quadraticCurveTo(x0 + 18, y + 6, x0 - 4, y + 34); c.fill();
    });
  } else if (state.mode === 'conv') {
    const s = Math.min(W * 0.6, H * 0.8), x0 = (W - s) / 2, y0 = (H - s) / 2 + 8, cs = s / G;
    for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { c.fillStyle = tcol(sim.grid[j * G + i]); c.fillRect(x0 + i * cs, y0 + j * cs, cs + 1, cs + 1); }
    c.strokeStyle = '#1f2933'; c.lineWidth = 3; c.beginPath(); c.moveTo(x0, y0 - 14); c.lineTo(x0, y0 + s); c.lineTo(x0 + s, y0 + s); c.lineTo(x0 + s, y0 - 14); c.stroke();
    c.fillStyle = '#5b3a1a'; sim.parts.forEach(([px, py]) => { c.beginPath(); c.arc(x0 + px * s, y0 + py * s, 2.5, 0, Math.PI * 2); c.fill(); });
    const fy = state.pos === 'bottom' ? y0 + s + 4 : y0 + 1.5 * cs;
    c.fillStyle = state.play ? '#ff7a2a' : '#ffd2a8';
    if (state.pos === 'bottom') { c.beginPath(); c.moveTo(x0 + 2 * cs, fy + 30); c.quadraticCurveTo(x0 - 10, fy + 12, x0 + 2 * cs, fy); c.quadraticCurveTo(x0 + 4 * cs + 10, fy + 12, x0 + 2 * cs, fy + 30); c.fill(); }
    else { c.fillRect(x0 - 26, fy - 6, 30, 12); c.fillStyle = '#1f2933'; c.textAlign = 'right'; c.font = `12px ${FONT}`; c.fillText('ヒーター', x0 - 28, fy); }
    c.textAlign = 'left'; c.fillStyle = '#5b6672'; c.font = `12px ${FONT}`; c.fillText('茶色の点：おがくず（水の動きを見る）', x0, y0 - 24);
  } else {
    const lx = W / 2, ly = 34, dpx = 40 + state.d * (H - 140) / 50;
    c.fillStyle = state.lamp ? '#ffe066' : '#eee'; c.strokeStyle = '#1f2933';
    c.beginPath(); c.arc(lx, ly, 18, 0, Math.PI * 2); c.fill(); c.stroke();
    if (state.lamp) { c.fillStyle = 'rgba(255,224,102,0.25)'; c.beginPath(); c.moveTo(lx, ly); c.lineTo(lx - W * 0.4, ly + dpx + 60); c.lineTo(lx + W * 0.4, ly + dpx + 60); c.fill(); }
    CANS.forEach(([n, , col], i) => {
      const x = lx + (i - 1) * W * 0.24, y = ly + dpx;
      c.fillStyle = col; c.strokeStyle = '#1f2933'; c.lineWidth = 2;
      c.fillRect(x - 26, y, 52, 70); c.strokeRect(x - 26, y, 52, 70);
      c.fillStyle = i === 0 ? '#fff' : '#1f2933'; c.textAlign = 'center'; c.font = `700 13px ${FONT}`; c.fillText(n, x, y + 20);
      if (lesson.answer === 'show') { c.font = `700 14px ${FONT}`; c.fillText(`${fmt(sim.cans[i], 1)}℃`, x, y + 48); }
    });
  }
}

const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 60, ymin: 15, ymax: 100, pad: { l: 40, r: 12, t: 10, b: 24 }, xLabel: '時間', yLabel: '温度（℃）' });
function drawGraph() {
  const tmax = Math.max(30, state.t * 1.1);
  const ymax = state.mode === 'rad' ? Math.max(40, ...sim.hist.map((h) => Math.max(...h.slice(1)))) + 5 : 100;
  plane.setView({ xmin: 0, xmax: tmax, ymin: 15, ymax });
  plane.begin(); plane.grid(); plane.axes({ ox: 0 });
  if (lesson.answer !== 'show') return;
  const series = state.mode === 'cond' ? [[1, COLORS.main, `${MATS[state.a][0]}（棒のまん中）`], [2, COLORS.warm, `${MATS[state.b][0]}（棒のまん中）`]] : state.mode === 'conv' ? [[1, COLORS.red, '上の水'], [2, COLORS.main, '下の水']] : CANS.map(([n, , col], i) => [i + 1, i === 1 ? '#9aa5b1' : i === 2 ? COLORS.third : COLORS.ink, `${n}いかん`]);
  const step = Math.max(1, Math.floor(sim.hist.length / 400));
  series.forEach(([k, col, name], si) => {
    const pts = sim.hist.filter((_, i) => i % step === 0).map((h) => [h[0], h[k]]);
    plane.poly(pts, { color: col, width: 2.5 });
    plane.text(name, plane.r.xmin, plane.r.ymax, { dx: 110 + si * 150, dy: 12, color: col, size: 12, bold: true });
  });
}

function winner() {
  if (state.mode === 'cond') return MATS[state.a][1] >= MATS[state.b][1] ? 'A' : 'B';
  if (state.mode === 'conv') return state.pos === 'bottom' ? 'all' : 'top';
  return '黒';
}
function update() {
  const hidden = lesson.answer !== 'show', m = state.mode;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === m); b.disabled = lesson.lock && b.dataset.m !== m; });
  $('condCtl').hidden = m !== 'cond'; $('convCtl').hidden = m !== 'conv'; $('radCtl').hidden = m !== 'rad';
  $('matA').value = state.a; $('matB').value = state.b; $('matA').disabled = $('matB').disabled = lesson.lock;
  document.querySelectorAll('#posSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.p === state.pos); b.disabled = lesson.lock; });
  $('dR').value = state.d; $('dV').textContent = `${state.d} cm`; $('lampChk').checked = state.lamp;
  $('playBtn').textContent = state.play ? '❚❚ 止める' : '▶ 加熱する';
  $('clock').textContent = `経過 ${fmt(state.t, 0)}`;
  const opts = m === 'cond' ? [['A', MATS[state.a][0]], ['B', MATS[state.b][0]]] : m === 'conv' ? [['all', '全体が同じようにあたたまる'], ['top', '上だけあたたまる']] : CANS.map(([n]) => [n, `${n}いかん`]);
  if ($('guess').dataset.m !== `${m}${state.a}${state.b}`) {
    $('guess').innerHTML = opts.map(([k, n]) => `<button class="btn" type="button" data-g="${k}">${n}</button>`).join('') + '<span class="result" id="guessRes"></span>';
    $('guess').dataset.m = `${m}${state.a}${state.b}`;
    $('guess').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
  }
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  const res = $('guessRes');
  res.textContent = state.guess ? (state.guess === winner() ? '正解！' : 'ちがうよ') : '';
  res.className = `result ${state.guess ? (state.guess === winner() ? 'ok' : 'ng') : ''}`;
  let info;
  if (m === 'cond') info = sim.rods.map((rod, k) => `${MATS[k ? state.b : state.a][0]}：ろうがとけた数 ${sim.wax[k].filter(Boolean).length} / ${WAX.length}`).join('<br>') + '<br><b></b>';
  else if (m === 'conv') info = '<b></b>';
  else info = '<b></b>';
  $('info').innerHTML = info;
  const txt = { cond: '熱は加熱した所から順に伝わる（伝導）。金属は熱を伝えやすく、中でも銅・アルミニウムは速い', conv: state.pos === 'bottom' ? 'あたためられた水は軽くなって上へ、冷たい水が下へ動き、全体があたたまる（対流）' : '上をあたためても、あたたかい水は上にたまったまま。下はなかなかあたたまらない', rad: '光（赤外線）をよく吸収する黒いかんがいちばん早くあたたまる（放射）。電球を消すと、黒いかんは冷えるのも速い' }[m];
  hideable($('info').querySelector('b'), txt, hidden && !state.guess);
  $('info').querySelector('b').style.fontSize = '0.95rem';
  $('graphStage').classList.toggle('covered', hidden);
  drawScene(); drawGraph();
}
let last = 0;
function tick(now) {
  if (!state.play) return;
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  for (let i = 0; i < 4; i++) stepSim(dt);
  update();
  requestAnimationFrame(tick);
}
for (const [k, [n]] of Object.entries(MATS)) for (const s of ['matA', 'matB']) { const o = document.createElement('option'); o.value = k; o.textContent = n; $(s).append(o); }
$('playBtn').addEventListener('click', () => { state.play = !state.play; if (state.play) { last = performance.now(); requestAnimationFrame(tick); } update(); });
$('resetBtn').addEventListener('click', () => { reset(); update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.guess = null; reset(); update(); }));
$('matA').addEventListener('change', (e) => { state.a = e.target.value; state.guess = null; reset(); update(); });
$('matB').addEventListener('change', (e) => { state.b = e.target.value; state.guess = null; reset(); update(); });
document.querySelectorAll('#posSeg button').forEach((b) => b.addEventListener('click', () => { state.pos = b.dataset.p; state.guess = null; reset(); update(); }));
$('dR').addEventListener('input', (e) => { state.d = Number(e.target.value); update(); });
$('lampChk').addEventListener('change', (e) => { state.lamp = e.target.checked; update(); });
new ResizeObserver(() => { drawScene(); drawGraph(); }).observe(document.querySelector('.sim'));
update();

window.Steps.init('heat-transfer-jhs', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    if (v.pos) state.pos = v.pos;
    state.guess = null; state.play = false; reset();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
