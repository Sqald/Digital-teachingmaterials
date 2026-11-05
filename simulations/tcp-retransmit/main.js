'use strict';

/*
 * データが欠けても届くわけ（情報Ⅰ (4)）。文字を 1 パケットずつ送る。TCP はパケットごとにタイマーを持ち、選択的に再送する。パケットは押すと消せる。
 */
const { $, canvas, seg, range, rng, loop, num, esc } = window.Kit;
const { hideable, redrawer, COLORS, FONT } = window.Plot;
const FLY = 1.6;
const state = { proto: 'tcp', text: 'インターネットは失敗をおぎなう', loss: 10, win: 3, to: 3, t: 0, pk: [], base: 0, sentAt: {}, acked: new Set(), got: {}, sent: 0, retr: 0, done: false, drops: [], next: 0, finishT: null, R: rng(3) };
const lesson = { answer: 'show' };
const cv = $('cv');
const chars = () => [...state.text];
function reset() { Object.assign(state, { t: 0, pk: [], sentAt: {}, acked: new Set(), got: {}, sent: 0, retr: 0, done: false, drops: [], next: 0, finishT: null, R: rng(3) }); }
function send(i, re) { state.pk.push({ k: 'data', i, t0: state.t, y: 0.08 + ((i % 9) / 9) * 0.82, lost: state.R() < state.loss / 100 ? 0.3 + state.R() * 0.5 : null }); state.sentAt[i] = state.t; state.sent++; if (re) state.retr++; }
function advance(dt) {
  state.t += dt; const n = chars().length;
  if (state.proto === 'udp') { if (state.next < n && (state.next === 0 || state.t - state.sentAt[state.next - 1] > 0.5)) { send(state.next, false); state.next++; } }
  else { const out = []; for (let i = 0; i < n; i++) if (!state.acked.has(i)) out.push(i); out.slice(0, state.win).forEach((i) => { if (state.sentAt[i] === undefined) send(i, false); else if (state.t - state.sentAt[i] > state.to) send(i, true); }); }
  const born = []; state.pk = state.pk.filter((p) => { const f = (state.t - p.t0) / FLY; if (p.lost !== null && f > p.lost) { state.drops.push({ x: p.k === 'data' ? p.lost : 1 - p.lost, y: p.y, t: state.t }); return false; } if (f < 1) return true; if (p.k === 'data') { state.got[p.i] = chars()[p.i]; if (state.proto === 'tcp') born.push({ k: 'ack', i: p.i, t0: state.t, y: p.y, lost: state.R() < state.loss / 100 ? 0.3 + state.R() * 0.5 : null }); } else state.acked.add(p.i); return false; }); state.pk.push(...born);
  const fin = state.proto === 'tcp' ? state.acked.size === n : state.next === n && !state.pk.length; if (fin && !state.done) { state.done = true; state.finishT = state.t; }
}
const geoX = (W) => [90, W - 90];
function draw() {
  const { ctx, W, H } = canvas(cv), [xa, xb] = geoX(W);
  ctx.fillStyle = COLORS.ink; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('送る側', 42, 14); ctx.fillText('受ける側', W - 42, 14);
  ctx.strokeStyle = '#c9ced4'; ctx.lineWidth = 2; ctx.strokeRect(xa, 26, xb - xa, H - 32); ctx.lineWidth = 1;
  const n = chars(), rows = Math.max(1, Math.floor((H - 30) / 22)); n.forEach((c, i) => { const col = Math.floor(i / rows), y = 28 + (i % rows) * 22, st = state.acked.has(i) ? '#a8dcc0' : state.sentAt[i] !== undefined ? '#fff3b8' : '#eef1f4'; ctx.fillStyle = st; ctx.fillRect(4 + col * 30, y, 28, 20); ctx.fillStyle = COLORS.ink; ctx.font = `12px ${FONT}`; ctx.fillText(c, 18 + col * 30, y + 10); const g = state.got[i]; ctx.fillStyle = g ? '#bcd6ef' : '#fff'; ctx.strokeStyle = '#dfe3e8'; ctx.fillRect(W - 34 - col * 30, y, 28, 20); ctx.strokeRect(W - 34 - col * 30, y, 28, 20); if (g) { ctx.fillStyle = COLORS.ink; ctx.fillText(g, W - 20 - col * 30, y + 10); } });
  state.pk.forEach((p) => { const f = Math.min(1, (state.t - p.t0) / FLY), x = p.k === 'data' ? xa + f * (xb - xa) : xb - f * (xb - xa), y = 30 + p.y * (H - 44); p.px = x; p.py = y; ctx.fillStyle = p.k === 'data' ? COLORS.main : COLORS.second; ctx.beginPath(); ctx.roundRect(x - 14, y - 11, 28, 22, 5); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = `700 11px ${FONT}`; ctx.fillText(p.k === 'data' ? chars()[p.i] : `A${p.i}`, x, y); });
  state.drops = state.drops.filter((d) => state.t - d.t < 1.2); state.drops.forEach((d) => { ctx.fillStyle = COLORS.red; ctx.font = `700 22px ${FONT}`; ctx.fillText('×', xa + d.x * (xb - xa), 30 + d.y * (H - 44)); });
}
const redraw = redrawer(draw);
function update() {
  $('lossR').value = state.loss; $('lossV').textContent = `${state.loss}%`; $('winR').value = state.win; $('winV').textContent = `${state.win} 個`; $('toR').value = state.to; $('toV').textContent = `${state.to} 秒`;
  if (document.activeElement !== $('msg')) $('msg').value = state.text;
  const n = chars(), got = Object.keys(state.got).length;
  $('recv').innerHTML = n.map((c, i) => (state.got[i] ? esc(state.got[i]) : '<span style="color:#d0402b">▢</span>')).join('');
  $('sent').textContent = `${state.sent} 個`; $('retr').textContent = `${state.retr} 個`; $('time').textContent = `${(state.finishT ?? state.t).toFixed(1)} 秒`; $('rate').textContent = `${Math.round((got / (n.length || 1)) * 100)}%`;
  redraw();
}
const looper = loop((dt) => { advance(dt / 1000); update(); if (state.done) { $('playBtn').textContent = '▶ 送信開始'; return false; } return true; });
const stop = () => { looper.stop(); $('playBtn').textContent = '▶ 送信開始'; };
$('playBtn').addEventListener('click', () => { if (looper.running) stop(); else { if (state.done) reset(); looper.start(); $('playBtn').textContent = '⏸ 止める'; } });
$('resetBtn').addEventListener('click', () => { stop(); reset(); update(); });
const setP = seg('protoSeg', (v) => { state.proto = v; stop(); reset(); update(); });
$('msg').addEventListener('input', (e) => { state.text = e.target.value.slice(0, 40) || '…'; stop(); reset(); update(); });
range('lossR', (v) => { state.loss = Math.round(v); update(); }); range('winR', (v) => { state.win = Math.round(v); update(); }); range('toR', (v) => { state.to = v; update(); });
cv.addEventListener('pointerdown', (e) => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, W = r.width, H = r.height, [xa, xb] = geoX(W); let b = -1, bd = 24; state.pk.forEach((p, i) => { const f = Math.min(1, (state.t - p.t0) / FLY), px = p.k === 'data' ? xa + f * (xb - xa) : xb - f * (xb - xa), py = 30 + p.y * (H - 44), d = Math.hypot(px - x, py - y); if (d < bd) { bd = d; b = i; } }); if (b >= 0) { const p = state.pk[b], f = (state.t - p.t0) / FLY; state.drops.push({ x: p.k === 'data' ? f : 1 - f, y: p.y, t: state.t }); state.pk.splice(b, 1); update(); } });
new ResizeObserver(redraw).observe(cv);
reset(); update();
window.Steps.init('tcp-retransmit', (v, { entered }) => {
  if (entered) { stop(); if (v.proto) { state.proto = v.proto; setP(v.proto); } for (const k of ['loss', 'win', 'to']) if (num(v[k]) !== null) state[k] = num(v[k]); if (v.text) state.text = String(v.text); reset(); update(); }
});
