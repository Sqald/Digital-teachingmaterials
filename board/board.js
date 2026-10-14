'use strict';

// 板書計画：実際の黒板と同じ比率の画面に、文字や手書きの線を置いて色分けし、PNGで保存する。
// 計画はこのブラウザ（localStorage）に保存する。座標の単位は mm（PNGでは 1mm = 1px）。

const STORE_KEY = 'dtm-board-plans';

const BOARDS = {
  std:   { w: 3600, h: 1200, label: '黒板 3600×1200mm（一般的な教室）' },
  wide:  { w: 4500, h: 1200, label: '黒板 4500×1200mm（大きめ）' },
  small: { w: 2700, h: 1200, label: '黒板 2700×1200mm（小さめ）' },
  wb:    { w: 1800, h: 900,  label: 'ホワイトボード 1800×900mm' },
};
const THEMES = {
  chalk: { label: '黒板（緑）', bg: '#28563f', bg2: '#1c4231', guide: 'rgba(255,255,255,0.22)', ghost: 'rgba(255,255,255,0.35)' },
  white: { label: '白（印刷向け）', bg: '#fdfdfb', bg2: '#f1f1ec', guide: 'rgba(0,0,0,0.18)', ghost: 'rgba(0,0,0,0.3)' },
};
const COLORS = [
  { id: 'white',  name: '白',      chalk: '#f4f3ec', white: '#1f2933' },
  { id: 'yellow', name: '黄',      chalk: '#f6d74a', white: '#b86200' },
  { id: 'red',    name: '赤',      chalk: '#ff8f86', white: '#d0312d' },
  { id: 'blue',   name: '青',      chalk: '#86c9ff', white: '#1a5fb4' },
  { id: 'green',  name: '緑',      chalk: '#a9e58c', white: '#2b7a2e' },
  { id: 'orange', name: 'だいだい', chalk: '#ffb36b', white: '#d9661a' },
];
const FONTS = {
  klee: { label: '手書き風（教科書体）', family: '"Klee One"', bold: 600 },
  goth: { label: 'ゴシック（UD）', family: '"BIZ UDPGothic"', bold: 700 },
  maru: { label: '丸ゴシック', family: '"Zen Maru Gothic"', bold: 700 },
};
const FALLBACK = '"Hiragino Sans", "Noto Sans JP", "Yu Gothic", "Meiryo", sans-serif';
const SIZES = [
  { v: 50, label: '小' },
  { v: 80, label: '中' },
  { v: 120, label: '大' },
  { v: 170, label: '特大' },
];
const PENS = [
  { v: 6, label: '細' },
  { v: 12, label: '中' },
  { v: 22, label: '太' },
];
const LINE = 1.3;          // 行の高さ（文字の大きさの倍率）
const PLACEHOLDER = 'テキスト';
const ZOOMS = [1, 1.5, 2, 3, 4];
const MAX_PIXELS = 16e6;   // Safari のキャンバスの上限に収める

const $ = (id) => document.getElementById(id);
const canvas = $('board');
const ctx = canvas.getContext('2d');

let store = loadStore();
let plan = store.plans.find((p) => p.id === store.current) || store.plans[0];
let selId = null;
let tool = 'select';       // select | pen | eraser
let zoom = 1;
let scale = 1;             // キャンバスの1pxあたりの mm の逆数
let undoStack = [];
let drag = null;           // 移動中・描画中の情報
let saveTimer = 0;

// ---------- 保存 ----------

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function newPlan(title = '新しい板書') {
  return { id: uid(), title, board: 'std', theme: 'chalk', font: 'klee', items: [], updated: Date.now() };
}

function loadStore() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(STORE_KEY)); } catch { /* 読めなければ新しく始める */ }
  if (!s || !Array.isArray(s.plans)) s = { plans: [] };
  s.plans = s.plans.filter((p) => p && p.id && Array.isArray(p.items));
  for (const p of s.plans) {
    if (!BOARDS[p.board]) p.board = 'std';
    if (!THEMES[p.theme]) p.theme = 'chalk';
    if (!FONTS[p.font]) p.font = 'klee';
  }
  if (!s.plans.length) s.plans.push(newPlan());
  if (typeof s.guides !== 'boolean') s.guides = true;
  s.last = { color: 'white', size: 80, ...s.last };
  s.pen = { color: 'white', width: 12, ...s.pen };
  return s;
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 300);
}

function saveNow() {
  clearTimeout(saveTimer);
  store.current = plan.id;
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch {
    setStatus('このブラウザに保存できませんでした（容量がいっぱいかもしれません）', true);
  }
}

function setStatus(text, bad = false) {
  const el = $('status');
  el.textContent = text;
  el.classList.toggle('bad', bad);
}

// ---------- 元に戻す ----------

function pushUndo() {
  undoStack.push(JSON.stringify(plan));
  if (undoStack.length > 100) undoStack.shift();
  $('undoBtn').disabled = false;
}

function undo() {
  const snap = undoStack.pop();
  $('undoBtn').disabled = !undoStack.length;
  if (!snap) return;
  Object.assign(plan, JSON.parse(snap));
  if (!plan.items.some((it) => it.id === selId)) selId = null;
  syncSettings();
  resize();
  changed(false);
}

// 何かを変えたら呼ぶ（描き直し・保存・フォント読み込み）
function changed(touch = true) {
  if (touch) plan.updated = Date.now();
  render();
  updatePanel();
  scheduleSave();
  loadFonts();
}

// ---------- 描画 ----------

function colorOf(id) {
  const c = COLORS.find((x) => x.id === id) || COLORS[0];
  return c[plan.theme];
}

function colorName(c) {
  return plan.theme === 'white' && c.id === 'white' ? '黒' : c.name;
}

function fontOf(it) {
  const f = FONTS[plan.font];
  return `${it.bold ? f.bold : 400} ${it.size}px ${f.family}, ${FALLBACK}`;
}

function textLayout(c, it) {
  c.font = fontOf(it);
  const lines = (it.text || PLACEHOLDER).split('\n');
  const widths = lines.map((l) => c.measureText(l).width);
  const lh = it.size * LINE;
  return { lines, widths, lh, w: Math.max(it.size * 0.5, ...widths), h: lines.length * lh };
}

function textPad(it) {
  return it.box ? it.size * 0.35 : it.size * 0.1;
}

function bounds(it) {
  if (it.type === 'stroke') {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < it.pts.length; i += 2) {
      x0 = Math.min(x0, it.pts[i]); x1 = Math.max(x1, it.pts[i]);
      y0 = Math.min(y0, it.pts[i + 1]); y1 = Math.max(y1, it.pts[i + 1]);
    }
    const r = it.width / 2;
    return { x: x0 - r, y: y0 - r, w: x1 - x0 + it.width, h: y1 - y0 + it.width };
  }
  const L = textLayout(ctx, it);
  const p = textPad(it);
  return { x: it.x - p, y: it.y - p, w: L.w + p * 2, h: L.h + p * 2 };
}

function drawBackground(c, B) {
  const t = THEMES[plan.theme];
  const g = c.createRadialGradient(B.w / 2, B.h / 2, B.h * 0.2, B.w / 2, B.h / 2, B.w * 0.65);
  g.addColorStop(0, t.bg);
  g.addColorStop(1, t.bg2);
  c.fillStyle = g;
  c.fillRect(0, 0, B.w, B.h);
}

function drawText(c, it, editor) {
  const L = textLayout(c, it);
  const color = colorOf(it.color);
  const empty = !it.text;
  if (empty && !editor) return;
  c.fillStyle = empty ? THEMES[plan.theme].ghost : color;
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  L.lines.forEach((l, i) => c.fillText(l, it.x, it.y + i * L.lh + L.lh / 2));
  if (empty) return;

  c.strokeStyle = color;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  if (it.line) {
    c.lineWidth = Math.max(3, it.size * 0.05);
    c.beginPath();
    L.lines.forEach((l, i) => {
      if (!L.widths[i]) return;
      const y = it.y + (i + 1) * L.lh - L.lh * 0.06;
      c.moveTo(it.x, y);
      c.lineTo(it.x + L.widths[i], y);
    });
    c.stroke();
  }
  if (it.box) {
    const p = textPad(it);
    c.lineWidth = Math.max(4, it.size * 0.06);
    c.beginPath();
    if (c.roundRect) c.roundRect(it.x - p, it.y - p, L.w + p * 2, L.h + p * 2, it.size * 0.15);
    else c.rect(it.x - p, it.y - p, L.w + p * 2, L.h + p * 2);
    c.stroke();
  }
}

function drawStroke(c, it) {
  const p = it.pts;
  c.strokeStyle = colorOf(it.color);
  c.fillStyle = c.strokeStyle;
  c.lineWidth = it.width;
  c.lineCap = 'round';
  c.lineJoin = 'round';
  if (p.length <= 2) {
    c.beginPath();
    c.arc(p[0], p[1], it.width / 2, 0, Math.PI * 2);
    c.fill();
    return;
  }
  // 点と点の中点を通る曲線にして、なめらかに見せる
  c.beginPath();
  c.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length - 2; i += 2) {
    c.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2);
  }
  c.lineTo(p[p.length - 2], p[p.length - 1]);
  c.stroke();
}

function drawItems(c, editor) {
  for (const it of plan.items) {
    if (it.type === 'stroke') drawStroke(c, it);
    else drawText(c, it, editor);
  }
}

function render() {
  const B = BOARDS[plan.board];
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  drawBackground(ctx, B);

  if (store.guides) {
    ctx.strokeStyle = THEMES[plan.theme].guide;
    ctx.lineWidth = 1.5 / scale;
    ctx.setLineDash([12 / scale, 10 / scale]);
    ctx.beginPath();
    for (let i = 1; i < 3; i++) {
      ctx.moveTo((B.w * i) / 3, 0);
      ctx.lineTo((B.w * i) / 3, B.h);
    }
    ctx.stroke();
    ctx.setLineDash([]);
  }

  drawItems(ctx, true);

  const sel = selected();
  if (sel) {
    const b = bounds(sel);
    const m = 6 / scale;
    ctx.strokeStyle = '#4ea3ff';
    ctx.lineWidth = 2 / scale;
    ctx.setLineDash([8 / scale, 6 / scale]);
    ctx.strokeRect(b.x - m, b.y - m, b.w + m * 2, b.h + m * 2);
    ctx.setLineDash([]);
  }
}

// 画面の大きさ・拡大率に合わせてキャンバスの解像度を決める
function resize() {
  const B = BOARDS[plan.board];
  const cssW = Math.max(200, $('boardFrame').clientWidth * zoom);
  const cssH = (cssW * B.h) / B.w;
  const ratio = Math.min(window.devicePixelRatio || 1, Math.sqrt(MAX_PIXELS / (cssW * cssH)));
  canvas.style.width = `${cssW}px`;
  canvas.style.height = `${cssH}px`;
  canvas.width = Math.round(cssW * ratio);
  canvas.height = Math.round(cssH * ratio);
  scale = canvas.width / B.w;
  render();
}

// 日本語フォントは使う文字ごとに読み込まれるので、書いた文字を渡して読み込んでから描き直す
let fontKey = '';
function loadFonts() {
  if (!document.fonts) return Promise.resolve();
  const f = FONTS[plan.font];
  const text = PLACEHOLDER + plan.items.map((it) => it.text || '').join('');
  const key = plan.font + text;
  if (key === fontKey) return Promise.resolve();
  fontKey = key;
  return Promise.all([400, f.bold].map((w) => document.fonts.load(`${w} 80px ${f.family}`, text)))
    .catch(() => {})
    .then(render);
}

// ---------- 操作 ----------

function selected() {
  return plan.items.find((it) => it.id === selId) || null;
}

function toBoard(e) {
  const r = canvas.getBoundingClientRect();
  const B = BOARDS[plan.board];
  return { x: ((e.clientX - r.left) / r.width) * B.w, y: ((e.clientY - r.top) / r.height) * B.h };
}

function nearStroke(it, p, tol) {
  const d = it.width / 2 + tol;
  const q = it.pts;
  if (q.length <= 2) return Math.hypot(q[0] - p.x, q[1] - p.y) <= d;
  for (let i = 0; i < q.length - 2; i += 2) {
    const ax = q[i], ay = q[i + 1], bx = q[i + 2], by = q[i + 3];
    const dx = bx - ax, dy = by - ay;
    const len = dx * dx + dy * dy;
    const t = len ? Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.y - ay) * dy) / len)) : 0;
    if (Math.hypot(ax + dx * t - p.x, ay + dy * t - p.y) <= d) return true;
  }
  return false;
}

function hit(p) {
  const tol = 8 / (scale / (window.devicePixelRatio || 1));
  for (let i = plan.items.length - 1; i >= 0; i--) {
    const it = plan.items[i];
    if (it.type === 'stroke') {
      if (nearStroke(it, p, tol)) return it;
    } else {
      const b = bounds(it);
      if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) return it;
    }
  }
  return null;
}

function select(id) {
  // 空のまま離れた文字は消す
  const prev = selected();
  if (prev && prev.id !== id && prev.type !== 'stroke' && !prev.text) {
    plan.items = plan.items.filter((it) => it !== prev);
  }
  selId = id;
  render();
  updatePanel();
}

function addText(props, focus = true) {
  pushUndo();
  const B = BOARDS[plan.board];
  const n = plan.items.length % 6;
  const it = {
    id: uid(),
    type: 'text',
    x: B.w * 0.35 + n * 40,
    y: B.h * 0.35 + n * 40,
    text: '',
    color: store.last.color,
    size: store.last.size,
    bold: false,
    line: false,
    box: false,
    ...props,
  };
  plan.items.push(it);
  setTool('select');
  select(it.id);
  changed();
  if (focus) {
    const ta = $('text');
    ta.focus();
    ta.setSelectionRange(ta.value.length, ta.value.length);
  }
  return it;
}

function removeSelected() {
  const it = selected();
  if (!it) return;
  pushUndo();
  plan.items = plan.items.filter((x) => x !== it);
  selId = null;
  changed();
}

function duplicateSelected() {
  const it = selected();
  if (!it) return;
  pushUndo();
  const copy = { ...JSON.parse(JSON.stringify(it)), id: uid() };
  moveItem(copy, 40, 40);
  plan.items.push(copy);
  selId = copy.id;
  changed();
}

function moveItem(it, dx, dy) {
  if (it.type === 'stroke') {
    for (let i = 0; i < it.pts.length; i += 2) {
      it.pts[i] = Math.round(it.pts[i] + dx);
      it.pts[i + 1] = Math.round(it.pts[i + 1] + dy);
    }
  } else {
    // 文字は黒板の外に出てしまわないようにする
    const B = BOARDS[plan.board];
    const p = textPad(it);
    it.x = Math.round(Math.max(p, Math.min(B.w - it.size, it.x + dx)));
    it.y = Math.round(Math.max(p, Math.min(B.h - it.size, it.y + dy)));
  }
}

function setProp(key, value) {
  const it = selected();
  if (!it || it[key] === value) return;
  pushUndo();
  it[key] = value;
  if (it.type === 'stroke') {
    if (key === 'color') store.pen.color = value;
    if (key === 'width') store.pen.width = value;
  } else if (key === 'color' || key === 'size') {
    store.last[key] = value;
  }
  changed();
}

function setTool(t) {
  tool = t;
  document.querySelectorAll('[data-tool]').forEach((b) => b.classList.toggle('active', b.dataset.tool === t));
  canvas.dataset.tool = t;
  if (t !== 'select') select(null);
  updatePanel();
}

function eraseAt(p) {
  const tol = 10 / (scale / (window.devicePixelRatio || 1));
  const before = plan.items.length;
  plan.items = plan.items.filter((it) => !(it.type === 'stroke' && nearStroke(it, p, tol)));
  return plan.items.length !== before;
}

canvas.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  const p = toBoard(e);
  canvas.setPointerCapture(e.pointerId);

  if (tool === 'pen') {
    pushUndo();
    const it = { id: uid(), type: 'stroke', color: store.pen.color, width: store.pen.width, pts: [Math.round(p.x), Math.round(p.y)] };
    plan.items.push(it);
    drag = { kind: 'pen', it };
    render();
    return;
  }
  if (tool === 'eraser') {
    pushUndo();
    drag = { kind: 'eraser', erased: eraseAt(p) };
    if (drag.erased) render();
    return;
  }

  const it = hit(p);
  if (!it) { select(null); return; }
  // 選んだものをいちばん上に
  plan.items = plan.items.filter((x) => x !== it).concat(it);
  select(it.id);
  drag = { kind: 'move', it, last: p, start: { x: e.clientX, y: e.clientY }, moved: false };
});

canvas.addEventListener('pointermove', (e) => {
  const p = toBoard(e);
  if (!drag) {
    if (tool === 'select') canvas.style.cursor = hit(p) ? 'move' : 'default';
    return;
  }
  if (drag.kind === 'pen') {
    const q = drag.it.pts;
    const minGap = 2 / (scale / (window.devicePixelRatio || 1));
    if (Math.hypot(q[q.length - 2] - p.x, q[q.length - 1] - p.y) < minGap) return;
    q.push(Math.round(p.x), Math.round(p.y));
    render();
  } else if (drag.kind === 'eraser') {
    if (eraseAt(p)) { drag.erased = true; render(); }
  } else if (drag.kind === 'move') {
    if (!drag.moved) {
      if (Math.hypot(e.clientX - drag.start.x, e.clientY - drag.start.y) < 4) return;
      pushUndo();
      drag.moved = true;
    }
    moveItem(drag.it, p.x - drag.last.x, p.y - drag.last.y);
    drag.last = p;
    render();
  }
});

function endDrag() {
  if (!drag) return;
  const d = drag;
  drag = null;
  if (d.kind === 'eraser' && !d.erased) { undoStack.pop(); $('undoBtn').disabled = !undoStack.length; return; }
  if (d.kind === 'move' && !d.moved) return;
  changed();
}
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

canvas.addEventListener('dblclick', (e) => {
  if (tool !== 'select') return;
  const p = toBoard(e);
  const it = hit(p);
  if (it && it.type !== 'stroke') {
    $('text').focus();
    return;
  }
  if (!it) addText({ x: Math.round(p.x), y: Math.round(p.y - (store.last.size * LINE) / 2) });
});

// Ctrl / ⌘ ＋ ホイール（トラックパッドのピンチ）で拡大縮小
$('boardScroll').addEventListener('wheel', (e) => {
  if (!e.ctrlKey && !e.metaKey) return;
  e.preventDefault();
  setZoom(zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15), e);
}, { passive: false });

function setZoom(z, at) {
  const wrap = $('boardScroll');
  z = Math.max(1, Math.min(4, z));
  if (Math.abs(z - zoom) < 0.001) return;
  // 指している場所（なければ表示の中心）がずれないようにスクロールを合わせる
  const r = wrap.getBoundingClientRect();
  const ox = at ? at.clientX - r.left : wrap.clientWidth / 2;
  const oy = at ? at.clientY - r.top : wrap.clientHeight / 2;
  const fx = (wrap.scrollLeft + ox) / canvas.clientWidth;
  const fy = (wrap.scrollTop + oy) / canvas.clientHeight;
  zoom = z;
  resize();
  wrap.scrollLeft = fx * canvas.clientWidth - ox;
  wrap.scrollTop = fy * canvas.clientHeight - oy;
  $('zoomLabel').textContent = `${Math.round(zoom * 100)}%`;
}

document.addEventListener('keydown', (e) => {
  const tag = document.activeElement && document.activeElement.tagName;
  const typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey && !typing) {
    e.preventDefault();
    undo();
    return;
  }
  if (typing) {
    if (e.key === 'Escape') document.activeElement.blur();
    return;
  }
  if (e.key === 'Escape') { select(null); return; }
  const it = selected();
  if (!it) return;
  if (e.key === 'Delete' || e.key === 'Backspace') {
    e.preventDefault();
    removeSelected();
  } else if (e.key === 'Enter' && it.type !== 'stroke') {
    e.preventDefault();
    $('text').focus();
  } else if (e.key.startsWith('Arrow')) {
    e.preventDefault();
    const step = e.shiftKey ? 50 : 10;
    const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
    const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
    pushUndo();
    moveItem(it, dx, dy);
    changed();
  }
});

// ---------- パネル ----------

function makeButtons(el, list, onClick) {
  el.textContent = '';
  for (const o of list) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.dataset.v = o.v;
    b.textContent = o.label;
    b.addEventListener('click', () => onClick(o.v));
    el.append(b);
  }
}

function makeSwatches(el, onClick) {
  el.textContent = '';
  for (const c of COLORS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'swatch';
    b.dataset.v = c.id;
    b.style.setProperty('--c', c[plan.theme]);
    b.title = colorName(c);
    b.setAttribute('aria-label', colorName(c));
    b.addEventListener('click', () => onClick(c.id));
    el.append(b);
  }
}

function markActive(el, value) {
  el.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.v === String(value)));
}

function buildPanels() {
  makeSwatches($('textColors'), (v) => setProp('color', v));
  makeSwatches($('strokeColors'), (v) => setProp('color', v));
  makeSwatches($('penColors'), (v) => { store.pen.color = v; scheduleSave(); updatePanel(); });
  makeButtons($('sizes'), SIZES.map((s) => ({ v: s.v, label: `${s.label}（${s.v / 10}cm）` })), (v) => setProp('size', v));
  makeButtons($('strokeWidths'), PENS, (v) => setProp('width', v));
  makeButtons($('penWidths'), PENS, (v) => { store.pen.width = v; scheduleSave(); updatePanel(); });
}

function updatePanel() {
  const it = selected();
  const isText = it && it.type !== 'stroke';
  $('noSel').hidden = !!it || tool !== 'select';
  $('penPanel').hidden = tool !== 'pen';
  $('eraserPanel').hidden = tool !== 'eraser';
  $('textPanel').hidden = !isText;
  $('strokePanel').hidden = !it || isText;
  $('itemActions').hidden = !it;

  if (isText) {
    const ta = $('text');
    if (document.activeElement !== ta) ta.value = it.text;
    markActive($('textColors'), it.color);
    markActive($('sizes'), it.size);
    $('sizeNum').value = it.size / 10;
    $('boldBtn').classList.toggle('active', !!it.bold);
    $('lineBtn').classList.toggle('active', !!it.line);
    $('boxBtn').classList.toggle('active', !!it.box);
  } else if (it) {
    markActive($('strokeColors'), it.color);
    markActive($('strokeWidths'), it.width);
  }
  markActive($('penColors'), store.pen.color);
  markActive($('penWidths'), store.pen.width);
}

function syncSettings() {
  $('title').value = plan.title;
  $('boardSize').value = plan.board;
  $('theme').value = plan.theme;
  $('font').value = plan.font;
  $('guides').checked = store.guides;
  $('boardFrame').dataset.theme = plan.theme;
  buildPanels();
  fillPlanSelect();
}

function fillPlanSelect() {
  const s = $('planSelect');
  s.textContent = '';
  for (const p of store.plans) {
    const o = document.createElement('option');
    o.value = p.id;
    o.textContent = p.title || '（無題）';
    s.append(o);
  }
  s.value = plan.id;
}

function openPlan(p) {
  saveNow();
  plan = p;
  selId = null;
  undoStack = [];
  $('undoBtn').disabled = true;
  fontKey = '';
  syncSettings();
  resize();
  updatePanel();
  loadFonts();
  saveNow();
}

function fillOptions(el, obj) {
  for (const [k, v] of Object.entries(obj)) {
    const o = document.createElement('option');
    o.value = k;
    o.textContent = v.label;
    el.append(o);
  }
}

// ---------- PNG ----------

async function exportPng() {
  select(null);
  setStatus('画像を作っています…');
  await loadFonts();
  if (document.fonts) await document.fonts.ready;
  const B = BOARDS[plan.board];
  const c = document.createElement('canvas');
  c.width = B.w;
  c.height = B.h;
  const x = c.getContext('2d');
  drawBackground(x, B);
  drawItems(x, false);
  c.toBlob((blob) => {
    if (!blob) { setStatus('画像を作れませんでした', true); return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${(plan.title || '板書計画').replace(/[\\/:*?"<>|]/g, '_')}.png`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    setStatus(`PNG（${B.w}×${B.h}px）を保存しました`);
  }, 'image/png');
}

// ---------- イベント ----------

function todayLabel() {
  const d = new Date();
  return `${d.getMonth() + 1}月${d.getDate()}日（${'日月火水木金土'[d.getDay()]}）`;
}

$('addText').addEventListener('click', () => addText({}));
$('addDate').addEventListener('click', () => addText({ text: todayLabel(), x: 60, y: 40, size: 70, color: 'white' }, false));
$('addAim').addEventListener('click', () => addText({ text: 'めあて　', color: 'red', box: true }));
$('addQ').addEventListener('click', () => addText({ text: '問題\n', color: 'white' }));
$('addSum').addEventListener('click', () => addText({ text: 'まとめ\n', color: 'yellow', box: true }));

document.querySelectorAll('[data-tool]').forEach((b) => b.addEventListener('click', () => setTool(b.dataset.tool)));

$('text').addEventListener('focus', () => pushUndo());
$('text').addEventListener('input', (e) => {
  const it = selected();
  if (!it) return;
  it.text = e.target.value;
  changed();
});
$('sizeNum').addEventListener('change', (e) => {
  const cm = Number(e.target.value);
  if (cm >= 1 && cm <= 50) setProp('size', Math.round(cm * 10));
  else updatePanel();
});
$('boldBtn').addEventListener('click', () => setProp('bold', !selected().bold));
$('lineBtn').addEventListener('click', () => setProp('line', !selected().line));
$('boxBtn').addEventListener('click', () => setProp('box', !selected().box));
$('dupBtn').addEventListener('click', duplicateSelected);
$('delBtn').addEventListener('click', removeSelected);
$('undoBtn').addEventListener('click', undo);
$('clearPen').addEventListener('click', () => {
  if (!plan.items.some((it) => it.type === 'stroke')) return;
  pushUndo();
  plan.items = plan.items.filter((it) => it.type !== 'stroke');
  selId = null;
  changed();
});

$('zoomIn').addEventListener('click', () => setZoom(ZOOMS.find((z) => z > zoom + 0.01) || 4));
$('zoomOut').addEventListener('click', () => setZoom([...ZOOMS].reverse().find((z) => z < zoom - 0.01) || 1));
$('zoomLabel').addEventListener('click', () => setZoom(1));

$('title').addEventListener('input', (e) => {
  plan.title = e.target.value;
  const o = $('planSelect').selectedOptions[0];
  if (o) o.textContent = plan.title || '（無題）';
  plan.updated = Date.now();
  scheduleSave();
});
$('boardSize').addEventListener('change', (e) => {
  pushUndo();
  plan.board = e.target.value;
  resize();
  changed();
});
$('theme').addEventListener('change', (e) => {
  pushUndo();
  plan.theme = e.target.value;
  $('boardFrame').dataset.theme = plan.theme;
  buildPanels();
  changed();
});
$('font').addEventListener('change', (e) => {
  pushUndo();
  plan.font = e.target.value;
  changed();
});
$('guides').addEventListener('change', (e) => {
  store.guides = e.target.checked;
  render();
  scheduleSave();
});

$('planSelect').addEventListener('change', (e) => {
  const p = store.plans.find((x) => x.id === e.target.value);
  if (p) openPlan(p);
});
$('newPlan').addEventListener('click', () => {
  const p = newPlan();
  store.plans.push(p);
  openPlan(p);
  $('title').select();
});
$('copyPlan').addEventListener('click', () => {
  const p = { ...JSON.parse(JSON.stringify(plan)), id: uid(), title: `${plan.title}のコピー`, updated: Date.now() };
  store.plans.push(p);
  openPlan(p);
});
$('deletePlan').addEventListener('click', () => {
  if (!window.confirm(`「${plan.title || '（無題）'}」を削除しますか？\nこの操作は元に戻せません。`)) return;
  store.plans = store.plans.filter((p) => p !== plan);
  if (!store.plans.length) store.plans.push(newPlan());
  openPlan(store.plans[0]);
});
$('pngBtn').addEventListener('click', exportPng);

window.addEventListener('beforeunload', saveNow);
new ResizeObserver(() => resize()).observe($('boardFrame'));

// ---------- 開始 ----------
fillOptions($('boardSize'), BOARDS);
fillOptions($('theme'), THEMES);
fillOptions($('font'), FONTS);
openPlan(plan);
setTool('select');
