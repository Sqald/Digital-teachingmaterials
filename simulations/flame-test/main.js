'use strict';

/*
 * 炎色反応（化学 (3) 無機物質・化学基礎 (1)）
 * 炎の色は教科書の色名に合わせた見た目のめやす。スペクトルは主な輝線（nm、相対強度）。Ca・Sr・Ba は分子（CaOH など）の帯もふくむおよその位置。
 * K の強い線 766 nm は見える範囲のはしなので、目には赤紫に見える。
 */

const { hideable, COLORS, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const EL = {
  Li: { n: 'リチウム', c: '#e8303a', name: '赤', lines: [[670.8, 1], [610.4, 0.15]] },
  Na: { n: 'ナトリウム', c: '#ffb000', name: '黄', lines: [[589.0, 1], [589.6, 0.9]] },
  K: { n: 'カリウム', c: '#c060c8', name: '赤紫', lines: [[766.5, 1], [769.9, 0.8], [404.4, 0.35]] },
  Ca: { n: 'カルシウム', c: '#ff6a2a', name: '橙赤', lines: [[622, 0.9], [554, 0.5], [422.7, 0.3]] },
  Sr: { n: 'ストロンチウム', c: '#e01848', name: '紅（深赤）', lines: [[650, 1], [606, 0.6], [460.7, 0.35]] },
  Ba: { n: 'バリウム', c: '#9ad040', name: '黄緑', lines: [[553.5, 1], [524, 0.5], [513, 0.5]] },
  Cu: { n: '銅', c: '#20c0a0', name: '青緑', lines: [[521.8, 1], [515.3, 0.6], [510.5, 0.8], [435, 0.35]] },
};
const state = { el: 'Na', mystery: false, spec: true, guessed: false };
const lesson = { answer: 'show', lock: false };
$('els').innerHTML = Object.keys(EL).map((k) => `<button class="btn" type="button" data-e="${k}">${k}（${EL[k].n}）</button>`).join('');
$('guessSel').innerHTML = Object.keys(EL).map((k) => `<option value="${k}">${k}（${EL[k].n}）</option>`).join('');
const cv = $('plane'), ctx = cv.getContext('2d');
let anim = 0;
function draw() {
  const hidden = lesson.answer !== 'show' && !state.guessed, E = EL[state.el];
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height; ctx.fillStyle = '#16191d'; ctx.fillRect(0, 0, W, H);
  // バーナー
  const bx = W * 0.22, by = H * 0.88; ctx.fillStyle = '#7a8a9a'; ctx.fillRect(bx - 12, by - 40, 24, 40);
  const showColor = !(hidden && !state.mystery);
  const flick = (k) => Math.sin(anim * 9 + k) * 4;
  ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < 3; k++) { const h = H * (0.5 - k * 0.08), w = 34 - k * 8; const g = ctx.createRadialGradient(bx, by - 40 - h * 0.4, 2, bx, by - 40 - h * 0.4, h * 0.6); const col = showColor ? E.c : '#3a6ad0'; g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(bx - w, by - 40); ctx.quadraticCurveTo(bx - w + flick(k), by - 40 - h * 0.6, bx + flick(k + 1), by - 40 - h); ctx.quadraticCurveTo(bx + w + flick(k + 2), by - 40 - h * 0.6, bx + w, by - 40); ctx.fill(); }
  ctx.fillStyle = 'rgba(80,120,255,0.5)'; ctx.beginPath(); ctx.ellipse(bx, by - 52, 8, 14, 0, 0, 7); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  // 白金線
  ctx.strokeStyle = '#ccc'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx + 80, by - 150); ctx.lineTo(bx + 6, by - 100); ctx.stroke();
  ctx.fillStyle = '#ddd'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(state.mystery && hidden ? 'なぞの水溶液' : `${state.el} をふくむ水溶液`, bx, by + 2 - 0 + 10);
  // スペクトル
  if (state.spec) {
    const sx = W * 0.45, sw = W * 0.5, sy = H * 0.3, sh = H * 0.22, X = (nm) => sx + ((nm - 380) / (780 - 380)) * sw;
    ctx.fillStyle = '#000'; ctx.fillRect(sx, sy, sw, sh);
    if (showColor) for (const [nm, a] of E.lines) { const [rr, gg, bb] = Color.wavelength(nm); ctx.fillStyle = `rgba(${rr},${gg},${bb},${Math.min(1, 0.25 + a)})`; ctx.fillRect(X(nm) - 1.5, sy, 3, sh); }
    ctx.fillStyle = '#aaa'; ctx.font = `10px ${Plot.FONT}`; for (let nm = 400; nm <= 750; nm += 50) { ctx.fillRect(X(nm), sy + sh, 1, 5); ctx.fillText(nm, X(nm), sy + sh + 16); }
    ctx.fillText('波長〔nm〕', sx + sw / 2, sy + sh + 30); ctx.fillText('分光器で見たスペクトル', sx + sw / 2, sy - 8);
    const g = ctx.createLinearGradient(sx, 0, sx + sw, 0); for (let nm = 380; nm <= 780; nm += 20) g.addColorStop((nm - 380) / 400, Color.css(nm, 0.9)); ctx.fillStyle = g; ctx.fillRect(sx, sy + sh + 40, sw, 10); ctx.fillStyle = '#aaa'; ctx.fillText('（くらべる用：連続スペクトル）', sx + sw / 2, sy + sh + 64);
  }
  if (hidden) { ctx.fillStyle = '#ffb4a0'; ctx.font = `700 15px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText(state.mystery ? '炎の色とスペクトルから、元素を当てよう' : '何色の炎になる？', 14, 24); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show' && !state.guessed, E = EL[state.el];
  document.querySelectorAll('#els button').forEach((b) => { b.classList.toggle('primary', !state.mystery && b.dataset.e === state.el); b.disabled = lesson.lock; });
  $('specChk').checked = state.spec; $('guessRow').hidden = !state.mystery; $('putBtn').hidden = !(hidden && !state.mystery);
  $('calc').innerHTML = `元素：<b></b><br>炎の色：<span></span><br>主な線：<i></i>`;
  hideable($('calc').querySelector('b'), `${state.el}（${E.n}）`, state.mystery && !state.guessed);
  hideable($('calc').querySelector('span'), E.name, hidden && !state.mystery);
  hideable($('calc').querySelector('i'), E.lines.map(([nm]) => `${nm} nm`).join('、'), hidden);
  redraw();
}
let last = 0;
function loop(now) { anim += Math.min(0.05, (now - last) / 1000); last = now; draw(); requestAnimationFrame(loop); }
document.querySelectorAll('#els button').forEach((b) => b.addEventListener('click', () => { state.el = b.dataset.e; state.mystery = false; state.guessed = false; $('guessMsg').textContent = ''; update(); }));
$('mysteryBtn').addEventListener('click', () => { const ks = Object.keys(EL).filter((k) => k !== state.el); state.el = ks[Math.floor(Math.random() * ks.length)]; state.mystery = true; state.guessed = false; $('guessMsg').textContent = ''; update(); });
$('guessBtn').addEventListener('click', () => { const ok = $('guessSel').value === state.el; $('guessMsg').textContent = ok ? '⭕ 正解！' : `❌ ちがいます。もう一度スペクトルの線の位置を見よう。`; if (ok) state.guessed = true; update(); });
$('putBtn').addEventListener('click', () => { state.guessed = true; update(); });
$('specChk').addEventListener('change', (e) => { state.spec = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('flame-test', (v, { entered }) => {
  if (entered) { if (EL[v.element]) { state.el = v.element; state.mystery = false; } if (v.mystery) { const ks = Object.keys(EL); state.el = ks[Math.floor(Math.random() * ks.length)]; state.mystery = true; } state.guessed = false; if (v.spectrum !== undefined) state.spec = !!v.spectrum; $('guessMsg').textContent = ''; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
