'use strict';

/*
 * 落体・放物運動（物理基礎 (1) 落体の運動／物理 (1) 平面内の運動）
 * 投げた物体は、水平方向には等速直線運動（vₓ ＝ v₀cos θ）、鉛直方向には加速度 −g の等加速度運動
 * （v_y ＝ v₀sin θ − gt）をする。2つを合わせると放物線になる。
 * 空気の抵抗ありでは、速度に比例する抵抗（a ＝ −g − kv、k ＝ 0.3 /s）として数値計算する。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const g = 9.8, K = 0.3, DT = 0.002;

const MODES = {
  fall: { sl: ['h'], fix: { v0: 0, ang: 90 }, hint: '手をはなすだけ（初速度 0）。1 秒ごとに落ちる距離はどう変わる？' },
  up: { sl: ['v0', 'h'], fix: { ang: 90 }, hint: '真上に投げる。最高点では速度が 0。上がる時間と下がる時間をくらべよう。' },
  horiz: { sl: ['v0', 'h'], fix: { ang: 0 }, hint: '水平に投げた玉と、同時に落とした玉はどちらが先に地面に着く？' },
  oblique: { sl: ['v0', 'ang', 'h'], fix: {}, hint: 'いちばん遠くまで飛ぶ角度は何度？　30° と 60° をくらべてみよう。' },
};

const state = { mode: 'oblique', v0: 15, ang: 45, h: 0, t: 0, playing: false, path: 'trace', strobe: true, vec: true, compare: false, drag: false };
const lesson = { answer: 'show' };
const plane = new Plane($('plane'), { xmin: -2, xmax: 30, ymin: -1, ymax: 15, xLabel: 'x〔m〕', yLabel: 'y〔m〕' });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

const params = () => ({ ...state, ...MODES[state.mode].fix });

// 軌道を計算する（地面 y ＝ 0 に着くまで）
function simulate(drag) {
  const p = params();
  const th = (p.ang * Math.PI) / 180;
  let x = 0, y = p.h, vx = p.v0 * Math.cos(th), vy = p.v0 * Math.sin(th), t = 0;
  if (Math.abs(vx) < 1e-9) vx = 0;
  const pts = [{ t, x, y, vx, vy }];
  let top = { t, x, y };
  while (t < 30) {
    const ax = drag ? -K * vx : 0, ay = -g - (drag ? K * vy : 0);
    vx += ax * DT; vy += ay * DT; x += vx * DT; y += vy * DT; t += DT;
    if (y > top.y) top = { t, x, y };
    if (y < 0) {
      // 地面との交点に合わせる
      const prev = pts[pts.length - 1];
      const f = prev.y / (prev.y - y);
      pts.push({ t: prev.t + DT * f, x: prev.x + (x - prev.x) * f, y: 0, vx, vy });
      break;
    }
    pts.push({ t, x, y, vx, vy });
    if (p.v0 === 0 && p.h === 0) break;
  }
  return { pts, top, end: pts[pts.length - 1] };
}
let traj = simulate(false);
let base = simulate(false);
const at = (t) => {
  const { pts } = traj;
  const i = Math.min(pts.length - 1, Math.max(0, Math.round(t / DT)));
  return pts[i];
};

function draw() {
  const p = params();
  // 抵抗なしの軌道が入るように表示範囲を決める
  const xmax = Math.max(10, base.end.x * 1.08, 4), ymax = Math.max(base.top.y * 1.15, p.h * 1.1, 8);
  plane.setView({ xmin: -Math.max(2, xmax * 0.06), xmax, ymin: -ymax * 0.06, ymax });
  plane.begin();
  plane.grid();
  plane.axes();
  if (p.h > 0) plane.rect(plane.r.xmin, 0, 0, p.h, { fill: 'rgba(91,102,114,0.15)', stroke: COLORS.soft, width: 1 });
  const cur = at(state.t);
  const sel = traj.pts.filter((q) => q.t <= state.t + 1e-9).map((q) => [q.x, q.y]);
  const full = traj.pts.map((q) => [q.x, q.y]);
  if (state.path === 'full') plane.poly(full, { color: 'rgba(208,64,43,0.35)', width: 2.5 });
  if (state.path !== 'hide') plane.poly(sel, { color: COLORS.red, width: 3 });
  if (state.drag && state.path !== 'hide' && lesson.answer === 'show') plane.poly(base.pts.map((q) => [q.x, q.y]), { color: COLORS.soft, width: 1.5, dash: [6, 5] });
  // 0.2 秒ごとの位置
  if (state.strobe) {
    for (let k = 0; k * 0.2 <= Math.min(state.t, traj.end.t) + 1e-9; k++) {
      const q = at(k * 0.2);
      plane.circle(q.x, q.y, 6, { px: true, fill: 'rgba(208,64,43,0.25)', color: 'rgba(208,64,43,0.6)', width: 1 });
      if (state.compare) {
        plane.circle(0, q.y, 5, { px: true, fill: 'rgba(35,136,91,0.25)' });
        plane.circle(q.x, p.h, 5, { px: true, fill: 'rgba(31,122,209,0.25)' });
      }
    }
  }
  // 自由落下（x ＝ 0）と等速直線運動（y ＝ h）の玉
  if (state.compare) {
    plane.segment(cur.x, cur.y, 0, cur.y, { color: COLORS.second, width: 1, dash: [3, 3] });
    plane.segment(cur.x, cur.y, cur.x, p.h, { color: COLORS.main, width: 1, dash: [3, 3] });
    plane.point(0, cur.y, { r: 7, color: COLORS.second });
    plane.point(cur.x, p.h, { r: 7, color: COLORS.main });
  }
  sketch.draw();
  plane.point(cur.x, cur.y, { r: 9, color: COLORS.red });
  if (state.vec) {
    const s = 0.35 * (plane.r.xmax - plane.r.xmin) / 30;
    plane.vector(cur.x, cur.y, cur.x + cur.vx * s, cur.y, { color: COLORS.main, width: 2.5 });
    plane.vector(cur.x, cur.y, cur.x, cur.y + cur.vy * s, { color: COLORS.second, width: 2.5 });
    plane.vector(cur.x, cur.y, cur.x + cur.vx * s, cur.y + cur.vy * s, { color: COLORS.red, width: 3 });
  }
}
const redraw = redrawer(draw);

function update() {
  const s = state, m = MODES[s.mode], p = params();
  traj = simulate(s.drag);
  base = simulate(false);
  s.t = Math.min(s.t, traj.end.t);
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.m === s.mode));
  document.querySelectorAll('#pathSeg button').forEach((b) => b.classList.toggle('active', b.dataset.p === s.path));
  for (const [k, row] of [['v0', 'v0Row'], ['ang', 'angRow'], ['h', 'hRow']]) {
    $(row).hidden = !m.sl.includes(k);
    $(`${k}Range`).value = s[k];
    $(`${k}Range`).disabled = !!lesson.lock;
  }
  $('v0Val').textContent = s.v0; $('angVal').textContent = `${s.ang}°`; $('hVal').textContent = s.h;
  $('strobeChk').checked = s.strobe; $('vecChk').checked = s.vec; $('compareChk').checked = s.compare; $('dragChk').checked = s.drag;
  $('playBtn').textContent = s.playing ? '❚❚ 止める' : s.mode === 'fall' ? '▶ はなす' : '▶ 投げる';
  const c = at(s.t);
  $('now').innerHTML = `t ＝ ${fmt(s.t, 2)} s　x ＝ ${fmt(c.x, 1)} m　y ＝ ${fmt(c.y, 1)} m<br><span style="color:${COLORS.main}">vₓ ＝ ${fmt(c.vx, 1)}</span>　<span style="color:${COLORS.second}">v<sub>y</sub> ＝ ${fmt(c.vy, 1)}</span>　<span style="color:${COLORS.red}">|v| ＝ ${fmt(Math.hypot(c.vx, c.vy), 1)}</span> m/s`;
  $('readout').innerHTML = `地面に着く時刻：<b></b><br>${p.ang > 0 && p.v0 > 0 ? '最高点の高さ：<b></b><br>' : ''}${p.ang < 90 && p.v0 > 0 ? '着地点までの水平距離：<b></b>' : ''}`;
  const bs = $('readout').querySelectorAll('b');
  const hidden = lesson.answer !== 'show';
  const vals = [`${fmt(traj.end.t, 2)} s`];
  if (p.ang > 0 && p.v0 > 0) vals.push(`${fmt(traj.top.y, 1)} m（t ＝ ${fmt(traj.top.t, 2)} s）`);
  if (p.ang < 90 && p.v0 > 0) vals.push(`${fmt(traj.end.x, 1)} m`);
  bs.forEach((b, i) => hideable(b, vals[i], hidden));
  $('hint').textContent = m.hint + (s.drag ? '（点線は空気の抵抗がないときの軌道）' : '');
  redraw();
}

// ---------- 操作 ----------
let last = 0;
function loop(now) {
  if (!state.playing) return;
  state.t = Math.min(traj.end.t, state.t + Math.max(0, Math.min(0.05, (now - last) / 1000)));
  last = now;
  if (state.t >= traj.end.t) state.playing = false;
  update();
  if (state.playing) requestAnimationFrame(loop);
}
$('playBtn').addEventListener('click', () => {
  if (state.t >= traj.end.t - 1e-9) state.t = 0;
  state.playing = !state.playing;
  last = performance.now();
  if (state.playing) requestAnimationFrame(loop);
  update();
});
const stop = () => { state.t = 0; state.playing = false; };
$('resetBtn').addEventListener('click', () => { stop(); update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => {
  state.mode = b.dataset.m;
  if (state.mode === 'fall' || state.mode === 'horiz') state.h = Math.max(state.h, 20);
  stop(); update();
}));
document.querySelectorAll('#pathSeg button').forEach((b) => b.addEventListener('click', () => { state.path = b.dataset.p; update(); }));
for (const k of ['v0', 'ang', 'h']) $(`${k}Range`).addEventListener('input', (e) => { state[k] = Number(e.target.value); stop(); update(); });
for (const [id, k] of [['strobeChk', 'strobe'], ['vecChk', 'vec'], ['compareChk', 'compare'], ['dragChk', 'drag']]) {
  $(id).addEventListener('change', (e) => { state[k] = e.target.checked; if (k === 'drag') stop(); update(); });
}
new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('projectile', (v, { entered }) => {
  if (entered) {
    if (v.mode && MODES[v.mode]) state.mode = v.mode;
    for (const k of ['v0', 'ang', 'h']) {
      const x = Number(v[k]);
      if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[k] = x;
    }
    if (v.path) state.path = v.path;
    state.compare = !!v.compare;
    state.drag = !!v.drag;
    stop();
    if (v.predict !== 'on') sketch.clear();
  }
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.modeLock && b.dataset.m !== state.mode; });
  $('dragChk').disabled = !!v.lock;
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});
