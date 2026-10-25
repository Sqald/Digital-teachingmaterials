'use strict';

/*
 * ロケットの推進と運動量（物理 (1) 運動量）
 * 噴射：燃料を n 回に分け、1 回ごとに M v ＝ (M − Δm)(v ＋ Δv) ＋ Δm(v ＋ Δv − u) → Δv ＝ uΔm/M（u はロケットから見たガスの速さ）。
 *       n → ∞ で v ＝ u log(M₀/M₁)。重力や空気の抵抗は考えない（宇宙空間）。
 * 分裂：(m₁ ＋ m₂)v₀ ＝ m₁v₁ ＋ m₂v₂ → v₂。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { mode: 'rocket', M0: 100, f: 0.8, u: 2000, n: 4, shot: 0, x: 0, puffs: [], v0: 0, m1: 2, m2: 4, v1: -3, splitT: -1 };
const lesson = { answer: 'show', lock: false };
const gp = new Plane($('graph'), { equal: false, xmin: 0, xmax: 100, ymin: 0, ymax: 4000, pad: { l: 50, r: 10, t: 8, b: 22 } });
function steps() { const { M0, f, u, n } = state, dm = (M0 * f) / n, out = [{ m: 0, v: 0 }]; let M = M0, v = 0; for (let i = 0; i < n; i++) { v += (u * dm) / M; M -= dm; out.push({ m: (i + 1) * dm, v }); } return out; }
const ideal = () => state.u * Math.log(1 / (1 - state.f));
const v2 = () => ((state.m1 + state.m2) * state.v0 - state.m1 * state.v1) / state.m2;
const cv = $('scene'), ctx = cv.getContext('2d');
function drawScene() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height; ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,0.6)'; for (let i = 0; i < 40; i++) { const sx = ((i * 97 - state.x * 0.3) % W + W) % W, sy = (i * 53) % H; ctx.fillRect(sx, sy, 1.5, 1.5); }
  const hidden = lesson.answer !== 'show';
  if (state.mode === 'rocket') {
    const S = steps(), cur = S[state.shot], frac = 1 - (state.f * state.shot) / state.n;
    state.puffs.forEach((p) => { ctx.fillStyle = `rgba(255,${150 + p.life * 80},60,${p.life})`; ctx.beginPath(); ctx.arc(p.x, p.y, 4 + (1 - p.life) * 10, 0, 7); ctx.fill(); });
    const rx = W * 0.45, ry = H / 2, len = 110, fuel = (len - 30) * frac;
    ctx.fillStyle = '#d7dde4'; ctx.beginPath(); ctx.moveTo(rx + len / 2 + 25, ry); ctx.lineTo(rx + len / 2, ry - 18); ctx.lineTo(rx - len / 2, ry - 18); ctx.lineTo(rx - len / 2, ry + 18); ctx.lineTo(rx + len / 2, ry + 18); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e2703a'; ctx.fillRect(rx - len / 2 + 4, ry - 12, fuel, 24);
    ctx.fillStyle = '#fff'; ctx.font = `700 12px ${Plot.FONT}`; ctx.textAlign = 'left';
    ctx.fillText(`速さ ${hidden && state.shot === state.n ? '？' : fmt(cur.v, 0)} m/s`, 12, 20);
    ctx.fillText(`噴射 ${state.shot} / ${state.n} 回`, 12, 38);
    ctx.fillStyle = '#9fb3c8'; ctx.font = `11px ${Plot.FONT}`; ctx.fillText('オレンジ：残りの燃料', 12, H - 10);
  } else {
    const t = state.splitT, cx = W / 2, cy = H / 2, sc = 12;
    const box = (x, m, col, lab, v) => { const s = 14 + m * 3; ctx.fillStyle = col; ctx.fillRect(x - s / 2, cy - s / 2, s, s); ctx.fillStyle = '#fff'; ctx.font = `700 12px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(lab, x, cy + s / 2 + 14); if (v !== null && Math.abs(v) > 0.05) { ctx.strokeStyle = '#ffd34d'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, cy - s / 2 - 10); ctx.lineTo(x + v * sc, cy - s / 2 - 10); ctx.stroke(); ctx.fillStyle = '#ffd34d'; ctx.fillText(`${fmt(v, 2)} m/s`, x + v * sc / 2, cy - s / 2 - 16); } };
    if (t < 0) box(cx, state.m1 + state.m2, '#8a97a8', `${fmt(state.m1 + state.m2, 1)} kg`, state.v0);
    else {
      const b = v2(), x0 = cx + state.v0 * t * 20;
      box(cx + state.v1 * t * 20 - 12, state.m1, COLORS.main, `m₁ ${fmt(state.m1, 1)} kg`, state.v1);
      box(cx + (hidden ? state.v0 : b) * t * 20 + 12, state.m2, hidden ? '#8a97a8' : COLORS.red, `m₂ ${fmt(state.m2, 1)} kg`, hidden ? null : b);
      void x0;
    }
  }
}
function drawGraph() {
  if (state.mode !== 'rocket') return;
  const S = steps(), hidden = lesson.answer !== 'show', mf = state.M0 * state.f, vmax = Math.max(100, ideal() * 1.15);
  gp.setView({ xmin: 0, xmax: Math.max(1, mf) * 1.02, ymin: 0, ymax: vmax });
  gp.begin(); gp.grid(); gp.axes({ ox: 0, oy: 0 });
  if (!hidden) { gp.func((m) => state.u * Math.log(state.M0 / (state.M0 - m)), { color: COLORS.red, width: 2, dash: [6, 4], from: 0, to: mf }); }
  const pts = []; S.slice(0, state.shot + 1).forEach((p, i) => { if (i) pts.push([p.m, S[i - 1].v]); pts.push([p.m, p.v]); });
  if (pts.length > 1) gp.poly(pts, { color: COLORS.main, width: 3 });
  gp.point(S[state.shot].m, S[state.shot].v, { r: 5, color: COLORS.main });
}
function draw() { drawScene(); drawGraph(); }
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', rk = state.mode === 'rocket';
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('rocketCtl').hidden = !rk; $('splitCtl').hidden = rk; $('graphWrap').hidden = !rk;
  $('goBtn').textContent = rk ? (state.shot >= state.n ? '▶ もう一度' : '▶ 噴射する（1 回）') : '▶ 分裂させる';
  for (const [id, k, u, d] of [['m0R', 'M0', ' kg', 0], ['fR', 'f', '', 2], ['uR', 'u', ' m/s', 0], ['nR', 'n', ' 回', 0], ['v0R', 'v0', ' m/s', 1], ['m1R', 'm1', ' kg', 1], ['m2R', 'm2', ' kg', 1], ['v1R', 'v1', ' m/s', 1]]) { $(id).value = state[k]; $(id.replace('R', 'V')).textContent = (k === 'f' ? `${fmt(state.f * 100, 0)}％` : fmt(state[k], d) + u); $(id).disabled = lesson.lock && !['nR', 'v1R'].includes(id); }
  if (rk) {
    const S = steps(), dm = (state.M0 * state.f) / state.n, last = S[state.n].v;
    $('calc').innerHTML = `1 回に出す燃料 Δm ＝ ${fmt(dm, 2)} kg<br>1 回目：Δv ＝ ${fmt(state.u, 0)} × ${fmt(dm, 2)} ÷ ${fmt(state.M0, 0)} ＝ ${fmt(S[1].v, 1)} m/s<br>${state.n} 回噴射したあとの速さ：<b></b><br>細かく分けた極限 u log(M₀/M₁) ＝ <span></span>`;
    hideable($('calc').querySelector('b'), `${fmt(last, 1)} m/s`, hidden);
    hideable($('calc').querySelector('span'), `${fmt(state.u, 0)} × log(${fmt(1 / (1 - state.f), 3)}) ＝ ${fmt(ideal(), 1)} m/s`, hidden);
  } else {
    const M = state.m1 + state.m2;
    $('calc').innerHTML = `分裂前の運動量 ＝ ${fmt(M, 1)} × ${fmt(state.v0, 1)} ＝ ${fmt(M * state.v0, 2)} kg·m/s<br>m₁ の運動量 ＝ ${fmt(state.m1, 1)} × ${fmt(state.v1, 1)} ＝ ${fmt(state.m1 * state.v1, 2)}<br>m₂ の速度 v₂ ＝ <b></b>`;
    hideable($('calc').querySelector('b'), `(${fmt(M * state.v0, 2)} − ${fmt(state.m1 * state.v1, 2)}) ÷ ${fmt(state.m2, 1)} ＝ ${fmt(v2(), 3)} m/s`, hidden);
  }
  redraw();
}
let last = 0, boost = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (state.mode === 'rocket') {
    state.puffs.forEach((p) => { p.x -= 120 * dt; p.life -= dt * 0.8; }); state.puffs = state.puffs.filter((p) => p.life > 0);
    if (boost > 0) { boost -= dt; const r = cv.getBoundingClientRect(); for (let k = 0; k < 2; k++) state.puffs.push({ x: r.width * 0.45 - 60, y: r.height / 2 + (Math.random() - 0.5) * 20, life: 1 }); }
    state.x += (steps()[state.shot].v / 20) * dt; draw();
  } else if (state.splitT >= 0 && state.splitT < 4) { state.splitT += dt; draw(); }
  requestAnimationFrame(loop);
}
$('goBtn').addEventListener('click', () => {
  if (state.mode === 'rocket') { if (state.shot >= state.n) state.shot = 0; else { state.shot++; boost = 0.3; } }
  else state.splitT = 0;
  update();
});
$('resetBtn').addEventListener('click', () => { state.shot = 0; state.splitT = -1; state.puffs = []; update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
for (const [id, k] of [['m0R', 'M0'], ['fR', 'f'], ['uR', 'u'], ['nR', 'n'], ['v0R', 'v0'], ['m1R', 'm1'], ['m2R', 'm2'], ['v1R', 'v1']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.shot = Math.min(state.shot, state.n); if (['n', 'M0', 'f', 'u'].includes(k)) state.shot = 0; state.splitT = -1; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('rocket', (v, { entered }) => {
  if (entered) { if (v.mode === 'rocket' || v.mode === 'split') state.mode = v.mode; const n = Number(v.n); if (v.n !== null && v.n !== '' && v.n !== undefined && Number.isFinite(n)) state.n = Math.max(1, Math.min(100, Math.round(n))); state.shot = 0; state.splitT = -1; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
