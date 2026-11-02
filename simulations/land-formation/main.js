'use strict';

/*
 * 土地のつくりと変化（小6 理科 土地のつくりと変化）
 * 水そう：流しこむ土砂のつぶ（れき・砂・どろ）の量は流れの強さ f で決める（れき ∝ max(0, f − 4)、砂 ∝ f、どろ ∝ 6）。
 *   しずむ速さはつぶの大きさで決め（れき ＞ 砂 ＞ どろ）、全部しずんだら 下かられき・砂・どろ の層として積む。
 * ボーリング：表土の下にならんだ地層（厚さ m）を、まん中から 1 m はなれるごとに かたむき ÷ 100 m ずつ深さをずらしてかく。
 */

const { hideable, COLORS, FONT, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const cv = $('scene');
const fit = () => { const c = cv.getContext('2d'), r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, r.width, r.height); return [c, r.width, r.height]; };
const KIND = { gravel: ['れき', '#a08060', 6, 3.2], sand: ['砂', '#e3c48d', 3, 1.4], mud: ['どろ', '#8d7a6a', 1.6, 0.35], ash: ['火山灰', '#c9c9c9', 2.4, 0.9] };
// ボーリングの地層（上から）[種類, 厚さ m]
const COLUMN = [['mud', 7], ['sand', 3], ['ash', 1], ['gravel', 2], ['sand', 2.5], ['mud', 2], ['gravel', 2.5], ['sand', 5]];
const SOIL = ['表土', '#5b4636'];
const state = { mode: 'tank', f: 5, layers: [], parts: [], x: 50, tilt: 4, guess: null };
const lesson = { answer: 'show', lock: false };
const hidden = () => lesson.answer !== 'show' && !state.guess;
const frac = (x) => x - Math.floor(x);

function pour(kind) {
  const f = state.f, amounts = kind === 'ash' ? { ash: 40 } : { gravel: Math.max(0, f - 4) * 6, sand: f * 4, mud: 30 };
  let k = 0; for (const [t, n] of Object.entries(amounts)) for (let i = 0; i < n; i++, k++) state.parts.push({ t, x: frac(Math.sin(k * 12.9898 + state.layers.length) * 43758.5453), y: -frac(Math.sin(k * 78.233) * 43758.5453) * 0.15, done: false });
  state.pending = amounts;
}
function settle() {
  if (!state.pending) return;
  const order = ['gravel', 'sand', 'mud', 'ash'];
  order.forEach((t) => { const n = state.pending[t]; if (n) state.layers.push([t, n * 0.3]); });
  state.pending = null; state.parts = [];
}
function stackTop(H, bot) { return bot - state.layers.reduce((s, l) => s + l[1], 0) * (H / 100); }
function drawTank(c, W, H) {
  const x0 = W * 0.15, x1 = W * 0.85, top = H * 0.08, bot = H * 0.92;
  c.fillStyle = 'rgba(170,210,240,0.35)'; c.fillRect(x0, top + 20, x1 - x0, bot - top - 20);
  // 積もった層
  let y = bot; state.layers.forEach(([t, h]) => { const hp = h * (H / 100), k = KIND[t]; c.fillStyle = k[1]; c.fillRect(x0, y - hp, x1 - x0, hp); c.fillStyle = 'rgba(0,0,0,0.25)'; for (let i = 0; i < (x1 - x0) / 7; i++) { const px = x0 + 3 + i * 7, py = y - hp * frac(Math.sin(i * 3.1 + y) * 999); if (t === 'ash') c.fillRect(px, py, 2.5, 2.5); else { c.beginPath(); c.arc(px, py, k[2] / 2.6, 0, 7); c.fill(); } } y -= hp; });
  // しずんでいくつぶ
  const floor = stackTop(H, bot);
  state.parts.forEach((p) => { const k = KIND[p.t], py = top + 20 + p.y * (bot - top); if (py > floor) return; c.fillStyle = k[1]; c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 0.6; if (p.t === 'ash') { c.beginPath(); c.moveTo(x0 + p.x * (x1 - x0), py - 2); c.lineTo(x0 + p.x * (x1 - x0) + 2.5, py + 1.5); c.lineTo(x0 + p.x * (x1 - x0) - 2, py + 2); c.fill(); } else { c.beginPath(); c.arc(x0 + p.x * (x1 - x0), py, k[2] / 2, 0, 7); c.fill(); c.stroke(); } });
  c.strokeStyle = COLORS.ink; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x0, top); c.lineTo(x0, bot); c.lineTo(x1, bot); c.lineTo(x1, top); c.stroke();
  // 層の名前
  if (!hidden()) { let yy = bot; c.font = `11px ${FONT}`; c.textAlign = 'left'; state.layers.forEach(([t, h]) => { const hp = h * (H / 100); if (hp > 9) { c.fillStyle = COLORS.ink; c.fillText(KIND[t][0], x1 + 6, yy - hp / 2 + 4); } yy -= hp; }); }
}
// 表土（0〜1 m）の下に、まん中（50 m）からのきょりに合わせてずらした地層がならぶ（表土より上は切る）
function layerTops(xm) { const out = [['soil', 0, 1]]; let d = (state.tilt * (xm - 50)) / 100 - 5; COLUMN.forEach(([t, h]) => { out.push([t, Math.max(1, d), Math.max(1, d + h)]); d += h; }); return out; }
function drawBoring(c, W, H) {
  const x0 = W * 0.06, x1 = W * 0.7, gy = H * 0.12, dmax = 18, sy = (H * 0.84) / dmax, X = (m) => x0 + (m / 100) * (x1 - x0);
  c.fillStyle = '#d8eaf6'; c.fillRect(0, 0, W, gy);
  // 断面（見えるのは答えのとき。見えないときは灰色）
  for (let px = x0; px < x1; px += 3) {
    const m = ((px - x0) / (x1 - x0)) * 100; layerTops(m).forEach(([t, d0, d1]) => { const a = Math.max(0, d0), b = Math.min(dmax, d1); if (b <= a) return; c.fillStyle = hidden() ? '#c9c2b5' : t === 'soil' ? SOIL[1] : KIND[t][1]; c.fillRect(px, gy + a * sy, 3.2, (b - a) * sy); });
  }
  c.strokeStyle = COLORS.ink; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x0, gy); c.lineTo(x1, gy); c.stroke();
  // A・B・C の地点と調べる地点
  [['A', 20], ['B', 50], ['C', 80]].forEach(([n, m]) => { c.fillStyle = COLORS.ink; c.font = `700 13px ${FONT}`; c.textAlign = 'center'; c.fillText(n, X(m), gy - 8); });
  const xp = X(state.x); c.strokeStyle = COLORS.red; c.lineWidth = 3; c.beginPath(); c.moveTo(xp, gy - 4); c.lineTo(xp, gy + dmax * sy); c.stroke(); c.fillStyle = COLORS.red; c.font = `12px ${FONT}`; c.fillText('ボーリング', xp, gy - 24 > 10 ? gy - 24 : 12);
  // 柱状図
  const cx = W * 0.8, cw = W * 0.08;
  c.fillStyle = COLORS.ink; c.font = `700 12px ${FONT}`; c.textAlign = 'center'; c.fillText(`${fmt(state.x, 0)} m 地点の柱状図`, cx + cw / 2, gy - 8);
  layerTops(state.x).forEach(([t, d0, d1]) => { const a = Math.max(0, d0), b = Math.min(dmax, d1); if (b <= a) return; c.fillStyle = t === 'soil' ? SOIL[1] : KIND[t][1]; c.fillRect(cx, gy + a * sy, cw, (b - a) * sy); c.strokeStyle = COLORS.ink; c.lineWidth = 1; c.strokeRect(cx, gy + a * sy, cw, (b - a) * sy); if ((b - a) * sy > 12) { c.fillStyle = COLORS.ink; c.font = `11px ${FONT}`; c.textAlign = 'left'; c.fillText(t === 'soil' ? SOIL[0] : KIND[t][0], cx + cw + 4, gy + ((a + b) / 2) * sy + 4); } });
  c.fillStyle = COLORS.soft; c.font = `10px ${FONT}`; c.textAlign = 'right'; for (let d = 0; d <= dmax; d += 3) c.fillText(`${d}m`, cx - 4, gy + d * sy + 4);
}
function draw() { const [c, W, H] = fit(); c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, H); if (state.mode === 'tank') drawTank(c, W, H); else drawBoring(c, W, H); }
const redraw = redrawer(draw);

const ashDepth = (m) => layerTops(m).find((l) => l[0] === 'ash')[1];
function update() {
  const m = state.mode;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === m); b.disabled = lesson.lock && b.dataset.m !== m; });
  $('tankRow').hidden = $('tankCtl').hidden = m !== 'tank'; $('boringCtl').hidden = m !== 'boring';
  $('fR').value = state.f; $('fV').textContent = fmt(state.f, 0); $('xR').value = state.x; $('xV').textContent = `${fmt(state.x, 0)} m`; $('tR').value = state.tilt; $('tV').textContent = fmt(state.tilt, 0); $('tR').disabled = lesson.lock;
  const opts = m === 'tank' ? [['gsm', '下から れき・砂・どろ'], ['msg', '下から どろ・砂・れき'], ['mix', 'まざったまま']] : [['shallow', 'A より浅い'], ['same', 'A と同じくらい'], ['deep', 'A より深い']];
  if ($('guess').dataset.m !== m) { $('guess').innerHTML = opts.map(([k, t]) => `<button class="btn" type="button" data-g="${k}">${t}</button>`).join('') + '<span class="result" id="guessRes"></span>'; $('guess').dataset.m = m; $('guess').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); })); }
  let key;
  if (m === 'tank') { $('guessLabel').textContent = '予想：流しこんだ土砂は、どのように積もる？'; key = 'gsm'; }
  else { $('guessLabel').textContent = `予想：${fmt(state.x, 0)} m 地点の火山灰の層は？`; const d = ashDepth(state.x) - ashDepth(20); key = Math.abs(d) < 0.3 ? 'same' : d < 0 ? 'shallow' : 'deep'; }
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = state.guess ? (state.guess === key ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === key ? 'ok' : 'ng') : ''}`;
  if (m === 'tank') {
    const f = state.f; $('calc').innerHTML = `1 回に流しこむつぶ：れき ${Math.max(0, f - 4) * 6}・砂 ${f * 4}・どろ 30<br>積もった層：<b></b>`;
    hideable($('calc').querySelector('b'), state.layers.length ? `${state.layers.length} 層（下から ${state.layers.map((l) => KIND[l[0]][0]).join('・')}）` : 'まだない', hidden());
  } else {
    $('calc').innerHTML = `火山灰の層の深さ：<b></b>`;
    hideable($('calc').querySelector('b'), `A ${fmt(ashDepth(20), 1)} m、B ${fmt(ashDepth(50), 1)} m、C ${fmt(ashDepth(80), 1)} m、調べた地点 ${fmt(ashDepth(state.x), 1)} m`, hidden());
  }
  redraw();
}
let last = performance.now();
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (state.parts.length) { state.parts.forEach((p) => { p.y += KIND[p.t][3] * dt * 0.35; }); const H = cv.getBoundingClientRect().height; const floorY = (stackTop(H, H * 0.92) - H * 0.08 - 20) / (H * 0.84); if (state.parts.every((p) => p.y >= floorY)) { settle(); update(); } else redraw(); }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.guess = null; update(); }));
$('pourBtn').addEventListener('click', () => { settle(); pour('mix'); update(); });
$('ashBtn').addEventListener('click', () => { settle(); pour('ash'); update(); });
$('clearBtn').addEventListener('click', () => { state.layers = []; state.parts = []; state.pending = null; state.guess = null; update(); });
$('fR').addEventListener('input', (e) => { state.f = Number(e.target.value); update(); });
$('xR').addEventListener('input', (e) => { state.x = Number(e.target.value); state.guess = null; update(); });
$('tR').addEventListener('input', (e) => { state.tilt = Number(e.target.value); state.guess = null; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('land-formation', (v, { entered }) => {
  if (entered) {
    if (['tank', 'boring'].includes(v.mode)) state.mode = v.mode;
    if (num(v.flow) !== null) state.f = Math.max(1, Math.min(10, num(v.flow)));
    if (num(v.x) !== null) state.x = Math.max(0, Math.min(100, num(v.x)));
    if (num(v.tilt) !== null) state.tilt = Math.max(-10, Math.min(10, num(v.tilt)));
    if (v.clear) { state.layers = []; state.parts = []; state.pending = null; }
    state.guess = null;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
