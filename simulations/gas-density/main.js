'use strict';

/*
 * 気体の密度と性質（中1 理1-(2) 身のまわりの物質）
 * 気体 1 L の質量（20℃・1気圧で、分子量 ÷ 24.0 g/L）を空気（約 1.20 g/L）とくらべる。
 * 風船の中の気体が空気よりどれだけ軽いか（浮力 − 重さ）で、上がる・うく・下がるが決まる。
 * 風船の体積・ゴムの質量・あたためた空気の温度を無段階で変え、熱気球がうく理由も考える。
 */

const { hideable, fmt, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);
const VM = 24.0, AIR = 28.8 / VM;
const GASES = {
  H2: ['水素', 2.0, '#9ad1ff'], He: ['ヘリウム', 4.0, '#ffe08a'], NH3: ['アンモニア', 17.0, '#c9b6ff'], N2: ['窒素', 28.0, '#d5dde5'],
  air: ['空気', 28.8, '#e8edf2'], hot: ['あたためた空気', 28.8, '#ffb38a'], O2: ['酸素', 32.0, '#a8e6c1'], CO2: ['二酸化炭素', 44.0, '#f4c2c2'], Cl2: ['塩素', 71.0, '#e8f59a'],
};
const state = { gas: 'He', V: 10, m: 3, T: 80, y: 0, vy: 0, go: false, guess: null };
const lesson = { answer: 'show', lock: false };

const dens = (g) => (g === 'hot' ? (28.8 / VM) * (293 / (273 + state.T)) : GASES[g][1] / VM);
function net() { const lift = (AIR - dens(state.gas)) * state.V; return { lift, w: state.m, f: lift - state.m }; }
const verdict = () => { const f = net().f; return Math.abs(f) < 0.05 ? 'stay' : f > 0 ? 'up' : 'down'; };

const room = $('room'), rctx = room.getContext('2d');
function drawRoom() {
  const r = room.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  room.width = r.width * dpr; room.height = r.height * dpr;
  const c = rctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height;
  c.fillStyle = '#f7fafc'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#e6dccb'; c.fillRect(0, H - 24, W, 24);
  c.strokeStyle = '#c3cad2'; c.strokeRect(0.5, 0.5, W - 1, H - 1);
  // 風船：y は 0（床）〜 1（天井）
  const R = 18 + state.V * 2.6;
  const cx = W / 2, cy = H - 24 - R - 40 - state.y * (H - 24 - 2 * R - 50);
  c.strokeStyle = '#5b6672'; c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(cx, cy + R); c.quadraticCurveTo(cx + 12, cy + R + 22, cx, cy + R + 40); c.stroke();
  c.fillStyle = GASES[state.gas][2]; c.strokeStyle = '#1f2933'; c.lineWidth = 2;
  c.beginPath(); c.ellipse(cx, cy, R * 0.9, R, 0, 0, Math.PI * 2); c.fill(); c.stroke();
  c.fillStyle = '#1f2933'; c.font = `700 ${Math.max(12, R / 3)}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(GASES[state.gas][0], cx, cy);
  // 力の矢印（答えを見せるとき）
  if (lesson.answer === 'show') {
    const { lift, w } = net(), k = 14;
    const arrow = (x, y1, y2, col, label) => {
      c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 4;
      c.beginPath(); c.moveTo(x, y1); c.lineTo(x, y2); c.stroke();
      const d = Math.sign(y2 - y1) || 1;
      c.beginPath(); c.moveTo(x, y2 + d * 4); c.lineTo(x - 7, y2 - d * 8); c.lineTo(x + 7, y2 - d * 8); c.fill();
      c.font = `700 12px ${FONT}`; c.textAlign = 'left'; c.fillText(label, x + 10, (y1 + y2) / 2);
    };
    if (Math.abs(lift) > 0.01) arrow(cx + R + 26, cy, cy - Math.sign(lift) * Math.min(120, 10 + Math.abs(lift) * k), '#1f7ad1', lift > 0 ? '浮く力' : '（中の気体が重い）');
    if (w > 0) arrow(cx - R - 26, cy, cy + Math.min(120, 10 + w * k), '#d0402b', 'ゴムの重さ');
  }
}

const bars = $('bars'), bctx = bars.getContext('2d');
function drawBars() {
  const r = bars.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  bars.width = r.width * dpr; bars.height = r.height * dpr;
  const c = bctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, hidden = lesson.answer !== 'show';
  c.clearRect(0, 0, W, H);
  const keys = ['H2', 'He', 'NH3', 'N2', 'air', 'O2', 'CO2', 'Cl2'];
  const max = 3.2, bw = (W - 40) / keys.length;
  const Y = (v) => H - 34 - (v / max) * (H - 50);
  c.strokeStyle = '#d0402b'; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(30, Y(AIR)); c.lineTo(W - 6, Y(AIR)); c.stroke(); c.setLineDash([]);
  c.font = `11px ${FONT}`; c.fillStyle = '#d0402b'; c.textAlign = 'right'; c.fillText('空気', 28, Y(AIR));
  keys.forEach((k, i) => {
    const x = 34 + i * bw, d = GASES[k][1] / VM, sel = k === state.gas || (state.gas === 'hot' && k === 'air');
    c.fillStyle = GASES[k][2]; c.strokeStyle = sel ? '#1f2933' : '#9aa5b1'; c.lineWidth = sel ? 2.5 : 1;
    c.fillRect(x + 4, Y(d), bw - 8, H - 34 - Y(d)); c.strokeRect(x + 4, Y(d), bw - 8, H - 34 - Y(d));
    c.fillStyle = '#1f2933'; c.textAlign = 'center'; c.font = `${sel ? 700 : 400} 11px ${FONT}`;
    c.fillText(GASES[k][0], x + bw / 2, H - 18);
    if (!hidden || k === 'air') c.fillText(fmt(d, 2), x + bw / 2, Y(d) - 8);
  });
}

function update() {
  const hidden = lesson.answer !== 'show', { lift } = net();
  $('gasSel').value = state.gas; $('gasSel').disabled = lesson.lock;
  for (const [k, u] of [['V', ' L'], ['m', ' g'], ['T', '℃']]) { $(`${k.toLowerCase()}R`).value = state[k]; $(`${k.toLowerCase()}V`).textContent = `${fmt(state[k], 1)}${u}`; }
  $('vR').disabled = $('mR').disabled = $('tR').disabled = lesson.lock;
  $('tRow').hidden = state.gas !== 'hot';
  const d = dens(state.gas);
  $('calc').innerHTML = `中の気体 ${fmt(state.V, 1)} L の質量 ＝ <b></b><br>同じ体積の空気の質量 ＝ ${fmt(AIR * state.V, 2)} g<br>浮く力（差）＝ <b></b>　ゴム ${fmt(state.m, 1)} g<br>→ <b></b>`;
  const bs = $('calc').querySelectorAll('b');
  hideable(bs[0], `${fmt(d, 3)} × ${fmt(state.V, 1)} ＝ ${fmt(d * state.V, 2)} g`, hidden);
  hideable(bs[1], `${fmt(lift, 2)} g 分`, hidden);
  hideable(bs[2], { up: '上がる', stay: 'ほぼうく', down: '下がる' }[verdict()], hidden && !state.guess);
  bs.forEach((b) => { b.style.fontSize = '1rem'; });
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = state.guess ? (state.guess === verdict() ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === verdict() ? 'ok' : 'ng') : ''}`;
  drawRoom(); drawBars();
}
let last = 0;
function tick(now) {
  if (!state.go) return;
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const { f } = net(), mass = state.m + dens(state.gas) * state.V + 0.5;
  state.vy += (f / mass) * dt * 0.8 - state.vy * dt * 1.5;
  state.y = Math.max(0, Math.min(1, state.y + state.vy * dt));
  if (state.y === 0 || state.y === 1) state.vy = 0;
  drawRoom();
  requestAnimationFrame(tick);
}
const reset = () => { state.go = false; state.y = 0.35; state.vy = 0; };
for (const [k, g] of Object.entries(GASES)) { const o = document.createElement('option'); o.value = k; o.textContent = `${g[0]}${k === 'hot' ? '' : `（${k === 'air' ? '平均' : ''}分子量 ${g[1]}）`}`; $('gasSel').append(o); }
$('gasSel').addEventListener('change', (e) => { state.gas = e.target.value; state.guess = null; reset(); update(); });
for (const k of ['V', 'm', 'T']) $(`${k.toLowerCase()}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.guess = null; update(); });
$('goBtn').addEventListener('click', () => { if (state.go) return; state.go = true; last = performance.now(); requestAnimationFrame(tick); });
$('resetBtn').addEventListener('click', () => { reset(); update(); });
document.querySelectorAll('#guess button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
new ResizeObserver(() => { drawRoom(); drawBars(); }).observe(document.querySelector('.sim'));
reset(); update();

window.Steps.init('gas-density', (v, { entered }) => {
  if (entered) {
    if (v.gas && GASES[v.gas]) state.gas = v.gas;
    state.guess = null; reset();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
