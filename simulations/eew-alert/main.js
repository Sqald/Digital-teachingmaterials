'use strict';

/*
 * 緊急地震速報が間に合うしくみ（通信）。P 波 7 km/秒・S 波 4 km/秒で、震源からの距離（深さを含む）で到着時刻を計算する。一番近い地震計が P 波を見つけた時刻＋計算の時間＋通信の時間で速報が届くとし、猶予と間に合わない範囲を本当に計算する。
 */
const { $, canvas, loop, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const VP = 7, VS = 4, WX = 300, WY = 200;
const state = { ep: [100, 100], you: [180, 100], h: 10, grid: 20, proc: 4, comm: 1, t: 0, play: false };
const lesson = { answer: 'show' };
const cv = $('cv');
const stations = () => { const S = []; for (let x = state.grid / 2; x < WX; x += state.grid) for (let y = state.grid / 2; y < WY; y += state.grid) S.push([x, y]); return S; };
const hyp = (p) => Math.sqrt((p[0] - state.ep[0]) ** 2 + (p[1] - state.ep[1]) ** 2 + state.h ** 2);
function calc() {
  const S = stations(); let best = S[0], bd = Infinity; S.forEach((s) => { const d = hyp(s); if (d < bd) { bd = d; best = s; } });
  const tP0 = bd / VP, tA = tP0 + state.proc + state.comm, dy = hyp(state.you), tS = dy / VS, tPy = dy / VP;
  const blind = Math.sqrt(Math.max(0, (VS * tA) ** 2 - state.h ** 2));
  return { best, bd, tP0, tA, dy, tS, tPy, grace: tS - tA, blind };
}
let view = null, drag = null;
function draw() {
  const { ctx, W, H } = canvas(cv), s = Math.min(W / WX, H / WY), ox = (W - WX * s) / 2, oy = (H - WY * s) / 2, X = (x) => ox + x * s, Y = (y) => oy + y * s; view = { s, ox, oy };
  const K = calc(), hide = lesson.answer !== 'show', t = state.t;
  ctx.fillStyle = '#eef4ea'; ctx.fillRect(ox, oy, WX * s, WY * s);
  ctx.strokeStyle = '#dfe6dc'; for (let g = 0; g <= WX; g += 50) { ctx.beginPath(); ctx.moveTo(X(g), Y(0)); ctx.lineTo(X(g), Y(WY)); ctx.stroke(); } for (let g = 0; g <= WY; g += 50) { ctx.beginPath(); ctx.moveTo(X(0), Y(g)); ctx.lineTo(X(WX), Y(g)); ctx.stroke(); }
  if (!hide) { ctx.fillStyle = 'rgba(192,57,43,0.12)'; ctx.beginPath(); ctx.arc(X(state.ep[0]), Y(state.ep[1]), K.blind * s, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(192,57,43,0.6)'; ctx.setLineDash([5, 4]); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#b4471a'; ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(`間に合わない範囲（半径 ${Math.round(K.blind)} km）`, X(state.ep[0]), Y(state.ep[1]) - K.blind * s - 6); }
  stations().forEach(([x, y]) => { const hit = t >= hyp([x, y]) / VP; ctx.fillStyle = hit ? '#e2703a' : '#5b6672'; ctx.beginPath(); ctx.moveTo(X(x), Y(y) - 4); ctx.lineTo(X(x) + 4, Y(y) + 3); ctx.lineTo(X(x) - 4, Y(y) + 3); ctx.fill(); });
  const ring = (v, c) => { const d2 = (v * t) ** 2 - state.h ** 2; if (d2 <= 0) return; ctx.strokeStyle = c; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(X(state.ep[0]), Y(state.ep[1]), Math.sqrt(d2) * s, 0, 7); ctx.stroke(); ctx.lineWidth = 1; };
  ring(VP, '#1f7ad1'); ring(VS, '#c0392b');
  const [ex, ey] = state.ep; ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X(ex) - 7, Y(ey) - 7); ctx.lineTo(X(ex) + 7, Y(ey) + 7); ctx.moveTo(X(ex) + 7, Y(ey) - 7); ctx.lineTo(X(ex) - 7, Y(ey) + 7); ctx.stroke(); ctx.lineWidth = 1;
  const [bx, by] = K.best; ctx.strokeStyle = '#e2703a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X(bx), Y(by), 8, 0, 7); ctx.stroke(); ctx.lineWidth = 1;
  const [ux, uy] = state.you, alerted = t >= K.tA; ctx.fillStyle = alerted ? '#e2703a' : '#8e44ad'; ctx.font = '22px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('★', X(ux), Y(uy));
  ctx.font = '700 11px sans-serif'; ctx.fillStyle = COLORS.ink; ctx.fillText(alerted ? '速報が届いた！' : 'あなた', X(ux), Y(uy) + 16);
  ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.font = '11px sans-serif'; ctx.fillStyle = '#5b6672'; ctx.fillText(`目もり 50 km ・ ${t.toFixed(1)} 秒`, X(0) + 4, Y(0) + 4);
}
const redraw = redrawer(draw);
const anim = loop((dt) => { state.t = Math.min(60, state.t + (dt / 1000) * 2); render(); if (state.t >= 60) { state.play = false; $('playBtn').textContent = '地震を起こす'; return false; } });
function render() {
  const hide = lesson.answer !== 'show', K = calc(), t = state.t;
  $('tR').value = state.t; $('tV').textContent = `${state.t.toFixed(1)} 秒`;
  [['h', 'hR', 'hV', 'km'], ['grid', 'gR', 'gV', 'km'], ['proc', 'pR', 'pV', '秒'], ['comm', 'cR', 'cV', '秒']].forEach(([k, r, v, u]) => { $(r).value = state[k]; $(v).textContent = `${k === 'proc' || k === 'comm' ? state[k].toFixed(1) : state[k]} ${u}`; });
  $('sA').textContent = hide ? '？' : `${K.tA.toFixed(1)} 秒後`; $('sS').textContent = hide ? '？' : `${K.tS.toFixed(1)} 秒後`;
  $('sG').textContent = hide ? '？' : K.grace >= 0 ? `${K.grace.toFixed(1)} 秒` : '間に合わない'; $('sG').className = `v ${hide ? '' : K.grace >= 0 ? 'good' : 'bad'}`;
  $('calc').innerHTML = hide ? '予想してから開こう。' : `一番近い地震計まで ${K.bd.toFixed(1)} km → P 波が着く ${K.bd.toFixed(1)} ÷ ${VP} ＝ ${K.tP0.toFixed(2)} 秒<br>速報が届く ＝ ${K.tP0.toFixed(2)} ＋ 計算 ${state.proc.toFixed(1)} ＋ 通信 ${state.comm.toFixed(1)} ＝ <b>${K.tA.toFixed(2)} 秒</b><br>あなたまで ${K.dy.toFixed(1)} km → S 波 ${K.dy.toFixed(1)} ÷ ${VS} ＝ <b>${K.tS.toFixed(2)} 秒</b><br>猶予 ＝ ${K.tS.toFixed(2)} − ${K.tA.toFixed(2)} ＝ <b>${K.grace.toFixed(2)} 秒</b><br><span class="note">距離は深さもふくめた震源からの距離（√(横² ＋ 深さ²)）</span>`;
  const ev = [[K.tPy, 'P 波（小さなゆれ）が来る'], [K.tA, '速報が届く'], [K.tS, 'S 波（大きなゆれ）が来る']].sort((a, b) => a[0] - b[0]);
  $('msg').innerHTML = hide ? '★ の所で何が起きる？' : `★ の所：${ev.map(([tt, n]) => `${t >= tt ? '✓' : '　'} ${tt.toFixed(1)} 秒 ${n}`).join('<br>')}`;
  redraw();
}
const toW = (e) => { const r = cv.getBoundingClientRect(); return [Math.max(0, Math.min(WX, (e.clientX - r.left - view.ox) / view.s)), Math.max(0, Math.min(WY, (e.clientY - r.top - view.oy) / view.s))]; };
cv.addEventListener('pointerdown', (e) => { if (!view) return; const p = toW(e), d = (q) => Math.hypot(q[0] - p[0], q[1] - p[1]); drag = d(state.ep) < d(state.you) ? 'ep' : 'you'; state[drag] = p; cv.setPointerCapture?.(e.pointerId); render(); });
cv.addEventListener('pointermove', (e) => { if (drag) { state[drag] = toW(e); render(); } });
['pointerup', 'pointercancel'].forEach((t) => cv.addEventListener(t, () => { drag = null; }));
cv.style.touchAction = 'none';
$('playBtn').addEventListener('click', () => { if (anim.running) { anim.stop(); $('playBtn').textContent = '地震を起こす'; return; } if (state.t >= 60) state.t = 0; anim.start(); $('playBtn').textContent = '止める'; });
$('tR').addEventListener('input', (e) => { state.t = Number(e.target.value); render(); });
[['h', 'hR'], ['grid', 'gR'], ['proc', 'pR'], ['comm', 'cR']].forEach(([k, r]) => $(r).addEventListener('input', (e) => { state[k] = Number(e.target.value); render(); }));
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('eew-alert', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { ['h', 'grid', 'proc', 'comm'].forEach((k) => { if (num(v[k]) !== null) state[k] = num(v[k]); }); if (num(v.dist) !== null) state.you = [Math.min(WX, state.ep[0] + num(v.dist)), state.ep[1]]; if (num(v.t) !== null) state.t = num(v.t); }
  render();
});
