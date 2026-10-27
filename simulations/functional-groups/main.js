'use strict';

/*
 * 官能基と有機化合物の性質（化学 (4) 有機化合物）
 * 化合物ごとに、構造式（炭化水素の部分・官能基の部分）、水へのとけやすさ、酸性・塩基性、4 つの試験の結果を持つ。
 * アルコールの溶解度（g/100 g 水、20℃ ごろ）：C1〜C3 はいくらでもとける、C4 7.7、C5 2.2、C6 0.59、C7 0.17、C8 0.054。
 */

const { hideable, COLORS, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const CP = [
  { n: 'エタノール', s: ['CH₃−CH₂−', 'OH'], g: 'ヒドロキシ基（アルコール）', w: 'よくとける', a: '中性', t: { na: 1, nahco3: 0, ag: 0, i: 1 } },
  { n: '1-プロパノール', s: ['CH₃−CH₂−CH₂−', 'OH'], g: 'ヒドロキシ基（アルコール）', w: 'よくとける', a: '中性', t: { na: 1, nahco3: 0, ag: 0, i: 0 } },
  { n: 'ジエチルエーテル', s: ['CH₃−CH₂−', 'O', '−CH₂−CH₃'], g: 'エーテル結合', w: 'とけにくい', a: '中性', t: { na: 0, nahco3: 0, ag: 0, i: 0 } },
  { n: 'アセトアルデヒド', s: ['CH₃−', 'CHO'], g: 'ホルミル基（アルデヒド）', w: 'よくとける', a: '中性', t: { na: 0, nahco3: 0, ag: 1, i: 1 } },
  { n: 'アセトン', s: ['CH₃−', 'CO', '−CH₃'], g: 'カルボニル基（ケトン）', w: 'よくとける', a: '中性', t: { na: 0, nahco3: 0, ag: 0, i: 1 } },
  { n: '酢酸', s: ['CH₃−', 'COOH'], g: 'カルボキシ基（カルボン酸）', w: 'よくとける', a: '弱い酸性', t: { na: 1, nahco3: 1, ag: 0, i: 0 } },
  { n: 'ギ酸', s: ['H−', 'COOH'], g: 'カルボキシ基（ホルミル基もある）', w: 'よくとける', a: '弱い酸性', t: { na: 1, nahco3: 1, ag: 1, i: 0 } },
  { n: '酢酸エチル', s: ['CH₃−', 'COO', '−CH₂−CH₃'], g: 'エステル結合', w: 'とけにくい', a: '中性', t: { na: 0, nahco3: 0, ag: 0, i: 0 } },
  { n: 'フェノール', s: ['C₆H₅−', 'OH'], g: 'ヒドロキシ基（ベンゼン環に直接）', w: '少しとける', a: 'ごく弱い酸性（炭酸より弱い）', t: { na: 1, nahco3: 0, ag: 0, i: 0 } },
  { n: 'アニリン', s: ['C₆H₅−', 'NH₂'], g: 'アミノ基', w: 'とけにくい', a: '弱い塩基性', t: { na: 0, nahco3: 0, ag: 0, i: 0 } },
];
const TESTS = { na: ['ナトリウム Na', '気体（H₂）が出る', '変化なし'], nahco3: ['炭酸水素ナトリウム水溶液', '気体（CO₂）が出る', '変化なし'], ag: ['アンモニア性硝酸銀水溶液（温める）', '銀が出て鏡のようになる（銀鏡反応）', '変化なし'], i: ['ヨウ素 ＋ NaOH 水溶液（温める）', '黄色の沈殿（CHI₃）ができる（ヨードホルム反応）', '変化なし'] };
const SOL = [Infinity, Infinity, Infinity, 7.7, 2.2, 0.59, 0.17, 0.054];
const state = { cp: 0, done: {}, n: 2 };
const lesson = { answer: 'show', lock: false };
$('cpSel').innerHTML = CP.map((c, i) => `<option value="${i}">${c.n}</option>`).join('');
$('tests').innerHTML = Object.entries(TESTS).map(([k, v]) => `<button class="btn" type="button" data-t="${k}">${v[0]}</button>`).join('');
const cv = $('plane'), ctx = cv.getContext('2d');
let anim = 0;
function draw() {
  const C = CP[state.cp];
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height; ctx.clearRect(0, 0, W, H);
  // 構造式（官能基を色で）
  ctx.font = `700 ${Math.min(30, W / 20)}px ${Plot.FONT}`; ctx.textBaseline = 'middle'; const parts = C.s, widths = parts.map((p) => ctx.measureText(p).width), tot = widths.reduce((a, b) => a + b, 0); let x = (W - tot) / 2;
  parts.forEach((p, i) => { const fg = i === 1; if (fg) { ctx.fillStyle = 'rgba(208,64,43,0.14)'; ctx.fillRect(x - 4, H * 0.14 - 22, widths[i] + 8, 44); } ctx.fillStyle = fg ? COLORS.red : '#1f2933'; ctx.textAlign = 'left'; ctx.fillText(p, x, H * 0.14); x += widths[i]; });
  ctx.textBaseline = 'alphabetic'; ctx.font = `12px ${Plot.FONT}`; ctx.fillStyle = '#5b6672'; ctx.textAlign = 'center'; ctx.fillText(`${C.n}　赤：官能基`, W / 2, H * 0.14 + 38);
  // 試験管 4 本
  Object.keys(TESTS).forEach((k, i) => {
    const tx = W * (0.14 + i * 0.22), tw = 34, ty = H * 0.4, th = H * 0.45, d = state.done[k], pos = C.t[k];
    let liq = 'rgba(200,220,240,0.6)'; if (k === 'i') liq = d ? (pos ? 'rgba(250,240,200,0.8)' : 'rgba(200,170,90,0.5)') : 'rgba(200,170,90,0.5)';
    ctx.fillStyle = liq; ctx.fillRect(tx, ty + th * 0.3, tw, th * 0.7 - tw / 2); ctx.beginPath(); ctx.arc(tx + tw / 2, ty + th - tw / 2, tw / 2, 0, Math.PI); ctx.fill();
    if (d && pos) {
      if (k === 'na' || k === 'nahco3') { ctx.strokeStyle = 'rgba(90,110,130,0.9)'; ctx.lineWidth = 1; for (let b = 0; b < 8; b++) { const ph = (b / 8 + anim * 0.7) % 1; ctx.beginPath(); ctx.arc(tx + 8 + (b * 7) % (tw - 14), ty + th - 14 - ph * th * 0.6, 3, 0, 7); ctx.stroke(); } }
      if (k === 'ag') { const g = ctx.createLinearGradient(tx, 0, tx + tw, 0); g.addColorStop(0, '#888'); g.addColorStop(0.5, '#eee'); g.addColorStop(1, '#777'); ctx.fillStyle = g; ctx.fillRect(tx, ty + th * 0.3, 4, th * 0.6); ctx.fillRect(tx + tw - 4, ty + th * 0.3, 4, th * 0.6); }
      if (k === 'i') { ctx.fillStyle = '#e8c830'; ctx.beginPath(); ctx.arc(tx + tw / 2, ty + th - tw / 2, tw / 2 - 2, 0, Math.PI); ctx.fill(); }
    }
    if (k === 'na' && d) { ctx.fillStyle = '#c9ccd1'; ctx.fillRect(tx + tw / 2 - 5, ty + th * 0.36, 10, 7); }
    ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx, ty + th - tw / 2); ctx.arc(tx + tw / 2, ty + th - tw / 2, tw / 2, Math.PI, 0, true); ctx.lineTo(tx + tw, ty); ctx.stroke();
    ctx.fillStyle = '#1f2933'; ctx.font = `11px ${Plot.FONT}`; ctx.fillText(['Na', 'NaHCO₃', '銀鏡', 'ヨードホルム'][i], tx + tw / 2, ty + th + 14); ctx.fillStyle = d ? (pos ? COLORS.red : '#5b6672') : '#9aa5b1'; ctx.fillText(d ? (pos ? '反応あり' : '変化なし') : 'まだ', tx + tw / 2, ty + th + 28);
  });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', C = CP[state.cp];
  $('cpSel').value = state.cp; $('cpSel').disabled = lesson.lock;
  $('calc').innerHTML = `官能基：<b></b><br>水へのとけやすさ：<span></span><br>酸性・塩基性：<i></i><br>${Object.entries(TESTS).filter(([k]) => state.done[k]).map(([k, v]) => `${v[0]}：${C.t[k] ? v[1] : v[2]}`).join('<br>')}`;
  hideable($('calc').querySelector('b'), C.g, hidden); hideable($('calc').querySelector('span'), C.w, hidden); hideable($('calc').querySelector('i'), C.a, hidden);
  $('nR').value = state.n; $('nV').textContent = state.n;
  const s = SOL[state.n - 1], names = ['メタノール', 'エタノール', '1-プロパノール', '1-ブタノール', '1-ペンタノール', '1-ヘキサノール', '1-ヘプタノール', '1-オクタノール'];
  $('sol').innerHTML = `${names[state.n - 1]}：<b></b>`; hideable($('sol').querySelector('b'), s === Infinity ? '水とどんな割合でもまざる' : `水 100 g に ${s} g`, hidden);
  redraw();
}
$('cpSel').addEventListener('change', (e) => { state.cp = Number(e.target.value); state.done = {}; update(); });
document.querySelectorAll('#tests button').forEach((b) => b.addEventListener('click', () => { state.done[b.dataset.t] = true; update(); }));
$('nR').addEventListener('input', (e) => { state.n = Number(e.target.value); update(); });
let last = 0;
function loop(now) { anim += Math.min(0.05, (now - last) / 1000); last = now; if (state.done.na || state.done.nahco3) draw(); requestAnimationFrame(loop); }
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('functional-groups', (v, { entered }) => {
  if (entered) { const x = Number(v.compound); if (v.compound !== null && v.compound !== '' && v.compound !== undefined && Number.isFinite(x)) state.cp = Math.max(0, Math.min(CP.length - 1, Math.round(x))); state.done = {}; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
