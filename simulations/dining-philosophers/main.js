'use strict';

/*
 * 食事する哲学者とデッドロック。5 人・5 本のフォーク（2 値セマフォ）で、考える → 1 本目 → 2 本目 → 食べる → 返す を、決まった種の乱数で 1 歩ずつ本当にシミュレーションする。取り方は「左から」「番号の小さいほうから」「同時に 4 人まで（計数セマフォ）」。全員が待っていて誰も進めない状態をデッドロックとして見つける。押した哲学者を 1 歩進めることもできる。
 */
const { $, canvas, seg, rng, loop } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const N = 5;
const state = { m: 'naive', ph: [], fork: [], seats: 0, t: 0, eaten: 0, dead: false, log: [], R: null };
const lesson = { answer: 'show' };
const cv = $('cv');
function reset() { state.ph = Array.from({ length: N }, () => ({ s: 'think', hold: [], eat: 0, n: 0, sat: false })); state.fork = Array(N).fill(null); state.seats = 0; state.t = 0; state.eaten = 0; state.dead = false; state.log = []; state.R = rng(4); }
const L = (i) => i, Rf = (i) => (i + 1) % N;
const order = (i) => { if (state.m === 'order') { const a = L(i), b = Rf(i); return a < b ? [a, b] : [b, a]; } return [L(i), Rf(i)]; };
function log(t) { state.log.unshift(`${state.t}：${t}`); state.log.length = Math.min(state.log.length, 40); }
function act(i) {
  const p = state.ph[i], [f1, f2] = order(i);
  if (p.s === 'think') { if (state.m === 'seat' && !p.sat) { if (state.seats >= N - 1) { p.s = 'wseat'; log(`哲学者 ${i + 1}：席が空くのを待つ`); return false; } state.seats++; p.sat = true; } p.s = 'w1'; log(`哲学者 ${i + 1}：おなかがすいた`); return true; }
  if (p.s === 'wseat') { if (state.seats >= N - 1) return false; state.seats++; p.sat = true; p.s = 'w1'; log(`哲学者 ${i + 1}：席についた`); return true; }
  if (p.s === 'w1') { if (state.fork[f1] !== null) return false; state.fork[f1] = i; p.hold.push(f1); p.s = 'w2'; log(`哲学者 ${i + 1}：P(フォーク ${f1 + 1}) 取れた`); return true; }
  if (p.s === 'w2') { if (state.fork[f2] !== null) return false; state.fork[f2] = i; p.hold.push(f2); p.s = 'eat'; p.eat = 3; log(`哲学者 ${i + 1}：P(フォーク ${f2 + 1}) 取れた → 食べる`); return true; }
  if (p.s === 'eat') { p.eat--; if (p.eat > 0) return true; p.hold.forEach((f) => { state.fork[f] = null; }); log(`哲学者 ${i + 1}：食べ終わった。V(フォーク ${p.hold.map((f) => f + 1).join('・')}) 返す`); p.hold = []; p.s = 'think'; p.n++; state.eaten++; if (p.sat) { p.sat = false; state.seats--; } return true; }
  return false;
}
const canMove = (i) => { const p = state.ph[i], [f1, f2] = order(i); if (p.s === 'think' || p.s === 'eat') return true; if (p.s === 'wseat') return state.seats < N - 1; if (p.s === 'w1') return state.fork[f1] === null; if (p.s === 'w2') return state.fork[f2] === null; return false; };
function checkDead() { state.dead = state.ph.every((p) => p.s !== 'think' && p.s !== 'eat') && state.ph.every((_, i) => !canMove(i)); if (state.dead) log('<b>だれも進めない → デッドロック！</b>'); }
function tick() { if (state.dead) return false; const R = state.R; const cand = state.ph.map((_, i) => i).filter((i) => canMove(i) && (state.ph[i].s !== 'think' || R() < 0.6)); state.t++; if (cand.length) act(R.pick(cand)); checkDead(); return !state.dead; }
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', cx = W / 2, cy = H / 2, r = Math.min(W, H) * 0.3;
  ctx.fillStyle = '#f2e6d0'; ctx.strokeStyle = '#b08d62'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); ctx.stroke(); ctx.lineWidth = 1;
  const ang = (k) => -Math.PI / 2 + (k * 2 * Math.PI) / N;
  for (let f = 0; f < N; f++) { const a = ang(f + 0.5), owner = state.fork[f]; let x = cx + Math.cos(a) * r * 0.72, y = cy + Math.sin(a) * r * 0.72; if (owner !== null) { const pa = ang(owner); x = cx + Math.cos(pa) * r * 0.82 + Math.cos(a) * 10; y = cy + Math.sin(pa) * r * 0.82 + Math.sin(a) * 10; } ctx.strokeStyle = owner !== null ? '#1f2933' : '#5b6672'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * 12, y - Math.sin(a) * 12); ctx.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12); ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(`F${f + 1}`, cx + Math.cos(a) * r * 0.5, cy + Math.sin(a) * r * 0.5 + 3); }
  const COLS = { think: '#9aa5b1', wseat: '#d4a017', w1: '#e2703a', w2: '#c0392b', eat: '#23885b' }, LBL = { think: '考え中', wseat: '席待ち', w1: '1 本目待ち', w2: '2 本目待ち', eat: '食事中' };
  state.ph.forEach((p, i) => { const a = ang(i), x = cx + Math.cos(a) * (r + 30), y = cy + Math.sin(a) * (r + 30); ctx.fillStyle = COLS[p.s]; ctx.beginPath(); ctx.arc(x, y, 22, 0, 7); ctx.fill(); if (state.dead && !hide) { ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 3; ctx.stroke(); ctx.lineWidth = 1; } ctx.fillStyle = '#fff'; ctx.font = '700 14px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(i + 1, x, y + 5); ctx.fillStyle = '#1f2933'; ctx.font = '11px sans-serif'; ctx.fillText(LBL[p.s], x, y + (Math.sin(a) > 0.3 ? 36 : -28)); ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.fillText(`${p.n} 回`, x, y + (Math.sin(a) > 0.3 ? 48 : -40)); });
  if (state.dead && !hide) { ctx.fillStyle = '#c0392b'; ctx.font = '700 15px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('デッドロック', cx, cy + 5); }
}
const redraw = redrawer(draw);
const anim = loop(() => { const go = tick(); render(); if (!go || state.t > 2000) { $('runBtn').textContent = '自動で動かす'; return false; } });
function render() {
  const hide = lesson.answer !== 'show';
  $('sE').textContent = `${state.eaten} 回`; $('sT').textContent = `${state.t}`; $('sD').textContent = hide ? '？' : state.dead ? '起きた' : 'なし'; $('sD').className = `v ${hide ? '' : state.dead ? 'bad' : 'good'}`;
  $('log').innerHTML = state.log.join('<br>');
  $('calc').innerHTML = hide ? 'デッドロックは起きる？ 予想してから開こう。' : state.dead ? `全員が 1 本ずつ持って、となりの人のフォークを待っている（待ちの輪）<br>${state.ph.map((p, i) => `${i + 1} は F${order(i)[1] + 1} を待つ`).join('、')}` : `${state.m === 'naive' ? '今はたまたま止まっていないが、取り方しだいで止まる' : state.m === 'order' ? '必ず小さい番号から取るので、待ちの輪ができない' : '同時に座れるのは 4 人まで。フォーク 5 本なので、少なくとも 1 人は 2 本取れる'}`;
  redraw();
}
cv.addEventListener('pointerdown', (e) => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, W = r.width, H = r.height, rr = Math.min(W, H) * 0.3; const i = state.ph.findIndex((_, k) => { const a = -Math.PI / 2 + (k * 2 * Math.PI) / N; return Math.hypot(W / 2 + Math.cos(a) * (rr + 30) - x, H / 2 + Math.sin(a) * (rr + 30) - y) < 26; }); if (i < 0 || state.dead) return; state.t++; if (!act(i)) log(`哲学者 ${i + 1}：まだ取れない（待つ）`); checkDead(); render(); });
$('runBtn').addEventListener('click', () => { if (anim.running) { anim.stop(); $('runBtn').textContent = '自動で動かす'; } else { anim.start(); $('runBtn').textContent = '止める'; } });
$('stepBtn').addEventListener('click', () => { anim.stop(); $('runBtn').textContent = '自動で動かす'; tick(); render(); });
$('allLeftBtn').addEventListener('click', () => { anim.stop(); $('runBtn').textContent = '自動で動かす'; for (let i = 0; i < N; i++) { const p = state.ph[i]; if (p.s === 'think') act(i); } for (let i = 0; i < N; i++) { if (state.ph[i].s === 'w1' || state.ph[i].s === 'wseat') act(i); } state.t++; checkDead(); render(); });
$('resetBtn').addEventListener('click', () => { anim.stop(); $('runBtn').textContent = '自動で動かす'; reset(); render(); });
const setM = seg('mSeg', (v) => { state.m = v; anim.stop(); $('runBtn').textContent = '自動で動かす'; reset(); render(); });
new ResizeObserver(redraw).observe(cv);
reset(); render();
window.Steps.init('dining-philosophers', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { anim.stop(); $('runBtn').textContent = '自動で動かす'; if (v.m) { state.m = v.m; setM(v.m); } else reset(); if (v.go === 'left') $('allLeftBtn').click(); if (v.go === 'run') { for (let k = 0; k < 400 && tick(); k++); } }
  render();
});
