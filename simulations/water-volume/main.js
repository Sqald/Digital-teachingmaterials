'use strict';

/*
 * 水の量と水面の高さ
 *
 * 2つの容器 A・B に同時に水を注ぎ、
 *   ・時間と「水の量」のグラフ（毎秒一定なら、形に関係なくまっすぐ）
 *   ・時間と「水面の高さ」のグラフ（形によって折れ曲がる）
 * を並べて見せる。容器の横の「水の量メーター」は、入った水の量だけを表す。
 */

const { SHAPES, WaterTank, N, EPS, WALL_VIEW, drawWalls } = window.WaterEngine;

const DEPTH = 10;       // 奥行き (cm)
const RATE_MIN = 10;
const RATE_MAX = 100;
const FAUCET_H = 2.4;   // 容器の上の蛇口のための余白 (cm)
const NOZZLE_Y = 1.2;   // 注ぎ口の高さ（容器の上から, cm）
const GAUGE_GAP = 1.1;  // 容器とメーターの間 (cm)
const GAUGE_W = 1.4;    // メーターの幅 (cm)
const GRAVITY = 220;    // 水流の見た目用 (cm/s²)

const COLORS = { a: '#1f7ad1', b: '#23885b' };

const $ = (id) => document.getElementById(id);

const tanks = [
  { key: 'a', label: 'A', shapeId: 'box', rate: 40 },
  { key: 'b', label: 'B', shapeId: 'bottle', rate: 40 },
];

const ui = {
  pouring: false,
  speed: 1,
  time: 0,
  clock: 0,
  head: null,   // 水流の先頭（容器の上から落ちてくる間）
  headVel: 0,
  tail: null,   // 止めたときの水流の後ろ
  tailVel: 0,
  flowing: false,
  tMax: 30,
  vMax: 1200,
};

// 授業の流れ（assets/steps.js）で決まる、今のステップの設定
const lesson = {
  rateLock: false,
  graphs: { v: 'show', h: 'show' }, // show | blank（線を隠す） | hide
};

// ---------- 準備 ----------
function niceCeil(v, step) {
  return Math.ceil(v / step) * step;
}

function capacityCm3(t) {
  return t.tank.capacity * DEPTH;
}

function rescale() {
  const vmax = Math.max(...tanks.map(capacityCm3));
  ui.vMax = niceCeil(vmax, 200);
  const tFill = Math.max(...tanks.map((t) => capacityCm3(t) / t.rate));
  const step = tFill > 60 ? 10 : 5;
  ui.tMax = niceCeil(tFill * 1.08, step);
}

function setupTank(t) {
  const shape = SHAPES.find((s) => s.id === t.shapeId) || SHAPES[0];
  t.tank = new WaterTank(shape);
  t.samples = [{ t: 0, v: 0, h: 0 }];
}

function buildTankUI(t) {
  const node = $('tankTemplate').content.firstElementChild.cloneNode(true);
  node.classList.add(t.key);
  node.querySelector('.badge').textContent = t.label;
  const sel = node.querySelector('.shape-select');
  for (const s of SHAPES) {
    const o = document.createElement('option');
    o.value = s.id;
    o.textContent = s.name;
    sel.append(o);
  }
  sel.value = t.shapeId;
  sel.addEventListener('change', () => {
    t.shapeId = sel.value;
    setupTank(t);
    resetAll();
  });
  node.querySelectorAll('.rate-btn').forEach((b) => {
    b.addEventListener('click', () => {
      t.rate = Math.min(RATE_MAX, Math.max(RATE_MIN, t.rate + Number(b.dataset.step)));
      if (ui.time === 0) rescale();
      updateTankUI(t);
    });
  });
  t.el = {
    root: node,
    canvas: node.querySelector('.tank-canvas'),
    rate: node.querySelector('.rate-num'),
    minus: node.querySelector('[data-step="-10"]'),
    plus: node.querySelector('[data-step="10"]'),
    vol: node.querySelector('.vol-text'),
    height: node.querySelector('.height-text'),
    full: node.querySelector('.full-tag'),
  };
  t.ctx = t.el.canvas.getContext('2d');
  attachPourPicker(t);
  $('tanks').append(node);
}

function updateTankUI(t) {
  t.el.rate.textContent = t.rate;
  t.el.minus.disabled = lesson.rateLock || t.rate <= RATE_MIN;
  t.el.plus.disabled = lesson.rateLock || t.rate >= RATE_MAX;
  t.el.vol.textContent = Math.round(t.tank.area * DEPTH).toLocaleString();
  t.el.height.textContent = t.tank.topSurface().toFixed(1);
  t.el.full.hidden = !t.tank.full;
}

function buildLegend() {
  const lg = $('legend');
  for (const t of tanks) {
    const s = document.createElement('span');
    const sw = document.createElement('i');
    sw.className = 'sw';
    sw.style.borderColor = COLORS[t.key];
    s.append(sw, `容器 ${t.label}`);
    lg.append(s);
  }
}

function resetAll() {
  setPouring(false);
  ui.time = 0;
  ui.head = null;
  ui.tail = null;
  ui.flowing = false;
  for (const t of tanks) {
    t.tank.reset();
    t.samples = [{ t: 0, v: 0, h: 0 }];
    updateTankUI(t);
  }
  rescale();
  $('timeText').textContent = '0.0';
  refreshPourButton();
}

function allFull() {
  return tanks.every((t) => t.tank.full);
}

function refreshPourButton() {
  const btn = $('pourBtn');
  btn.classList.toggle('pouring', ui.pouring);
  btn.querySelector('.btn-icon').textContent = ui.pouring ? '❚❚' : '▶';
  const full = allFull();
  btn.querySelector('.btn-label').textContent = ui.pouring ? '止める' : full ? '満水' : (ui.time > 0 ? 'つづける' : '注ぐ');
  btn.disabled = full;
}

function setPouring(on) {
  if (on && allFull()) return;
  if (on === ui.pouring) return;
  ui.pouring = on;
  if (on) {
    ui.head = NOZZLE_Y;
    ui.headVel = 15;
    ui.tail = null;
    ui.flowing = false;
  } else if (ui.head !== null) {
    ui.tail = NOZZLE_Y;
    ui.tailVel = 15;
  }
  refreshPourButton();
}

// ---------- 更新 ----------
// 水流の位置は「容器の上（H）からどれだけ下か」で持つ（容器の形に関係なく同じ速さで落ちる）
function landDepth(t) {
  return t.tank.H + NOZZLE_Y - t.tank.s[t.tank.pourIndex()];
}

function step(dt) {
  ui.clock += dt;

  if (ui.head !== null && !ui.flowing) {
    ui.headVel += GRAVITY * dt;
    ui.head += ui.headVel * dt;
    const nearest = Math.min(...tanks.filter((t) => !t.tank.full).map(landDepth));
    if (ui.head >= nearest) ui.flowing = true;
  }
  if (ui.tail !== null) {
    ui.tailVel += GRAVITY * dt;
    ui.tail += ui.tailVel * dt;
    if (ui.tail >= Math.max(...tanks.map(landDepth))) {
      ui.head = null;
      ui.tail = null;
      ui.flowing = false;
    }
  }

  for (const t of tanks) t.tank.flows = { falls: [], sheets: [] };

  if (ui.pouring && ui.flowing) {
    const simDt = dt * ui.speed;
    ui.time += simDt;
    for (const t of tanks) {
      if (t.tank.full) continue;
      t.tank.pour((t.rate / DEPTH) * simDt);
      t.samples.push({ t: ui.time, v: t.tank.area * DEPTH, h: t.tank.topSurface() });
      updateTankUI(t);
    }
    if (ui.time > ui.tMax * 0.98) {
      ui.tMax = niceCeil(ui.time * 1.4, ui.time > 60 ? 10 : 5);
    }
    $('timeText').textContent = ui.time.toFixed(1);
    if (allFull()) setPouring(false);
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

// A・B で同じ縮尺にして、大きさをそのまま比べられるようにする
function tankView(w, h) {
  const Wmax = Math.max(...tanks.map((t) => t.tank.W));
  const Hmax = Math.max(...tanks.map((t) => t.tank.H));
  const mL = 30, mR = 44, mB = 28, mT = 8;
  const worldW = Wmax + GAUGE_GAP + GAUGE_W;
  const scale = Math.min((w - mL - mR) / worldW, (h - mB - mT) / (Hmax + FAUCET_H));
  const ox = mL + (w - mL - mR - worldW * scale) / 2;
  const baseY = h - mB;
  return {
    scale,
    Wmax,
    gaugeX: Wmax + GAUGE_GAP,
    X: (x) => ox + x * scale,
    Y: (y) => baseY - y * scale,
    toWorldX: (px) => (px - ox) / scale,
    toWorldY: (py) => (baseY - py) / scale,
  };
}

function drawTank(t) {
  const { w, h } = fitCanvas(t.el.canvas, t.ctx);
  const ctx = t.ctx;
  const tk = t.tank;
  const { W, H, n, g, c, s } = tk;
  const v = tankView(w, h);
  const { X, Y, scale } = v;
  const dx = 1 / N;
  const font = getComputedStyle(document.body).fontFamily;

  ctx.clearRect(0, 0, w, h);

  // 容器の内側
  ctx.fillStyle = '#f2f7fb';
  ctx.fillRect(X(0), Y(H), W * scale, H * scale);
  ctx.strokeStyle = 'rgba(31,41,51,0.06)';
  ctx.lineWidth = 1;
  for (let y = 1; y < H; y++) {
    ctx.beginPath();
    ctx.moveTo(X(0), Y(y) + 0.5);
    ctx.lineTo(X(W), Y(y) + 0.5);
    ctx.stroke();
  }

  // 水
  const pouringHere = ui.pouring && ui.flowing && !tk.full;
  const wave = (x, i) => {
    if (!pouringHere || s[i] >= c[i] - EPS) return 0;
    const d = Math.abs(x - tk.pourX);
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
    ctx.beginPath();
    ctx.moveTo(X(i * dx), Y(g[i]));
    for (let k = i; k <= j; k++) {
      ctx.lineTo(X(k * dx), Y(s[k] + wave(k * dx, k)));
      ctx.lineTo(X((k + 1) * dx), Y(s[k] + wave((k + 1) * dx, k)));
    }
    for (let k = j; k >= i; k--) {
      ctx.lineTo(X((k + 1) * dx), Y(g[k]));
      ctx.lineTo(X(k * dx), Y(g[k]));
    }
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.beginPath();
    for (let k = i; k <= j; k++) {
      if (s[k] >= c[k] - EPS) continue;
      ctx.moveTo(X(k * dx), Y(s[k] + wave(k * dx, k)));
      ctx.lineTo(X((k + 1) * dx), Y(s[k] + wave((k + 1) * dx, k)));
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    ctx.stroke();
    i = j + 1;
  }

  ctx.fillStyle = '#4a9be0';
  for (const sh of tk.flows.sheets) {
    const x0 = Math.min(sh.x0, sh.x1), x1 = Math.max(sh.x0, sh.x1);
    ctx.fillRect(X(x0), Y(sh.y + 0.12), (x1 - x0) * scale, 0.12 * scale);
  }

  // 底・衝立・天井
  ctx.fillStyle = '#c9d1d9';
  for (let k = 0; k < n; k++) {
    if (g[k] > 0) ctx.fillRect(X(k * dx) - 0.3, Y(g[k]), dx * scale + 0.6, g[k] * scale);
    if (c[k] < H) ctx.fillRect(X(k * dx) - 0.3, Y(H), dx * scale + 0.6, (H - c[k]) * scale);
  }
  ctx.strokeStyle = '#3d4852';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(X(0), Y(g[0]));
  for (let k = 0; k < n; k++) {
    ctx.lineTo(X(k * dx), Y(g[k]));
    ctx.lineTo(X((k + 1) * dx), Y(g[k]));
  }
  ctx.stroke();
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
  drawWalls(ctx, tk, X, Y, scale);
  ctx.strokeStyle = '#3d4852';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(X(0), Y(H));
  ctx.lineTo(X(0), Y(0));
  ctx.lineTo(X(W), Y(0));
  ctx.lineTo(X(W), Y(H));
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.stroke();

  // こぼれ落ちる水
  for (const f of tk.flows.falls) {
    const len = f.top - f.bottom;
    if (len < 0.05) continue;
    const fw = 0.22;
    const x0 = f.x + f.dir * WALL_VIEW / 2;
    drawStream(ctx, X(f.dir > 0 ? x0 : x0 - fw), Y(f.top), fw * scale, len * scale);
  }

  // 注ぐ水
  if (ui.head !== null && !tk.full) {
    const land = landDepth(t);
    const top = ui.tail !== null ? ui.tail : NOZZLE_Y;
    const bottom = Math.min(ui.flowing ? land : ui.head, land);
    if (bottom > top) {
      const sw = 0.36;
      drawStream(ctx, X(tk.pourX - sw / 2), Y(H + NOZZLE_Y - top), sw * scale, (bottom - top) * scale);
    }
  }

  // 高さの目盛り
  ctx.fillStyle = '#5b6672';
  ctx.strokeStyle = '#5b6672';
  ctx.lineWidth = 1;
  ctx.font = '11px ' + font;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let y = 0; y <= H; y++) {
    const major = y % 2 === 0;
    ctx.beginPath();
    ctx.moveTo(X(0) - 5, Y(y) + 0.5);
    ctx.lineTo(X(0) - (major ? 12 : 8), Y(y) + 0.5);
    ctx.stroke();
    if (major) ctx.fillText(String(y), X(0) - 14, Y(y));
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('cm', X(0) - 18, Y(H) - 22);
  for (let x = 0; x <= W; x += 2) {
    ctx.beginPath();
    ctx.moveTo(X(x) + 0.5, Y(0) + 4);
    ctx.lineTo(X(x) + 0.5, Y(0) + 9);
    ctx.stroke();
    ctx.fillText(String(x), X(x), Y(0) + 11);
  }

  // いちばん高い水面
  const top = tk.topSurface();
  if (top > 0) {
    ctx.save();
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = '#d0402b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(X(0) - 5, Y(top));
    ctx.lineTo(X(W) + 4, Y(top));
    ctx.stroke();
    ctx.restore();
  }

  drawGauge(ctx, t, v, font);
  drawFaucet(ctx, tk, v, w);
}

// 水の量メーター：入った水の量だけを、同じ目盛りで表す
function drawGauge(ctx, t, v, font) {
  const { X, Y, scale, gaugeX } = v;
  const H = t.tank.H;
  const vol = t.tank.area * DEPTH;
  const x0 = X(gaugeX);
  const gw = GAUGE_W * scale;
  const fillH = Math.min(1, vol / ui.vMax) * H * scale;

  ctx.fillStyle = '#f4f5f7';
  ctx.fillRect(x0, Y(H), gw, H * scale);
  ctx.fillStyle = COLORS[t.key];
  ctx.globalAlpha = 0.85;
  ctx.fillRect(x0, Y(0) - fillH, gw, fillH);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#3d4852';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x0, Y(H), gw, H * scale);

  ctx.fillStyle = '#5b6672';
  ctx.strokeStyle = '#5b6672';
  ctx.lineWidth = 1;
  ctx.font = '10px ' + font;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const stepV = ui.vMax > 1200 ? 400 : 200;
  for (let q = 0; q <= ui.vMax + 1e-9; q += stepV) {
    const y = Y((q / ui.vMax) * H);
    ctx.beginPath();
    ctx.moveTo(x0 + gw, y + 0.5);
    ctx.lineTo(x0 + gw + 5, y + 0.5);
    ctx.stroke();
    ctx.fillText(String(q), x0 + gw + 7, y);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.font = 'bold 11px ' + font;
  ctx.fillText('水の量', x0 + gw / 2, Y(H) - 16);
  ctx.font = '10px ' + font;
  ctx.fillText('(cm³)', x0 + gw / 2, Y(H) - 4);
}

function drawStream(ctx, x, y, width, height) {
  const grad = ctx.createLinearGradient(x, 0, x + width, 0);
  grad.addColorStop(0, '#4f9fe3');
  grad.addColorStop(0.45, '#8ccaf7');
  grad.addColorStop(1, '#3d8fd8');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, width, height);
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

function drawFaucet(ctx, tk, v) {
  const { X, Y, scale, gaugeX } = v;
  const H = tk.H;
  const px = X(tk.pourX);
  const nozzleW = 0.7 * scale;
  const pipeY = Y(H + 2.1);
  const pipeH = 0.55 * scale;
  const nozzleBottom = Y(H + NOZZLE_Y);
  const pipeEnd = X(gaugeX + GAUGE_W) + 40;
  const open = ui.pouring && !tk.full;

  ctx.fillStyle = '#8b97a3';
  ctx.strokeStyle = '#4a5560';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.rect(px, pipeY, pipeEnd - px, pipeH);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(px - nozzleW / 2, pipeY, nozzleW, nozzleBottom - pipeY, [4, 4, 2, 2]);
  ctx.fill();
  ctx.stroke();
  const hx = px + 1.4 * scale;
  ctx.save();
  ctx.translate(hx, pipeY);
  ctx.rotate(open ? Math.PI / 2 : 0);
  ctx.fillStyle = open ? '#d0402b' : '#5b6672';
  ctx.beginPath();
  ctx.roundRect(-0.55 * scale, -0.13 * scale, 1.1 * scale, 0.26 * scale, 4);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#4a5560';
  ctx.beginPath();
  ctx.arc(hx, pipeY, 0.15 * scale, 0, Math.PI * 2);
  ctx.fill();
}

function attachPourPicker(t) {
  const cv = t.el.canvas;
  const pick = (e) => {
    const rect = cv.getBoundingClientRect();
    const v = tankView(rect.width, rect.height);
    const wx = v.toWorldX(e.clientX - rect.left);
    const wy = v.toWorldY(e.clientY - rect.top);
    if (wx < 0 || wx > t.tank.W || wy < 0 || wy > t.tank.H + FAUCET_H) return null;
    return t.tank.snapPourX(wx);
  };
  cv.addEventListener('pointermove', (e) => {
    cv.style.cursor = pick(e) !== null ? 'pointer' : 'default';
  });
  cv.addEventListener('pointerdown', (e) => {
    const x = pick(e);
    if (x !== null) t.tank.pourX = x;
  });
}

// ---------- 描画：グラフ ----------
function drawChart(canvas, opt) {
  const ctx = canvas.getContext('2d');
  const { w, h } = fitCanvas(canvas, ctx);
  const font = getComputedStyle(document.body).fontFamily;
  const mL = 58, mR = 16, mT = 22, mB = 38;
  const pw = w - mL - mR, ph = h - mT - mB;
  const X = (t) => mL + (t / ui.tMax) * pw;
  const Y = (y) => mT + ph - (y / opt.yMax) * ph;

  ctx.clearRect(0, 0, w, h);

  const tStep = ui.tMax > 60 ? 10 : 5;
  ctx.lineWidth = 1;
  for (let y = 0; y <= opt.yMax + 1e-9; y += opt.yStep / 2) {
    const major = Math.abs(y / opt.yStep - Math.round(y / opt.yStep)) < 1e-6;
    ctx.strokeStyle = major ? '#e1e5ea' : '#f0f2f4';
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
  for (let y = 0; y <= opt.yMax + 1e-9; y += opt.yStep) ctx.fillText(String(y), mL - 8, Y(y));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (let t = 0; t <= ui.tMax + 1e-9; t += tStep) ctx.fillText(String(t), X(t), mT + ph + 6);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText(opt.yLabel, mL - 50, mT - 6);
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.fillText('時間 (秒)', mL + pw, mT + ph + 20);

  if (lesson.graphs[opt.field] === 'blank') return;

  // A を太く、B を細く重ねる（同じ線になっても両方見える）
  tanks.forEach((t, idx) => {
    const pts = t.samples;
    if (pts.length < 2) return;
    ctx.strokeStyle = COLORS[t.key];
    ctx.globalAlpha = idx === 0 ? 0.45 : 1;
    ctx.lineWidth = idx === 0 ? 8 : 3;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(X(pts[0].t), Y(pts[0][opt.field]));
    for (let k = 1; k < pts.length; k++) ctx.lineTo(X(pts[k].t), Y(pts[k][opt.field]));
    ctx.stroke();
    ctx.globalAlpha = 1;
  });
  for (const t of tanks) {
    const last = t.samples[t.samples.length - 1];
    if (!last || last.t === 0) continue;
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = COLORS[t.key];
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(X(last.t), Y(last[opt.field]), 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function drawGraphs() {
  drawChart($('volGraph'), {
    field: 'v',
    yMax: ui.vMax,
    yStep: ui.vMax > 1200 ? 400 : 200,
    yLabel: '水の量 (cm³)',
  });
  drawChart($('heightGraph'), {
    field: 'h',
    yMax: Math.max(...tanks.map((t) => t.tank.H)),
    yStep: 2,
    yLabel: '高さ (cm)',
  });
}

// ---------- 操作 ----------
$('pourBtn').addEventListener('click', () => setPouring(!ui.pouring));
$('resetBtn').addEventListener('click', resetAll);
function setSpeed(v) {
  ui.speed = v;
  document.querySelectorAll('.speed button').forEach((o) => o.classList.toggle('active', Number(o.dataset.speed) === v));
}
document.querySelectorAll('.speed button').forEach((b) => {
  b.addEventListener('click', () => setSpeed(Number(b.dataset.speed)));
});
document.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement) return;
  if (e.code === 'Space') { e.preventDefault(); setPouring(!ui.pouring); }
  else if (e.key === 'r' || e.key === 'R') resetAll();
});

// ---------- 開始 ----------
for (const t of tanks) {
  setupTank(t);
  buildTankUI(t);
}
buildLegend();
resetAll();

// 授業の流れのステップが変わったとき（先生の操作）に呼ばれる
window.Steps.init('water-volume', (v, { entered }) => {
  if (entered) {
    let changedShape = false;
    for (const t of tanks) {
      const id = t.key === 'a' ? v.shapeA : v.shapeB;
      if (id && id !== t.shapeId) {
        t.shapeId = id;
        t.el.root.querySelector('.shape-select').value = id;
        setupTank(t);
        changedShape = true;
      }
    }
    if (changedShape || v.reset) resetAll();
  }
  for (const t of tanks) t.el.root.querySelector('.shape-select').disabled = !!v.shapeLock;

  lesson.rateLock = !!v.rateLock;
  for (const t of tanks) updateTankUI(t);

  if (v.speed) setSpeed(Number(v.speed));
  document.querySelectorAll('.speed button').forEach((b) => { b.disabled = !!v.speed && !!v.speedLock; });

  lesson.graphs = { v: v.volGraph, h: v.heightGraph };
  $('volBlock').hidden = v.volGraph === 'hide';
  $('heightBlock').hidden = v.heightGraph === 'hide';
  const noGraph = v.volGraph === 'hide' && v.heightGraph === 'hide';
  $('graphPanel').hidden = noGraph;
  $('layout').classList.toggle('no-graph', noGraph);
  $('layout').classList.toggle('hide-readouts', !v.readouts);
});

let prev = performance.now();
function frame(now) {
  const dt = Math.max(0, Math.min(0.05, (now - prev) / 1000));
  prev = now;
  step(dt);
  for (const t of tanks) drawTank(t);
  drawGraphs();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
