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
 * 直方体・立方体の体積（算数 小5）
 * 斜投影（おくゆきは 30°・0.5 倍）でかく。積んだ高さ f（0〜c）まで 1 cm³ の積み木を積んだように、見える 3 つの面に 1 cm の目もりをかく。
 */

const state = { a: 3, b: 4, c: 5, f: 5, playing: false };
const lesson = { answer: 'show', lock: false };
const f2 = (v) => String(Math.round(v * 100) / 100);
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), { a, b, c } = state, f = Math.min(state.f, c), k = 0.5, cs = Math.cos(Math.PI / 6) * k, sn = Math.sin(Math.PI / 6) * k, U = Math.min((W - 140) / (b + a * cs), (H - 70) / (c + a * sn)), x0 = 80, y0 = H - 34;
  const P = (x, y, z) => [x0 + (x + y * cs) * U, y0 - (z + y * sn) * U]; // x：よこ、y：たて（おく）、z：高さ
  const face = (pts, fill) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(...P(...p)) : ctx.moveTo(...P(...p)))); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 1.8; ctx.stroke(); };
  const line = (p, q, col, w) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(...P(...p)); ctx.lineTo(...P(...q)); ctx.stroke(); };
  // 全体のわく（点線）
  ctx.setLineDash([5, 4]); for (const [p, q] of [[[0, 0, 0], [0, a, 0]], [[0, a, 0], [b, a, 0]], [[0, a, 0], [0, a, c]], [[0, 0, c], [b, 0, c]], [[b, 0, c], [b, a, c]], [[b, a, c], [0, a, c]], [[0, a, c], [0, 0, c]], [[0, 0, 0], [0, 0, c]], [[b, 0, 0], [b, 0, c]], [[b, a, 0], [b, a, c]], [[0, 0, 0], [b, 0, 0]], [[b, 0, 0], [b, a, 0]]]) line(p, q, '#9aa5b1', 1); ctx.setLineDash([]);
  if (f > 0) {
    face([[0, 0, 0], [b, 0, 0], [b, 0, f], [0, 0, f]], 'rgba(232,184,48,0.55)'); face([[b, 0, 0], [b, a, 0], [b, a, f], [b, 0, f]], 'rgba(200,150,30,0.55)'); face([[0, 0, f], [b, 0, f], [b, a, f], [0, a, f]], 'rgba(250,215,110,0.6)');
    const g = 'rgba(31,41,51,0.45)';
    for (let x = 1; x < b; x++) { line([x, 0, 0], [x, 0, f], g, 1); line([x, 0, f], [x, a, f], g, 1); }
    for (let z = 1; z < f; z++) { line([0, 0, z], [b, 0, z], g, 1); line([b, 0, z], [b, a, z], g, 1); }
    for (let y = 1; y < a; y++) { line([b, y, 0], [b, y, f], g, 1); line([0, y, f], [b, y, f], g, 1); }
  }
  ctx.fillStyle = '#1f2933'; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(`よこ ${f2(b)} cm`, P(b / 2, 0, 0)[0], y0 + 18); ctx.textAlign = 'left'; ctx.fillText(`たて ${f2(a)} cm`, P(b, a / 2, 0)[0] + 8, P(b, a / 2, 0)[1] + 4); ctx.textAlign = 'right'; ctx.fillText(`高さ ${f2(c)} cm`, P(0, 0, c / 2)[0] - 6, P(0, 0, c / 2)[1]);
  const L = Math.floor(f + 1e-9); ctx.textAlign = 'left'; ctx.fillStyle = '#5b6672'; ctx.font = `13px ${FONT}`; ctx.fillText(hidden ? `${L} 段 積んだ` : `${L} 段 積んだ：${f2(a * b)} × ${L} ＝ ${f2(a * b * L)} こ`, 10, 20);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', { a, b, c } = state, V = a * b * c, cube = Math.abs(a - b) < 1e-9 && Math.abs(b - c) < 1e-9;
  for (const k of ['a', 'b', 'c']) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = f2(state[k]); $(`${k}R`).disabled = lesson.lock; } $('fR').max = c; $('fR').value = Math.min(state.f, c); $('fV').textContent = f2(Math.min(state.f, c)); $('goBtn').textContent = state.playing ? '❚❚ とめる' : '▶ 積み木を積む';
  $('calc').innerHTML = `${cube ? '立方体' : '直方体'}の体積<br>1 段目：<b></b><br>体積：<span></span>`;
  hideable($('calc').querySelector('b'), `たて × よこ ＝ ${f2(a)} × ${f2(b)} ＝ ${f2(a * b)} こ分`, hidden); hideable($('calc').querySelector('span'), `${cube ? '1 辺 × 1 辺 × 1 辺' : 'たて × よこ × 高さ'} ＝ ${f2(a)} × ${f2(b)} × ${f2(c)} ＝ ${f2(V)} cm³${V >= 1000 ? `（${f2(V / 1000)} L）` : ''}`, hidden);
  redraw();
}
const r1 = (v) => Math.round(v * 10) / 10;
for (const k of ['a', 'b', 'c']) slider(`${k}R`, k, state, () => { state.f = state.c; update(); }, r1);
slider('fR', 'f', state, update);
$('goBtn').addEventListener('click', () => { if (!state.playing && state.f >= state.c) state.f = 0; state.playing = !state.playing; update(); });
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { state.f = Math.min(state.c, state.f + dt * 1.2); if (state.f >= state.c) state.playing = false; update(); } requestAnimationFrame(loop); }
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('volume-cuboid', (v, { entered }) => {
  if (entered) { for (const k of ['a', 'b', 'c']) if (num(v[k]) !== null) state[k] = Math.max(1, Math.min(10, num(v[k]))); state.f = v.empty ? 0 : state.c; state.playing = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
