'use strict';

/*
 * セッケンと合成洗剤（化学 (4) 有機化合物と人間生活）
 * 分子のモデル：○（親水基）と線（疎水基）。濃さ 0.3（臨界ミセル濃度のめやす）までは水面にならび、それより多い分がミセルになる。
 * 硬水 ＋ セッケン：Ca²⁺ と結びついて白い沈殿になり、はたらく分子が減る（濃さを 0.4 減らす）。値は見せるためのめやす。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { det: 'soap', water: 'soft', c: 0.6, oil: true, rinse: 0, playing: false };
const lesson = { answer: 'show', lock: false };
const eff = () => Math.max(0, state.c - (state.det === 'soap' && state.water === 'hard' ? 0.4 : 0));
const cv = $('plane'), ctx = cv.getContext('2d');
function mol(x, y, ang, len = 22) { ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); for (let k = 1; k <= 5; k++) { const t = (k / 5) * len; ctx.lineTo(x + Math.cos(ang) * t + Math.sin(ang) * (k % 2 ? 2 : -2), y + Math.sin(ang) * t - Math.cos(ang) * (k % 2 ? 2 : -2)); } ctx.stroke(); ctx.fillStyle = '#1f7ad1'; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); }
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, surf = H * 0.15, e = eff();
  ctx.clearRect(0, 0, W, H); ctx.fillStyle = 'rgba(80,160,230,0.18)'; ctx.fillRect(0, surf, W, H - surf);
  ctx.fillStyle = '#5b6672'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText('空気', 8, 14); ctx.fillText('水', 8, surf + 14);
  // 水面の分子
  const nS = Math.round(Math.min(e, 0.3) / 0.3 * 18); for (let i = 0; i < nS; i++) mol(20 + (i * (W - 40)) / 18, surf + 2, -Math.PI / 2);
  // ミセル
  const nM = hidden ? 0 : Math.round(Math.max(0, e - 0.3) * 8);
  for (let m = 0; m < nM; m++) { const cx = W * (0.15 + 0.18 * (m % 4)), cy = surf + H * (0.25 + 0.2 * Math.floor(m / 4)); for (let k = 0; k < 10; k++) { const a = (2 * Math.PI * k) / 10; mol(cx + Math.cos(a) * 26, cy + Math.sin(a) * 26, a + Math.PI, 20); } }
  if (hidden && e > 0.3) { ctx.fillStyle = '#d0402b'; ctx.font = `700 15px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText('水の中で分子はどう集まる？', W / 2, H * 0.45); }
  // 布と油
  ctx.fillStyle = '#c9b48a'; ctx.fillRect(W * 0.6, H - 22, W * 0.36, 18);
  if (state.oil) { const lift = (!hidden && e > 0.3) ? state.rinse : 0, ox = W * 0.78, oy = H - 34 - lift * H * 0.35; ctx.fillStyle = '#e8c84a'; ctx.beginPath(); ctx.ellipse(ox, oy, 26 - lift * 8, 14 - lift * 2, 0, 0, 7); ctx.fill(); if (!hidden && e > 0.3) for (let k = 0; k < 12; k++) { const a = (2 * Math.PI * k) / 12; mol(ox + Math.cos(a) * 38, oy + Math.sin(a) * 26, a + Math.PI, 16); } ctx.fillStyle = '#5b6672'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText('油よごれ', ox, oy + 4); }
  // 硬水の沈殿
  if (state.water === 'hard' && state.det === 'soap' && state.c > 0) { ctx.fillStyle = 'rgba(255,255,255,0.95)'; for (let k = 0; k < 40 * Math.min(1, state.c / 0.4); k++) { ctx.beginPath(); ctx.arc(20 + ((k * 73) % (W * 0.5)), H - 10 - ((k * 31) % 30), 3, 0, 7); ctx.fill(); } if (!hidden) { ctx.fillStyle = '#5b6672'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText('白い沈殿（脂肪酸のカルシウム塩）', 20, H - 46); } }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', e = eff();
  document.querySelectorAll('#detSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.d === state.det); b.disabled = lesson.lock && b.dataset.d !== state.det; });
  document.querySelectorAll('#waterSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.w === state.water); b.disabled = lesson.lock && b.dataset.w !== state.water; });
  $('cR').value = state.c; $('cV').textContent = state.c < 0.05 ? 'なし' : state.c < 0.3 ? '少し' : 'ふつう〜多い'; $('oilChk').checked = state.oil;
  $('goBtn').textContent = state.playing ? '❚❚ 止める' : '▶ ゆすぐ';
  $('calc').innerHTML = `洗剤の分子：<b></b><br>油よごれ：<span></span><br>泡立ち：<i></i>`;
  hideable($('calc').querySelector('b'), e < 0.01 ? 'はたらく分子がない' : e <= 0.3 ? '水面にならぶ（親水基を水に、疎水基を空気に向ける）' : '水面にならび、残りはミセルをつくる', hidden);
  hideable($('calc').querySelector('span'), state.oil ? (e > 0.3 ? '疎水基に包まれて水の中へ（乳化）→ 落ちる' : '落ちにくい') : '－', hidden);
  hideable($('calc').querySelector('i'), state.det === 'soap' && state.water === 'hard' ? 'ほとんど泡立たない（Ca²⁺ と沈殿）' : e > 0.05 ? 'よく泡立つ' : '泡立たない', hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { state.rinse = Math.min(1, state.rinse + dt * 0.4); if (state.rinse >= 1) state.playing = false; draw(); } requestAnimationFrame(loop); }
$('goBtn').addEventListener('click', () => { state.playing = !state.playing; update(); });
$('resetBtn').addEventListener('click', () => { state.playing = false; state.rinse = 0; update(); });
document.querySelectorAll('#detSeg button').forEach((b) => b.addEventListener('click', () => { state.det = b.dataset.d; state.rinse = 0; update(); }));
document.querySelectorAll('#waterSeg button').forEach((b) => b.addEventListener('click', () => { state.water = b.dataset.w; state.rinse = 0; update(); }));
$('cR').addEventListener('input', (e) => { state.c = Number(e.target.value); state.rinse = 0; update(); });
$('oilChk').addEventListener('change', (e) => { state.oil = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('soap', (v, { entered }) => {
  if (entered) { if (v.detergent === 'soap' || v.detergent === 'syn') state.det = v.detergent; if (v.water === 'soft' || v.water === 'hard') state.water = v.water; const x = Number(v.c); if (v.c !== null && v.c !== '' && v.c !== undefined && Number.isFinite(x)) state.c = x; state.rinse = 0; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
