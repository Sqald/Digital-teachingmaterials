'use strict';

/*
 * 電気の利用（小6 理科 電気の利用）
 * 手回し発電機：電圧 V ＝ 1.5 × 回す速さ（回/秒）V。向きを逆にすると −V。
 *   豆電球：0.5 V 以上で光り、明るさ ∝ V²。発光ダイオード：＋の向きで 1.8 V 以上のとき光る。モーター：速さ ∝ V。
 * コンデンサー（1 F）：回した時間 t 秒で 電圧 ＝ V(1 − e^(−t/10))。
 *   つないだときの電圧は e^(−時間 ÷ (R × 1 F)) でへる。豆電球 R ＝ 12 Ω（0.8 V まで光る）、発光ダイオード R ＝ 300 Ω（1.8 V まで光る）。
 */

const { hideable, COLORS, FONT, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const cv = $('scene');
const fit = () => { const c = cv.getContext('2d'), r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, r.width, r.height); return [c, r.width, r.height]; };
const LOAD = { bulb: ['豆電球', 12, 0.8], led: ['発光ダイオード', 300, 1.8], motor: ['モーター', 8, 0.3] };
const state = { mode: 'direct', load: 'bulb', s: 2, rev: false, T: 30, using: false, ut: 0, ang: 0, crank: 0, guess: null };
const lesson = { answer: 'show', lock: false };
const hidden = () => lesson.answer !== 'show' && !state.guess;
const genV = () => 1.5 * state.s * (state.rev ? -1 : 1);
const capV = () => 1.5 * state.s * (1 - Math.exp(-state.T / 10));
const onTime = (k, V0 = capV()) => { const [, R, th] = LOAD[k]; return V0 > th ? R * Math.log(V0 / th) : 0; };
// 今の電圧（すぐ使う：発電機の電圧、ためて使う：へっていくコンデンサーの電圧）
const nowV = () => (state.mode === 'direct' ? genV() : state.using ? capV() * Math.exp(-state.ut / LOAD[state.load][1]) : 0);
function output(V) {
  const L = state.load;
  if (L === 'bulb') return Math.abs(V) >= 0.5 ? Math.min(1, (V * V) / 9) : 0;
  if (L === 'led') return V >= 1.8 ? Math.min(1, 0.4 + (V - 1.8) / 2) : 0;
  return Math.abs(V) >= 0.3 ? Math.max(-1, Math.min(1, V / 6)) : 0;
}
function draw() {
  const [c, W, H] = fit(), V = hidden() ? 0 : nowV(), out = output(V);
  c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, H);
  // 発電機
  const gx = W * 0.18, gy = H * 0.55;
  c.fillStyle = '#e8b04a'; c.fillRect(gx - 50, gy - 30, 100, 60); c.strokeStyle = COLORS.ink; c.lineWidth = 2; c.strokeRect(gx - 50, gy - 30, 100, 60);
  const ca = state.crank; c.strokeStyle = '#5b6672'; c.lineWidth = 6; c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx + Math.cos(ca) * 40, gy + Math.sin(ca) * 40); c.stroke(); c.fillStyle = '#d0402b'; c.beginPath(); c.arc(gx + Math.cos(ca) * 40, gy + Math.sin(ca) * 40, 8, 0, 7); c.fill();
  c.fillStyle = COLORS.soft; c.font = `12px ${FONT}`; c.textAlign = 'center'; c.fillText('手回し発電機', gx, gy + 50);
  // コンデンサー
  const cx = W * 0.46;
  if (state.mode === 'store') { c.fillStyle = '#2f3b47'; c.fillRect(cx - 18, gy - 30, 36, 60); const lv = state.using ? Math.max(0, nowV()) / 6 : capV() / 6; c.fillStyle = COLORS.second; c.fillRect(cx - 12, gy + 26 - 52 * Math.min(1, lv), 24, 52 * Math.min(1, lv)); c.fillStyle = COLORS.soft; c.fillText('コンデンサー', cx, gy + 50); }
  // 導線
  const lx = W * 0.78; c.strokeStyle = '#c47a3a'; c.lineWidth = 3; c.beginPath(); c.moveTo(gx + 50, gy - 15); c.lineTo(lx - 30, gy - 15); c.moveTo(gx + 50, gy + 15); c.lineTo(lx - 30, gy + 15); c.stroke();
  // つなぐ物
  if (state.load === 'bulb' || state.load === 'led') {
    if (out > 0) { const g = c.createRadialGradient(lx, gy, 2, lx, gy, 80); g.addColorStop(0, state.load === 'led' ? `rgba(255,80,80,${out})` : `rgba(255,214,64,${out})`); g.addColorStop(1, 'rgba(255,214,64,0)'); c.fillStyle = g; c.beginPath(); c.arc(lx, gy, 80, 0, 7); c.fill(); }
    c.fillStyle = out > 0 ? (state.load === 'led' ? '#ff9a9a' : '#fff3b0') : '#eef4f8'; c.strokeStyle = COLORS.ink; c.lineWidth = 2;
    if (state.load === 'bulb') { c.beginPath(); c.arc(lx, gy, 22, 0, 7); c.fill(); c.stroke(); } else { c.beginPath(); c.arc(lx, gy - 6, 12, Math.PI, 0); c.lineTo(lx + 12, gy + 12); c.lineTo(lx - 12, gy + 12); c.closePath(); c.fill(); c.stroke(); c.fillStyle = COLORS.ink; c.font = `10px ${FONT}`; c.fillText('＋ 長い足', lx - 30, gy + 28); }
  } else {
    c.fillStyle = '#b8c2cc'; c.fillRect(lx - 22, gy - 22, 44, 44); c.strokeStyle = COLORS.ink; c.strokeRect(lx - 22, gy - 22, 44, 44);
    c.save(); c.translate(lx + 50, gy); c.rotate(state.ang); c.fillStyle = 'rgba(31,122,209,0.75)'; for (let k = 0; k < 3; k++) { c.rotate((Math.PI * 2) / 3); c.beginPath(); c.ellipse(0, -26, 7, 26, 0, 0, 7); c.fill(); } c.restore();
  }
  c.fillStyle = COLORS.soft; c.font = `12px ${FONT}`; c.textAlign = 'center'; c.fillText(LOAD[state.load][0], lx, gy + 50);
  if (state.mode === 'store' && state.using) { c.fillStyle = COLORS.ink; c.font = `700 15px ${FONT}`; c.fillText(`つないでから ${fmt(state.ut, 0)} 秒`, W / 2, H * 0.12); }
}
const redraw = redrawer(draw);

function update() {
  const m = state.mode;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === m); b.disabled = lesson.lock && b.dataset.m !== m; });
  document.querySelectorAll('#loadSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.l === state.load); b.hidden = m === 'store' && b.dataset.l === 'motor'; });
  $('tRow').hidden = m !== 'store'; $('useBtn').hidden = m !== 'store'; $('dirBtn').hidden = m !== 'direct';
  $('sR').value = state.s; $('sV').textContent = `${fmt(state.s, 1)} 回/秒`; $('tR').value = state.T; $('tV').textContent = `${fmt(state.T, 0)} 秒`;
  $('useBtn').textContent = state.using ? '↺ もう一度ためる' : 'ためた電気でつける';
  const opts = m === 'direct' ? [['on', '光る・回る'], ['off', '光らない・回らない']] : [['bulb', '豆電球'], ['led', '発光ダイオード'], ['same', '同じ']];
  if ($('guess').dataset.m !== m) { $('guess').innerHTML = opts.map(([k, t]) => `<button class="btn" type="button" data-g="${k}">${t}</button>`).join('') + '<span class="result" id="guessRes"></span>'; $('guess').dataset.m = m; $('guess').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); })); }
  let key;
  if (m === 'direct') { $('guessLabel').textContent = `予想：この回し方で${LOAD[state.load][0]}は？`; key = output(genV()) !== 0 ? 'on' : 'off'; }
  else { $('guessLabel').textContent = '予想：同じだけためた電気で、長く光るのは？'; const b = onTime('bulb'), l = onTime('led'); key = Math.abs(b - l) < 0.5 ? 'same' : b > l ? 'bulb' : 'led'; }
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = state.guess ? (state.guess === key ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === key ? 'ok' : 'ng') : ''}`;
  if (m === 'direct') {
    const V = genV(), L = state.load;
    $('calc').innerHTML = `発電機の電圧：1.5 × ${fmt(state.s, 1)} ＝ ${fmt(Math.abs(V), 2)} V${state.rev ? '（逆向き）' : ''}<br><b></b>`;
    hideable($('calc').querySelector('b'), L === 'led' ? (V >= 1.8 ? '光る' : V <= -1.8 ? '向きが逆なので光らない' : '電圧が足りず光らない（1.8 V 以上いる）') : L === 'bulb' ? (output(V) ? `明るさ ${fmt(output(V) * 100, 0)}%` : '電圧が小さく光らない') : output(V) ? `${V > 0 ? '正' : '逆'}向きに回る（速さ ${fmt(Math.abs(output(V)) * 100, 0)}%）` : '回らない', hidden());
  } else {
    $('calc').innerHTML = `ためた電圧：${fmt(capV(), 2)} V（${fmt(state.s, 1)} 回/秒で ${fmt(state.T, 0)} 秒）<br>光る時間：<b></b>`;
    hideable($('calc').querySelector('b'), `豆電球 約 ${fmt(onTime('bulb'), 0)} 秒、発光ダイオード 約 ${fmt(onTime('led'), 0)} 秒`, hidden());
  }
  redraw();
}
let last = performance.now();
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (state.mode === 'direct') state.crank += dt * state.s * Math.PI * 2 * (state.rev ? -1 : 1);
  if (state.using) { state.ut += dt * 8; if (Math.floor(state.ut) !== Math.floor(state.ut - dt * 8)) update(); }
  const V = hidden() ? 0 : nowV(); if (state.load === 'motor') state.ang += dt * output(V) * 20;
  redraw(); requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; if (state.mode === 'store' && state.load === 'motor') state.load = 'bulb'; state.using = false; state.guess = null; update(); }));
document.querySelectorAll('#loadSeg button').forEach((b) => b.addEventListener('click', () => { state.load = b.dataset.l; state.using = false; if (state.mode === 'direct') state.guess = null; update(); }));
$('dirBtn').addEventListener('click', () => { state.rev = !state.rev; state.guess = null; update(); });
$('sR').addEventListener('input', (e) => { state.s = Number(e.target.value); state.using = false; state.guess = null; update(); });
$('tR').addEventListener('input', (e) => { state.T = Number(e.target.value); state.using = false; state.guess = null; update(); });
$('useBtn').addEventListener('click', () => { state.using = !state.using; state.ut = 0; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('electricity-use', (v, { entered }) => {
  if (entered) {
    if (['direct', 'store'].includes(v.mode)) state.mode = v.mode;
    if (LOAD[v.load]) state.load = v.load;
    if (state.mode === 'store' && state.load === 'motor') state.load = 'bulb';
    if (num(v.speed) !== null) state.s = Math.max(0, Math.min(4, num(v.speed)));
    if (num(v.time) !== null) state.T = Math.max(0, Math.min(60, num(v.time)));
    if (typeof v.rev === 'boolean') state.rev = v.rev;
    state.using = false; state.guess = null;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
