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
 * 負の数の表し方（2 の補数）とあふれ（情報Ⅰ (3)）
 * n ビットの 2ⁿ この値を円にならべる（上が 0000、時計まわりに +1）。A から B 歩（B が負なら反時計まわり）進むアニメーション。
 * 補数モードでは A のビット反転 → +1 の 2 段階を見せる。
 */

const state = { n: 4, a: 5, b: 4, mode: 'add', signed: true, t: 0, playing: false, cstep: 0 };
const lesson = { answer: 'show', lock: false };
const M = () => 2 ** state.n, lo = () => (state.signed ? -(2 ** (state.n - 1)) : 0), hi = () => (state.signed ? 2 ** (state.n - 1) - 1 : M() - 1);
const bstr = (u) => (((u % M()) + M()) % M()).toString(2).padStart(state.n, '0');
const sv = (u) => { u = ((u % M()) + M()) % M(); return state.signed && u >= M() / 2 ? u - M() : u; };
function draw() {
  const [W, H] = setup(), m = M(), cx = W * 0.5, cy = H * 0.5, R = Math.min(W, H) * 0.36, ang = (u) => -Math.PI / 2 + (u / m) * 2 * Math.PI;
  ctx.strokeStyle = '#d9dee3'; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();
  if (state.signed) { ctx.strokeStyle = 'rgba(31,122,209,0.35)'; ctx.beginPath(); ctx.arc(cx, cy, R, ang(m / 2) - Math.PI / m, ang(m) - Math.PI / m); ctx.stroke(); }
  // あふれの境目
  const edge = state.signed ? m / 2 : 0, ea = ang(edge) - Math.PI / m; ctx.strokeStyle = COLORS.red; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx + (R - 22) * Math.cos(ea), cy + (R - 22) * Math.sin(ea)); ctx.lineTo(cx + (R + 22) * Math.cos(ea), cy + (R + 22) * Math.sin(ea)); ctx.stroke();
  for (let u = 0; u < m; u++) { const a = ang(u), x = cx + R * Math.cos(a), y = cy + R * Math.sin(a); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, m > 16 ? 5 : 7, 0, 7); ctx.fill(); ctx.stroke();
    ctx.font = `${m > 16 ? 9 : 11}px ui-monospace, monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#1f2933'; ctx.fillText(bstr(u), cx + (R + (m > 16 ? 30 : 36)) * Math.cos(a), cy + (R + (m > 16 ? 30 : 36)) * Math.sin(a)); ctx.fillStyle = sv(u) < 0 ? COLORS.main : '#5b6672'; ctx.font = `700 ${m > 16 ? 10 : 12}px ${FONT}`; ctx.fillText(String(sv(u)), cx + (R - 26) * Math.cos(a), cy + (R - 26) * Math.sin(a)); ctx.textBaseline = 'alphabetic'; }
  const ua = ((state.a % m) + m) % m;
  if (state.mode === 'add') {
    const steps = state.b * state.t; ctx.strokeStyle = COLORS.red; ctx.lineWidth = 5; ctx.beginPath(); if (steps >= 0) ctx.arc(cx, cy, R, ang(ua), ang(ua + steps)); else ctx.arc(cx, cy, R, ang(ua + steps), ang(ua)); ctx.stroke();
    const p = ang(ua + steps); ctx.fillStyle = COLORS.red; ctx.beginPath(); ctx.arc(cx + R * Math.cos(p), cy + R * Math.sin(p), 10, 0, 7); ctx.fill();
    ctx.fillStyle = '#1f2933'; ctx.beginPath(); ctx.arc(cx + R * Math.cos(ang(ua)), cy + R * Math.sin(ang(ua)), 6, 0, 7); ctx.fill();
  } else { ctx.fillStyle = COLORS.red; const p = ang(ua); ctx.beginPath(); ctx.arc(cx + R * Math.cos(p), cy + R * Math.sin(p), 9, 0, 7); ctx.fill(); if (state.cstep >= 2) { const q = ang(m - ua); ctx.fillStyle = COLORS.main; ctx.beginPath(); ctx.arc(cx + R * Math.cos(q), cy + R * Math.sin(q), 9, 0, 7); ctx.fill(); } }
  ctx.fillStyle = '#1f2933'; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(state.signed ? `${lo()}〜${hi()}（青は負の数）` : `0〜${hi()}`, cx, cy + 4);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', m = M(), { a, b } = state, ua = ((a % m) + m) % m, ub = ((b % m) + m) % m, sum = a + b, wrapped = sv(ua + ub), over = sum < lo() || sum > hi();
  $('nR').value = state.n; $('nV').textContent = state.n; $('aR').min = $('bR').min = lo(); $('aR').max = $('bR').max = hi(); $('aR').value = a; $('aV').textContent = a; $('bR').value = b; $('bV').textContent = b; $('signChk').checked = state.signed; $('modeSel').value = state.mode; $('bRow').hidden = state.mode !== 'add';
  $('nR').disabled = $('modeSel').disabled = lesson.lock; $('goBtn').textContent = state.mode === 'add' ? (state.playing ? '❚❚ とめる' : '▶ 計算する') : ['① ビットを反転', '② 1 をたす', '↺ はじめから'][state.cstep];
  if (state.mode === 'add') {
    $('calc').innerHTML = `${a} ＋ (${b})<br>ビットで：${bstr(ua)} ＋ ${bstr(ub)}<br>結果：<b></b>`;
    hideable($('calc').querySelector('b'), `${(ua + ub).toString(2).padStart(state.n, '0')}${ua + ub >= m ? `（${state.n + 1} けた目の 1 はすてる）` : ''} → ${bstr(ua + ub)} ＝ ${wrapped}${over ? `<br><span style="color:#d0402b">オーバーフロー！ 本当の答え ${sum} は ${lo()}〜${hi()} に入らない</span>` : ''}`, hidden && state.t < 1);
  } else {
    const inv = bstr(m - 1 - ua);
    $('calc').innerHTML = `A ＝ ${a}：${bstr(ua)}<br>① 反転：<b></b><br>② ＋1：<i></i>`;
    hideable($('calc').querySelector('b'), inv, hidden && state.cstep < 1); hideable($('calc').querySelector('i'), `${inv} ＋ 1 ＝ ${bstr(m - ua)} → ${sv(m - ua)}${a === lo() && state.signed ? '（いちばん小さい数は、補数をとっても自分にもどる）' : `（−${a} になった）`}`, hidden && state.cstep < 2);
  }
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { state.t = Math.min(1, state.t + dt / Math.max(0.6, Math.abs(state.b) * 0.25)); if (state.t >= 1) state.playing = false; update(); } requestAnimationFrame(loop); }
const clampAB = () => { state.a = Math.max(lo(), Math.min(hi(), state.a)); state.b = Math.max(lo(), Math.min(hi(), state.b)); };
slider('nR', 'n', state, () => { clampAB(); state.t = 0; update(); }, Math.round); slider('aR', 'a', state, () => { state.t = 0; state.cstep = 0; update(); }, Math.round); slider('bR', 'b', state, () => { state.t = 0; update(); }, Math.round);
$('signChk').addEventListener('change', (e) => { state.signed = e.target.checked; clampAB(); state.t = 0; update(); });
$('modeSel').addEventListener('change', (e) => { state.mode = e.target.value; state.t = 0; state.cstep = 0; update(); });
$('goBtn').addEventListener('click', () => { if (state.mode === 'add') { if (!state.playing && state.t >= 1) state.t = 0; state.playing = !state.playing; } else state.cstep = (state.cstep + 1) % 3; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('twos-complement', (v, { entered }) => {
  if (entered) { if (v.mode === 'add' || v.mode === 'comp') state.mode = v.mode; if (num(v.bits) !== null) state.n = Math.max(3, Math.min(5, Math.round(num(v.bits)))); if (v.signed !== undefined && v.signed !== null) state.signed = !!v.signed; if (num(v.a) !== null) state.a = Math.round(num(v.a)); if (num(v.b) !== null) state.b = Math.round(num(v.b)); clampAB(); state.t = 0; state.cstep = 0; state.playing = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
