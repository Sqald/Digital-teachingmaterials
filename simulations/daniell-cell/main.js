'use strict';

/*
 * ダニエル電池（中3 理科 第1分野 (6) 化学変化と電池）
 * −極（亜鉛板）：Zn → Zn²⁺ ＋ 2e⁻（亜鉛がとけてイオンになる）
 * ＋極（銅板）　：Cu²⁺ ＋ 2e⁻ → Cu（銅イオンが電子を受けとって銅が付く）
 * 電子は導線を亜鉛板から銅板へ移動し、電流の向きはその反対（銅板 → 亜鉛板）。
 * セロハン膜をとおって、SO₄²⁻ は亜鉛側へ、Zn²⁺ は銅側へ少しずつ移動する。
 */

const { hideable, COLORS, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);

const ZN0 = 14, CU_ION0 = 8;
const state = { playing: false, guess: null, e: true, ion: true };
const lesson = { answer: 'show' };
let sim;

function reset() {
  const r = window.Stats.rng(3);
  const left = () => ({ x: 0.27 + r() * 0.19, y: 0.5 + r() * 0.4 });
  const right = () => ({ x: 0.54 + r() * 0.18, y: 0.5 + r() * 0.4 });
  sim = {
    zn: ZN0, cu: 0, reacted: 0, t: 0, nextAt: 0.8,
    ions: [
      ...Array.from({ length: 3 }, () => ({ kind: 'Zn', ...left() })),
      ...Array.from({ length: 3 }, () => ({ kind: 'SO4', ...left() })),
      ...Array.from({ length: CU_ION0 }, () => ({ kind: 'Cu', ...right() })),
      ...Array.from({ length: CU_ION0 }, () => ({ kind: 'SO4', ...right() })),
    ],
    electrons: [],
    waiting: 0, // 銅板に着いた電子の数
    rand: r,
  };
  for (const ion of sim.ions) { ion.tx = ion.x; ion.ty = ion.y; }
}

// 導線の道すじ（亜鉛板の上 → 豆電球 → 銅板の上）
const PATH = [[0.22, 0.3], [0.22, 0.12], [0.78, 0.12], [0.78, 0.3]];
const segLen = PATH.slice(1).map((p, i) => Math.hypot(p[0] - PATH[i][0], p[1] - PATH[i][1]));
const total = segLen.reduce((a, b) => a + b, 0);
function along(s) {
  let d = s * total;
  for (let i = 0; i < segLen.length; i++) {
    if (d <= segLen[i]) { const t = d / segLen[i]; return [PATH[i][0] + (PATH[i + 1][0] - PATH[i][0]) * t, PATH[i][1] + (PATH[i + 1][1] - PATH[i][1]) * t]; }
    d -= segLen[i];
  }
  return PATH[PATH.length - 1];
}

const cuIonsLeft = () => sim.ions.filter((i) => i.kind === 'Cu' && !i.toPlate).length;
const running = () => sim.zn > 0 && cuIonsLeft() > 0;

function step(dt) {
  sim.t += dt;
  // 反応：亜鉛がイオンになり、電子が2個出る
  if (state.playing && running() && sim.t >= sim.nextAt) {
    sim.nextAt = sim.t + 1.1;
    sim.zn -= 1;
    sim.reacted += 1;
    sim.ions.push({ kind: 'Zn', x: 0.25, y: 0.55 + sim.rand() * 0.3, tx: 0.27 + sim.rand() * 0.19, ty: 0.5 + sim.rand() * 0.4 });
    sim.electrons.push({ s: 0 }, { s: -0.06 });
    // ときどきイオンがセロハン膜を通る
    if (sim.reacted % 2 === 0) {
      const so4 = sim.ions.find((i) => i.kind === 'SO4' && i.tx > 0.5);
      if (so4) { so4.tx = 0.3 + sim.rand() * 0.15; so4.ty = 0.5 + sim.rand() * 0.4; }
    }
    if (sim.reacted % 3 === 0) {
      const zn = sim.ions.find((i) => i.kind === 'Zn' && i.tx < 0.5);
      if (zn) { zn.tx = 0.55 + sim.rand() * 0.15; zn.ty = 0.5 + sim.rand() * 0.4; }
    }
  }
  // 電子の移動
  for (const e of sim.electrons) if (state.playing) e.s += dt * 0.35;
  const arrived = sim.electrons.filter((e) => e.s >= 1).length;
  sim.electrons = sim.electrons.filter((e) => e.s < 1);
  sim.waiting += arrived;
  // 電子2個で、銅イオン1個が銅板へ
  while (sim.waiting >= 2) {
    sim.waiting -= 2;
    const ions = sim.ions.filter((i) => i.kind === 'Cu' && !i.toPlate);
    if (!ions.length) break;
    ions.sort((a, b) => b.x - a.x);
    const ion = ions[0];
    ion.toPlate = true;
    ion.tx = 0.745; ion.ty = 0.5 + sim.rand() * 0.35;
  }
  // イオンの移動
  for (const ion of sim.ions) {
    const k = Math.min(1, dt * (ion.toPlate ? 3.5 : 0.9));
    ion.x += (ion.tx - ion.x) * k;
    ion.y += (ion.ty - ion.y) * k;
    if (ion.toPlate && Math.abs(ion.x - ion.tx) < 0.01) { ion.done = true; sim.cu += 1; }
  }
  sim.ions = sim.ions.filter((i) => !i.done);
}

function draw(time) {
  const c = $('cell');
  const rect = c.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  if (c.width !== Math.round(rect.width * dpr)) { c.width = Math.round(rect.width * dpr); c.height = Math.round(rect.height * dpr); }
  const ctx = c.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = rect.width, H = rect.height;
  const X = (x) => x * W, Y = (y) => y * H;
  ctx.clearRect(0, 0, W, H);
  // 水溶液
  ctx.fillStyle = 'rgba(200,210,220,0.35)';
  ctx.fillRect(X(0.12), Y(0.42), X(0.38), Y(0.53));
  const blue = 0.1 + 0.4 * (cuIonsLeft() / CU_ION0);
  ctx.fillStyle = `rgba(40,120,220,${blue})`;
  ctx.fillRect(X(0.5), Y(0.42), X(0.38), Y(0.53));
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(X(0.12), Y(0.36)); ctx.lineTo(X(0.12), Y(0.95)); ctx.lineTo(X(0.88), Y(0.95)); ctx.lineTo(X(0.88), Y(0.36)); ctx.stroke();
  // セロハン膜
  ctx.save();
  ctx.setLineDash([6, 5]);
  ctx.strokeStyle = '#8a4fd1';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(X(0.5), Y(0.38)); ctx.lineTo(X(0.5), Y(0.95)); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#8a4fd1';
  ctx.font = `bold 12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('セロハン膜', X(0.5), Y(0.36) - 4);
  ctx.fillStyle = COLORS.soft;
  ctx.font = `13px ${FONT}`;
  ctx.fillText('硫酸亜鉛水溶液', X(0.31), Y(0.99));
  ctx.fillText('硫酸銅水溶液', X(0.69), Y(0.99));
  // 導線と豆電球
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  PATH.forEach(([x, y], i) => (i ? ctx.lineTo(X(x), Y(y)) : ctx.moveTo(X(x), Y(y))));
  ctx.stroke();
  const on = state.playing && running();
  if (on) {
    const g = ctx.createRadialGradient(X(0.5), Y(0.12), 4, X(0.5), Y(0.12), 46);
    g.addColorStop(0, 'rgba(255,220,80,0.9)');
    g.addColorStop(1, 'rgba(255,220,80,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(X(0.5), Y(0.12), 46, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = on ? '#ffe066' : '#f1f3f5';
  ctx.beginPath(); ctx.arc(X(0.5), Y(0.12), 15, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 2;
  ctx.stroke();
  // 板
  const znW = 0.012 + 0.028 * (sim.zn / ZN0);
  ctx.fillStyle = '#9aa5b1';
  ctx.fillRect(X(0.22 - znW / 2), Y(0.3), X(znW), Y(0.55));
  ctx.strokeRect(X(0.22 - znW / 2), Y(0.3), X(znW), Y(0.55));
  const cuW = 0.03 + 0.0025 * sim.cu;
  ctx.fillStyle = '#d18a4a';
  ctx.fillRect(X(0.78 - cuW / 2), Y(0.3), X(cuW), Y(0.55));
  ctx.strokeRect(X(0.78 - cuW / 2), Y(0.3), X(cuW), Y(0.55));
  ctx.fillStyle = COLORS.ink;
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillText('亜鉛板', X(0.22), Y(0.28) - 4);
  ctx.fillText('銅板', X(0.78), Y(0.28) - 4);
  const show = lesson.answer === 'show';
  if (show) {
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillStyle = COLORS.main;
    ctx.fillText('−極', X(0.12) - 22, Y(0.36));
    ctx.fillStyle = COLORS.red;
    ctx.fillText('＋極', X(0.88) + 24, Y(0.36));
  }
  // イオン
  const ionStyle = { Zn: ['#c4ccd4', 'Zn²⁺'], Cu: ['#4a90e2', 'Cu²⁺'], SO4: ['#f2d23a', 'SO₄²⁻'] };
  if (state.ion) {
    for (const ion of sim.ions) {
      const [col, label] = ionStyle[ion.kind];
      const x = X(ion.x) + Math.sin(time / 500 + ion.ty * 40) * 2, y = Y(ion.y) + Math.cos(time / 600 + ion.tx * 40) * 2;
      ctx.beginPath();
      ctx.arc(x, y, 13, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = ion.kind === 'Cu' ? '#fff' : COLORS.ink;
      ctx.font = `bold 9px ${FONT}`;
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x, y + 0.5);
      ctx.textBaseline = 'alphabetic';
    }
  }
  // 電子
  if (state.e) {
    for (const e of sim.electrons) {
      if (e.s < 0) continue;
      const [x, y] = along(e.s);
      ctx.beginPath();
      ctx.arc(X(x), Y(y), 7, 0, Math.PI * 2);
      ctx.fillStyle = '#ffd400';
      ctx.fill();
      ctx.strokeStyle = COLORS.ink;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = COLORS.ink;
      ctx.font = `bold 9px ${FONT}`;
      ctx.textBaseline = 'middle';
      ctx.fillText('e⁻', X(x), Y(y) + 0.5);
      ctx.textBaseline = 'alphabetic';
    }
    if (show && on) {
      ctx.fillStyle = '#b48a00';
      ctx.font = `bold 13px ${FONT}`;
      ctx.fillText('電子の向き →', X(0.36), Y(0.12) - 12);
      ctx.fillStyle = COLORS.red;
      ctx.fillText('← 電流の向き', X(0.66), Y(0.12) + 26);
    }
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
  last = now;
  step(dt);
  draw(now);
  if (frame.tick++ % 10 === 0) update();
  requestAnimationFrame(frame);
}
frame.tick = 0;

function update() {
  $('playBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 豆電球につなぐ';
  $('eChk').checked = state.e;
  $('ionChk').checked = state.ion;
  const show = lesson.answer === 'show';
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.g === state.guess)));
  const gr = $('guessResult');
  gr.className = 'result';
  gr.textContent = '';
  if (state.guess && show) {
    const ok = state.guess === 'zn2cu';
    gr.textContent = ok ? '正解！' : 'ちがうよ。電子の動きを見てみよう';
    gr.classList.add(ok ? 'ok' : 'ng');
  }
  $('readout').innerHTML = `−極（亜鉛板）：<b></b><br>＋極（銅板）：<b></b><br>とけた亜鉛原子：${ZN0 - sim.zn} 個　銅板に付いた銅原子：${sim.cu} 個<br>水溶液中の銅イオン：${cuIonsLeft()} 個`;
  const bs = $('readout').querySelectorAll('b');
  hideable(bs[0], 'Zn → Zn²⁺ ＋ 2e⁻', !show);
  hideable(bs[1], 'Cu²⁺ ＋ 2e⁻ → Cu', !show);
  $('hint').textContent = !running()
    ? '銅イオンがなくなったので、電流が流れなくなりました。'
    : state.playing ? '亜鉛板と銅板では、それぞれ何が起こっているかな？' : '「豆電球につなぐ」を押すと、電流が流れはじめます。';
}

$('playBtn').addEventListener('click', () => { state.playing = !state.playing; update(); });
$('resetBtn').addEventListener('click', () => { reset(); state.playing = false; update(); });
$('eChk').addEventListener('change', (e) => { state.e = e.target.checked; });
$('ionChk').addEventListener('change', (e) => { state.ion = e.target.checked; });
document.querySelectorAll('#guess button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));

reset();
update();
requestAnimationFrame(frame);

// ---------- 授業の流れ ----------
window.Steps.init('daniell-cell', (v, { entered }) => {
  if (entered) {
    if (v.reset) reset();
    state.playing = !!v.autoplay;
    state.guess = null;
  }
  state.e = v.electrons !== false;
  state.ion = v.ions !== false;
  lesson.answer = v.answer;
  update();
});
