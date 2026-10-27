'use strict';

/*
 * 気柱の共鳴と開口端補正（物理基礎 (3) 音）
 * V ＝ 331.5 ＋ 0.6t、λ ＝ V/f、Δ ＝ 0.6r。共鳴の強さは、有効長 L ＋ Δ と λ/4 の奇数倍のずれから、ローレンツ型のピークとしてかいた目安。
 * 答えを隠すと、グラフは自分で記録した位置の点だけ（共鳴の曲線と L₁, L₂ の値を隠す）。メーターと管の中の定常波は見える（実験のかわり）。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { L: 0.1, f: 512, tc: 20, r: 1.5, marks: [] };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 1.2, ymin: 0, ymax: 1.1, pad: { l: 30, r: 10, t: 8, b: 22 } });
const V = () => 331.5 + 0.6 * state.tc;
const lam = () => V() / state.f;
const D = () => (0.6 * state.r) / 100;
function loud(L) { const q = lam() / 4, e = L + D(); let s = 0; for (let n = 0; n < 12; n++) { const Ln = (2 * n + 1) * q; const w = 0.006; s += 1 / (1 + ((e - Ln) / w) ** 2); } return Math.min(1, s * (0.25 + 0.75 / (1 + L))); }
const res = () => { const out = []; for (let n = 0; n < 12; n++) { const L = ((2 * n + 1) * lam()) / 4 - D(); if (L > 0.05 && L <= 1.2) out.push(L); } return out; };
const cv = $('tube'), ctx = cv.getContext('2d');
let phase = 0;
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, top = 40, sc = (H - top - 20) / 1.25, tw = 40, tx = W / 2 - tw / 2;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(80,160,230,0.45)'; ctx.fillRect(tx, top + state.L * sc, tw, H - 20 - (top + state.L * sc));
  ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(tx, top); ctx.lineTo(tx, H - 20); ctx.lineTo(tx + tw, H - 20); ctx.lineTo(tx + tw, top); ctx.stroke();
  // 定常波（変位の振幅：管口より Δ 上が腹、水面が節）
  const A = loud(state.L), k = (2 * Math.PI) / lam(), amp = tw * 0.45 * A, c = Math.cos(phase);
  ctx.strokeStyle = COLORS.red; ctx.lineWidth = 2; for (const sg of [1, -1]) { ctx.beginPath(); for (let y = 0; y <= state.L; y += 0.004) { const d = state.L - y, x = W / 2 + sg * amp * Math.sin(k * d) * c; y === 0 ? ctx.moveTo(x, top + y * sc) : ctx.lineTo(x, top + y * sc); } ctx.stroke(); }
  // おんさ
  ctx.fillStyle = '#8a97a8'; ctx.fillRect(W / 2 - 12, 4, 6, 24); ctx.fillRect(W / 2 + 6, 4, 6, 24); ctx.fillRect(W / 2 - 12, 26, 24, 6);
  ctx.fillStyle = '#5b6672'; ctx.font = `10px ${Plot.FONT}`; ctx.textAlign = 'right';
  for (let L = 0; L <= 1.2; L += 0.1) { ctx.fillRect(tx - 6, top + L * sc, 6, 1); ctx.fillText(`${fmt(L * 100, 0)}`, tx - 8, top + L * sc + 3); }
  ctx.textAlign = 'left'; ctx.fillText('cm', tx - 30, top - 6);
  // 音の大きさのメーター
  ctx.fillStyle = '#e6e9ed'; ctx.fillRect(W - 24, top, 12, H - top - 20); ctx.fillStyle = A > 0.6 ? COLORS.red : COLORS.warm; ctx.fillRect(W - 24, H - 20 - A * (H - top - 20), 12, A * (H - top - 20));
  ctx.fillStyle = '#5b6672'; ctx.textAlign = 'center'; ctx.fillText('音', W - 18, top - 6);
  // グラフ
  plane.begin(); plane.grid(); plane.axes({ ox: 0, oy: 0, xFormat: (v) => `${fmt(v * 100, 0)} cm`, yFormat: () => '' });
  if (!hidden) { plane.func(loud, { color: COLORS.main, width: 2.5, from: 0.05, to: 1.2 }); res().forEach((L, i) => plane.text(`L${'₁₂₃₄₅₆₇₈₉'[i]}`, L, loud(L), { dy: -8, align: 'center', size: 12, bold: true, color: COLORS.red, bg: false })); }
  state.marks.forEach((m) => plane.point(m[0], m[1], { r: 4, color: COLORS.second }));
  plane.segment(state.L, 0, state.L, 1.1, { color: COLORS.warm, width: 1.5, dash: [4, 4] });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', R = res(), l = lam();
  for (const [id, key, u, d] of [['lR', 'L', ' cm', 1], ['fR', 'f', ' Hz', 0], ['tcR', 'tc', '℃', 1], ['rR', 'r', ' cm', 1]]) { $(id).value = state[key]; $(id.replace('R', 'V')).textContent = (key === 'L' ? fmt(state.L * 100, 1) : fmt(state[key], d)) + u; $(id).disabled = lesson.lock && id !== 'lR'; }
  $('calc').innerHTML = `音速 V ＝ 331.5 ＋ 0.6 × ${fmt(state.tc, 1)} ＝ ${fmt(V(), 1)} m/s<br>波長 λ ＝ V/f ＝ <b></b><br>共鳴する位置：<span></span><br>開口端補正 Δ ＝ <i></i>`;
  hideable($('calc').querySelector('b'), `${fmt(l * 100, 2)} cm`, hidden);
  hideable($('calc').querySelector('span'), R.slice(0, 3).map((L, i) => `L${'₁₂₃'[i]} ＝ ${fmt(L * 100, 1)} cm`).join('、') + (R.length > 1 ? `<br>L₂ − L₁ ＝ ${fmt((R[1] - R[0]) * 100, 1)} cm ＝ λ/2 → V ＝ 2 × ${state.f} × ${fmt(R[1] - R[0], 4)} ＝ ${fmt(2 * state.f * (R[1] - R[0]), 1)} m/s` : ''), hidden);
  hideable($('calc').querySelector('i'), `0.6 × ${fmt(state.r, 1)} ＝ ${fmt(D() * 100, 2)} cm${R.length > 1 ? `（(L₂ − 3L₁)/2 ＝ ${fmt(((R[1] - 3 * R[0]) / 2) * 100, 2)} cm）` : ''}`, hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; phase += dt * 12; draw(); requestAnimationFrame(loop); }
$('markBtn').addEventListener('click', () => { state.marks.push([state.L, loud(state.L)]); update(); });
$('clearBtn').addEventListener('click', () => { state.marks = []; update(); });
for (const [id, key] of [['lR', 'L'], ['fR', 'f'], ['tcR', 'tc'], ['rR', 'r']]) $(id).addEventListener('input', (e) => { state[key] = Number(e.target.value); if (key !== 'L') state.marks = []; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('resonance-tube', (v, { entered }) => {
  if (entered) { for (const [k, key] of [['f', 'f'], ['temp', 'tc']]) { const x = Number(v[k]); if (v[k] !== null && v[k] !== '' && v[k] !== undefined && Number.isFinite(x)) state[key] = x; } state.marks = []; state.L = 0.05; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
