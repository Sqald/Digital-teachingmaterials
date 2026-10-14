'use strict';

/*
 * 水そうに水を入れるシミュレーション
 *
 * 容器は「奥行きが一定」の立体とみなし、断面（横 W cm × 高さ H cm）だけを扱う。
 * 断面を幅 1/N cm の細い柱に分け、各柱について
 *   g[i] : 底（床・段差・衝立）の高さ
 *   c[i] : 天井の高さ（上がせまい形のときだけ H より低い）
 *   s[i] : 水面の高さ（水がなければ g[i] と同じ）
 * を持つ。注いだ水は低い方へ流れ、つながった水たまりを平らに満たしていく。
 */

// ---------- 設定 ----------
const N = 10;           // 1cm あたりの柱の数
const DEPTH = 10;       // 奥行き (cm)
const RATE = 40;        // 1秒あたりに注ぐ水の量 (cm³)
const AREA_RATE = RATE / DEPTH; // 断面で見た 1秒あたりの面積 (cm²)
const WALL_T = 0.3;     // 衝立の厚さ (cm)
const EPS = 1e-9;
const FAUCET_H = 2.4;   // 容器の上に取る蛇口のための余白 (cm)

// 形の定義
//   floors: [x0, x1, 高さ]   底を持ち上げる区間
//   walls : [x, 高さ]        衝立（中心の位置と高さ）
//   ceils : [x0, x1, 高さ]   天井を下げる区間
const SHAPES = [
  { id: 'box', name: '直方体', W: 10, H: 10, pour: 5 },
  { id: 'stairs', name: '階段型', W: 12, H: 10, pour: 2,
    floors: [[4, 8, 3], [8, 12, 6]] },
  { id: 'wall', name: '衝立が1枚', W: 12, H: 10, pour: 3,
    walls: [[6, 5]] },
  { id: 'walls2', name: '衝立が2枚', W: 12, H: 10, pour: 2,
    walls: [[4, 4], [8, 7]] },
  { id: 'valley', name: 'まん中がくぼんだ形', W: 12, H: 10, pour: 2,
    floors: [[0, 4, 4], [8, 12, 4]] },
  { id: 'bottle', name: '上がせまい形', W: 12, H: 10, pour: 6,
    ceils: [[0, 3, 5], [9, 12, 5]] },
  { id: 'lshape', name: 'L字型', W: 12, H: 10, pour: 2,
    ceils: [[4, 12, 4]] },
  { id: 'lshape-flip', name: 'L字型（上下逆）', W: 12, H: 10, pour: 2,
    floors: [[4, 12, 6]] },
];

function buildShape(shape) {
  const n = Math.round(shape.W * N);
  const g = new Float64Array(n);
  const c = new Float64Array(n).fill(shape.H);
  for (let i = 0; i < n; i++) {
    const xc = (i + 0.5) / N;
    for (const [x0, x1, h] of shape.floors || []) {
      if (xc > x0 && xc < x1) g[i] = Math.max(g[i], h);
    }
    for (const [x, h] of shape.walls || []) {
      if (Math.abs(xc - x) < WALL_T / 2) g[i] = Math.max(g[i], h);
    }
    for (const [x0, x1, h] of shape.ceils || []) {
      if (xc > x0 && xc < x1) c[i] = Math.min(c[i], h);
    }
  }
  let capacity = 0;
  for (let i = 0; i < n; i++) capacity += (c[i] - g[i]) / N;
  return { ...shape, n, g, c, capacity };
}

// ---------- 水の計算 ----------
const sim = {
  shape: null,
  s: null,
  pourX: 0,
  time: 0,
  volume: 0,     // 断面積 (cm²)
  full: false,
  flows: { falls: [], sheets: [] },
};

function resetSim() {
  sim.s = Float64Array.from(sim.shape.g);
  sim.time = 0;
  sim.volume = 0;
  sim.full = false;
  sim.flows = { falls: [], sheets: [] };
}

// 柱 i の「実質の高さ」。満杯の柱や容器の外は壁として扱う。
function eff(i) {
  const { n, c } = sim.shape;
  if (i < 0 || i >= n) return Infinity;
  return sim.s[i] >= c[i] - EPS ? Infinity : sim.s[i];
}

function rollDown(pos) {
  for (;;) {
    const cur = sim.s[pos];
    const l = eff(pos - 1);
    const r = eff(pos + 1);
    if (l < cur - EPS && l <= r) pos--;
    else if (r < cur - EPS) pos++;
    else return pos;
  }
}

// 柱 p の上から面積 V の水を落とす。あふれた分を返す。
function addWater(p, V, flows) {
  const { g, c } = sim.shape;
  const s = sim.s;
  let pos = p;
  let guard = 0;
  while (V > 1e-12 && guard++ < 10000) {
    if (eff(pos) === Infinity) return V;
    pos = rollDown(pos);
    const L = s[pos];

    // 同じ高さでつながっている範囲（水たまり、または平らな底）
    let a = pos, b = pos;
    while (Math.abs(eff(a - 1) - L) < EPS) a--;
    while (Math.abs(eff(b + 1) - L) < EPS) b++;

    const la = eff(a - 1);
    const rb = eff(b + 1);

    if (la < L - EPS || rb < L - EPS) {
      // ふちから低い方へこぼれる
      const toLeft = la < L - EPS && (la <= rb);
      const e = toLeft ? a - 1 : b + 1;
      const edgeX = toLeft ? a / N : (b + 1) / N;
      flows.falls.push({ x: edgeX, top: L, bottom: s[e], dir: toLeft ? -1 : 1 });
      if (s[pos] - g[pos] < EPS) {
        flows.sheets.push({ x0: (pos + 0.5) / N, x1: edgeX, y: L });
      }
      pos = e;
      continue;
    }

    // 水たまり全体を平らに持ち上げる
    let lim = Math.min(la, rb);
    for (let j = a; j <= b; j++) lim = Math.min(lim, c[j]);
    const width = b - a + 1;
    const need = (lim - L) * width / N;
    if (V >= need) {
      for (let j = a; j <= b; j++) s[j] = lim;
      V -= need;
    } else {
      const nl = L + V * N / width;
      for (let j = a; j <= b; j++) s[j] = nl;
      V = 0;
    }
  }
  return V;
}

function pourIndex() {
  return Math.min(sim.shape.n - 1, Math.max(0, Math.floor(sim.pourX * N)));
}

function topSurface() {
  const { g, n } = sim.shape;
  let h = 0;
  for (let i = 0; i < n; i++) {
    if (sim.s[i] - g[i] > 1e-6 && sim.s[i] > h) h = sim.s[i];
  }
  return h;
}

// ---------- 画面の状態 ----------
const ui = {
  pouring: false,
  speed: 1,
  stream: null,      // { head, vel, tail, tailVel, connected }
  particles: [],
  samples: [],       // [{t, h}]
  ghost: null,
  predict: null,     // Float32Array（時間を区切った各点の予想の高さ）
  predictMode: false,
  hoverX: null,
  tMax: 30,
  toastTimer: 0,
  clock: 0,
};
const PRED_BINS = 300;

const $ = (id) => document.getElementById(id);
const stage = $('stage');
const graph = $('graph');
const sctx = stage.getContext('2d');
const gctx = graph.getContext('2d');

function niceTMax(sec) {
  const step = sec > 60 ? 10 : 5;
  return Math.ceil((sec * 1.08) / step) * step;
}

function selectShape(id) {
  const shape = SHAPES.find((s) => s.id === id) || SHAPES[0];
  sim.shape = buildShape(shape);
  sim.pourX = shape.pour;
  ui.tMax = niceTMax((sim.shape.capacity * DEPTH) / RATE);
  ui.ghost = null;
  ui.predict = null;
  resetAll(false);
  $('shapeName').textContent = shape.name;
  document.querySelectorAll('.shape-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.id === shape.id);
  });
}

function resetAll(keepGhost = true) {
  if (keepGhost && $('keepGhost').checked && ui.samples.length > 2) {
    ui.ghost = ui.samples;
  } else if (!$('keepGhost').checked) {
    ui.ghost = null;
  }
  resetSim();
  setPouring(false);
  ui.stream = null;
  ui.particles = [];
  ui.samples = [{ t: 0, h: 0 }];
  hideToast();
  updateReadouts();
}

function setPouring(on) {
  if (on && sim.full) return;
  ui.pouring = on;
  const btn = $('pourBtn');
  btn.classList.toggle('pouring', on);
  btn.querySelector('.btn-icon').textContent = on ? '❚❚' : '▶';
  btn.querySelector('.btn-label').textContent = on ? '止める' : (sim.time > 0 ? 'つづける' : '注ぐ');
  btn.disabled = sim.full;
  if (on) {
    ui.stream = { head: sim.shape.H + 1.2, vel: 15, tail: null, tailVel: 0, connected: false };
  } else if (ui.stream) {
    ui.stream.tail = sim.shape.H + 1.2;
    ui.stream.tailVel = 15;
  }
}

function showToast(text) {
  const t = $('toast');
  t.textContent = text;
  t.hidden = false;
  ui.toastTimer = 3;
}
function hideToast() {
  $('toast').hidden = true;
  ui.toastTimer = 0;
}

function updateReadouts() {
  $('timeText').textContent = sim.time.toFixed(1);
  $('volText').textContent = Math.round(sim.volume * DEPTH).toLocaleString();
  $('heightText').textContent = topSurface().toFixed(1);
}

// ---------- 更新 ----------
const GRAVITY = 220; // 水流の見た目用 (cm/s²)

function step(dt) {
  ui.clock += dt;
  const p = pourIndex();
  const landY = sim.s[p];
  sim.flows = { falls: [], sheets: [] };

  const st = ui.stream;
  if (st) {
    if (!st.connected) {
      st.vel += GRAVITY * dt;
      st.head -= st.vel * dt;
      if (st.head <= landY) { st.head = landY; st.connected = true; }
    } else {
      st.head = landY;
    }
    if (st.tail !== null) {
      st.tailVel += GRAVITY * dt;
      st.tail -= st.tailVel * dt;
      if (st.tail <= landY) ui.stream = null;
    }
  }

  if (ui.pouring && st && st.connected) {
    const simDt = dt * ui.speed;
    const want = AREA_RATE * simDt;
    const left = addWater(p, want, sim.flows);
    const used = want - left;
    sim.volume += used;
    sim.time += simDt * (used / want);
    ui.samples.push({ t: sim.time, h: topSurface() });
    spawnSplash(sim.pourX, sim.s[p], 2);
    for (const f of sim.flows.falls) {
      if (f.top - f.bottom > 0.3) spawnSplash(f.x + f.dir * 0.12, sim.s[Math.min(sim.shape.n - 1, Math.max(0, Math.floor((f.x + f.dir * 0.1) * N)))], 1);
    }
    if (left > 1e-9 || sim.volume >= sim.shape.capacity - 1e-6) {
      sim.full = true;
      setPouring(false);
      showToast('満水になりました！');
    }
    updateReadouts();
  }

  // しぶき
  for (const pt of ui.particles) {
    pt.vy -= GRAVITY * 0.35 * dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
  }
  ui.particles = ui.particles.filter((pt) => pt.life > 0 && pt.y >= pt.base - 0.05);

  if (ui.toastTimer > 0) {
    ui.toastTimer -= dt;
    if (ui.toastTimer <= 0) hideToast();
  }
}

function spawnSplash(x, y, count) {
  for (let k = 0; k < count; k++) {
    if (Math.random() < 0.5) continue;
    ui.particles.push({
      x: x + (Math.random() - 0.5) * 0.3,
      y,
      base: y,
      vx: (Math.random() - 0.5) * 6,
      vy: 3 + Math.random() * 5,
      life: 0.25 + Math.random() * 0.2,
    });
  }
}

// ---------- 描画：容器 ----------
function fitCanvas(canvas, ctx) {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const w = Math.max(1, Math.round(rect.width * dpr));
  const h = Math.max(1, Math.round(rect.height * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { w: rect.width, h: rect.height };
}

function stageView(w, h) {
  const { W, H } = sim.shape;
  const mL = 52, mR = 18, mB = 36, mT = 8;
  const scale = Math.min((w - mL - mR) / W, (h - mB - mT) / (H + FAUCET_H));
  const ox = mL + (w - mL - mR - W * scale) / 2;
  const baseY = h - mB;
  return {
    scale,
    X: (x) => ox + x * scale,
    Y: (y) => baseY - y * scale,
    toWorldX: (px) => (px - ox) / scale,
    toWorldY: (py) => (baseY - py) / scale,
  };
}

function drawStage() {
  const { w, h } = fitCanvas(stage, sctx);
  const ctx = sctx;
  const shape = sim.shape;
  const { W, H, n, g, c } = shape;
  const v = stageView(w, h);
  const { X, Y, scale } = v;
  const s = sim.s;
  const dx = 1 / N;

  ctx.clearRect(0, 0, w, h);

  // 容器の内側（ガラス）
  ctx.fillStyle = '#f2f7fb';
  ctx.fillRect(X(0), Y(H), W * scale, H * scale);

  // 目盛りの補助線
  ctx.strokeStyle = 'rgba(31,41,51,0.06)';
  ctx.lineWidth = 1;
  for (let y = 1; y < H; y++) {
    ctx.beginPath();
    ctx.moveTo(X(0), Y(y) + 0.5);
    ctx.lineTo(X(W), Y(y) + 0.5);
    ctx.stroke();
  }

  // 水
  const pouringNow = ui.pouring && ui.stream && ui.stream.connected;
  const landX = sim.pourX;
  const wave = (x, i) => {
    if (!pouringNow || s[i] >= c[i] - EPS) return 0;
    const d = Math.abs(x - landX);
    return 0.06 * Math.sin(x * 5 - ui.clock * 9) * Math.exp(-d / 2.5);
  };
  const grad = ctx.createLinearGradient(0, Y(H), 0, Y(0));
  grad.addColorStop(0, '#6db8f2');
  grad.addColorStop(1, '#2f86d6');

  let i = 0;
  while (i < n) {
    if (s[i] - g[i] <= 1e-6) { i++; continue; }
    let j = i;
    while (j + 1 < n && s[j + 1] - g[j + 1] > 1e-6) j++;
    // 柱 i〜j が水のある範囲
    ctx.beginPath();
    ctx.moveTo(X(i * dx), Y(g[i]));
    for (let k = i; k <= j; k++) {
      const x0 = k * dx, x1 = (k + 1) * dx;
      ctx.lineTo(X(x0), Y(s[k] + wave(x0, k)));
      ctx.lineTo(X(x1), Y(s[k] + wave(x1, k)));
    }
    for (let k = j; k >= i; k--) {
      ctx.lineTo(X((k + 1) * dx), Y(g[k]));
      ctx.lineTo(X(k * dx), Y(g[k]));
    }
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // 水面のハイライト
    ctx.beginPath();
    for (let k = i; k <= j; k++) {
      if (s[k] >= c[k] - EPS) { continue; }
      const x0 = k * dx, x1 = (k + 1) * dx;
      ctx.moveTo(X(x0), Y(s[k] + wave(x0, k)));
      ctx.lineTo(X(x1), Y(s[k] + wave(x1, k)));
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    ctx.stroke();
    i = j + 1;
  }

  // 段差の上を流れる薄い水
  ctx.fillStyle = '#4a9be0';
  for (const sh of sim.flows.sheets) {
    const x0 = Math.min(sh.x0, sh.x1), x1 = Math.max(sh.x0, sh.x1);
    ctx.fillRect(X(x0), Y(sh.y + 0.12), (x1 - x0) * scale, 0.12 * scale);
  }

  // 底・衝立・天井（容器の材料）
  ctx.fillStyle = '#c9d1d9';
  ctx.strokeStyle = '#3d4852';
  ctx.lineWidth = 2;
  for (let k = 0; k < n; k++) {
    if (g[k] > 0) ctx.fillRect(X(k * dx) - 0.3, Y(g[k]), dx * scale + 0.6, g[k] * scale);
    if (c[k] < H) ctx.fillRect(X(k * dx) - 0.3, Y(H), dx * scale + 0.6, (H - c[k]) * scale);
  }
  // 底の輪郭線
  ctx.beginPath();
  ctx.moveTo(X(0), Y(g[0]));
  for (let k = 0; k < n; k++) {
    ctx.lineTo(X(k * dx), Y(g[k]));
    ctx.lineTo(X((k + 1) * dx), Y(g[k]));
  }
  ctx.stroke();
  // 天井の輪郭線
  ctx.beginPath();
  let drawing = false;
  for (let k = 0; k < n; k++) {
    if (c[k] < H) {
      if (!drawing) { ctx.moveTo(X(k * dx), Y(H)); drawing = true; }
      ctx.lineTo(X(k * dx), Y(c[k]));
      ctx.lineTo(X((k + 1) * dx), Y(c[k]));
      if (k + 1 >= n || c[k + 1] >= H) { ctx.lineTo(X((k + 1) * dx), Y(H)); drawing = false; }
    }
  }
  ctx.stroke();

  // 外わく
  ctx.beginPath();
  ctx.moveTo(X(0), Y(H));
  ctx.lineTo(X(0), Y(0));
  ctx.lineTo(X(W), Y(0));
  ctx.lineTo(X(W), Y(H));
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.lineWidth = 2;

  // ふちからこぼれる水
  for (const f of sim.flows.falls) {
    const len = f.top - f.bottom;
    if (len < 0.05) continue;
    const width = 0.22;
    const x = f.dir > 0 ? f.x : f.x - width;
    drawStream(ctx, X(x), Y(f.top), width * scale, len * scale);
  }

  // 注ぐ水の流れ
  const st = ui.stream;
  if (st) {
    const top = st.tail !== null ? st.tail : H + 1.2;
    const bottom = st.head;
    if (top > bottom) {
      const width = 0.36;
      drawStream(ctx, X(sim.pourX - width / 2), Y(top), width * scale, (top - bottom) * scale);
    }
  }

  // しぶき
  ctx.fillStyle = 'rgba(70,150,225,0.85)';
  for (const pt of ui.particles) {
    ctx.beginPath();
    ctx.arc(X(pt.x), Y(pt.y), Math.max(1.2, 0.07 * scale), 0, Math.PI * 2);
    ctx.fill();
  }

  // 左の目盛り
  ctx.fillStyle = '#5b6672';
  ctx.strokeStyle = '#5b6672';
  ctx.lineWidth = 1;
  ctx.font = '12px ' + getComputedStyle(document.body).fontFamily;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let y = 0; y <= H; y++) {
    const major = y % 2 === 0;
    ctx.beginPath();
    ctx.moveTo(X(0) - 6, Y(y) + 0.5);
    ctx.lineTo(X(0) - (major ? 16 : 11), Y(y) + 0.5);
    ctx.stroke();
    if (major) ctx.fillText(String(y), X(0) - 19, Y(y));
  }
  ctx.textAlign = 'left';
  ctx.fillText('cm', X(0) - 40, Y(H) - 14);

  // 下の目盛り
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (let x = 0; x <= W; x++) {
    const major = x % 2 === 0;
    ctx.beginPath();
    ctx.moveTo(X(x) + 0.5, Y(0) + 4);
    ctx.lineTo(X(x) + 0.5, Y(0) + (major ? 12 : 8));
    ctx.stroke();
    if (major) ctx.fillText(String(x), X(x), Y(0) + 14);
  }

  // いちばん高い水面の線
  const top = topSurface();
  if (top > 0) {
    ctx.save();
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = '#d0402b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(X(0) - 6, Y(top));
    ctx.lineTo(X(W) + 6, Y(top));
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#d0402b';
    ctx.font = 'bold 13px ' + getComputedStyle(document.body).fontFamily;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText(top.toFixed(1) + ' cm', X(W) - 4, Y(top) - 3);
  }

  // 注ぐ場所の候補（マウスを乗せたとき）
  if (ui.hoverX !== null && ui.hoverX !== sim.pourX) {
    ctx.save();
    ctx.setLineDash([3, 5]);
    ctx.strokeStyle = 'rgba(31,122,209,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(X(ui.hoverX), Y(H + 1.2));
    ctx.lineTo(X(ui.hoverX), Y(0));
    ctx.stroke();
    ctx.restore();
  }

  drawFaucet(ctx, v, w);
}

function drawStream(ctx, x, y, width, height) {
  const grad = ctx.createLinearGradient(x, 0, x + width, 0);
  grad.addColorStop(0, '#4f9fe3');
  grad.addColorStop(0.45, '#8ccaf7');
  grad.addColorStop(1, '#3d8fd8');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, width, height);
  // 流れている感じの筋
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = Math.max(1, width * 0.18);
  ctx.setLineDash([6, 10]);
  ctx.lineDashOffset = -ui.clock * 180;
  ctx.beginPath();
  ctx.moveTo(x + width * 0.4, y);
  ctx.lineTo(x + width * 0.4, y + height);
  ctx.stroke();
  ctx.restore();
}

function drawFaucet(ctx, v, canvasW) {
  const { X, Y, scale } = v;
  const H = sim.shape.H;
  const px = X(sim.pourX);
  const nozzleW = 0.7 * scale;
  const pipeY = Y(H + 2.1);
  const pipeH = 0.55 * scale;
  const nozzleBottom = Y(H + 1.2);

  ctx.fillStyle = '#8b97a3';
  ctx.strokeStyle = '#4a5560';
  ctx.lineWidth = 1.5;
  // 横の管
  ctx.beginPath();
  ctx.rect(px, pipeY, canvasW - px + 4, pipeH);
  ctx.fill();
  ctx.stroke();
  // 注ぎ口
  ctx.beginPath();
  ctx.roundRect(px - nozzleW / 2, pipeY, nozzleW, nozzleBottom - pipeY, [4, 4, 2, 2]);
  ctx.fill();
  ctx.stroke();
  // ハンドル
  const hx = px + 1.6 * scale;
  const hy = pipeY;
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(ui.pouring ? Math.PI / 2 : 0);
  ctx.fillStyle = ui.pouring ? '#d0402b' : '#5b6672';
  ctx.beginPath();
  ctx.roundRect(-0.6 * scale, -0.14 * scale, 1.2 * scale, 0.28 * scale, 4);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#4a5560';
  ctx.beginPath();
  ctx.arc(hx, hy, 0.16 * scale, 0, Math.PI * 2);
  ctx.fill();
}

// ---------- 描画：グラフ ----------
function graphView(w, h) {
  const mL = 54, mR = 18, mT = 26, mB = 42;
  const pw = w - mL - mR, ph = h - mT - mB;
  const H = sim.shape.H;
  return {
    mL, mT, pw, ph,
    X: (t) => mL + (t / ui.tMax) * pw,
    Y: (y) => mT + ph - (y / H) * ph,
    toT: (px) => ((px - mL) / pw) * ui.tMax,
    toH: (py) => ((mT + ph - py) / ph) * H,
  };
}

function drawGraph() {
  const { w, h } = fitCanvas(graph, gctx);
  const ctx = gctx;
  const v = graphView(w, h);
  const { X, Y, mL, mT, pw, ph } = v;
  const H = sim.shape.H;
  const font = getComputedStyle(document.body).fontFamily;

  ctx.clearRect(0, 0, w, h);

  // 方眼
  const tStep = ui.tMax > 60 ? 10 : 5;
  ctx.lineWidth = 1;
  for (let y = 0; y <= H; y++) {
    ctx.strokeStyle = y % 2 === 0 ? '#e1e5ea' : '#f0f2f4';
    ctx.beginPath();
    ctx.moveTo(mL, Math.round(Y(y)) + 0.5);
    ctx.lineTo(mL + pw, Math.round(Y(y)) + 0.5);
    ctx.stroke();
  }
  for (let t = 0; t <= ui.tMax + 1e-9; t += tStep / 5) {
    const major = Math.abs(t / tStep - Math.round(t / tStep)) < 1e-6;
    ctx.strokeStyle = major ? '#e1e5ea' : '#f0f2f4';
    ctx.beginPath();
    ctx.moveTo(Math.round(X(t)) + 0.5, mT);
    ctx.lineTo(Math.round(X(t)) + 0.5, mT + ph);
    ctx.stroke();
  }

  // 軸
  ctx.strokeStyle = '#3d4852';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(mL, mT - 6);
  ctx.lineTo(mL, mT + ph);
  ctx.lineTo(mL + pw + 6, mT + ph);
  ctx.stroke();

  ctx.fillStyle = '#5b6672';
  ctx.font = '12px ' + font;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let y = 0; y <= H; y += 2) ctx.fillText(String(y), mL - 8, Y(y));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (let t = 0; t <= ui.tMax + 1e-9; t += tStep) ctx.fillText(String(t), X(t), mT + ph + 6);
  ctx.font = '12px ' + font;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText('水面の高さ (cm)', mL - 40, mT - 8);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.fillText('時間 (秒)', mL + pw, mT + ph + 22);

  // 前回
  if (ui.ghost) drawLine(ctx, v, ui.ghost, '#b6bec7', 3, null);

  // 予想
  if (ui.predict) {
    ctx.save();
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = '#e2703a';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    let started = false;
    for (let k = 0; k < PRED_BINS; k++) {
      const val = ui.predict[k];
      if (Number.isNaN(val)) { started = false; continue; }
      const t = (k / (PRED_BINS - 1)) * ui.tMax;
      if (!started) { ctx.moveTo(X(t), Y(val)); started = true; }
      else ctx.lineTo(X(t), Y(val));
    }
    ctx.stroke();
    ctx.restore();
  }

  // 今回
  drawLine(ctx, v, ui.samples, '#1f7ad1', 3.5, null);

  // 今の点
  const last = ui.samples[ui.samples.length - 1];
  if (last && sim.time > 0) {
    const cx = X(last.t), cy = Y(last.h);
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(31,122,209,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(mL, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, mT + ph);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#1f7ad1';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  if (ui.predictMode) {
    ctx.fillStyle = 'rgba(226,112,58,0.08)';
    ctx.fillRect(mL, mT, pw, ph);
    ctx.fillStyle = '#b4471a';
    ctx.font = 'bold 13px ' + font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('グラフの上をなぞって予想をかこう', mL + pw / 2, mT + 8);
  }
}

function drawLine(ctx, v, pts, color, width) {
  if (!pts || pts.length < 2) return;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(v.X(pts[0].t), v.Y(pts[0].h));
  for (let k = 1; k < pts.length; k++) ctx.lineTo(v.X(pts[k].t), v.Y(pts[k].h));
  ctx.stroke();
}

// ---------- 形のボタン ----------
function drawThumb(canvas, shape) {
  const b = buildShape(shape);
  const dpr = window.devicePixelRatio || 1;
  const cw = 84, ch = 60;
  canvas.width = cw * dpr;
  canvas.height = ch * dpr;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const sc = Math.min((cw - 10) / b.W, (ch - 8) / b.H);
  const ox = (cw - b.W * sc) / 2;
  const by = ch - 4;
  const X = (x) => ox + x * sc;
  const Y = (y) => by - y * sc;
  ctx.fillStyle = '#e3effb';
  ctx.fillRect(X(0), Y(b.H), b.W * sc, b.H * sc);
  ctx.fillStyle = '#9aa5b1';
  for (let k = 0; k < b.n; k++) {
    const x = k / N;
    if (b.g[k] > 0) ctx.fillRect(X(x) - 0.2, Y(b.g[k]), sc / N + 0.4, b.g[k] * sc);
    if (b.c[k] < b.H) ctx.fillRect(X(x) - 0.2, Y(b.H), sc / N + 0.4, (b.H - b.c[k]) * sc);
  }
  ctx.strokeStyle = '#3d4852';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(X(0), Y(b.H));
  ctx.lineTo(X(0), Y(0));
  ctx.lineTo(X(b.W), Y(0));
  ctx.lineTo(X(b.W), Y(b.H));
  ctx.stroke();
}

function buildShapeButtons() {
  const list = $('shapeList');
  for (const shape of SHAPES) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'shape-btn';
    btn.dataset.id = shape.id;
    const cv = document.createElement('canvas');
    drawThumb(cv, shape);
    const label = document.createElement('span');
    label.textContent = shape.name;
    btn.append(cv, label);
    btn.addEventListener('click', () => selectShape(shape.id));
    list.append(btn);
  }
}

// ---------- 操作 ----------
function snapPourX(worldX) {
  const { W, n, c, H } = sim.shape;
  const x = Math.min(W - 0.25, Math.max(0.25, Math.round(worldX * 2) / 2));
  const i = Math.min(n - 1, Math.floor(x * N));
  return c[i] >= H ? x : null;
}

stage.addEventListener('pointermove', (e) => {
  const rect = stage.getBoundingClientRect();
  const v = stageView(rect.width, rect.height);
  const wx = v.toWorldX(e.clientX - rect.left);
  const wy = v.toWorldY(e.clientY - rect.top);
  const inside = wx >= 0 && wx <= sim.shape.W && wy >= 0 && wy <= sim.shape.H + FAUCET_H;
  ui.hoverX = inside ? snapPourX(wx) : null;
  stage.style.cursor = ui.hoverX !== null ? 'pointer' : 'default';
});
stage.addEventListener('pointerleave', () => { ui.hoverX = null; });
stage.addEventListener('pointerdown', (e) => {
  const rect = stage.getBoundingClientRect();
  const v = stageView(rect.width, rect.height);
  const wx = v.toWorldX(e.clientX - rect.left);
  const wy = v.toWorldY(e.clientY - rect.top);
  if (wx < 0 || wx > sim.shape.W || wy < 0 || wy > sim.shape.H + FAUCET_H) return;
  const x = snapPourX(wx);
  if (x === null) return;
  sim.pourX = x;
  if (ui.stream) {
    // 注ぎ口が動いたら、流れを上から落とし直す
    ui.stream = ui.pouring
      ? { head: sim.shape.H + 1.2, vel: 15, tail: null, tailVel: 0, connected: false }
      : null;
  }
});

$('pourBtn').addEventListener('click', () => setPouring(!ui.pouring));
$('resetBtn').addEventListener('click', () => resetAll(true));
$('keepGhost').addEventListener('change', (e) => {
  if (!e.target.checked) ui.ghost = null;
});

document.querySelectorAll('.speed button').forEach((b) => {
  b.addEventListener('click', () => {
    ui.speed = Number(b.dataset.speed);
    document.querySelectorAll('.speed button').forEach((o) => o.classList.toggle('active', o === b));
  });
});

$('predictBtn').addEventListener('click', () => {
  ui.predictMode = !ui.predictMode;
  $('predictBtn').setAttribute('aria-pressed', String(ui.predictMode));
  graph.style.cursor = ui.predictMode ? 'crosshair' : 'default';
});
$('clearPredictBtn').addEventListener('click', () => { ui.predict = null; });

let lastBin = null;
function predictAt(e) {
  const rect = graph.getBoundingClientRect();
  const v = graphView(rect.width, rect.height);
  const t = v.toT(e.clientX - rect.left);
  const hv = Math.min(sim.shape.H, Math.max(0, v.toH(e.clientY - rect.top)));
  if (t < 0 || t > ui.tMax) { lastBin = null; return; }
  const bin = Math.round((t / ui.tMax) * (PRED_BINS - 1));
  if (!ui.predict) ui.predict = new Float32Array(PRED_BINS).fill(NaN);
  if (lastBin !== null && lastBin.bin !== bin) {
    // 間をつないで、線がとぎれないようにする
    const [b0, b1] = [lastBin.bin, bin];
    const dir = b1 > b0 ? 1 : -1;
    for (let k = b0; k !== b1; k += dir) {
      const r = (k - b0) / (b1 - b0);
      ui.predict[k] = lastBin.h + (hv - lastBin.h) * r;
    }
  }
  ui.predict[bin] = hv;
  lastBin = { bin, h: hv };
}
graph.addEventListener('pointerdown', (e) => {
  if (!ui.predictMode) return;
  graph.setPointerCapture(e.pointerId);
  lastBin = null;
  predictAt(e);
});
graph.addEventListener('pointermove', (e) => {
  if (!ui.predictMode || !graph.hasPointerCapture(e.pointerId)) return;
  predictAt(e);
});
graph.addEventListener('pointerup', () => { lastBin = null; });

document.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement) return;
  if (e.code === 'Space') { e.preventDefault(); setPouring(!ui.pouring); }
  else if (e.key === 'r' || e.key === 'R') resetAll(true);
});

// ---------- 開始 ----------
$('rateText').textContent = RATE;
$('depthText').textContent = DEPTH;
buildShapeButtons();
selectShape(SHAPES[0].id);

let prev = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - prev) / 1000);
  prev = now;
  step(dt);
  drawStage();
  drawGraph();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
