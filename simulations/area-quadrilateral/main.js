'use strict';

const { hideable, COLORS, FONT, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const cv = $('plane'), ctx = cv.getContext('2d');
const setup = () => { const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, r.width, r.height); return [r.width, r.height]; };
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const slider = (id, key, state, upd, f = Number) => $(id).addEventListener('input', (e) => { state[key] = f(Number(e.target.value)); upd(); });
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const lcm = (a, b) => (a / gcd(a, b)) * b;
const fr = (n, d) => { if (d < 0) { n = -n; d = -d; } return d === 1 ? String(n) : `${n}/${d}`; };
const red = (n, d) => { const g = gcd(n, d); return [n / g, d / g]; };

/*
 * 平行四辺形・三角形・台形・ひし形の面積（算数 小5）
 * 単位 cm、y は上向き。t（0〜1）で変形：平行四辺形は左の三角形を右へ、三角形・台形は 180° 回したコピーを右の辺の中点のまわりに回して出す、ひし形はまわりの長方形の角をうすく出す。
 */

const state = { shape: 'para', b: 6, h: 4, a: 3, s: 2, t: 0, playing: false };
const lesson = { answer: 'show', lock: false };
const f1 = (v) => String(Math.round(v * 100) / 100);
const rot = ([x, y], [cx, cy], th) => [cx + (x - cx) * Math.cos(th) - (y - cy) * Math.sin(th), cy + (x - cx) * Math.sin(th) + (y - cy) * Math.cos(th)];
function shapes() {
  const { shape, b, h, a, s, t } = state;
  if (shape === 'para') { const tri = [[0, 0], [s, 0], [s, h]].map(([x, y]) => [x + b * t, y]); return { main: [[s, 0], [b, 0], [b + s, h], [s, h]], moved: tri, ext: [[0, 0], [b + s, h]], cut: [[s, 0], [s, h]] }; }
  if (shape === 'tri' || shape === 'trap') { const pts = shape === 'tri' ? [[0, 0], [b, 0], [s, h]] : [[0, 0], [b, 0], [s + a, h], [s, h]], top = shape === 'tri' ? [s, h] : [s + a, h], M = [(b + top[0]) / 2, h / 2]; return { main: pts, copy: pts.map((p) => rot(p, M, Math.PI * t)), ext: [[0, 0], [b + s + (shape === 'trap' ? a : 0), h]] }; }
  const p = b, q = h; return { main: [[p / 2, 0], [p, q / 2], [p / 2, q], [0, q / 2]], rect: [[0, 0], [p, q]], ext: [[0, 0], [p, q]] };
}
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), S = shapes(), xs = S.ext.map((p) => p[0]), xmax = Math.max(...xs, state.b) + 0.5, ymax = state.h + 0.5, U = Math.min((W - 80) / xmax, (H - 70) / ymax), x0 = 40, yb = H - 40;
  const P = ([x, y]) => [x0 + x * U, yb - y * U];
  const poly = (pts, fill, stroke, dash) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(...P(p)) : ctx.moveTo(...P(p)))); ctx.closePath(); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2.5; if (dash) ctx.setLineDash([6, 4]); ctx.stroke(); ctx.setLineDash([]); } };
  ctx.strokeStyle = '#eef1f4'; ctx.lineWidth = 1; for (let i = 0; i <= xmax; i++) { ctx.beginPath(); ctx.moveTo(...P([i, 0])); ctx.lineTo(...P([i, ymax])); ctx.stroke(); } for (let j = 0; j <= ymax; j++) { ctx.beginPath(); ctx.moveTo(...P([0, j])); ctx.lineTo(...P([xmax, j])); ctx.stroke(); }
  if (S.rect) { const [[x1, y1], [x2, y2]] = S.rect; ctx.globalAlpha = 0.3 + 0.7 * state.t; poly([[x1, y1], [x2, y1], [x2, y2], [x1, y2]], 'rgba(31,122,209,0.18)', COLORS.main, true); ctx.globalAlpha = 1; poly(S.main, 'rgba(208,64,43,0.45)', '#1f2933'); ctx.strokeStyle = '#1f2933'; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(...P([state.b / 2, 0])); ctx.lineTo(...P([state.b / 2, state.h])); ctx.moveTo(...P([0, state.h / 2])); ctx.lineTo(...P([state.b, state.h / 2])); ctx.stroke(); ctx.setLineDash([]); }
  else if (S.moved) { poly(S.main, 'rgba(208,64,43,0.45)', null); poly(S.moved, 'rgba(208,64,43,0.45)', '#1f2933'); ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2.5; const outline = state.t > 0.999 ? [[state.s, 0], [state.b + state.s, 0], [state.b + state.s, state.h], [state.s, state.h]] : [[0, 0], [state.b, 0], [state.b + state.s, state.h], [state.s, state.h]]; if (state.t < 0.001) poly(outline, null, '#1f2933'); else poly(S.main, null, '#1f2933'); }
  else { if (state.t > 0) poly(S.copy, 'rgba(31,122,209,0.35)', COLORS.main, true); poly(S.main, 'rgba(208,64,43,0.45)', '#1f2933'); }
  // 高さ
  const hx = state.shape === 'rhom' ? null : state.shape === 'para' ? state.s : Math.min(state.s, state.b); if (hx !== null) { ctx.strokeStyle = '#2e9e5b'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(...P([hx, 0])); ctx.lineTo(...P([hx, state.h])); ctx.stroke(); ctx.setLineDash([]); ctx.strokeRect(P([hx, 0])[0], P([hx, 0])[1] - 10, 10, 10); ctx.fillStyle = '#2e9e5b'; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText(`高さ ${f1(state.h)}`, P([hx, state.h / 2])[0] + 6, P([hx, state.h / 2])[1]); }
  ctx.fillStyle = '#1f2933'; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'center';
  if (state.shape === 'rhom') { ctx.fillText(`対角線 ${f1(state.b)} cm`, P([state.b / 2, 0])[0], yb + 22); ctx.textAlign = 'left'; ctx.fillText(`対角線 ${f1(state.h)} cm`, P([state.b, state.h / 2])[0] + 6, P([state.b, state.h / 2])[1] + 4); }
  else { ctx.fillText(`${state.shape === 'trap' ? '下底' : '底辺'} ${f1(state.b)} cm`, P([state.b / 2, 0])[0], yb + 22); if (state.shape === 'trap') ctx.fillText(`上底 ${f1(state.a)} cm`, P([state.s + state.a / 2, state.h])[0], P([0, state.h])[1] - 8); }
}
const redraw = redrawer(draw);
const NAME = { para: '平行四辺形', tri: '三角形', trap: '台形', rhom: 'ひし形' };
function update() {
  const hidden = lesson.answer !== 'show', { shape, b, h, a, s } = state;
  for (const k of ['b', 'h', 'a', 's']) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = f1(state[k]); } $('tR').value = state.t; $('tV').textContent = `${Math.round(state.t * 100)}%`;
  $('shapeSel').value = shape; $('shapeSel').disabled = lesson.lock; $('aRow').hidden = shape !== 'trap'; $('sRow').hidden = shape === 'rhom'; $('sR').max = shape === 'trap' ? Math.max(0, b) : b;
  $('bName').textContent = shape === 'rhom' ? '対角線（横）' : shape === 'trap' ? '下底' : '底辺'; $('hName').textContent = shape === 'rhom' ? '対角線（たて）' : '高さ'; $('goBtn').textContent = state.playing ? '❚❚ とめる' : state.t >= 1 ? '↺ もとにもどす' : '▶ 切って動かす';
  const f = shape === 'para' ? `底辺 × 高さ ＝ ${f1(b)} × ${f1(h)} ＝ ${f1(b * h)} cm²` : shape === 'tri' ? `底辺 × 高さ ÷ 2 ＝ ${f1(b)} × ${f1(h)} ÷ 2 ＝ ${f1((b * h) / 2)} cm²` : shape === 'trap' ? `（上底 ＋ 下底）× 高さ ÷ 2 ＝ （${f1(a)} ＋ ${f1(b)}）× ${f1(h)} ÷ 2 ＝ ${f1(((a + b) * h) / 2)} cm²` : `対角線 × 対角線 ÷ 2 ＝ ${f1(b)} × ${f1(h)} ÷ 2 ＝ ${f1((b * h) / 2)} cm²`;
  const why = shape === 'para' ? '左の三角形を右に動かすと、たて（高さ）× よこ（底辺）の長方形' : shape === 'tri' ? '同じ三角形を 2 つ合わせると、底辺と高さが同じ平行四辺形 → その半分' : shape === 'trap' ? '同じ台形を 2 つ合わせると、底辺が（上底 ＋ 下底）の平行四辺形 → その半分' : 'まわりの長方形（対角線 × 対角線）の半分';
  $('calc').innerHTML = `${NAME[shape]}の面積<br><b></b><br><span></span>`; hideable($('calc').querySelector('b'), why, hidden && state.t < 1); hideable($('calc').querySelector('span'), f, hidden);
  redraw();
}
const r1 = (v) => Math.round(v * 10) / 10;
for (const k of ['b', 'h', 'a', 's']) slider(`${k}R`, k, state, () => { state.s = Math.min(state.s, state.b); update(); }, r1);
slider('tR', 't', state, update);
$('shapeSel').addEventListener('change', (e) => { state.shape = e.target.value; state.t = 0; update(); });
$('goBtn').addEventListener('click', () => { if (state.t >= 1 && !state.playing) { state.t = 0; update(); return; } state.playing = !state.playing; update(); });
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { state.t = Math.min(1, state.t + dt * 0.6); if (state.t >= 1) state.playing = false; update(); } requestAnimationFrame(loop); }
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('area-quadrilateral', (v, { entered }) => {
  if (entered) { if (['para', 'tri', 'trap', 'rhom'].includes(v.shape)) state.shape = v.shape; for (const [k, lo, hi] of [['b', 1, 10], ['h', 1, 8], ['a', 0.5, 10], ['s', 0, 10]]) if (num(v[k]) !== null) state[k] = Math.max(lo, Math.min(hi, num(v[k]))); state.s = Math.min(state.s, state.b); state.t = 0; state.playing = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
