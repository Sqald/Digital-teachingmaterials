'use strict';

/*
 * 物質の分離（化学基礎 (1) 物質の探究）
 * 混合物ごとに正しい分離方法（1 つ）を決め、選んだ方法の結果を図と文で示す。クロマトグラフィーでは成分ごとの Rf 値（めやす）で点を動かす。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const METH = { filt: 'ろ過', evap: '蒸発・再結晶', dist: '蒸留', subl: '昇華法', ext: '抽出・分液', chrom: 'ペーパークロマトグラフィー' };
const MIX = [
  { n: '砂がまじった食塩水', ok: 'filt', res: { filt: 'ろ紙に砂が残り、ろ液は食塩水。', evap: '水がなくなると食塩と砂がまざったまま。', dist: '水は取り出せるが、砂と食塩はまざったまま。' } },
  { n: '食塩水（食塩を取り出したい）', ok: 'evap', res: { filt: '食塩はとけているので、ろ紙を通りぬけてしまう。', evap: '水を蒸発させると食塩の結晶が出る。', dist: '水と食塩に分かれる（食塩も残る）。でも水を取り出すのが目的の方法。' } },
  { n: '海水（真水がほしい）', ok: 'dist', res: { filt: '塩はとけているので通りぬける。', evap: '水は空気中に逃げてしまう。', dist: '水が沸とうして冷やされ、真水が集まる。' } },
  { n: 'ヨウ素と砂', ok: 'subl', res: { filt: 'ヨウ素は水にとけにくいので分けにくい。', subl: '加熱するとヨウ素だけが気体になり、冷やした所で固体にもどる。' } },
  { n: 'ヨウ素がとけた水（ヨウ素を取り出したい）', ok: 'ext', res: { ext: 'ヘキサンを加えてふると、ヨウ素がヘキサンの層に移る（紫色）。', filt: 'とけているので通りぬける。' } },
  { n: '水性ペンのインク（何色がまざっている？）', ok: 'chrom', res: { chrom: '色ごとに上がる速さがちがい、いくつかの色に分かれる。', filt: 'とけているので通りぬける。' } },
];
const INK = [['青', '#1f7ad1', 0.82], ['赤', '#d0402b', 0.55], ['黄', '#e8b830', 0.3]];
const state = { mix: 0, pick: null, t: 0.8 };
const lesson = { answer: 'show', lock: false };
$('mixSel').innerHTML = MIX.map((m, i) => `<option value="${i}">${m.n}</option>`).join('');
$('methods').innerHTML = Object.entries(METH).map(([k, v]) => `<button class="btn" type="button" data-k="${k}">${v}</button>`).join('');
const cv = $('plane'), ctx = cv.getContext('2d');
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, M = MIX[state.mix], k = state.pick; ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#1f2933'; ctx.font = `13px ${Plot.FONT}`; ctx.textAlign = 'center';
  if (!k) { ctx.fillText('方法をえらぶと、どうなるかが表示されます', W / 2, H / 2); return; }
  if (k === 'chrom') {
    const px = W * 0.4, pw = W * 0.2, top = H * 0.08, bot = H * 0.9, base = bot - 30, front = base - (base - top - 10) * state.t;
    ctx.fillStyle = '#fbfaf5'; ctx.fillRect(px, top, pw, bot - top); ctx.strokeStyle = '#c3cad2'; ctx.strokeRect(px, top, pw, bot - top);
    ctx.fillStyle = 'rgba(80,160,230,0.25)'; ctx.fillRect(px, front, pw, bot - front); ctx.fillStyle = 'rgba(80,160,230,0.5)'; ctx.fillRect(px - 20, bot - 18, pw + 40, 18);
    ctx.strokeStyle = '#9aa5b1'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(px, base); ctx.lineTo(px + pw, base); ctx.stroke(); ctx.setLineDash([]);
    const inkMix = M.ok === 'chrom';
    for (const [n, col, rf] of inkMix ? INK : [['インク', '#5b3a8a', 0]]) { const y = base - (base - front) * rf; ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(px + pw / 2, y, 7, 5, 0, 0, 7); ctx.fill(); if (!hidden && state.t > 0.2 && inkMix) { ctx.fillStyle = '#1f2933'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText(`${n}（Rf ${rf}）`, px + pw + 8, y + 4); } }
    ctx.fillStyle = '#5b6672'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'right'; ctx.fillText('溶媒の先端', px - 6, front + 4); ctx.fillText('はじめの点', px - 6, base + 4);
  } else {
    const ok = k === M.ok;
    ctx.fillStyle = ok ? 'rgba(35,136,91,0.12)' : 'rgba(208,64,43,0.08)'; ctx.fillRect(10, 10, W - 20, H - 20);
    ctx.fillStyle = '#1f2933'; ctx.font = `700 16px ${Plot.FONT}`; ctx.fillText(METH[k], W / 2, H * 0.3);
    ctx.font = `14px ${Plot.FONT}`; const msg = M.res[k] || 'この混合物を分けるのには向いていない。';
    ctx.fillText(msg, W / 2, H * 0.5);
    if (!hidden) { ctx.fillStyle = ok ? COLORS.second : COLORS.red; ctx.font = `700 22px ${Plot.FONT}`; ctx.fillText(ok ? '○ この方法で分けられる' : '× もっとよい方法がある', W / 2, H * 0.72); }
  }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', M = MIX[state.mix];
  $('mixSel').value = state.mix; $('mixSel').disabled = lesson.lock;
  document.querySelectorAll('#methods button').forEach((b) => b.classList.toggle('primary', b.dataset.k === state.pick));
  $('tRow').hidden = state.pick !== 'chrom'; $('tR').value = state.t; $('tV').textContent = fmt(state.t, 2);
  $('calc').innerHTML = `混合物：${M.n}<br>えらんだ方法：${state.pick ? METH[state.pick] : 'まだ'}<br>いちばん合う方法：<b></b>`;
  hideable($('calc').querySelector('b'), METH[M.ok], hidden);
  redraw();
}
$('mixSel').addEventListener('change', (e) => { state.mix = Number(e.target.value); state.pick = null; update(); });
document.querySelectorAll('#methods button').forEach((b) => b.addEventListener('click', () => { state.pick = b.dataset.k; update(); }));
$('tR').addEventListener('input', (e) => { state.t = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('separation', (v, { entered }) => {
  if (entered) { const x = Number(v.mix); if (v.mix !== null && v.mix !== '' && v.mix !== undefined && Number.isFinite(x)) state.mix = Math.max(0, Math.min(MIX.length - 1, Math.round(x))); state.pick = null; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
