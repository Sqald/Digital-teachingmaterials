'use strict';

/*
 * 三角関数の合成・加法定理（数学Ⅱ (4) 三角関数）
 * 合成：a sinθ ＋ b cosθ ＝ r sin(θ ＋ α)、r ＝ √(a² ＋ b²)、cos α ＝ a/r、sin α ＝ b/r。
 *   長さ a の矢印（向き θ）の先に、長さ b の矢印（向き θ ＋ 90°）をつなぐ。それぞれの高さが a sinθ と b cosθ、
 *   2本の和は長さ r・向き θ ＋ α の矢印なので、高さは r sin(θ ＋ α)。
 * 加法定理：単位円で、角 α の向きに cos β、それと直角に sin β 進むと角 α ＋ β の点に着く。
 *   sin(α ＋ β) ＝ sinα cosβ ＋ cosα sinβ、cos(α ＋ β) ＝ cosα cosβ − sinα sinβ
 */

const { Plane, hideable, COLORS, fmt, piText, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const R3 = Math.sqrt(3);
const VALUES = [['-2', -2], ['-√3', -R3], ['-1', -1], ['0', 0], ['1', 1], ['√3', R3], ['2', 2], ['3', 3]];
const STEP = Math.PI / 12;
const state = { mode: 'synth', a: '1', b: '√3', th: 0, parts: true, sum: true, al: 4, be: 2, w: 'sin' };
const lesson = { answer: 'show' };
const plane = new Plane($('plane'), { xmin: -5, xmax: 7, ymin: -2.5, ymax: 2.5, xStep: Math.PI / 2, yStep: 1, xLabel: 'θ', pad: { l: 8, r: 8, t: 10, b: 22 } });

const num = (s) => VALUES.find(([k]) => k === s)[1];
const A = () => num(state.a), B = () => num(state.b);
// √n を簡単にする（n は整数）
function sqrtText(n) {
  n = Math.round(n);
  let out = 1, rest = n;
  for (let k = 2; k * k <= rest; k++) while (rest % (k * k) === 0) { rest /= k * k; out *= k; }
  return rest === 1 ? `${out}` : `${out === 1 ? '' : out}√${rest}`;
}
const label = (s) => s.replace('-', '−');

// 15°（π/12）の倍数の sin の正確な値
const SIN15 = ['0', '(√6 − √2)/4', '1/2', '√2/2', '√3/2', '(√6 ＋ √2)/4', '1'];
function exactSin(k) {
  k = ((k % 24) + 24) % 24;
  const sign = k > 12 ? '−' : '';
  const m = k % 12;
  const v = SIN15[m <= 6 ? m : 12 - m];
  return v === '0' ? '0' : `${sign}${v}`;
}
const exactCos = (k) => exactSin(k + 6);
const withApprox = (ex, v) => (ex.includes('√') ? `${ex}（≒ ${fmt(v, 4)}）` : ex);

// ---------- 合成 ----------
function drawSynth() {
  const a = A(), b = B();
  const r = Math.hypot(a, b);
  const R = Math.max(r, Math.abs(a) + Math.abs(b) * 0.2, 1);
  const cx = -(R + 1.1);
  const yr = Math.max(1.6, R + 0.4);
  plane.equal = true;
  plane.setView({ xmin: cx - R - 0.4, xmax: 2 * Math.PI + 0.4, ymin: -yr, ymax: yr, xStep: Math.PI / 2, yStep: yr > 2.5 ? 1 : 0.5 });
  plane.xLabel = 'θ';
  plane.begin();
  plane.grid();
  plane.axes({ xFormat: (x) => piText(x, 2) });
  plane.ctx.fillStyle = '#fff';
  plane.ctx.fillRect(0, 0, plane.X(-0.75), plane.h);
  plane.segment(cx - R - 0.3, 0, cx + R + 0.3, 0, { color: COLORS.soft, width: 1.2 });
  plane.segment(cx, -R - 0.3, cx, R + 0.3, { color: COLORS.soft, width: 1.2 });
  if (r > 0) plane.circle(cx, 0, r, { color: COLORS.soft, width: 1.5, dash: [5, 4] });
  const th = state.th;
  const P1 = { x: cx + a * Math.cos(th), y: a * Math.sin(th) };
  const P2 = { x: P1.x - b * Math.sin(th), y: P1.y + b * Math.cos(th) };
  if (state.parts) {
    plane.func((x) => a * Math.sin(x), { from: 0, to: 2 * Math.PI, color: COLORS.main, width: 2, dash: [6, 4] });
    plane.func((x) => b * Math.cos(x), { from: 0, to: 2 * Math.PI, color: COLORS.warm, width: 2, dash: [6, 4] });
  }
  if (state.sum) plane.func((x) => a * Math.sin(x) + b * Math.cos(x), { from: 0, to: 2 * Math.PI, color: COLORS.red, width: 3.5 });
  if (Math.abs(a) > 1e-9) plane.vector(cx, 0, P1.x, P1.y, { color: COLORS.main, width: 3 });
  if (Math.abs(b) > 1e-9) plane.vector(P1.x, P1.y, P2.x, P2.y, { color: COLORS.warm, width: 3 });
  if (r > 1e-9) plane.vector(cx, 0, P2.x, P2.y, { color: COLORS.red, width: 2.5, dash: [2, 0] });
  const y = a * Math.sin(th) + b * Math.cos(th);
  plane.segment(P2.x, P2.y, th, y, { color: COLORS.red, width: 1.2, dash: [4, 4] });
  if (state.parts) {
    // 高さの内わけ：a sinθ（青）の上に b cosθ（オレンジ）を積む
    plane.segment(th, 0, th, a * Math.sin(th), { color: COLORS.main, width: 5 });
    plane.segment(th, a * Math.sin(th), th, y, { color: COLORS.warm, width: 5 });
  }
  plane.point(th, y, { r: 6, color: COLORS.red, ring: '#fff' });
}

function synthText() {
  const a = A(), b = B();
  const r2 = a * a + b * b;
  const rt = sqrtText(r2);
  const al = Math.atan2(b, a);
  const k = al / STEP;
  const alTxt = Math.abs(k - Math.round(k)) < 1e-9 ? piText(al) : null;
  const term = (s, f, first) => {
    if (s === '0') return '';
    const neg = s.startsWith('-');
    const mag = s.replace('-', '');
    return `${neg ? (first ? '−' : ' − ') : first ? '' : ' ＋ '}${mag === '1' ? '' : mag} ${f}θ`;
  };
  const lhs = (term(state.a, 'sin', true) + term(state.b, 'cos', state.a === '0')) || '0';
  return { lhs, rt, r2, al, alTxt };
}

// ---------- 加法定理 ----------
function drawAdd() {
  plane.equal = true;
  plane.setView({ xmin: -1.5, xmax: 1.5, ymin: -1.3, ymax: 1.3, xStep: 0.5, yStep: 0.5 });
  plane.xLabel = 'x';
  plane.begin();
  plane.grid();
  plane.axes();
  const al = state.al * STEP, be = state.be * STEP, s = al + be;
  plane.circle(0, 0, 1, { color: COLORS.ink, width: 2 });
  const Apt = { x: Math.cos(al), y: Math.sin(al) };
  const Q = { x: Math.cos(be) * Apt.x, y: Math.cos(be) * Apt.y };
  const P = { x: Math.cos(s), y: Math.sin(s) };
  const arc = (r, a0, a1, col) => {
    const c = plane.ctx;
    c.save(); c.strokeStyle = col; c.lineWidth = 2;
    c.beginPath(); c.arc(plane.X(0), plane.Y(0), r, -a0, -a1, a1 > a0); c.stroke(); c.restore();
  };
  arc(26, 0, al, COLORS.main);
  arc(40, al, s, COLORS.warm);
  plane.text('α', Math.cos(al / 2) * 0.3, Math.sin(al / 2) * 0.3, { bold: true, color: COLORS.main });
  plane.text('β', Math.cos(al + be / 2) * 0.45, Math.sin(al + be / 2) * 0.45, { bold: true, color: COLORS.warm });
  // OA の向きの直線（回した x 軸）とそれに直角な向き
  plane.line(0, 0, Apt.x, Apt.y, { color: COLORS.soft, width: 1, dash: [4, 4] });
  plane.segment(0, 0, P.x, P.y, { color: COLORS.ink, width: 2 });
  plane.segment(0, 0, Q.x, Q.y, { color: COLORS.main, width: 3.5 });
  plane.segment(Q.x, Q.y, P.x, P.y, { color: COLORS.warm, width: 3.5 });
  if (state.w === 'sin') {
    // 高さを分ける：Q の高さ ＝ sinα cosβ、Q から P までの高さ ＝ cosα sinβ
    plane.segment(Q.x, 0, Q.x, Q.y, { color: COLORS.main, width: 5 });
    plane.segment(P.x, Q.y, P.x, P.y, { color: COLORS.warm, width: 5 });
    plane.segment(Q.x, Q.y, P.x, Q.y, { color: COLORS.soft, width: 1, dash: [3, 3] });
    plane.segment(P.x, 0, P.x, P.y, { color: COLORS.red, width: 1.5, dash: [5, 4] });
  } else {
    plane.segment(0, Q.y, Q.x, Q.y, { color: COLORS.main, width: 5 });
    plane.segment(Q.x, P.y, P.x, P.y, { color: COLORS.warm, width: 5 });
    plane.segment(Q.x, Q.y, Q.x, P.y, { color: COLORS.soft, width: 1, dash: [3, 3] });
    plane.segment(0, P.y, P.x, P.y, { color: COLORS.red, width: 1.5, dash: [5, 4] });
  }
  plane.point(Apt.x, Apt.y, { r: 5, color: COLORS.main, label: 'A', labelColor: COLORS.main });
  plane.point(Q.x, Q.y, { r: 5, color: COLORS.third, label: 'Q', labelColor: COLORS.third });
  plane.point(P.x, P.y, { r: 6, color: COLORS.red, label: 'P', labelColor: COLORS.red });
}

function draw() { if (state.mode === 'synth') drawSynth(); else drawAdd(); }
const redraw = redrawer(draw);

function update() {
  const synth = state.mode === 'synth';
  document.querySelectorAll('#modeSeg button').forEach((bt) => bt.classList.toggle('active', bt.dataset.mode === state.mode));
  $('stage').classList.toggle('square', !synth);
  $('synthCtl').hidden = !synth; $('synthSide').hidden = !synth;
  $('addCtl').hidden = synth; $('addSide').hidden = synth;
  const hidden = lesson.answer !== 'show';
  if (synth) {
    $('aSel').value = state.a; $('bSel').value = state.b;
    $('aSel').disabled = $('bSel').disabled = !!lesson.lock;
    $('thRange').value = Math.round(state.th / STEP);
    $('thVal').textContent = piText(state.th);
    $('partsChk').checked = state.parts; $('sumChk').checked = state.sum;
    const t = synthText();
    $('formula').innerHTML = `${t.lhs} ＝ <span></span>`;
    const alStr = t.alTxt ?? `α（cos α ＝ ${fmt(A() / Math.sqrt(t.r2), 3)}、sin α ＝ ${fmt(B() / Math.sqrt(t.r2), 3)}）`;
    const res = t.r2 === 0 ? '0' : `${t.rt === '1' ? '' : t.rt} sin(θ ${t.al < 0 ? '−' : '＋'} ${t.alTxt ? piText(Math.abs(t.al)) : 'α'})`;
    hideable($('formula').querySelector('span'), t.al === 0 && t.alTxt ? `${t.rt === '1' ? '' : t.rt} sin θ` : res, hidden);
    const y = A() * Math.sin(state.th) + B() * Math.cos(state.th);
    $('readout').innerHTML = `点 (a, b) ＝ (${label(state.a)}, ${label(state.b)})<br>r ＝ √(a² ＋ b²) ＝ <b></b>　α ＝ <b></b><br>最大値 <b></b>　最小値 <b></b><br>θ ＝ ${piText(state.th)}：${fmt(A() * Math.sin(state.th), 3)} ＋ ${fmt(B() * Math.cos(state.th), 3)} ＝ ${fmt(y, 3)}`;
    const bs = $('readout').querySelectorAll('b');
    const raw = `√${Math.round(t.r2)}`;
    hideable(bs[0], t.rt === raw ? raw : `${raw} ＝ ${t.rt}`, hidden);
    hideable(bs[1], alStr, hidden);
    hideable(bs[2], t.rt, hidden);
    hideable(bs[3], t.r2 ? `−${t.rt}` : '0', hidden);
  } else {
    $('alRange').value = state.al; $('beRange').value = state.be;
    $('alRange').disabled = $('beRange').disabled = !!lesson.lock;
    $('alVal').textContent = `${state.al * 15}°`;
    $('beVal').textContent = `${state.be * 15}°`;
    document.querySelectorAll('#whichSeg button').forEach((bt) => bt.classList.toggle('active', bt.dataset.w === state.w));
    const al = state.al * STEP, be = state.be * STEP;
    const A1 = `${state.al * 15}°`, B1 = `${state.be * 15}°`, S1 = `${(state.al + state.be) * 15}°`;
    if (state.w === 'sin') {
      $('addFormula').innerHTML = 'sin(α ＋ β) ＝ <span style="color:#1f7ad1">sinα cosβ</span> ＋ <span style="color:#e2703a">cosα sinβ</span>';
      $('addOut').innerHTML = `sin ${A1} cos ${B1} ＋ cos ${A1} sin ${B1}<br>＝ ${fmt(Math.sin(al) * Math.cos(be), 4)} ＋ ${fmt(Math.cos(al) * Math.sin(be), 4)} ＝ ${fmt(Math.sin(al + be), 4)}<br>sin ${S1} ＝ <b></b>`;
      hideable($('addOut').querySelector('b'), withApprox(exactSin(state.al + state.be), Math.sin(al + be)), hidden);
    } else {
      $('addFormula').innerHTML = 'cos(α ＋ β) ＝ <span style="color:#1f7ad1">cosα cosβ</span> − <span style="color:#e2703a">sinα sinβ</span>';
      $('addOut').innerHTML = `cos ${A1} cos ${B1} − sin ${A1} sin ${B1}<br>＝ ${fmt(Math.cos(al) * Math.cos(be), 4)} − ${fmt(Math.sin(al) * Math.sin(be), 4)} ＝ ${fmt(Math.cos(al + be), 4)}<br>cos ${S1} ＝ <b></b>`;
      hideable($('addOut').querySelector('b'), withApprox(exactCos(state.al + state.be), Math.cos(al + be)), hidden);
    }
  }
  redraw();
}

// ---------- 操作 ----------
for (const id of ['aSel', 'bSel']) {
  for (const [k] of VALUES) { const o = document.createElement('option'); o.value = k; o.textContent = label(k); $(id).append(o); }
  $(id).addEventListener('change', (e) => { state[id[0]] = e.target.value; update(); });
}
let playing = null;
function stop() { if (playing) cancelAnimationFrame(playing); playing = null; $('playBtn').textContent = '▶ 回す'; }
$('playBtn').addEventListener('click', () => {
  if (playing) { stop(); return; }
  if (state.th >= 2 * Math.PI - 1e-9) state.th = 0;
  $('playBtn').textContent = '■ 止める';
  let last = performance.now();
  const tick = (now) => {
    state.th = Math.min(2 * Math.PI, state.th + Math.max(0, (now - last) / 1000) * (Math.PI / 3));
    last = now;
    update();
    if (state.th >= 2 * Math.PI) { stop(); return; }
    playing = requestAnimationFrame(tick);
  };
  playing = requestAnimationFrame(tick);
});
$('thRange').addEventListener('input', (e) => { stop(); state.th = Number(e.target.value) * STEP; update(); });
$('partsChk').addEventListener('change', (e) => { state.parts = e.target.checked; update(); });
$('sumChk').addEventListener('change', (e) => { state.sum = e.target.checked; update(); });
$('alRange').addEventListener('input', (e) => { state.al = Number(e.target.value); update(); });
$('beRange').addEventListener('input', (e) => { state.be = Number(e.target.value); update(); });
document.querySelectorAll('#whichSeg button').forEach((bt) => bt.addEventListener('click', () => { state.w = bt.dataset.w; update(); }));
document.querySelectorAll('#modeSeg button').forEach((bt) => bt.addEventListener('click', () => { stop(); state.mode = bt.dataset.mode; update(); }));
new ResizeObserver(redraw).observe($('plane'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('trig-synthesis', (v, { entered }) => {
  if (entered) {
    stop();
    if (v.mode) state.mode = v.mode;
    if (v.a && VALUES.some(([k]) => k === v.a)) state.a = v.a;
    if (v.b && VALUES.some(([k]) => k === v.b)) state.b = v.b;
    for (const k of ['al', 'be']) {
      const x = Number(v[k]);
      if (v[k] !== null && v[k] !== '' && Number.isFinite(x)) state[k] = Math.max(0, Math.min(24, Math.round(x / 15)));
    }
    if (v.w) state.w = v.w;
    state.parts = v.parts !== false;
    state.sum = v.sum !== false;
    state.th = 0;
  }
  lesson.lock = !!v.lock;
  document.querySelectorAll('#modeSeg button').forEach((bt) => { bt.disabled = !!v.mode && !!v.modeLock && bt.dataset.mode !== v.mode; });
  lesson.answer = v.answer;
  update();
});
