'use strict';

/*
 * ハードディスクのアクセス時間。回転数・平均シーク時間・トラック容量・データの大きさから、1 回転の時間・平均回転待ち（半回転）・転送時間・平均アクセス時間を計算する。読みたい位置を乱数で決めて、ヘッドの移動と実際の回転待ちをアニメーションし、1,000 回ためした平均回転待ちが半回転に近づくことを確かめる。シークは「平均シーク × 移動距離 ÷ 平均の移動距離（1/3）」の簡単なモデル。
 */
const { $, canvas, rng, loop, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const state = { rpm: 6000, sk: 10, tr: 20, d: 4, ang: 0, head: 0.5, anim: null, R: rng(9), meas: null };
const lesson = { answer: 'show' };
const cv = $('cv');
const rot = () => 60000 / state.rpm, lat = () => rot() / 2, xfer = () => (state.d / state.tr) * rot();
function draw() {
  const { ctx, W, H } = canvas(cv), cx = W * 0.36, cy = H / 2, R = Math.min(W * 0.33, H * 0.45), r0 = R * 0.2, tr = (t) => r0 + t * (R - r0), A = state.anim;
  ctx.fillStyle = '#c4ccd4'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill(); for (let k = 1; k <= 8; k++) { ctx.strokeStyle = 'rgba(91,102,114,0.25)'; ctx.beginPath(); ctx.arc(cx, cy, tr(k / 8), 0, 7); ctx.stroke(); } ctx.fillStyle = '#5b6672'; ctx.beginPath(); ctx.arc(cx, cy, r0 * 0.6, 0, 7); ctx.fill();
  if (A) { const span = Math.min(2 * Math.PI * 0.95, (state.d / state.tr) * 2 * Math.PI), a0 = A.target + state.ang; ctx.strokeStyle = COLORS.warm; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(cx, cy, tr(A.track), a0, a0 + span); ctx.stroke(); ctx.lineWidth = 1; }
  const hr = tr(state.head), hx = cx, hy = cy - hr; ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(W * 0.92, cy - R * 1.05); ctx.lineTo(hx, hy); ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = COLORS.main; ctx.beginPath(); ctx.arc(hx, hy, 6, 0, 7); ctx.fill();
  if (A) { const lbl = { seek: 'シーク中', wait: '回転待ち', read: '転送中', done: '読み終わり' }[A.phase]; ctx.fillStyle = '#1f2933'; ctx.font = '700 14px sans-serif'; ctx.textAlign = 'left'; ctx.fillText(lbl, W * 0.72, H * 0.55); ctx.font = '12px sans-serif'; ctx.fillText(`経過 ${A.elapsed.toFixed(1)} ms`, W * 0.72, H * 0.55 + 20); }
}
const redraw = redrawer(draw);
// アニメーションは 1 ms を 60 ms に引きのばして見せる
const anim = loop((dt) => { const A = state.anim; if (!A) return false; const ms = dt / 60; A.elapsed += ms; const w = (2 * Math.PI) / rot();
  if (A.phase === 'seek') { const v = (1 / 3) / state.sk; const dir = Math.sign(A.track - state.head); state.head += dir * Math.min(Math.abs(A.track - state.head), v * ms); state.ang += w * ms; if (Math.abs(state.head - A.track) < 1e-6) { A.phase = 'wait'; A.tSeek = A.elapsed; } }
  else if (A.phase === 'wait') { state.ang += w * ms; const pos = ((A.target + state.ang) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI), need = (3 * Math.PI / 2 - pos + 2 * Math.PI) % (2 * Math.PI); if (need < w * ms * 1.01 || need > 2 * Math.PI - 0.02) { A.phase = 'read'; A.tWait = A.elapsed - A.tSeek; A.readLeft = xfer(); } }
  else if (A.phase === 'read') { state.ang += w * ms; A.readLeft -= ms; if (A.readLeft <= 0) { A.phase = 'done'; A.tRead = xfer(); say(`シーク ${A.tSeek.toFixed(1)} ms ＋ 回転待ち ${A.tWait.toFixed(1)} ms ＋ 転送 ${A.tRead.toFixed(1)} ms ＝ <b>${(A.tSeek + A.tWait + A.tRead).toFixed(1)} ms</b>`); redraw(); return false; } }
  redraw(); });
function say(t) { $('msg').innerHTML = t; }
function render() {
  const hide = lesson.answer !== 'show', total = state.sk + lat() + xfer();
  $('rpmR').value = state.rpm; $('rpmV').textContent = `${state.rpm.toLocaleString()} 回転/分`; $('skR').value = state.sk; $('skV').textContent = `${state.sk} ms`; $('trR').value = state.tr; $('trV').textContent = `${state.tr} KB`; $('dR').value = state.d; $('dV').textContent = `${state.d} KB`;
  $('sL').textContent = hide ? '？' : `${lat().toFixed(2)} ms`; $('sX').textContent = hide ? '？' : `${xfer().toFixed(2)} ms`; $('sA').textContent = hide ? '？' : `${total.toFixed(2)} ms`;
  $('calc').innerHTML = hide ? '計算してから開こう。' : `1 回転 ＝ 60,000 ms ÷ ${state.rpm.toLocaleString()} ＝ ${rot().toFixed(2)} ms<br>平均回転待ち ＝ ${rot().toFixed(2)} ÷ 2 ＝ ${lat().toFixed(2)} ms<br>転送 ＝ ${state.d} ÷ ${state.tr} × ${rot().toFixed(2)} ＝ ${xfer().toFixed(2)} ms<br>アクセス時間 ＝ ${state.sk} ＋ ${lat().toFixed(2)} ＋ ${xfer().toFixed(2)} ＝ <b>${total.toFixed(2)} ms</b>${state.meas ? `<br>1,000 回ためした平均の回転待ち：${state.meas.toFixed(2)} ms（計算 ${lat().toFixed(2)} ms）` : ''}`;
  redraw();
}
$('goBtn').addEventListener('click', () => { const R = state.R; state.anim = { track: 0.1 + R() * 0.85, target: R() * 2 * Math.PI, phase: 'seek', elapsed: 0 }; say('読みたいデータ（オレンジ）の位置を決めた。'); anim.start(); });
$('manyBtn').addEventListener('click', () => { const R = rng(77); let s = 0; for (let i = 0; i < 1000; i++) s += R() * rot(); state.meas = s / 1000; render(); });
[['rpm', 'rpmR'], ['sk', 'skR'], ['tr', 'trR'], ['d', 'dR']].forEach(([k, id]) => $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.meas = null; render(); }));
new ResizeObserver(redraw).observe(cv);
render(); say('「1 回読む」で、ヘッドの動きと待ち時間を見よう（ゆっくり再生）。');
window.Steps.init('disk-access', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { [['rpm', 'rpm'], ['sk', 'sk'], ['tr', 'tr'], ['d', 'd']].forEach(([k, o]) => { if (num(v[o])) state[k] = num(v[o]); }); state.meas = null; }
  render();
});
