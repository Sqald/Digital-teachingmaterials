'use strict';

/*
 * マイケルソン・モーリーの実験（物理 (4) 発展：特殊相対性理論）
 * エーテルの風 v があるとすると、風に対して角 θ のうで（長さ L）を光が往復する時間は
 *   t(θ) ＝ (2L/c) × √(1 − β² sin²θ) ÷ (1 − β²)（β ＝ v/c）。
 * 2 本のうで（θ と θ ＋ 90°）の時間差 Δt から、しまのずれ ＝ cΔt/λ（λ ＝ 500 nm）。装置を 90° 回すと、ずれの変化 ≈ 2Lβ²/λ。
 * 実際の結果（光の速さはどの向きにも c）では、時間差はつねに 0。
 * 図の光の粒は、わかりやすいように β を大きくし（10 万倍）、ゆっくり動かしている。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const C = 299792.458, LAM = 500e-9;
const state = { mode: 'ether', th: 0, v: 30, L: 11, rot: false, pulses: [], t: 0 };
const lesson = { answer: 'show', lock: false };
const rad = (d) => (d * Math.PI) / 180;
function tArm(thDeg, L = state.L) {
  if (state.mode === 'real') return (2 * L) / (C * 1000);
  const b = state.v / C, s = Math.sin(rad(thDeg));
  return ((2 * L) / (C * 1000)) * Math.sqrt(1 - b * b * s * s) / (1 - b * b);
}
// しまのずれ（本数）：うで 1 は装置の向き θ、うで 2 は θ ＋ 90°
const shift = (th = state.th) => ((tArm(th) - tArm(th + 90)) * C * 1000) / LAM;
const cv = $('plane'), ctx = cv.getContext('2d');
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, cx = W * 0.45, cy = H * 0.55, A = Math.min(W, H) * 0.32, hidden = lesson.answer !== 'show';
  ctx.clearRect(0, 0, W, H);
  // エーテルの風
  if (state.mode === 'ether') { ctx.strokeStyle = 'rgba(160,190,255,0.25)'; ctx.lineWidth = 1.5; for (let y = 20; y < H; y += 34) { const off = (state.t * 40) % 60; for (let x = W - off; x > -60; x -= 60) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 26, y); ctx.stroke(); } } ctx.fillStyle = 'rgba(180,200,255,0.8)'; ctx.font = `12px ${Plot.FONT}`; ctx.fillText('← エーテルの風（予想）', W - 160, 16); }
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-rad(state.th));
  // 光源 → ハーフミラー → うで 1（右）・うで 2（上）→ 望遠鏡（下）
  ctx.strokeStyle = 'rgba(255,220,120,0.35)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-A, 0); ctx.lineTo(A, 0); ctx.moveTo(0, 0); ctx.lineTo(0, -A); ctx.moveTo(0, 0); ctx.lineTo(0, A * 0.55); ctx.stroke();
  ctx.fillStyle = '#ffd84a'; ctx.fillRect(-A - 14, -10, 14, 20);
  ctx.strokeStyle = '#9fd3ff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-12, 12); ctx.lineTo(12, -12); ctx.stroke();
  ctx.strokeStyle = '#e8eef6'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(A, -16); ctx.lineTo(A, 16); ctx.moveTo(-16, -A); ctx.lineTo(16, -A); ctx.stroke();
  ctx.fillStyle = '#7a8aa0'; ctx.fillRect(-10, A * 0.55, 20, 18);
  ctx.fillStyle = '#ccd'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'center';
  ctx.fillText('光源', -A - 6, 26); ctx.fillText('鏡 1', A, 30); ctx.fillText('鏡 2', 30, -A); ctx.fillText('望遠鏡', 0, A * 0.55 + 32);
  // 光の粒（エーテルの風の効果をわかりやすく大きくして動かす）
  for (const p of state.pulses) { ctx.fillStyle = p.arm === 1 ? '#ff8a6b' : '#7fe0a0'; ctx.beginPath(); ctx.arc(p.x * A, p.y * A, 5, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
  ctx.fillStyle = '#fff'; ctx.font = `13px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText(`装置の向き ${fmt(state.th, 0)}°`, 10, H - 12);
  drawFringe(hidden);
}
function drawFringe(hidden) {
  const c = $('fringe'), r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  c.width = Math.max(1, r.width * dpr); c.height = Math.max(1, r.height * dpr);
  const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, s = hidden ? 0 : shift() - shift(0), period = W / 8;
  for (let i = 0; i < W; i++) { const v = 0.5 + 0.5 * Math.cos((2 * Math.PI * (i - W / 2)) / period - 2 * Math.PI * s); x.fillStyle = `rgb(${Math.round(255 * v)},${Math.round(200 * v)},${Math.round(60 * v)})`; x.fillRect(i, 0, 1, H); }
  x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.moveTo(W / 2, 0); x.lineTo(W / 2, H); x.stroke();
  x.fillStyle = '#fff'; x.font = `700 12px ${Plot.FONT}`; x.fillText(hidden ? 'ずれ：？' : `はじめの位置からのずれ：${fmt(s, 3)} 本`, 8, 16);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', b = state.v / C, pred = (2 * state.L * b * b) / LAM;
  document.querySelectorAll('#modeSeg button').forEach((bt) => { bt.classList.toggle('active', bt.dataset.m === state.mode); bt.disabled = lesson.lock && bt.dataset.m !== state.mode; });
  for (const [id, k, u, dg] of [['thR', 'th', '°', 0], ['vR', 'v', ' km/s', 0], ['lR', 'L', ' m', 1]]) { $(id).value = state[k]; $(id.replace('R', 'V')).textContent = `${fmt(state[k], dg)}${u}`; }
  $('vR').disabled = $('lR').disabled = lesson.lock || state.mode === 'real';
  $('rotBtn').textContent = state.rot ? '❚❚ 止める' : '⟳ 装置をゆっくり回す';
  const dt = tArm(state.th) - tArm(state.th + 90);
  $('calc').innerHTML = state.mode === 'ether'
    ? `β ＝ v/c ＝ ${fmt(b * 1e4, 3)}×10⁻⁴<br>うで 1 の往復：${fmt(tArm(state.th) * 1e9, 6)} ナノ秒<br>うで 2 の往復：${fmt(tArm(state.th + 90) * 1e9, 6)} ナノ秒<br>時間の差：${fmt(dt * 1e18, 3)}×10⁻¹⁸ 秒<br>90° 回したときのしまのずれ（予想）≈ 2Lβ²/λ ＝ <b></b>`
    : `光の速さはどの向きでも c ＝ 30 万 km/s<br>2 本のうでの往復時間は同じ → 時間の差 0<br>しまのずれ：<b></b><br><small>実験では 0.01 本以下（予想の約 40 分の 1 以下）しかずれなかった</small>`;
  hideable($('calc').querySelector('b'), state.mode === 'ether' ? `${fmt(pred, 3)} 本` : '0 本（ずれない）', hidden);
  redraw();
}
let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; state.t += dt;
  if (state.rot) { state.th = (state.th + dt * 15) % 360; update(); }
  // 光の粒：装置の座標で動かす。エーテルの風があると、風に向かう向きは遅く、追い風は速い（大げさに）
  const exag = state.mode === 'ether' ? Math.min(0.45, (state.v / C) * 1e5 * 0.05) : 0, wind = { x: Math.cos(rad(state.th)), y: Math.sin(rad(state.th)) };
  for (const p of state.pulses) {
    const dir = p.dir, comp = dir.x * wind.x - dir.y * wind.y; // 装置の向きでの風の成分（風は −x 方向から）
    const speed = 0.6 * (1 - exag * comp);
    p.x += dir.x * speed * dt; p.y += dir.y * speed * dt;
    if (p.arm === 1 && p.x >= 1 && dir.x > 0) p.dir = { x: -1, y: 0 };
    if (p.arm === 2 && p.y <= -1 && dir.y < 0) p.dir = { x: 0, y: 1 };
    if ((p.arm === 1 && p.dir.x < 0 && p.x <= 0) || (p.arm === 2 && p.dir.y > 0 && p.y >= 0)) { p.dir = { x: 0, y: 1 }; p.arm = 3; }
  }
  state.pulses = state.pulses.filter((p) => p.y < 0.6);
  draw(); requestAnimationFrame(loop);
}
$('pulseBtn').addEventListener('click', () => { state.pulses.push({ x: 0, y: 0, dir: { x: 1, y: 0 }, arm: 1 }, { x: 0, y: 0, dir: { x: 0, y: -1 }, arm: 2 }); });
$('rotBtn').addEventListener('click', () => { state.rot = !state.rot; update(); });
document.querySelectorAll('#modeSeg button').forEach((bt) => bt.addEventListener('click', () => { state.mode = bt.dataset.m; update(); }));
for (const [id, k] of [['thR', 'th'], ['vR', 'v'], ['lR', 'L']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();
requestAnimationFrame(loop);

window.Steps.init('michelson-morley', (v, { entered }) => {
  if (entered) { if (v.mode === 'ether' || v.mode === 'real') state.mode = v.mode; state.th = 0; state.rot = false; state.pulses = []; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
