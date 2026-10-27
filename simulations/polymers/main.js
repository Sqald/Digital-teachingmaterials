'use strict';

/*
 * 高分子の合成（化学 (5) 高分子化合物）
 * くり返し単位の式量：PE 28、PP 42、PVC 62.5、PS 104、ナイロン 66 226、PET 192。両はしの原子は考えない。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const P = [
  { n: 'ポリエチレン', type: 'add', mono: 'エチレン CH₂＝CH₂', unit: '−CH₂−CH₂−', M: 28, side: '', col: '#7a8a9a', use: 'ポリ袋・容器' },
  { n: 'ポリプロピレン', type: 'add', mono: 'プロペン CH₂＝CH(CH₃)', unit: '−CH₂−CH(CH₃)−', M: 42, side: 'CH₃', col: '#2f9a4a', use: '容器・繊維' },
  { n: 'ポリ塩化ビニル', type: 'add', mono: '塩化ビニル CH₂＝CHCl', unit: '−CH₂−CHCl−', M: 62.5, side: 'Cl', col: '#1f7ad1', use: '水道管・電線のおおい' },
  { n: 'ポリスチレン', type: 'add', mono: 'スチレン CH₂＝CH(C₆H₅)', unit: '−CH₂−CH(C₆H₅)−', M: 104, side: '⬡', col: '#9a4ab0', use: '発泡スチロール' },
  { n: 'ナイロン 66', type: 'cond', mono: 'ヘキサメチレンジアミン ＋ アジピン酸', unit: '−NH−(CH₂)₆−NH−CO−(CH₂)₄−CO−', M: 226, side: '', col: '#e2703a', use: '繊維（衣服・ロープ）', loss: '2H₂O（アミド結合ができる）' },
  { n: 'ポリエチレンテレフタラート（PET）', type: 'cond', mono: 'エチレングリコール ＋ テレフタル酸', unit: '−O−(CH₂)₂−O−CO−C₆H₄−CO−', M: 192, side: '', col: '#c8a640', use: 'ペットボトル・繊維', loss: '2H₂O（エステル結合ができる）' },
];
const state = { p: 0, ln: 3, t: 0, playing: false };
const lesson = { answer: 'show', lock: false };
$('pSel').innerHTML = P.map((p, i) => `<option value="${i}">${p.n}（${p.type === 'add' ? '付加重合' : '縮合重合'}）</option>`).join('');
const cv = $('plane'), ctx = cv.getContext('2d');
function draw() {
  const hidden = lesson.answer !== 'show', p = P[state.p];
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height; ctx.clearRect(0, 0, W, H);
  const K = 10, linked = Math.round(state.t * (K - 1)), gap = (W - 60) / K;
  for (let i = 0; i < K; i++) {
    const inChain = i <= linked && state.t > 0, x = 30 + i * gap + gap / 2, y = inChain ? H * 0.42 : H * (0.18 + 0.5 * (((i * 37) % 10) / 10)), wob = inChain ? 0 : Math.sin(i * 2.3) * 10;
    if (p.type === 'add') {
      ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(x - 10, y + wob, 9, 0, 7); ctx.arc(x + 10, y + wob, 9, 0, 7); ctx.fill();
      ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 2, y + wob - 3); ctx.lineTo(x + 2, y + wob - 3); if (!inChain) { ctx.moveTo(x - 2, y + wob + 3); ctx.lineTo(x + 2, y + wob + 3); } ctx.stroke();
      if (p.side) { ctx.fillStyle = '#1f2933'; ctx.font = `10px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(p.side, x + 10, y + wob - 14); }
    } else {
      const a = i % 2 === 0; ctx.fillStyle = a ? p.col : '#5b6672'; ctx.fillRect(x - 16, y + wob - 9, 32, 18); ctx.fillStyle = '#fff'; ctx.font = `700 9px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(a ? (state.p === 4 ? 'NH₂…NH₂' : 'HO…OH') : 'HOOC…COOH', x, y + wob + 3);
      if (inChain && i > 0 && !hidden) { ctx.fillStyle = '#1f7ad1'; ctx.font = `10px ${Plot.FONT}`; ctx.fillText('H₂O', x - gap / 2, H * 0.42 + 32 + (i % 2) * 12); }
    }
    if (inChain && i < linked) { ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + (p.type === 'add' ? 19 : 16), H * 0.42); ctx.lineTo(x + gap - (p.type === 'add' ? 19 : 16), H * 0.42); ctx.stroke(); }
  }
  ctx.fillStyle = '#1f2933'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText(`モノマー：${p.mono}`, 10, H - 34); ctx.fillText(hidden ? 'くり返し単位：？' : `くり返し単位：${p.unit}`, 10, H - 14);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', p = P[state.p], n = Math.round(10 ** state.ln);
  $('pSel').value = state.p; $('pSel').disabled = lesson.lock; $('nR').value = state.ln; $('nV').textContent = n.toLocaleString(); $('goBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 重合させる';
  $('calc').innerHTML = `${p.n}（${p.type === 'add' ? '付加重合' : '縮合重合'}）<br>${p.type === 'cond' ? `とれる分子：${hidden ? '？' : p.loss}<br>` : ''}くり返し単位の式量：${p.M}<br>重合度 n ＝ ${n.toLocaleString()} のとき分子量：<b></b><br>使われ方：${p.use}`;
  hideable($('calc').querySelector('b'), `${p.M} × ${n.toLocaleString()} ＝ ${(p.M * n).toLocaleString()}`, hidden);
  redraw();
}
let last = 0;
function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.playing) { state.t = Math.min(1, state.t + dt * 0.3); if (state.t >= 1) state.playing = false; update(); } requestAnimationFrame(loop); }
$('pSel').addEventListener('change', (e) => { state.p = Number(e.target.value); state.t = 0; update(); });
$('nR').addEventListener('input', (e) => { state.ln = Number(e.target.value); update(); });
$('goBtn').addEventListener('click', () => { if (state.t >= 1) state.t = 0; state.playing = !state.playing; update(); });
$('resetBtn').addEventListener('click', () => { state.t = 0; state.playing = false; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('polymers', (v, { entered }) => {
  if (entered) { const x = Number(v.polymer); if (v.polymer !== null && v.polymer !== '' && v.polymer !== undefined && Number.isFinite(x)) state.p = Math.max(0, Math.min(P.length - 1, Math.round(x))); const n = Number(v.n); if (v.n !== null && v.n !== '' && v.n !== undefined && Number.isFinite(n) && n >= 1) state.ln = Math.log10(n); state.t = 0; state.playing = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
