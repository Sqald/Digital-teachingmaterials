'use strict';

/*
 * ゲームのすり抜けバグ（当たり判定）。弾を 1 コマごとに v/fps ずつ進め、その場の重なり・サブステップ・線分（スイープ）の 3 つの方法でかべとの当たりを本当に調べる。1,000 発は出発位置を乱数でずらして数える。
 */
const { $, canvas, seg, rng, loop, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const WX = 800, WALL = 520, BR = 4;
const state = { v: 3000, fps: 30, w: 10, sub: 4, mode: 'point', shot: null, many: null };
const lesson = { answer: 'show' };
const cv = $('cv');
// 1 発の結果：x0 から右へ進み、当たればそのコマ番号と位置、すり抜ければ null
function fire(x0) {
  const step = state.v / state.fps, a = WALL - BR, b = WALL + state.w + BR, pos = [x0]; let x = x0;
  for (let f = 1; f < 200 && x < WX + 40; f++) {
    const nx = x + step;
    if (state.mode === 'point' && nx >= a && nx <= b) { pos.push(nx); return { hit: true, f, pos, at: nx }; }
    if (state.mode === 'sub') { const n = state.sub; for (let k = 1; k <= n; k++) { const sx = x + (step * k) / n; if (sx >= a && sx <= b) { pos.push(nx); return { hit: true, f, pos, at: sx }; } } }
    if (state.mode === 'sweep' && x < b && nx >= a) { pos.push(nx); return { hit: true, f, pos, at: Math.max(a, x) }; }
    pos.push(nx); x = nx;
  }
  return { hit: false, pos };
}
const theory = () => { const step = state.v / state.fps, gap = state.w + 2 * BR, eff = state.mode === 'sub' ? step / state.sub : state.mode === 'sweep' ? 0 : step; return eff <= gap ? 1 : gap / eff; };
let anim = null;
function draw() {
  const { ctx, W, H } = canvas(cv), s = W / WX, y = H * 0.55;
  ctx.fillStyle = '#f2f6fb'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#5b6672'; ctx.fillRect(WALL * s, H * 0.12, state.w * s, H * 0.76);
  ctx.fillStyle = COLORS.ink; ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText(`かべ（${state.w} px）`, (WALL + state.w / 2) * s, 4);
  const sh = state.shot; if (!sh) return;
  const shown = anim ? Math.min(sh.pos.length, Math.floor(anim.f) + 1) : sh.pos.length;
  for (let i = 0; i < shown; i++) { const x = sh.pos[i], last = i === shown - 1; ctx.fillStyle = last ? (sh.hit && i === sh.pos.length - 1 ? '#c0392b' : COLORS.warm) : 'rgba(226,112,58,0.28)'; ctx.beginPath(); ctx.arc(x * s, y, Math.max(3, BR * s * 1.4), 0, 7); ctx.fill(); if (!last && state.mode === 'sweep') { ctx.strokeStyle = 'rgba(226,112,58,0.4)'; ctx.beginPath(); ctx.moveTo(x * s, y); ctx.lineTo(sh.pos[i + 1] * s, y); ctx.stroke(); } }
  if (!anim) { ctx.fillStyle = sh.hit ? '#c0392b' : '#b4471a'; ctx.font = '700 16px sans-serif'; ctx.fillText(sh.hit ? 'ヒット！' : 'すり抜けた！', sh.hit ? sh.at * s : Math.min(W - 50, sh.pos[sh.pos.length - 1] * s - 30), y + 16); }
}
const redraw = redrawer(draw);
const runner = loop((dt) => { if (!anim || !state.shot) { anim = null; return false; } anim.f += (dt / 1000) * state.fps * anim.slow; redraw(); if (anim.f >= state.shot.pos.length - 1) { anim = null; redraw(); render(); return false; } });
function render() {
  const hide = lesson.answer !== 'show', step = state.v / state.fps, gap = state.w + 2 * BR;
  [['v', 'vR', 'vV', (v) => `${v} px/秒`], ['fps', 'fpsR', 'fpsV', (v) => `${v} fps`], ['w', 'wR', 'wV', (v) => `${v} px`], ['sub', 'subR', 'subV', (v) => `${v} 回`]].forEach(([k, r, vv, f]) => { $(r).value = state[k]; $(vv).textContent = f(state[k]); });
  $('sStep').textContent = `${step.toFixed(1)} px`;
  $('sHit').textContent = hide ? '？' : state.many ? `${(state.many * 100).toFixed(1)}%` : '—';
  $('sHit').className = `v ${hide || !state.many ? '' : state.many > 0.999 ? 'good' : 'bad'}`;
  const th = theory();
  $('calc').innerHTML = `1 コマで進む ＝ ${state.v} ÷ ${state.fps} ＝ <b>${step.toFixed(1)} px</b><br>ぶつかる幅 ＝ かべ ${state.w} ＋ 弾 ${2 * BR} ＝ ${gap} px<br>${state.mode === 'point' ? `${step.toFixed(1)} ${step > gap ? '＞' : '≦'} ${gap} → ${step > gap ? 'すり抜けることがある' : '必ず当たる'}` : state.mode === 'sub' ? `分けると 1 回 ${(step / state.sub).toFixed(1)} px ${step / state.sub > gap ? '＞' : '≦'} ${gap}` : '通った線で調べるので、どんなに速くても当たる'}${hide ? '' : `<br>理論の当たる割合 ＝ ${th >= 1 ? '100%' : `${gap} ÷ ${(state.mode === 'sub' ? step / state.sub : step).toFixed(1)} ＝ ${(th * 100).toFixed(1)}%`}`}<br><span class="note">調べる回数：1 コマに ${state.mode === 'sub' ? state.sub : 1} 回</span>`;
  $('msg').innerHTML = state.shot && !anim ? (hide ? '当たったかな？' : state.shot.hit ? `<span class="pill ok">ヒット</span> ${state.shot.f} コマ目で当たった。` : '<span class="pill warn">すり抜け</span> かべの手前のコマと、向こうのコマしかない。') : '「1 発うつ」で、コマごとの弾の位置を見よう。';
  redraw();
}
let R = rng(4);
$('shootBtn').addEventListener('click', () => { state.shot = fire(40 + R() * (state.v / state.fps)); anim = { f: 0, slow: 0.25 }; runner.start(); render(); });
$('manyBtn').addEventListener('click', () => { const r2 = rng(99); let hit = 0; for (let i = 0; i < 1000; i++) if (fire(40 + r2() * (state.v / state.fps)).hit) hit++; state.many = hit / 1000; render(); });
const setMode = seg('modeSeg', (v) => { state.mode = v; state.many = null; render(); });
[['v', 'vR'], ['fps', 'fpsR'], ['w', 'wR'], ['sub', 'subR']].forEach(([k, r]) => $(r).addEventListener('input', (e) => { state[k] = Math.round(Number(e.target.value)); state.many = null; render(); }));
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('game-tunneling', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.mode) { state.mode = v.mode; setMode(v.mode); } ['v', 'fps', 'w', 'sub'].forEach((k) => { if (num(v[k])) state[k] = num(v[k]); }); state.many = null; state.shot = null; anim = null; }
  render();
});
