'use strict';

/*
 * 通信速度と転送時間（情報Ⅰ (4)）
 * 時間（秒）＝ 大きさ（バイト）× 8 ÷ 速さ（ビット/秒）。レースは同じファイルをいろいろな回線で送る。
 */
const { $, canvas, range, seg, rng, num, duration, loop } = window.Kit;
const { hideable, redrawer, COLORS, FONT } = window.Plot;
const UNIT = { KB: 1, MB: 2, GB: 3, TB: 4 };
const LINES = [{ name: '昔の電話回線 56 kbps', bps: 56e3, c: '#9aa5b1' }, { name: '4G スマホ 50 Mbps', bps: 50e6, c: COLORS.second }, { name: '光回線 1 Gbps', bps: 1e9, c: COLORS.main }];
const state = { s: 100, u: 'MB', c: 1, n: 100, e: 100, k: 1000, t: 0, racing: false, q: null };
const lesson = { answer: 'show' };
const cv = $('cv');
let R = rng(3);
const bytes = () => state.s * state.k ** UNIT[state.u];
const secs = (bps, compress = 1) => ((bytes() / compress) * 8) / bps;
const line = () => (state.n * 1e6 * state.e) / 100;
function draw() {
  const { ctx, W, H } = canvas(cv), rows = [...LINES, { name: `あなたの回線 ${state.n} Mbps`, bps: line(), c: COLORS.warm }], rh = (H - 8) / rows.length;
  rows.forEach((l, i) => {
    const y = 4 + i * rh, T = secs(l.bps, state.c), f = Math.min(1, state.t / T), bw = W - 140, x = 130;
    ctx.fillStyle = COLORS.ink; ctx.font = `11px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(l.name, 2, y + rh / 2 - 7);
    ctx.fillStyle = COLORS.soft; ctx.fillText(lesson.answer === 'show' ? duration(T) : '？', 2, y + rh / 2 + 8);
    ctx.fillStyle = '#eef1f4'; ctx.fillRect(x, y + rh * 0.2, bw, rh * 0.6);
    ctx.fillStyle = l.c; ctx.fillRect(x, y + rh * 0.2, bw * f, rh * 0.6);
    ctx.fillStyle = f > 0.5 ? '#fff' : COLORS.ink; ctx.textAlign = f > 0.5 ? 'right' : 'left'; ctx.fillText(`${Math.round(f * 100)}%`, f > 0.5 ? x + bw * f - 5 : x + bw * f + 5, y + rh / 2);
  });
}
const redraw = redrawer(draw);
const looper = loop((dt) => { state.t += dt / 1000; $('clock').textContent = `${state.t.toFixed(1)} 秒`; draw(); if (state.t > 120) { $('raceBtn').textContent = '▶ よーい、スタート'; return false; } return true; });
function update() {
  $('sR').value = state.s; $('sV').textContent = state.s; $('cR').value = state.c; $('cV').textContent = `1/${state.c}`; $('nR').value = state.n; $('nV').textContent = state.n; $('eR').value = state.e; $('eV').textContent = `${state.e}%`;
  const b = bytes(), T = secs(line()), hidden = lesson.answer !== 'show', fmtB = b.toLocaleString('ja-JP');
  $('calc').innerHTML = `${state.s} ${state.u} ＝ ${fmtB} バイト ＝ <b>${(b * 8).toLocaleString('ja-JP')}</b> ビット（× 8）<br>回線 ＝ ${state.n} Mbps × ${state.e}% ＝ ${(line() / 1e6).toLocaleString('ja-JP')} × 10<sup>6</sup> ビット/秒<br>時間 ＝ ビット数 ÷ 速さ`;
  hideable($('ans'), duration(T), hidden);
  hideable($('wrong'), `${duration(T / 8)}（本当の 1/8）`, hidden);
  hideable($('comp'), state.c > 1 ? `${duration(T / state.c)}` : '（圧縮なし）', hidden);
  redraw();
}
function newQ() { const sizes = [[200, 'MB'], [1, 'GB'], [50, 'MB'], [2, 'GB'], [500, 'KB']], sp = [8, 10, 20, 40, 80, 100], [s, u] = R.pick(sizes), n = R.pick(sp), ans = (s * 1000 ** UNIT[u] * 8) / (n * 1e6); state.q = { s, u, n, ans }; $('qText').textContent = `${s} ${u} のファイルを ${n} Mbps の回線で送ると何秒？（1 K ＝ 1000）`; $('qRes').textContent = ''; $('qIn').value = ''; }
$('qCheck').addEventListener('click', () => { const v = Number($('qIn').value), q = state.q, ok = Math.abs(v - q.ans) / q.ans < 0.02, eight = Math.abs(v * 8 - q.ans) / q.ans < 0.02; $('qRes').innerHTML = ok ? '<span class="pill ok">正解！</span>' : eight ? `<span class="pill warn">8 倍し忘れたかな？ 答えは ${q.ans} 秒</span>` : `<span class="pill warn">答えは ${q.ans} 秒</span>`; });
$('qNew').addEventListener('click', newQ);
$('raceBtn').addEventListener('click', () => { if (looper.running) { looper.stop(); $('raceBtn').textContent = '▶ よーい、スタート'; } else { state.t = 0; looper.start(); $('raceBtn').textContent = '⏸ 止める'; } });
$('resetBtn').addEventListener('click', () => { looper.stop(); $('raceBtn').textContent = '▶ よーい、スタート'; state.t = 0; $('clock').textContent = '0.0 秒'; redraw(); });
$('presetSel').addEventListener('change', (e) => { if (!e.target.value) return; const [s, u] = e.target.value.split(','); state.s = Number(s); state.u = u; setU(u); e.target.value = ''; update(); });
const setU = seg('uSeg', (v) => { state.u = v; update(); });
const setK = seg('kSeg', (v) => { state.k = Number(v); update(); });
for (const [k, r] of [['s', 'sR'], ['c', 'cR'], ['n', 'nR'], ['e', 'eR']]) range(r, (v) => { state[k] = v; update(); });
new ResizeObserver(redraw).observe(cv);
newQ(); update();
window.Steps.init('transfer-time', (v, { entered }) => {
  if (entered) {
    looper.stop(); state.t = 0;
    for (const k of ['s', 'c', 'n', 'e']) if (num(v[k]) !== null) state[k] = num(v[k]);
    if (v.u) { state.u = v.u; setU(v.u); }
  }
  lesson.answer = v.answer;
  update();
});
