'use strict';

/*
 * 速さ・時間・道のりのグラフを読む（中1 比例・中2 一次関数の利用）
 * 「歩く → 休む → 走る」のように区間ごとに速さと時間を無段階で決めると、時間と道のりのグラフ（折れ線）ができる。
 * 各区間の傾きが速さ、水平な所は止まっている所、右下がりはもどっている所。
 * あとから追いかける人を加えると、2つのグラフの交点が追いつく時刻と場所になる。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const KINDS = { walk: ['歩く', 60], run: ['走る', 150], rest: ['止まる', 0], bike: ['自転車', 250], back: ['もどる', -60] };
const state = { segs: [{ k: 'walk', v: 60, t: 15 }, { k: 'rest', v: 0, t: 5 }, { k: 'run', v: 150, t: 10 }], you: false, yd: 10, yv: 250, t: 0, play: false };
const lesson = { answer: 'show', graph: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 40, ymin: 0, ymax: 3000, pad: { l: 52, r: 14, t: 14, b: 26 }, xLabel: '時間（分）', yLabel: '道のり（m）' });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });

function path() {
  const pts = [[0, 0]];
  let t = 0, d = 0;
  for (const s of state.segs) { t += s.t; d = Math.max(0, d + s.v * s.t); pts.push([t, d]); }
  return pts;
}
const total = () => state.segs.reduce((s, x) => s + x.t, 0);
function posAt(t) {
  const p = path();
  for (let i = 1; i < p.length; i++) if (t <= p[i][0] + 1e-9) { const [t0, d0] = p[i - 1], [t1, d1] = p[i]; return t1 > t0 ? d0 + ((d1 - d0) * (t - t0)) / (t1 - t0) : d1; }
  return p[p.length - 1][1];
}
const youAt = (t) => (t < state.yd ? 0 : state.yv * (t - state.yd));
function meet() {
  if (!state.you) return null;
  const T = total();
  for (let t = state.yd; t <= T + 1e-9; t += 0.01) if (youAt(t) >= posAt(t) && t > state.yd) {
    // 細かく求める
    let lo = t - 0.01, hi = t;
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (youAt(m) >= posAt(m)) hi = m; else lo = m; }
    return { t: hi, d: posAt(hi) };
  }
  return null;
}

function draw() {
  const p = path(), T = total(), D = Math.max(...p.map((q) => q[1]), state.you ? youAt(T) : 0, 100);
  plane.setView({ xmin: 0, xmax: T * 1.05, ymin: 0, ymax: D * 1.12 });
  plane.begin(); plane.grid(); plane.axes();
  const show = lesson.graph === 'show', hidden = lesson.answer !== 'show';
  if (show) {
    plane.poly(p, { color: COLORS.main, width: 3 });
    p.slice(1).forEach(([t1, d1], i) => {
      const [t0, d0] = p[i], s = state.segs[i];
      if (!hidden && s.t > 0) plane.text(`${fmt((d1 - d0) / (t1 - t0 || 1), 1)} m/分`, (t0 + t1) / 2, (d0 + d1) / 2, { dy: -14, align: 'center', size: 12, color: COLORS.main, bold: true });
    });
    if (state.you) {
      plane.poly([[0, 0], [state.yd, 0], [T, youAt(T)]], { color: COLORS.warm, width: 3, clip: true });
      const m = meet();
      if (m && !hidden) plane.point(m.t, m.d, { r: 6, color: COLORS.red, label: `${fmt(m.t, 1)} 分・${fmt(m.d, 0)} m` });
    }
  }
  sketch.draw();
  if (show) plane.point(state.t, posAt(state.t), { r: 6, color: COLORS.main, halo: 'rgba(31,122,209,0.15)' });
  plane.segment(state.t, 0, state.t, plane.r.ymax, { color: COLORS.soft, width: 1, dash: [4, 4] });
}
const redraw = redrawer(draw);

function renderSegs() {
  $('segs').innerHTML = state.segs.map((s, i) => `<div class="seg-row"><b>区間${i + 1}</b><select data-i="${i}" aria-label="区間${i + 1}の動き">${Object.entries(KINDS).map(([k, [n]]) => `<option value="${k}">${n}</option>`).join('')}</select>
    <div class="slider" style="grid-column:1/-1"><span class="name">速さ</span><input type="range" data-v="${i}" min="-150" max="400" step="10" data-snap="0" aria-label="区間${i + 1}の速さ"><span class="val" data-vv="${i}"></span></div>
    <div class="slider" style="grid-column:1/-1"><span class="name">時間</span><input type="range" data-t="${i}" min="0" max="30" step="1" aria-label="区間${i + 1}の時間"><span class="val" data-tv="${i}"></span></div></div>`).join('');
  $('segs').querySelectorAll('select').forEach((el) => el.addEventListener('change', () => { const s = state.segs[el.dataset.i]; s.k = el.value; s.v = KINDS[el.value][1]; update(); }));
  $('segs').querySelectorAll('[data-v]').forEach((el) => el.addEventListener('input', () => { state.segs[el.dataset.v].v = Number(el.value); update(); }));
  $('segs').querySelectorAll('[data-t]').forEach((el) => el.addEventListener('input', () => { state.segs[el.dataset.t].t = Number(el.value); update(); }));
}

function update() {
  const T = total(), hidden = lesson.answer !== 'show';
  state.segs.forEach((s, i) => {
    const q = (a) => $('segs').querySelector(a);
    q(`select[data-i="${i}"]`).value = s.k; q(`[data-v="${i}"]`).value = s.v; q(`[data-t="${i}"]`).value = s.t;
    q(`[data-vv="${i}"]`).textContent = fmt(s.v, 1); q(`[data-tv="${i}"]`).textContent = `${fmt(s.t, 1)}分`;
    for (const el of [q(`select[data-i="${i}"]`), q(`[data-v="${i}"]`), q(`[data-t="${i}"]`)]) el.disabled = lesson.lock;
  });
  $('tR').max = T; state.t = Math.min(state.t, T);
  $('tR').value = state.t; $('tV').textContent = `${fmt(state.t, 1)}分`;
  $('youChk').checked = state.you; $('youCtl').hidden = !state.you; $('you').hidden = !state.you;
  $('ydR').value = state.yd; $('ydV').textContent = `${fmt(state.yd, 1)}分`; $('yvR').value = state.yv; $('yvV').textContent = fmt(state.yv, 0);
  const D = Math.max(...path().map((q) => q[1]), state.you ? youAt(T) : 0, 1);
  $('me').style.left = `${(posAt(state.t) / D) * 100}%`;
  $('you').style.left = `${(youAt(state.t) / D) * 100}%`;
  const d = posAt(state.t), m = meet();
  $('info').innerHTML = `${fmt(state.t, 1)} 分後：家から <b></b><br>全体：${fmt(T, 1)} 分で <b></b>、平均の速さ <b></b>` + (state.you ? `<br>追いつく：<b></b>` : '');
  const bs = $('info').querySelectorAll('b');
  hideable(bs[0], `${fmt(d, 1)} m`, hidden); hideable(bs[1], `${fmt(path().slice(-1)[0][1], 1)} m`, hidden);
  hideable(bs[2], `${fmt(path().slice(-1)[0][1] / (T || 1), 2)} m/分`, hidden);
  if (state.you) hideable(bs[3], m ? `${fmt(m.t, 2)} 分後、家から ${fmt(m.d, 1)} m` : '追いつかない', hidden);
  $('graphStage').classList.toggle('covered', lesson.graph !== 'show');
  redraw();
}
let last = 0;
function tick(now) {
  if (!state.play) return;
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  state.t += dt * 4;
  if (state.t >= total()) { state.t = total(); state.play = false; $('playBtn').textContent = '▶ 動かす'; }
  update();
  if (state.play) requestAnimationFrame(tick);
}
$('playBtn').addEventListener('click', () => {
  state.play = !state.play; $('playBtn').textContent = state.play ? '❚❚ 止める' : '▶ 動かす';
  if (state.play) { if (state.t >= total()) state.t = 0; last = performance.now(); requestAnimationFrame(tick); }
});
$('tR').addEventListener('input', (e) => { state.t = Number(e.target.value); update(); });
$('youChk').addEventListener('change', (e) => { state.you = e.target.checked; update(); });
$('ydR').addEventListener('input', (e) => { state.yd = Number(e.target.value); update(); });
$('yvR').addEventListener('input', (e) => { state.yv = Number(e.target.value); update(); });
renderSegs();
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('speed-graph-reading', (v, { entered }) => {
  if (entered) {
    if (v.story === 'catch') { state.segs = [{ k: 'walk', v: 60, t: 20 }, { k: 'walk', v: 60, t: 10 }, { k: 'walk', v: 60, t: 0 }]; state.you = true; state.yd = 10; state.yv = 180; }
    else if (v.story === 'trip') { state.segs = [{ k: 'walk', v: 60, t: 15 }, { k: 'rest', v: 0, t: 5 }, { k: 'run', v: 150, t: 10 }]; state.you = false; }
    else if (v.story === 'back') { state.segs = [{ k: 'walk', v: 80, t: 10 }, { k: 'back', v: -80, t: 5 }, { k: 'run', v: 160, t: 10 }]; state.you = false; }
    state.t = 0;
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  predict.apply(v.predict, entered);
  update();
});
