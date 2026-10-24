'use strict';

/*
 * 円錐の展開図（中1 B(2) 空間図形）
 * 底面の半径 r と母線 ℓ を無段階で変えると、展開図のおうぎ形の中心角（360 × r/ℓ）が変わる。
 * スライダーで、展開図が丸まって円錐に組み上がるようすを見る（とちゅうも、母線の長さと弧の長さは変わらない）。
 */

const { hideable, fmt } = window.Plot;
const S3 = window.Solid3D;
const $ = (id) => document.getElementById(id);
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
function piForm(k) {
  for (let d = 1; d <= 600; d++) { const n = Math.round(k * d); if (Math.abs(k * d - n) < 1e-7) { const g = gcd(n, d), nn = n / g, dd = d / g; return `${dd === 1 ? (nn === 1 ? '' : nn) : `<span class="frac"><span>${nn}</span><span>${dd}</span></span>`}π`; } }
  return `${fmt(k, 4)}π`;
}
function fracStr(n, d) { const g = gcd(Math.round(n * 100), Math.round(d * 100)); const a = Math.round(n * 100) / g, b = Math.round(d * 100) / g; return b === 1 ? `${a}` : `<span class="frac"><span>${a}</span><span>${b}</span></span>`; }

const state = { r: 3, l: 8, t: 0, playing: false };
const lesson = { answer: 'show', valLock: false };
const view = new S3.View($('view'), { yaw: 25, pitch: 55, onChange: () => draw() });

function draw() {
  const { r, l } = state;
  const t = state.t;
  const Th = (2 * Math.PI * r) / l; // おうぎ形の中心角（ラジアン）
  const rho = l + (r - l) * t; // とちゅうの円錐の底面の半径（t＝0 で平ら）
  const h = Math.sqrt(Math.max(0, l * l - rho * rho));
  const ns = 8, nf = 40;
  const P = (s, phi) => {
    const psi = (phi - Th / 2) * (l / rho);
    const rad = (s * rho) / l;
    return [rad * Math.cos(psi), rad * Math.sin(psi), h * (1 - s / l)];
  };
  const size = l * 1.05 + r * 0.6;
  view.begin(size, [l * 0.15 * (1 - t), 0, h / 2]);
  // 側面（細かい四角形を奥から）
  const quads = [];
  for (let i = 0; i < ns; i++) for (let j = 0; j < nf; j++) {
    const s0 = (l * i) / ns, s1 = (l * (i + 1)) / ns, p0 = (Th * j) / nf, p1 = (Th * (j + 1)) / nf;
    const q = [P(s0, p0), P(s1, p0), P(s1, p1), P(s0, p1)];
    quads.push({ q, d: view.project(S3.avg(q)).d });
  }
  quads.sort((a, b) => a.d - b.d);
  for (const { q } of quads) view.poly(q, { close: true, fill: 'rgba(226,112,58,0.28)', color: 'rgba(226,112,58,0.28)', width: 0.6 });
  // おうぎ形のふち
  const rim = [];
  for (let j = 0; j <= nf; j++) rim.push(P(l, (Th * j) / nf));
  view.poly(rim, { color: '#d0402b', width: 3.5 });
  view.line(P(0, 0), P(l, 0), { color: '#1f2933', width: 2 });
  view.line(P(0, Th), P(l, Th), { color: '#1f2933', width: 2 });
  // 底面の円（弧のまん中でつながって、回って底になる）
  const psiM = 0;
  const Pm = [rho * Math.cos(psiM), rho * Math.sin(psiM), 0];
  const u = [Math.cos(psiM), Math.sin(psiM), 0], T = [-Math.sin(psiM), Math.cos(psiM), 0];
  const a = Math.PI * (1 - t);
  const v = [-r * (u[0] * Math.cos(a)), -r * (u[1] * Math.cos(a)), -r * Math.sin(a)];
  const C = [Pm[0] + v[0], Pm[1] + v[1], Pm[2] + v[2]];
  const w1 = S3.norm(v.map((x) => -x));
  const disc = [];
  for (let k = 0; k <= 60; k++) { const b = (2 * Math.PI * k) / 60; disc.push([C[0] + r * (Math.cos(b) * w1[0] + Math.sin(b) * T[0]), C[1] + r * (Math.cos(b) * w1[1] + Math.sin(b) * T[1]), C[2] + r * (Math.cos(b) * w1[2] + Math.sin(b) * T[2])]); }
  view.poly(disc, { close: true, fill: 'rgba(31,122,209,0.18)', color: '#1f7ad1', width: 2.5 });
  if (t < 0.02) {
    view.text(`ℓ ＝ ${fmt(l, 2)}`, P(l * 0.55, 0), { dy: 14, bold: true });
    view.text(`r ＝ ${fmt(r, 2)}`, C, { dy: -10, align: 'center', bold: true, color: '#1f7ad1' });
    view.text(lesson.answer === 'show' ? `${fmt((Th * 180) / Math.PI, 1)}°` : '？°', P(l * 0.18, Th / 2), { align: 'center', bold: true, color: '#d0402b' });
  }
}

function update() {
  const { r, l } = state, hidden = lesson.answer !== 'show';
  $('rR').value = r; $('lR').value = l; $('tR').value = state.t;
  $('rR').disabled = $('lR').disabled = lesson.valLock;
  $('rV').textContent = fmt(r, 2); $('lV').textContent = fmt(l, 2); $('tV').textContent = `${Math.round(state.t * 100)}%`;
  $('playBtn').textContent = state.playing ? '❚❚ 止める' : state.t >= 1 ? '◀ 開く' : '▶ 組み立てる';
  const ang = (360 * r) / l;
  $('calc').innerHTML = `<span class="k">弧の長さ ＝ 底面の円周</span>2π × ${fmt(r, 2)} ＝ ${piForm(2 * r)}`
    + `<span class="k">おうぎ形は、半径 ℓ の円の何分のいくつ？</span>${piForm(2 * r)} ÷ ${piForm(2 * l)} ＝ <span class="frac"><span>r</span><span>ℓ</span></span> ＝ <b></b>`
    + `<span class="k">中心角</span>360° × <span class="frac"><span>r</span><span>ℓ</span></span> ＝ <b></b>`
    + `<span class="k">側面積</span>π × ${fmt(l, 2)}² × <span class="frac"><span>r</span><span>ℓ</span></span> ＝ πℓr ＝ <b></b>`
    + `<span class="k">表面積 ＝ 側面積 ＋ 底面積</span>${piForm(l * r)} ＋ ${piForm(r * r)} ＝ <b></b>`
    + `<span class="k">高さ（三平方の定理）</span>√(ℓ² − r²) ＝ ${fmt(Math.sqrt(l * l - r * r), 3)}`;
  const bs = $('calc').querySelectorAll('b');
  hideable(bs[0], fracStr(r, l), hidden);
  hideable(bs[1], `${fmt(ang, 2)}°`, hidden);
  hideable(bs[2], piForm(l * r), hidden);
  hideable(bs[3], piForm(l * r + r * r), hidden);
  draw();
}

const setR = (x) => { state.r = x; if (state.l <= state.r) state.l = Math.min(12, state.r + 0.5); };
$('rR').addEventListener('input', (e) => { setR(Number(e.target.value)); update(); });
$('lR').addEventListener('input', (e) => { state.l = Number(e.target.value); if (state.l <= state.r) state.r = Math.max(0.5, state.l - 0.5); update(); });
$('tR').addEventListener('input', (e) => { state.t = Number(e.target.value); state.playing = false; update(); });
let dir = 1, last = 0;
function loop(now) {
  if (!state.playing) return;
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
  state.t = Math.max(0, Math.min(1, state.t + dir * dt * 0.4));
  if (state.t <= 0 || state.t >= 1) state.playing = false;
  update();
  if (state.playing) requestAnimationFrame(loop);
}
$('playBtn').addEventListener('click', () => {
  if (state.playing) { state.playing = false; update(); return; }
  dir = state.t >= 1 ? -1 : 1;
  state.playing = true; last = performance.now(); requestAnimationFrame(loop); update();
});
$('topBtn').addEventListener('click', () => { view.pitch = 89; view.yaw = 0; draw(); });
$('sideBtn').addEventListener('click', () => { view.pitch = 25; view.yaw = 25; draw(); });
new ResizeObserver(() => draw()).observe(document.querySelector('.sim'));
update();

window.Steps.init('cone-net', (v, { entered }) => {
  if (entered) {
    const r = Number(v.r), l = Number(v.l);
    if (v.l !== null && v.l !== '' && Number.isFinite(l)) state.l = Math.min(12, Math.max(1, l));
    if (v.r !== null && v.r !== '' && Number.isFinite(r)) state.r = Math.min(state.l - 0.5, Math.max(0.5, r));
    if (v.start === 'net') state.t = 0;
    if (v.start === 'cone') state.t = 1;
    state.playing = false;
  }
  lesson.valLock = !!v.valLock;
  lesson.answer = v.answer;
  update();
});
