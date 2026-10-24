'use strict';

/*
 * 状態変化と粒子のモデル（中1 理1-(2) 状態変化）
 * 加熱すると粒子の運動が激しくなり、固体 → 液体 → 気体と変わる。
 * 状態が変わっている間は温度が一定（融点・沸点）になり、グラフに平らな部分ができる。
 * 状態が変わっても粒子の数（質量）は変わらない。
 */

const { Plane, Sketch, predictTools, COLORS, FONT, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

// c：1 g の温度を 1℃ 上げる熱、L：状態を変える熱（沸騰はわかりやすいように短くしてある）
const SUBSTANCES = {
  water: { name: '水', start: -20, end: 120, mp: 0, bp: 100, cs: 2.1, cl: 4.2, cg: 2, Lf: 334, Lv: 700, color: '#4a9bde', solidName: '氷', gasName: '水蒸気' },
  ethanol: { name: 'エタノール', start: 20, end: 100, mp: -115, bp: 78, cs: 2, cl: 2.4, cg: 1.4, Lf: 100, Lv: 330, color: '#8a4fd1', solidName: '固体', gasName: '気体' },
  palmitic: { name: 'パルミチン酸', start: 30, end: 90, mp: 63, bp: 351, cs: 1.8, cl: 2.3, cg: 2, Lf: 200, Lv: 300, color: '#c98b3a', solidName: '固体', gasName: '気体' },
};
const N = 36;
const RUN_SECONDS = 40; // 加熱をはじめてから最後まで（×1）

const state = { sub: 'water', E: 0, time: 0, dir: 0, speed: 1, history: [] };
const lesson = { particles: 'show', graph: 'show', readouts: true };

const sub = () => SUBSTANCES[state.sub];

// はじめの温度から加えた熱 E のときの温度と、固体・液体・気体の割合
function segments() {
  const s = sub();
  const out = [];
  let T = s.start;
  const phaseAt = (t) => (t < s.mp ? 'solid' : t < s.bp ? 'liquid' : 'gas');
  let phase = phaseAt(T + 1e-9);
  while (T < s.end - 1e-9) {
    const next = phase === 'solid' ? Math.min(s.mp, s.end) : phase === 'liquid' ? Math.min(s.bp, s.end) : s.end;
    const c = phase === 'solid' ? s.cs : phase === 'liquid' ? s.cl : s.cg;
    out.push({ kind: 'heat', phase, T0: T, T1: next, E: c * (next - T) });
    T = next;
    if (T >= s.end - 1e-9) break;
    if (phase === 'solid') { out.push({ kind: 'latent', from: 'solid', to: 'liquid', T, E: s.Lf }); phase = 'liquid'; }
    else if (phase === 'liquid') { out.push({ kind: 'latent', from: 'liquid', to: 'gas', T, E: s.Lv }); phase = 'gas'; }
  }
  return out;
}
const totalE = () => segments().reduce((a, g) => a + g.E, 0);

function stateAt(E) {
  const segs = segments();
  let rest = Math.max(0, Math.min(totalE(), E));
  const frac = { solid: 0, liquid: 0, gas: 0 };
  for (const g of segs) {
    if (rest <= g.E || g === segs[segs.length - 1]) {
      const k = g.E ? Math.min(1, rest / g.E) : 1;
      if (g.kind === 'heat') { frac[g.phase] = 1; return { T: g.T0 + (g.T1 - g.T0) * k, frac, changing: false }; }
      frac[g.from] = 1 - k;
      frac[g.to] = k;
      return { T: g.T, frac, changing: true, change: g.to === 'liquid' ? '融点' : '沸点' };
    }
    rest -= g.E;
  }
  return { T: sub().end, frac: { solid: 0, liquid: 0, gas: 1 }, changing: false };
}

// ---------- 粒子 ----------

const P = Array.from({ length: N }, (_, i) => ({ x: 0.1 + (i % 6) * 0.15, y: 0.08 + Math.floor(i / 6) * 0.1, vx: 0, vy: 0 }));

function stepParticles(dt, st) {
  const nS = Math.round(st.frac.solid * N);
  const nG = Math.round(st.frac.gas * N);
  const nL = N - nS - nG;
  const heat = Math.sqrt((st.T + 273) / 273); // 温度が高いほど速い
  const liquidTop = 0.08 + Math.ceil((nL + nS) / 10) * 0.085;
  P.forEach((p, i) => {
    const kind = i < nS ? 'solid' : i < nS + nL ? 'liquid' : 'gas';
    p.kind = kind;
    if (kind === 'solid') {
      // きちんと並んで、その場でふるえる
      const tx = 0.22 + (i % 6) * 0.112, ty = 0.08 + Math.floor(i / 6) * 0.105;
      p.x += (tx - p.x) * 0.2 + (Math.random() - 0.5) * 0.006 * heat;
      p.y += (ty - p.y) * 0.2 + (Math.random() - 0.5) * 0.006 * heat;
      p.vx = p.vy = 0;
    } else if (kind === 'liquid') {
      // くっつき合いながら、下の方を動き回る
      p.vx += (Math.random() - 0.5) * 1.6 * heat * dt * 6;
      p.vy += (Math.random() - 0.5) * 1.6 * heat * dt * 6 - 0.8 * dt;
      // となりの粒子とは重ならない（おし合う）
      for (const q of P) {
        if (q === p) continue;
        const dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy);
        if (d > 0 && d < 0.085) { p.vx += (dx / d) * 0.6 * dt * 10; p.vy += (dy / d) * 0.6 * dt * 10; }
      }
      const sp = Math.hypot(p.vx, p.vy), max = 0.18 * heat;
      if (sp > max) { p.vx *= max / sp; p.vy *= max / sp; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y > liquidTop) { p.y = liquidTop; p.vy = -Math.abs(p.vy); }
    } else {
      // 自由に飛び回る
      const sp = Math.hypot(p.vx, p.vy) || 1e-6;
      const want = 0.9 * heat;
      p.vx *= 1 + (want / sp - 1) * 0.1;
      p.vy *= 1 + (want / sp - 1) * 0.1;
      if (sp < 0.05) { const a = Math.random() * Math.PI * 2; p.vx = Math.cos(a) * want; p.vy = Math.sin(a) * want; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    if (p.x < 0.04) { p.x = 0.04; p.vx = Math.abs(p.vx); }
    if (p.x > 0.96) { p.x = 0.96; p.vx = -Math.abs(p.vx); }
    if (p.y < 0.04) { p.y = 0.04; p.vy = Math.abs(p.vy); }
    if (p.y > 0.96) { p.y = 0.96; p.vy = -Math.abs(p.vy); }
  });
}

function fitCanvas(c) {
  const r = c.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  if (c.width !== Math.round(r.width * dpr)) { c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr); }
  const ctx = c.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, r.width, r.height);
  return { ctx, W: r.width, H: r.height };
}

function drawParticles() {
  const { ctx, W, H } = fitCanvas($('particles'));
  ctx.fillStyle = '#f7f9fb';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = '#c9d2db';
  ctx.strokeRect(1, 1, W - 2, H - 2);
  const r = W * 0.03;
  for (const p of P) {
    ctx.fillStyle = sub().color;
    ctx.globalAlpha = p.kind === 'gas' ? 0.85 : 1;
    ctx.beginPath();
    ctx.arc(p.x * W, H - p.y * H, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---------- ビーカー ----------

function drawBeaker(st) {
  const { ctx, W, H } = fitCanvas($('beaker'));
  const s = sub();
  const bx = W * 0.22, bw = W * 0.5, by = H * 0.22, bh = H * 0.52;
  const bottom = by + bh;
  // 炎・冷やす
  if (state.dir > 0) {
    ctx.fillStyle = '#f3a52b';
    ctx.beginPath();
    ctx.moveTo(bx + bw / 2 - 14, H * 0.95);
    ctx.quadraticCurveTo(bx + bw / 2, H * 0.78 - Math.random() * 6, bx + bw / 2 + 14, H * 0.95);
    ctx.fill();
  } else if (state.dir < 0) {
    ctx.fillStyle = '#9fd0f2';
    ctx.font = `bold 20px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('❄ ❄ ❄', bx + bw / 2, H * 0.92);
  }
  // 中身
  const solidH = bh * 0.32 * st.frac.solid;
  const liquidH = bh * 0.3 * st.frac.liquid;
  if (st.frac.liquid > 0.001) {
    ctx.fillStyle = s.color + '55';
    ctx.fillRect(bx + 2, bottom - liquidH, bw - 4, liquidH);
  }
  if (st.frac.solid > 0.001) {
    ctx.fillStyle = state.sub === 'water' ? 'rgba(200,230,250,0.95)' : '#f2efe6';
    ctx.strokeStyle = '#9fb4c7';
    const w = bw * 0.55 * Math.sqrt(st.frac.solid) + 10;
    // 氷は水にうく。ほかの物質の固体は液体の中にしずむ
    const floating = state.sub === 'water' && liquidH > solidH * 0.9;
    const top = floating ? bottom - liquidH - solidH * 0.1 : bottom - solidH;
    ctx.fillRect(bx + (bw - w) / 2, top, w, solidH);
    ctx.strokeRect(bx + (bw - w) / 2, top, w, solidH);
  }
  // 沸騰のあわと気体
  if (st.changing && st.change === '沸点' && state.dir > 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.strokeStyle = s.color;
    for (let k = 0; k < 8; k++) {
      const x = bx + 10 + Math.random() * (bw - 20);
      const y = bottom - Math.random() * liquidH;
      ctx.beginPath(); ctx.arc(x, y, 3 + Math.random() * 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }
  if (st.frac.gas > 0.02) {
    ctx.fillStyle = `rgba(160,170,180,${0.15 + 0.35 * st.frac.gas})`;
    for (let k = 0; k < 5; k++) {
      ctx.beginPath();
      ctx.arc(bx + bw * (0.2 + 0.15 * k), by + 10 - 8 * Math.sin(Date.now() / 400 + k), 12, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // ビーカー
  ctx.strokeStyle = '#5b6672';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(bx, by); ctx.lineTo(bx, bottom); ctx.lineTo(bx + bw, bottom); ctx.lineTo(bx + bw, by);
  ctx.stroke();
  // 温度計
  const tx = bx + bw * 0.82;
  const frac = (st.T - (s.start - 10)) / (s.end + 10 - (s.start - 10));
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#5b6672';
  ctx.lineWidth = 1.5;
  ctx.fillRect(tx - 4, H * 0.08, 8, bh + by - H * 0.08 - 10);
  ctx.strokeRect(tx - 4, H * 0.08, 8, bh + by - H * 0.08 - 10);
  ctx.fillStyle = COLORS.red;
  const th = (bh + by - H * 0.08 - 10) * Math.max(0, Math.min(1, frac));
  ctx.fillRect(tx - 2, bottom - 10 - th, 4, th);
  ctx.beginPath(); ctx.arc(tx, bottom - 8, 6, 0, Math.PI * 2); ctx.fill();
  if (lesson.readouts) {
    ctx.fillStyle = COLORS.ink;
    ctx.font = `bold 16px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${fmt(st.T, 0)}℃`, tx + 10, H * 0.12);
  }
}

// ---------- グラフ ----------

const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: RUN_SECONDS, ymin: -30, ymax: 130, xLabel: '時間', yLabel: '温度〔℃〕', pad: { l: 40, r: 12, t: 22, b: 26 } });
const sketch = new Sketch(plane, { onChange: () => redrawGraph() });
const predict = predictTools(sketch, { onChange: () => redrawGraph() });

function drawGraph() {
  const s = sub();
  plane.setView({ xmin: 0, xmax: Math.max(RUN_SECONDS, Math.ceil(state.time / 10) * 10), ymin: Math.floor((s.start - 15) / 10) * 10, ymax: Math.ceil((s.end + 15) / 10) * 10, yStep: 20, xStep: 5 });
  plane.begin();
  plane.grid();
  plane.axes();
  if (lesson.graph === 'show' && state.history.length > 1) {
    plane.poly(state.history, { color: COLORS.red, width: 3 });
    for (const [T, name] of [[s.mp, '融点'], [s.bp, '沸点']]) {
      if (T > plane.r.ymin && T < plane.r.ymax && state.history.some(([, y]) => Math.abs(y - T) < 0.01)) {
        plane.segment(0, T, plane.r.xmax, T, { color: COLORS.soft, width: 1, dash: [4, 4] });
        plane.text(`${name} ${T}℃`, plane.r.xmax, T, { align: 'right', dy: -10, color: COLORS.soft, size: 12, bold: true });
      }
    }
  }
  sketch.draw();
}
const redrawGraph = redrawer(drawGraph);

// ---------- 動き ----------

let last = performance.now();
function loop(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  if (state.dir !== 0) {
    const power = totalE() / RUN_SECONDS;
    const E = state.E + state.dir * power * dt * state.speed;
    const clamped = Math.max(0, Math.min(totalE(), E));
    if (clamped !== E) state.dir = 0;
    state.E = clamped;
    state.time += dt * state.speed;
    state.history.push([state.time, stateAt(state.E).T]);
    render();
  }
  const st = stateAt(state.E);
  stepParticles(dt, st);
  drawParticles();
  drawBeaker(st);
  requestAnimationFrame(loop);
}

function render() {
  const s = sub();
  const st = stateAt(state.E);
  const names = [];
  if (st.frac.solid > 0.01) names.push(s.solidName === '氷' ? '固体（氷）' : '固体');
  if (st.frac.liquid > 0.01) names.push('液体');
  if (st.frac.gas > 0.01) names.push(s.gasName === '水蒸気' ? '気体（水蒸気）' : '気体');
  $('readout').innerHTML = `${s.name}：<b>${names.join('＋')}</b>　`
    + (lesson.readouts ? `温度 <b>${fmt(st.T, 1)}℃</b>　` : '')
    + `質量 <b>10 g</b>（粒子の数 ${N} 個は変わらない）`;
  $('heatBtn').setAttribute('aria-pressed', String(state.dir > 0));
  $('coolBtn').setAttribute('aria-pressed', String(state.dir < 0));
  document.querySelectorAll('#subSeg button').forEach((b) => b.classList.toggle('active', b.dataset.sub === state.sub));
  document.querySelectorAll('#speedSeg button').forEach((b) => b.classList.toggle('active', Number(b.dataset.speed) === state.speed));
  $('particleStage').classList.toggle('covered', lesson.particles === 'hide');
  $('graphStage').classList.toggle('covered', lesson.graph === 'hide');
  $('hint').textContent = st.changing
    ? `いま${st.change === '融点' ? 'とけている' : '沸騰している'}ところです。加熱しているのに、温度が上がりません。`
    : state.sub === 'water'
      ? '水は例外で、固体（氷）になると体積が大きくなります。ほかの多くの物質は、固体の方が体積が小さくなります。（沸騰している時間は短くしてかいています）'
      : '加熱すると、粒子の運動が激しくなり、粒子どうしの間かくが広がります。';
  redrawGraph();
}

function reset() {
  state.E = 0;
  state.time = 0;
  state.dir = 0;
  state.history = [[0, sub().start]];
  render();
}

// ---------- 操作 ----------

$('heatBtn').addEventListener('click', () => { state.dir = 1; render(); });
$('coolBtn').addEventListener('click', () => { state.dir = -1; render(); });
$('stopBtn').addEventListener('click', () => { state.dir = 0; render(); });
$('resetBtn').addEventListener('click', reset);
document.querySelectorAll('#subSeg button').forEach((b) => b.addEventListener('click', () => { state.sub = b.dataset.sub; sketch.clear(); reset(); }));
document.querySelectorAll('#speedSeg button').forEach((b) => b.addEventListener('click', () => { state.speed = Number(b.dataset.speed); render(); }));

new ResizeObserver(redrawGraph).observe($('plane'));
reset();
requestAnimationFrame(loop);

// ---------- 授業の流れ ----------
window.Steps.init('state-change', (v, { entered }) => {
  if (entered) {
    if (v.substance) state.sub = v.substance;
    // 予想は、新しくかき始めるとき・使わないときだけ消す（確かめるステップでは残してくらべる）
    if (v.predict !== 'on') sketch.clear();
    if (v.reset || v.substance) reset();
  }
  document.querySelectorAll('#subSeg button').forEach((b) => { b.disabled = !!v.subLock && b.dataset.sub !== state.sub; });
  lesson.particles = v.particles;
  lesson.graph = v.graph;
  lesson.readouts = !!v.readouts;
  predict.apply(v.predict, entered);
  render();
});
