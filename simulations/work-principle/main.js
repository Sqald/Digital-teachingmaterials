'use strict';

/*
 * 仕事の原理（中3 理科 第1分野 (5) 仕事とエネルギー）
 * 仕事〔J〕＝ 力の大きさ〔N〕× 力の向きに動かした距離〔m〕。仕事率〔W〕＝ 仕事 ÷ かかった時間。
 * 動滑車・てこ・斜面を使うと力は小さくてすむが、引く距離が長くなり、仕事の大きさは変わらない。
 * （道具の重さやまさつは考えない）
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const WEIGHT = 20, HEIGHT = 0.5;
const TOOLS = {
  direct: { name: 'そのまま', F: () => 20, s: () => 0.5 },
  fixed: { name: '定滑車', F: () => 20, s: () => 0.5 },
  moving: { name: '動滑車', F: () => 10, s: () => 1.0 },
  lever: { name: 'てこ（1 : 2）', F: () => 10, s: () => 1.0 },
  slope: { name: '斜面', F: () => (WEIGHT * HEIGHT) / state.len, s: () => state.len },
};

const state = { tool: 'direct', p: 0, len: 1, t: 4, playing: false };
const lesson = { answer: 'show', table: 'show' };

const plane = new Plane($('plane'), { xmin: 0, xmax: 12, ymin: -0.5, ymax: 9 });
const M = 4; // 1 m を 4 目もりに

function box(x, y, label = '20 N') {
  plane.rect(x - 0.7, y, x + 0.7, y + 1.2, { fill: '#cfe3f4', stroke: COLORS.main, width: 2.5 });
  plane.text(label, x, y + 0.6, { align: 'center', bold: true, size: 13, color: COLORS.main, bg: false });
}
function pulley(x, y) {
  plane.circle(x, y, 0.45, { fill: '#e8ebef', color: COLORS.ink, width: 2 });
  plane.point(x, y, { r: 2.5, color: COLORS.ink });
}
function force(x, y, dx, dy, F) {
  plane.vector(x, y, x + dx, y + dy, { color: COLORS.red, width: 3.5 });
  plane.text(`${fmt(F, 1)} N`, x + dx, y + dy, { dx: 10, bold: true, color: COLORS.red, size: 14 });
}
function ruler(x, y0, y1, label, color) {
  if (Math.abs(y1 - y0) < 0.02) return;
  plane.segment(x, y0, x, y1, { color, width: 1.5 });
  plane.segment(x - 0.15, y0, x + 0.15, y0, { color, width: 1.5 });
  plane.segment(x - 0.15, y1, x + 0.15, y1, { color, width: 1.5 });
  plane.text(label, x, (y0 + y1) / 2, { dx: 8, size: 12, color, bold: true });
}

function draw() {
  plane.begin();
  plane.segment(0, 0, 12, 0, { color: '#a99f88', width: 3 });
  const p = state.p;
  const rise = HEIGHT * p * M;
  const tool = TOOLS[state.tool];
  const F = tool.F(), s = tool.s() * p;
  const y0 = 0;
  // 目標の高さ
  plane.segment(1, HEIGHT * M + 0.0, 11.5, HEIGHT * M, { color: COLORS.soft, width: 1, dash: [4, 5] });
  plane.text('0.5 m', 11.5, HEIGHT * M, { dy: -10, align: 'right', size: 12, color: COLORS.soft });
  if (state.tool === 'direct') {
    box(5, y0 + rise);
    force(5, y0 + rise + 1.2, 0, 1.6, F);
    ruler(7, 0, rise, `${fmt(HEIGHT * p, 2)} m`, COLORS.main);
  } else if (state.tool === 'fixed') {
    plane.rect(2, 8.4, 10, 8.8, { fill: '#c9ced4' });
    plane.segment(6, 8.4, 6, 7.6, { color: COLORS.ink, width: 2 });
    pulley(6, 7.6);
    const handY = 5 - rise;
    plane.segment(5.55, 7.6, 5.55, y0 + rise + 1.2, { color: '#7a5c3a', width: 2 });
    plane.segment(6.45, 7.6, 6.45, handY, { color: '#7a5c3a', width: 2 });
    box(5.55, y0 + rise);
    force(6.45, handY, 0, -1.6, F);
    ruler(8.2, 5, handY, `引いた ${fmt(s, 2)} m`, COLORS.red);
    ruler(3.6, 0, rise, `${fmt(HEIGHT * p, 2)} m`, COLORS.main);
  } else if (state.tool === 'moving') {
    plane.rect(2, 8.4, 10, 8.8, { fill: '#c9ced4' });
    const py = 2.4 + rise; // 動滑車の中心
    const handY = 6 + 2 * rise;
    plane.segment(4.55, 8.4, 4.55, py, { color: '#7a5c3a', width: 2 });
    plane.segment(5.45, py, 5.45, Math.min(handY, 8.3), { color: '#7a5c3a', width: 2 });
    pulley(5, py);
    plane.segment(5, py, 5, py - 1.1, { color: COLORS.ink, width: 2 });
    box(5, py - 2.3);
    force(5.45, Math.min(handY, 8.3) - 1.6, 0, 1.4, F);
    ruler(7.4, 6, Math.min(handY, 8.3), `引いた ${fmt(s, 2)} m`, COLORS.red);
    ruler(3.2, 0.1, 0.1 + rise, `${fmt(HEIGHT * p, 2)} m`, COLORS.main);
  } else if (state.tool === 'lever') {
    // 支点からの距離 1 : 2。物体を 0.5 m 上げるとき、手は 1.0 m 下げる（図は角度を小さくかく）
    const fx = 4.5, fy = 1.6;
    const ang = -0.38 + 0.38 * 2 * p; // 0 → 0.38 rad
    const a = 2.2, b = 4.4;
    const L = { x: fx - a * Math.cos(ang), y: fy - a * Math.sin(ang) };
    const R = { x: fx + b * Math.cos(ang), y: fy + b * Math.sin(ang) };
    plane.poly([[fx - 0.5, 0], [fx + 0.5, 0], [fx, fy]], { close: true, fill: '#5b6672' });
    plane.segment(L.x, L.y, R.x, R.y, { color: '#7a5c3a', width: 6 });
    box(L.x, L.y + 0.05);
    force(R.x, R.y + 1.6, 0, -1.4, F);
    plane.text('支点', fx, 0, { dy: 14, align: 'center', size: 12, color: COLORS.soft });
    plane.text(`物体が上がった高さ ${fmt(HEIGHT * p, 2)} m　手を下げた距離 ${fmt(s, 2)} m`, 6, 8, { align: 'center', size: 13, bold: true });
  } else {
    const L = state.len * M, H = HEIGHT * M;
    const run = Math.sqrt(Math.max(0, L * L - H * H));
    const x0 = 1.5, x1 = x0 + run;
    plane.poly([[x0, 0], [x1, 0], [x1, H]], { close: true, fill: '#e9e4d8', color: '#a99f88', width: 2 });
    plane.rect(x1, 0, Math.min(11.8, x1 + 2.5), H, { fill: '#e9e4d8', stroke: '#a99f88', width: 2 });
    const u = { x: run / L, y: H / L };
    const d = L * p;
    const bx = x0 + u.x * d, by = u.y * d;
    // 斜面にそって置いた箱
    const n = { x: -u.y, y: u.x };
    const c = [[bx, by], [bx + u.x * 1.2, by + u.y * 1.2], [bx + u.x * 1.2 + n.x * 1, by + u.y * 1.2 + n.y * 1], [bx + n.x * 1, by + n.y * 1]];
    plane.poly(c, { close: true, fill: '#cfe3f4', color: COLORS.main, width: 2.5 });
    const fx = bx + u.x * 1.2 + n.x * 0.5, fy = by + u.y * 1.2 + n.y * 0.5;
    plane.vector(fx, fy, fx + u.x * 1.6, fy + u.y * 1.6, { color: COLORS.red, width: 3.5 });
    plane.text(`${fmt(F, 1)} N`, fx + u.x * 1.6, fy + u.y * 1.6, { dx: 8, dy: -10, bold: true, color: COLORS.red });
    plane.text(`斜面の長さ ${fmt(state.len, 2)} m`, (x0 + x1) / 2, H / 2, { dx: -10, dy: 22, align: 'center', size: 12, color: COLORS.soft });
  }
}
const redraw = redrawer(draw);

function update() {
  document.querySelectorAll('#toolSeg button').forEach((b) => b.classList.toggle('active', b.dataset.tool === state.tool));
  $('pRange').value = state.p;
  $('pVal').textContent = `${Math.round(state.p * 100)}%`;
  $('lenRow').hidden = state.tool !== 'slope';
  $('lenRange').value = state.len; $('lenVal').textContent = `${fmt(state.len, 2)} m`;
  $('tRange').value = state.t; $('tVal').textContent = `${state.t} 秒`;
  $('playBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 持ち上げる';
  const tool = TOOLS[state.tool];
  const F = tool.F(), s = tool.s();
  const hidden = lesson.answer !== 'show';
  $('readout').innerHTML = `${tool.name}：引く力 <b></b>　引く距離 <b></b><br>手がした仕事 ＝ ${fmt(F, 1)} × ${fmt(s, 2)} ＝ <b></b><br>道具を使わないときの仕事 ＝ 20 × 0.5 ＝ 10 J`;
  const bs = $('readout').querySelectorAll('b');
  hideable(bs[0], `${fmt(F, 1)} N`, hidden);
  hideable(bs[1], `${fmt(s, 2)} m`, hidden);
  hideable(bs[2], `${fmt(F * s, 1)} J`, hidden);
  $('power').innerHTML = `仕事率 ＝ 10 J ÷ ${state.t} 秒 ＝ <b></b>`;
  hideable($('power').querySelector('b'), `${fmt(10 / state.t, 2)} W`, hidden);
  // 表
  const t = $('table');
  t.innerHTML = '<tr><th>道具</th><th>力〔N〕</th><th>距離〔m〕</th><th>仕事〔J〕</th></tr>';
  for (const [id, tl] of Object.entries(TOOLS)) {
    const tr = document.createElement('tr');
    [tl.name, fmt(tl.F(), 1), fmt(tl.s(), 2), fmt(tl.F() * tl.s(), 1)].forEach((c, j) => {
      const td = document.createElement('td');
      td.textContent = c;
      if (lesson.table === 'hideY' && j > 0) {
        td.classList.add('hidden', 'reveal');
        td.addEventListener('click', () => td.classList.remove('hidden', 'reveal'));
      }
      if (id === state.tool) td.classList.add('now');
      tr.append(td);
    });
    t.append(tr);
  }
  $('table').closest('.panel').hidden = lesson.table === 'hide';
  $('tableNote').textContent = lesson.table === 'hideY' ? '（押すと開きます）' : '';
  redraw();
}

// ---------- 操作 ----------
document.querySelectorAll('#toolSeg button').forEach((b) => b.addEventListener('click', () => { state.tool = b.dataset.tool; state.p = 0; state.playing = false; update(); }));
$('pRange').addEventListener('input', (e) => { state.p = Number(e.target.value); state.playing = false; update(); });
$('lenRange').addEventListener('input', (e) => { state.len = Number(e.target.value); update(); });
$('tRange').addEventListener('input', (e) => { state.t = Number(e.target.value); update(); });
let last = 0;
function loop(now) {
  if (!state.playing) return;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  state.p = Math.min(1, state.p + dt * 0.4);
  if (state.p >= 1) state.playing = false;
  update();
  if (state.playing) requestAnimationFrame(loop);
}
$('playBtn').addEventListener('click', () => {
  if (state.p >= 1) state.p = 0;
  state.playing = !state.playing;
  last = performance.now();
  if (state.playing) requestAnimationFrame(loop);
  update();
});

new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('work-principle', (v, { entered }) => {
  if (entered) {
    if (v.tool) state.tool = v.tool;
    state.p = 0;
    state.playing = false;
  }
  document.querySelectorAll('#toolSeg button').forEach((b) => { b.disabled = !!v.tool && !!v.toolLock && b.dataset.tool !== v.tool; });
  lesson.answer = v.answer;
  lesson.table = v.table;
  update();
});
