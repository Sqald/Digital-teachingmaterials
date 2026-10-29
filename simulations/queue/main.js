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
 * 待ち行列のシミュレーション（情報Ⅰ (3)）
 * 1 時間（3600 秒）の営業を 1 秒きざみで計算する。客は平均 a 秒間かく（指数分布）で来て、平均 s 秒（指数分布）のレジ時間。k 台のレジに 1 列でならぶ。
 * 乱数は種（seed）を決めた疑似乱数なので、同じ日なら同じ結果になる。
 */

const state = { k: 1, a: 60, s: 50, seed: 1, t: 0, running: false, fast: false };
const lesson = { answer: 'show', lock: false };
const T = 3600;
function prng(seed) { let x = seed * 2654435761 >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return (x + 0.5) / 4294967296; }; }
let SIM = null;
function simulate() {
  const r = prng(state.seed), ex = (m) => -m * Math.log(r()), arr = []; let t = ex(state.a); while (t < T) { arr.push({ at: t, sv: ex(state.s) }); t += ex(state.a); }
  const free = Array(state.k).fill(0); arr.forEach((c) => { let j = 0; for (let i = 1; i < state.k; i++) if (free[i] < free[j]) j = i; c.start = Math.max(c.at, free[j]); c.end = c.start + c.sv; c.reg = j; free[j] = c.end; c.wait = c.start - c.at; });
  const qlen = []; for (let s = 0; s <= T; s += 10) qlen.push(arr.filter((c) => c.at <= s && c.start > s).length);
  SIM = { arr, qlen };
}
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), t = state.t, { arr, qlen } = SIM, y0 = 20, hTop = H * 0.48;
  // お店
  const rx = W - 30 - state.k * 60; for (let j = 0; j < state.k; j++) { const x = rx + j * 60; ctx.fillStyle = '#e8eef8'; ctx.fillRect(x, y0, 50, 40); ctx.strokeStyle = '#1f2933'; ctx.strokeRect(x, y0, 50, 40); ctx.fillStyle = '#1f2933'; ctx.font = `12px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(`レジ${j + 1}`, x + 25, y0 + 14); const c = arr.find((c) => c.reg === j && c.start <= t && c.end > t); if (c) { ctx.fillStyle = COLORS.red; ctx.beginPath(); ctx.arc(x + 25, y0 + 30, 8, 0, 7); ctx.fill(); } }
  const waiting = arr.filter((c) => c.at <= t && c.start > t), per = Math.max(1, Math.floor((rx - 40) / 20)); waiting.forEach((c, i) => { const xx = rx - 24 - (i % per) * 20, yy = y0 + 30 + Math.floor(i / per) * 22; if (yy > hTop - 26) return; ctx.fillStyle = t - c.at > 300 ? '#7c4db8' : '#1f7ad1'; ctx.beginPath(); ctx.arc(xx, yy, 8, 0, 7); ctx.fill(); });
  ctx.fillStyle = '#1f2933'; ctx.font = `700 14px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText(`${Math.floor(t / 60)} 分 ${Math.floor(t % 60)} 秒　ならんでいる人：${waiting.length} 人`, 12, hTop - 4);
  // グラフ：待っている人数
  const gx0 = 40, gx1 = W - 20, gy0 = H - 24, gy1 = hTop + 20, mx = Math.max(5, ...qlen), X = (s) => gx0 + (s / T) * (gx1 - gx0), Y = (v) => gy0 - (v / mx) * (gy0 - gy1);
  ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(gx0, gy1); ctx.lineTo(gx0, gy0); ctx.lineTo(gx1, gy0); ctx.stroke(); ctx.font = `11px ${FONT}`; ctx.fillStyle = '#1f2933'; ctx.textAlign = 'center'; for (let m = 0; m <= 60; m += 10) ctx.fillText(`${m} 分`, X(m * 60), gy0 + 14); ctx.textAlign = 'right'; ctx.fillText(String(mx), gx0 - 4, gy1 + 4); ctx.fillText('0', gx0 - 4, gy0); ctx.textAlign = 'left'; ctx.fillText('ならんでいる人数', gx0 + 4, gy1 - 4);
  ctx.strokeStyle = COLORS.main; ctx.lineWidth = 2; ctx.beginPath(); qlen.forEach((v, i) => { const s = i * 10; if (s > t) return; i ? ctx.lineTo(X(s), Y(v)) : ctx.moveTo(X(s), Y(v)); }); ctx.stroke();
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', { arr } = SIM, served = arr.filter((c) => c.start <= Math.min(state.t, T)), done = state.t >= T, avg = served.length ? served.reduce((s, c) => s + c.wait, 0) / served.length : 0, mxw = Math.max(0, ...served.map((c) => c.wait)), rho = state.s / state.a / state.k;
  for (const [id, k, f] of [['kR', 'k', (v) => `${v} 台`], ['aR', 'a', (v) => `${v} 秒`], ['sR', 's', (v) => `${v} 秒`]]) { $(id).value = state[k]; $(id.replace('R', 'V')).textContent = f(state[k]); $(id).disabled = lesson.lock && id !== 'kR'; }
  $('runBtn').textContent = state.running ? '❚❚ 一時停止' : done ? '↺ もう一度' : '▶ 開店する'; $('fastChk').checked = state.fast;
  $('calc').innerHTML = `来た客：${arr.filter((c) => c.at <= state.t).length} 人<br>混みぐあい：レジ時間 ÷ 間かく ÷ レジの数 ＝ ${rho.toFixed(2)}${rho >= 1 ? '（1 以上：列がのびつづける）' : ''}<br>平均の待ち時間：<b></b><br>いちばん長い待ち時間：<span></span>`;
  hideable($('calc').querySelector('b'), `${(avg / 60).toFixed(1)} 分`, hidden && !done); hideable($('calc').querySelector('span'), `${(mxw / 60).toFixed(1)} 分`, hidden && !done);
  redraw();
}
let last = 0; function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.running) { state.t = Math.min(T, state.t + dt * (state.fast ? 600 : 120)); if (state.t >= T) state.running = false; update(); } requestAnimationFrame(loop); }
const reset = () => { state.t = 0; state.running = false; simulate(); update(); };
for (const [id, k] of [['kR', 'k'], ['aR', 'a'], ['sR', 's']]) slider(id, k, state, reset, Math.round);
$('runBtn').addEventListener('click', () => { if (state.t >= T) state.t = 0; state.running = !state.running; update(); });
$('resetBtn').addEventListener('click', reset); $('seedBtn').addEventListener('click', () => { state.seed++; reset(); });
$('fastChk').addEventListener('change', (e) => { state.fast = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
simulate(); update(); requestAnimationFrame(loop);

window.Steps.init('queue', (v, { entered }) => {
  if (entered) { for (const k of ['k', 'a', 's']) if (num(v[k]) !== null) state[k] = Math.round(num(v[k])); state.k = Math.max(1, Math.min(4, state.k)); reset(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
