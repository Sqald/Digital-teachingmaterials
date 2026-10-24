'use strict';

/*
 * 火山の形とマグマのねばりけ（中1 理2-(2) 火山と地震）
 * マグマのねばりけが弱いと、溶岩が流れやすく傾斜のゆるやかな火山になり、噴火はおだやかで溶岩は黒っぽい（例：マウナロア）。
 * ねばりけが中くらいだと円すい形の成層火山（例：富士山・桜島）。強いとドーム状の火山で、噴火は激しく、溶岩は白っぽい（例：昭和新山・雲仙普賢岳）。
 * ねばりけを無段階で変えると、火山の形・噴火のようす・溶岩の色・できる火山岩が連続して変わる。
 */

const { hideable, fmt, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { v: 0.5, erupt: 0, parts: [], guess: null };
const lesson = { answer: 'show', lock: false };
const kind = () => (state.v < 0.33 ? 'flat' : state.v < 0.67 ? 'cone' : 'dome');
const mix = (a, b, u) => a.map((x, i) => Math.round(x + (b[i] - x) * u));

const cv = $('scene'), ctx = cv.getContext('2d');
function profile(x) { // x：−1〜1、高さ 0〜1
  const v = state.v, ax = Math.abs(x);
  const flat = Math.max(0, 0.35 * (1 - ax));
  const cone = Math.max(0, 0.75 * Math.pow(1 - ax, 1.6));
  const dome = ax < 0.38 ? 0.62 * Math.sqrt(Math.max(0, 1 - (ax / 0.38) ** 2)) : 0;
  return v < 0.5 ? flat + (cone - flat) * (v / 0.5) : cone + (dome - cone) * ((v - 0.5) / 0.5);
}
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  const c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, base = H * 0.86, Hs = H * 0.72;
  c.fillStyle = '#e8f3ff'; c.fillRect(0, 0, W, base); c.fillStyle = '#b89870'; c.fillRect(0, base, W, H - base);
  const lava = mix([60, 50, 50], [210, 200, 185], state.v);
  c.fillStyle = `rgb(${lava.join(',')})`; c.strokeStyle = '#3a3a3a'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(0, base);
  for (let i = 0; i <= 200; i++) { const x = -1.2 + (2.4 * i) / 200; c.lineTo(W / 2 + x * W * 0.42, base - profile(Math.max(-1, Math.min(1, x))) * Hs); }
  c.lineTo(W, base); c.closePath(); c.fill(); c.stroke();
  // マグマだまりと火道
  c.fillStyle = 'rgba(230,90,40,0.85)'; c.beginPath(); c.ellipse(W / 2, H * 0.95, W * 0.12, H * 0.05, 0, 0, Math.PI * 2); c.fill();
  c.fillRect(W / 2 - 4, base - profile(0) * Hs, 8, H * 0.95 - base + profile(0) * Hs);
  // 噴火
  for (const p of state.parts) { c.fillStyle = p.col; c.globalAlpha = Math.max(0, p.life); c.beginPath(); c.arc(p.x * W, p.y * H, p.r, 0, Math.PI * 2); c.fill(); }
  c.globalAlpha = 1;
  c.fillStyle = '#1f2933'; c.font = `700 14px ${FONT}`; c.textAlign = 'center';
  if (lesson.answer === 'show' || state.guess) c.fillText({ flat: '傾斜がゆるやかな火山（たて状火山）', cone: '円すい形の火山（成層火山）', dome: 'ドーム状の火山（溶岩ドーム）' }[kind()], W / 2, 22);
}
function update() {
  const hidden = lesson.answer !== 'show' && !state.guess, k = kind();
  $('vR').value = state.v; $('vV').textContent = `${fmt(state.v * 100, 0)}%`; $('vR').disabled = lesson.lock;
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = state.guess ? (state.guess === k ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === k ? 'ok' : 'ng') : ''}`;
  const D = { flat: ['おだやか（溶岩が流れ出る）', '黒っぽい', '玄武岩', 'マウナロア（ハワイ）', '有色鉱物（輝石・かんらん石）が多い'], cone: ['溶岩を流したり、火山灰をふき出したりをくり返す', '中間の色', '安山岩', '富士山・桜島・浅間山', '長石・輝石・角閃石'], dome: ['激しい爆発（火砕流が起こることも）', '白っぽい', '流紋岩', '昭和新山・雲仙普賢岳', '無色鉱物（石英・長石）が多い'] }[k];
  const rows = [['形', { flat: '傾斜がゆるやか', cone: '円すい形', dome: 'ドーム状（もり上がる）' }[k]], ['噴火のようす', D[0]], ['溶岩・火山灰の色', D[1]], ['できる火山岩', D[2]], ['ふくまれる鉱物', D[4]], ['例', D[3]]];
  $('props').innerHTML = rows.map(([n]) => `<tr><th>${n}</th><td></td></tr>`).join('');
  $('props').querySelectorAll('td').forEach((td, i) => hideable(td, rows[i][1], hidden && i !== 0 && i !== 5));
  draw();
}
let last = performance.now();
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (state.erupt > 0) {
    state.erupt -= dt;
    const v = state.v, top = 0.86 - profile(0) * 0.72;
    const n = v > 0.6 ? 10 : 4;
    for (let i = 0; i < n; i++) state.parts.push({ x: 0.5 + (Math.random() - 0.5) * 0.01, y: top, vx: (Math.random() - 0.5) * (0.05 + v * 0.35), vy: -(0.05 + v * 0.7) * Math.random(), r: 2 + Math.random() * 3, life: 1, col: v > 0.6 ? 'rgba(120,120,120,0.9)' : 'rgba(240,90,30,0.95)' });
  }
  for (const p of state.parts) { p.vy += dt * 0.5; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 0.5; if (state.v < 0.4 && p.y > 0.86 - profile((p.x - 0.5) / 0.42) * 0.72) { p.vy = 0; p.vx *= 0.98; p.y = 0.86 - profile((p.x - 0.5) / 0.42) * 0.72; } }
  state.parts = state.parts.filter((p) => p.life > 0 && p.y < 1).slice(-400);
  draw();
  requestAnimationFrame(tick);
}
$('vR').addEventListener('input', (e) => { state.v = Number(e.target.value); state.guess = null; update(); });
$('eruptBtn').addEventListener('click', () => { state.erupt = 2.5; });
document.querySelectorAll('#guess button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
update();
requestAnimationFrame(tick);

window.Steps.init('volcano', (v, { entered }) => {
  if (entered) { const x = Number(v.visc); if (v.visc !== null && v.visc !== '' && Number.isFinite(x)) state.v = Math.min(1, Math.max(0, x)); state.guess = null; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
