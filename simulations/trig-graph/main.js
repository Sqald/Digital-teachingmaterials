'use strict';

/*
 * 三角関数のグラフ（数学Ⅱ (4) 三角関数）
 * y ＝ a sin b(θ − p) ＋ q。円の上の点を回すと、その高さがグラフになる。
 *   振幅 |a|、周期 2π ÷ |b|（tan は π ÷ |b|）、θ 軸方向に p、y 軸方向に q だけ平行移動。
 * 左の円は半径 |a|。sin は点の y 座標、cos は点の x 座標、tan は直線 OP と円の右の接線との交点の高さ。
 * a が負のときは、円の点を折り返した位置にとって、長さが a × (sin など) になるようにしている。
 */

const { Plane, hideable, COLORS, fmt, piText, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

// θ は 0〜2π（b が 1 より小さく周期が長いときは 4π まで）
const thMax = () => (state.b < 1 ? 4 : 2) * Math.PI;
const STEP = Math.PI / 12; // θ スライダーの1目もり（15°）
const state = { fn: 'sin', a: 1, b: 1, pk: 0, q: 0, th: Math.PI / 3, full: false, base: false };

const lesson = { answer: 'show' };
const plane = new Plane($('plane'), { xmin: -3, xmax: 2 * Math.PI + 0.4, ymin: -1.6, ymax: 1.6, xStep: Math.PI / 2, yStep: 1, xLabel: 'θ', pad: { l: 8, r: 8, t: 10, b: 22 } });

const FN = { sin: Math.sin, cos: Math.cos, tan: Math.tan };
const p = () => (state.pk * Math.PI) / 6;
const f = (th) => state.a * FN[state.fn](state.b * (th - p())) + state.q;
const R = () => Math.abs(state.a);
const cx = () => -(R() + 1.1);

function draw() {
  const r = R();
  const yr = Math.max(1.4, r + Math.abs(state.q) + 0.4);
  plane.setView({ xmin: cx() - r - 0.4, xmax: thMax() + 0.4, ymin: -yr, ymax: yr, yStep: yr > 2 ? 1 : 0.5 });
  plane.begin();
  plane.grid();
  plane.axes({ xFormat: (x) => piText(x, 2) });
  // 円のところは目もりを消して、円だけの軸をかく
  plane.ctx.fillStyle = '#fff';
  plane.ctx.fillRect(0, 0, plane.X(-0.75), plane.h);
  const c = { x: cx(), y: state.q };
  plane.segment(c.x - r - 0.3, c.y, c.x + r + 0.3, c.y, { color: COLORS.soft, width: 1.2 });
  plane.segment(c.x, c.y - r - 0.3, c.x, c.y + r + 0.3, { color: COLORS.soft, width: 1.2 });
  plane.circle(c.x, c.y, r, { color: COLORS.ink, width: 2 });
  if (state.q) plane.segment(-0.75, state.q, thMax(), state.q, { color: COLORS.second, width: 1.2, dash: [4, 4] });

  if (state.fn === 'tan' && (state.full || state.th > 0)) {
    // 漸近線 b(θ − p) ＝ π/2 ＋ nπ
    const per = Math.PI / state.b;
    for (let x = p() + per / 2 - per * 20; x <= thMax(); x += per) if (x > 0) plane.segment(x, plane.r.ymin, x, plane.r.ymax, { color: COLORS.soft, width: 1.2, dash: [3, 4] });
  }
  if (state.base) plane.func((x) => FN[state.fn](x), { from: 0, to: thMax(), color: COLORS.soft, width: 2, dash: [6, 5] });
  if (state.full) plane.func(f, { from: 0, to: thMax(), color: 'rgba(31,122,209,0.35)', width: 3 });
  plane.func(f, { from: 0, to: state.th, color: COLORS.main, width: 3.5 });

  // 円の上の点
  const phi = state.b * (state.th - p());
  const a = state.a;
  const psi = state.fn === 'cos' ? (a > 0 ? phi : Math.PI - phi) : (a > 0 ? phi : -phi);
  const P = { x: c.x + r * Math.cos(psi), y: c.y + r * Math.sin(psi) };
  // 回った角（p を引いて b 倍した角）の弧
  const ang = ((psi % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  plane.ctx.save();
  plane.ctx.strokeStyle = COLORS.third;
  plane.ctx.lineWidth = 2;
  plane.ctx.beginPath();
  plane.ctx.arc(plane.X(c.x), plane.Y(c.y), Math.min(22, r * plane.sx * 0.35), 0, -ang, true);
  plane.ctx.stroke();
  plane.ctx.restore();
  plane.segment(c.x, c.y, P.x, P.y, { color: COLORS.third, width: 2 });
  const y = f(state.th);
  const yIn = Math.abs(y) < plane.r.ymax * 3;
  if (state.fn === 'sin') {
    plane.segment(P.x, c.y, P.x, P.y, { color: COLORS.red, width: 4 });
    if (yIn) plane.segment(P.x, P.y, state.th, y, { color: COLORS.red, width: 1.2, dash: [4, 4] });
  } else if (state.fn === 'cos') {
    plane.segment(c.x, c.y, P.x, c.y, { color: COLORS.red, width: 4 });
  } else {
    // tan：直線 OP と x ＝ c.x ＋ r の交点
    const T = Math.abs(Math.cos(psi)) > 1e-6 ? { x: c.x + r, y: c.y + r * Math.tan(psi) } : null;
    plane.segment(c.x + r, plane.r.ymin, c.x + r, plane.r.ymax, { color: COLORS.soft, width: 1.2 });
    if (T) {
      plane.line(c.x, c.y, T.x, T.y, { color: COLORS.third, width: 1.2, dash: [4, 4] });
      plane.segment(T.x, c.y, T.x, T.y, { color: COLORS.red, width: 4 });
      if (yIn) plane.segment(T.x, T.y, state.th, y, { color: COLORS.red, width: 1.2, dash: [4, 4] });
      plane.point(T.x, T.y, { r: 4.5, color: COLORS.red });
    }
  }
  plane.point(P.x, P.y, { r: 6, color: COLORS.third, ring: '#fff', label: 'P', labelColor: COLORS.third });
  if (yIn) {
    plane.segment(state.th, state.q, state.th, y, { color: COLORS.red, width: 4 });
    plane.point(state.th, y, { r: 6, color: COLORS.red, ring: '#fff' });
  }
}
const redraw = redrawer(draw);

const SL = [['a', -3, 3, 0.5], ['b', 0.5, 3, 0.5], ['p', -6, 6, 1], ['q', -2, 2, 0.5]];
function buildSliders() {
  for (const [k, lo, hi, st] of SL) {
    const row = document.createElement('div');
    row.className = 'slider';
    row.dataset.k = k;
    row.innerHTML = `<span class="name">${k}</span><input type="range" min="${lo}" max="${hi}" step="${st}" aria-label="${k}"><span class="val"></span>`;
    row.querySelector('input').addEventListener('input', (e) => {
      let v = Number(e.target.value);
      if (k === 'a' && v === 0) v = state.a > 0 ? -0.5 : 0.5;
      if (k === 'p') state.pk = v; else state[k] = v;
      update();
    });
    $('sliders').append(row);
  }
}

function formula() {
  const { a, b, q } = state;
  const aa = a === 1 ? '' : a === -1 ? '−' : fmt(a);
  const pp = p();
  const core = pp ? `(θ ${pp > 0 ? '−' : '＋'} ${piText(Math.abs(pp))})` : 'θ';
  const arg = b === 1 ? core : `${fmt(b)}${core}`;
  const qq = q ? ` ${q > 0 ? '＋' : '−'} ${fmt(Math.abs(q))}` : '';
  return `<i>y</i> ＝ ${aa}${state.fn}${pp && b === 1 ? '' : ' '}${arg}${qq}`;
}

function update() {
  document.querySelectorAll('#fnSeg button').forEach((bt) => bt.classList.toggle('active', bt.dataset.fn === state.fn));
  for (const row of $('sliders').querySelectorAll('.slider')) {
    const k = row.dataset.k;
    const v = k === 'p' ? state.pk : state[k];
    row.querySelector('input').value = v;
    row.querySelector('input').disabled = !!lesson.lock;
    row.querySelector('.val').textContent = k === 'p' ? piText(p()) : fmt(v, 1);
  }
  $('resetBtn').disabled = !!lesson.lock;
  state.th = Math.min(state.th, thMax());
  $('thRange').max = Math.round(thMax() / STEP);
  $('thRange').value = Math.round(state.th / STEP);
  $('thVal').textContent = piText(state.th);
  $('fullChk').checked = state.full;
  $('baseChk').checked = state.base;
  $('formula').innerHTML = formula();
  const hidden = lesson.answer !== 'show';
  const per = (state.fn === 'tan' ? Math.PI : 2 * Math.PI) / state.b;
  const y = f(state.th);
  const parts = [
    `θ ＝ ${piText(state.th)} のとき y ＝ ${Number.isFinite(y) && Math.abs(y) < 1e6 ? fmt(y, 3) : 'なし'}`,
    `周期 <b></b>`,
    state.fn === 'tan' ? '振幅：なし（いくらでも大きくなる）' : `振幅 <b></b>　最大値 <b></b>　最小値 <b></b>`,
    `もとのグラフを θ 軸方向に <b></b>、y 軸方向に <b></b> 平行移動`,
  ];
  $('readout').innerHTML = parts.join('<br>');
  const vals = [piText(per)];
  if (state.fn !== 'tan') vals.push(fmt(R(), 1), fmt(R() + state.q, 1), fmt(state.q - R(), 1));
  vals.push(piText(p()), fmt(state.q, 1));
  [...$('readout').querySelectorAll('b')].forEach((bEl, i) => hideable(bEl, vals[i], hidden));
  $('note').textContent = {
    sin: '円の上の点 P の高さ（y 座標）が sin。P が1周すると、グラフの形が1回くり返す。',
    cos: '円の上の点 P の横の位置（x 座標）が cos。赤い棒の長さが、そのままグラフの高さになる。',
    tan: '直線 OP と円の右の縦の線との交点の高さが tan。P が真上・真下にくると交わらない（グラフが切れる）。',
  }[state.fn];
  redraw();
}

// ---------- 操作 ----------
let playing = null;
function stop() { if (playing) cancelAnimationFrame(playing); playing = null; $('playBtn').textContent = '▶ 回す'; }
function play() {
  if (state.th >= thMax() - 1e-9) state.th = 0;
  $('playBtn').textContent = '■ 止める';
  let last = performance.now();
  const tick = (now) => {
    state.th = Math.min(thMax(), state.th + Math.max(0, (now - last) / 1000) * (Math.PI / 2));
    last = now;
    update();
    if (state.th >= thMax()) { stop(); return; }
    playing = requestAnimationFrame(tick);
  };
  playing = requestAnimationFrame(tick);
}
$('playBtn').addEventListener('click', () => (playing ? stop() : play()));
$('zeroBtn').addEventListener('click', () => { stop(); state.th = 0; update(); });
$('thRange').addEventListener('input', (e) => { stop(); state.th = Number(e.target.value) * STEP; update(); });
$('fullChk').addEventListener('change', (e) => { state.full = e.target.checked; update(); });
$('baseChk').addEventListener('change', (e) => { state.base = e.target.checked; update(); });
$('resetBtn').addEventListener('click', () => { Object.assign(state, { a: 1, b: 1, pk: 0, q: 0 }); update(); });
document.querySelectorAll('#fnSeg button').forEach((bt) => bt.addEventListener('click', () => { state.fn = bt.dataset.fn; update(); }));
buildSliders();
new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('trig-graph', (v, { entered }) => {
  if (entered) {
    stop();
    if (v.fn) state.fn = v.fn;
    for (const k of ['a', 'b', 'q']) {
      const x = Number(v[k]);
      if (v[k] !== null && v[k] !== '' && Number.isFinite(x) && x !== 0) state[k] = x;
      else if (k === 'q' && v[k] === 0) state.q = 0;
    }
    const pk = Number(v.pk);
    if (v.pk !== null && v.pk !== '' && Number.isFinite(pk)) state.pk = Math.max(-6, Math.min(6, Math.round(pk)));
    state.full = !!v.full;
    state.base = !!v.base;
    if (v.th0) state.th = 0;
  }
  lesson.lock = !!v.lock;
  document.querySelectorAll('#fnSeg button').forEach((bt) => { bt.disabled = !!v.fn && !!v.fnLock && bt.dataset.fn !== v.fn; });
  lesson.answer = v.answer;
  update();
});
