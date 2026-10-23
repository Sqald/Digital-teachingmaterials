'use strict';

/*
 * 万有引力とケプラーの法則（物理 (1) 万有引力）
 * 太陽の万有引力 F ＝ GMm/r² を受けて動く惑星。単位を天文単位・年にすると GM ＝ 4π²。
 * 円軌道の速さ v₀ ＝ √(GM/r)。それより速いと楕円（太陽から遠ざかる）、√2 倍以上で太陽から離れていく（第2宇宙速度）。
 * 第1法則：楕円軌道で、太陽は焦点の1つ。第2法則：面積速度が一定（同じ時間に動径が通る面積は等しい）。
 * 第3法則：T² ／ a³ はどの惑星でも同じ（a：半長軸）。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const GM = 4 * Math.PI * Math.PI;

const state = { k: 1.2, ang: 0, r0: 1, sectors: true, playing: false, t: 0, pos: null, vel: null, trail: [], recs: [] };
const lesson = { answer: 'show' };
const plane = new Plane($('plane'), { xmin: -3.2, xmax: 3.2, ymin: -2.4, ymax: 2.4, xLabel: '', yLabel: '' });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

function initial() {
  const v = state.k * Math.sqrt(GM / state.r0), a = (state.ang * Math.PI) / 180;
  // (r₀, 0) から、y 方向（太陽と直角）を 0° として外向きに α 傾ける
  return { pos: { x: state.r0, y: 0 }, vel: { x: v * Math.sin(a), y: v * Math.cos(a) } };
}
function elements() {
  const { pos, vel } = initial();
  const r = Math.hypot(pos.x, pos.y), v2 = vel.x ** 2 + vel.y ** 2;
  const E = v2 / 2 - GM / r;
  const h = pos.x * vel.y - pos.y * vel.x;
  if (E >= 0) return { bound: false, E, h };
  const a = -GM / (2 * E);
  const e = Math.sqrt(Math.max(0, 1 + (2 * E * h * h) / (GM * GM)));
  return { bound: true, E, h, a, e, T: 2 * Math.PI * Math.sqrt(a ** 3 / GM), rp: a * (1 - e), ra: a * (1 + e) };
}
function reset() {
  const { pos, vel } = initial();
  state.pos = pos; state.vel = vel; state.t = 0; state.trail = [[pos.x, pos.y, 0]]; state.playing = false;
}
function step(dt) {
  // 速度ベルレ法を細かく
  const n = 10, h = dt / n;
  let { pos: p, vel: v } = state;
  const acc = (q) => { const r3 = Math.hypot(q.x, q.y) ** 3; return { x: (-GM * q.x) / r3, y: (-GM * q.y) / r3 }; };
  for (let i = 0; i < n; i++) {
    const a1 = acc(p);
    p = { x: p.x + v.x * h + 0.5 * a1.x * h * h, y: p.y + v.y * h + 0.5 * a1.y * h * h };
    const a2 = acc(p);
    v = { x: v.x + 0.5 * (a1.x + a2.x) * h, y: v.y + 0.5 * (a1.y + a2.y) * h };
  }
  state.pos = p; state.vel = v; state.t += dt;
  state.trail.push([p.x, p.y, state.t]);
  if (state.trail.length > 12000) state.trail.shift();
}

function draw() {
  plane.begin();
  const el = elements(), show = lesson.answer === 'show';
  // 同じ時間ごとの扇形（第2法則）。1 周目だけかく
  if (state.sectors && state.trail.length > 1) {
    const dtS = el.bound ? el.T / 12 : 0.08;
    let k = 0, start = 0;
    for (let i = 1; i < state.trail.length && k < 12; i++) {
      const tt = state.trail[i][2];
      const full = tt >= (k + 1) * dtS - 1e-9;
      if (full || i === state.trail.length - 1) {
        const pts = [[0, 0], ...state.trail.slice(start, i + 1).map(([x, y]) => [x, y])];
        plane.poly(pts, { close: true, fill: full ? (k % 2 ? 'rgba(31,122,209,0.22)' : 'rgba(226,112,58,0.25)') : 'rgba(150,150,150,0.12)' });
        if (full && show) {
          // 面積（多角形の面積の公式）
          let A = 0, cx = 0, cy = 0;
          for (let j = 0; j < pts.length; j++) {
            const [x1, y1] = pts[j], [x2, y2] = pts[(j + 1) % pts.length];
            A += (x1 * y2 - x2 * y1) / 2;
            cx += x1; cy += y1;
          }
          plane.text(fmt(Math.abs(A), 2), (cx / pts.length) * 1.25, (cy / pts.length) * 1.25, { align: 'center', size: 11, bold: true, color: COLORS.ink });
        }
        start = i; k++;
      }
    }
  }
  plane.poly(state.trail.map(([x, y]) => [x, y]), { color: COLORS.main, width: 2.5 });
  sketch.draw();
  // 太陽と惑星
  plane.circle(0, 0, 14, { px: true, fill: '#f2b01e', color: '#d18f00', width: 2 });
  plane.text('太陽', 0, 0, { dy: 24, align: 'center', size: 12, bold: true });
  const p = state.pos;
  plane.circle(p.x, p.y, 8, { px: true, fill: COLORS.main, color: COLORS.ink, width: 1.5 });
  plane.vector(p.x, p.y, p.x + state.vel.x * 0.08, p.y + state.vel.y * 0.08, { color: COLORS.second, width: 2.5 });
  const r = Math.hypot(p.x, p.y);
  plane.vector(p.x, p.y, p.x - (p.x / r) * Math.min(0.8, 0.5 / (r * r)), p.y - (p.y / r) * Math.min(0.8, 0.5 / (r * r)), { color: COLORS.red, width: 2.5 });
}
const redraw = redrawer(draw);

function update() {
  const s = state, el = elements(), hidden = lesson.answer !== 'show';
  for (const [k, id, d, u] of [['k', 'v', 2, ' 倍'], ['ang', 'ang', 0, '°'], ['r0', 'r', 2, '']]) {
    $(`${id}Range`).value = s[k];
    $(`${id}Range`).disabled = !!lesson.lock;
    $(`${id}Val`).textContent = fmt(s[k], d) + u;
  }
  $('sectorChk').checked = s.sectors;
  $('playBtn').textContent = s.playing ? '❚❚ 止める' : '▶ 打ち出す';
  $('recBtn').disabled = !el.bound;
  const v0 = Math.sqrt(GM / s.r0);
  $('readout').innerHTML = `打ち出す速さ ${fmt(s.k * v0, 2)}（円軌道の速さ ${fmt(v0, 2)}）<br>経過時間 ${fmt(s.t, 2)} 年<br>軌道：<b></b>${el.bound ? '<br>半長軸 a ＝ <b></b>、周期 T ＝ <b></b>' : ''}`;
  const bs = $('readout').querySelectorAll('b');
  const kind = !el.bound ? '太陽から離れていく（もどってこない）' : el.e < 0.01 ? '円' : `楕円（離心率 ${fmt(el.e, 2)}、太陽は焦点）`;
  hideable(bs[0], kind, hidden);
  if (el.bound) {
    hideable(bs[1], fmt(el.a, 3), hidden);
    hideable(bs[2], `${fmt(el.T, 3)} 年`, hidden);
  }
  $('table').innerHTML = `<tr><th>a</th><th>T</th><th>T²/a³</th></tr>${s.recs.map((r) => `<tr><td>${fmt(r.a, 3)}</td><td>${fmt(r.T, 3)}</td><td>${hidden ? '？' : fmt(r.T ** 2 / r.a ** 3, 3)}</td></tr>`).join('')}`;
  redraw();
}

// ---------- 操作 ----------
let last = 0;
function loop(now) {
  if (!state.playing) return;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)) * 0.3; // 1 秒で 0.3 年
  last = now;
  // 面積を正しく区切れるように、細かい時間（0.004 年）ずつ進める
  for (let left = dt; left > 1e-9; left -= 0.004) step(Math.min(0.004, left));
  const r = Math.hypot(state.pos.x, state.pos.y);
  if (r > 8 || r < 0.05 || state.t > 60) state.playing = false;
  update();
  if (state.playing) requestAnimationFrame(loop);
}
$('playBtn').addEventListener('click', () => {
  state.playing = !state.playing;
  last = performance.now();
  if (state.playing) requestAnimationFrame(loop);
  update();
});
$('resetBtn').addEventListener('click', () => { reset(); update(); });
$('recBtn').addEventListener('click', () => {
  const el = elements();
  if (el.bound && !state.recs.some((r) => Math.abs(r.a - el.a) < 1e-6)) state.recs.push({ a: el.a, T: el.T });
  if (state.recs.length > 6) state.recs.shift();
  update();
});
$('sectorChk').addEventListener('change', (e) => { state.sectors = e.target.checked; update(); });
for (const [k, id] of [['k', 'v'], ['ang', 'ang'], ['r0', 'r']]) $(`${id}Range`).addEventListener('input', (e) => { state[k] = Number(e.target.value); reset(); update(); });
reset();
new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('gravitation-kepler', (v, { entered }) => {
  if (entered) {
    for (const [k, key] of [['k', 'v'], ['ang', 'ang'], ['r0', 'r0']]) {
      const x = Number(v[key]);
      if (v[key] !== null && v[key] !== '' && v[key] !== undefined && Number.isFinite(x)) state[k] = x;
    }
    state.sectors = !!v.sectors;
    if (v.reset) state.recs = [];
    reset();
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});
