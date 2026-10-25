'use strict';

/*
 * 空が青く夕焼けが赤いわけ（中1 理科 光／物理 光の散乱）
 * 小さな粒（空気の分子）による散乱（レイリー散乱）は、波長 λ の 4 乗に反比例する。粒が大きいと波長による差がなくなる（雲が白い）。
 * 散らばりやすさ τ(λ) ＝ 0.1 × (550 ÷ λ)^q（q ＝ 4 で空気の分子、q ＝ 0 で大きな粒。550 nm で真上の大気の光学的厚さ約 0.1）。
 * 太陽の光が通る大気の量（大気路程）m は、太陽の高さ h からカステン・ヤングの式 m ＝ 1 ÷ (sin h ＋ 0.50572 (h ＋ 6.07995)^−1.6364) で求める。
 * 地面に届く太陽の光 ＝ S(λ) e^(−τm)、太陽の近くの空の光 ∝ S(λ) (1 − e^(−τ)) e^(−τm)（太陽の光の通り道で 1 回だけ散乱するとして）。
 * 色は CIE 1931 の等色関数の近似式（Wyman ほか 2013）で XYZ にして sRGB に直す。S(λ) は 5778 K の黒体放射。
 * 上の動く図は、光の粒が 1 つずつ確率で散らばるようすで、大気の厚さを大きくしてかいている。
 */

const { fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { h: 60, q: 4, playing: true, shown: { sun: false, sky: false } };
const lesson = { answer: 'show', lock: false };
const LAMS = [450, 500, 550, 600, 650];
const rad = (d) => (d * Math.PI) / 180;

function wlRGB(nm) {
  let r = 0, g = 0, b = 0;
  if (nm < 440) { r = (440 - nm) / 60; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; } else if (nm < 510) { g = 1; b = (510 - nm) / 20; } else if (nm < 580) { r = (nm - 510) / 70; g = 1; } else if (nm < 645) { r = 1; g = (645 - nm) / 65; } else r = 1;
  return [r, g, b].map((x) => Math.round(255 * Math.min(1, x)));
}
const planck = (nm) => { const l = nm * 1e-9; return 1 / (l ** 5 * (Math.exp(1.4388e-2 / (l * 5778)) - 1)); };
const P0 = planck(502);
const S = (nm) => planck(nm) / P0;
const tau = (nm) => 0.1 * (550 / nm) ** state.q;
const airmass = (h) => 1 / (Math.sin(rad(Math.max(0, h))) + 0.50572 * (Math.max(0, h) + 6.07995) ** -1.6364);
const g = (x, m, s1, s2) => Math.exp(-0.5 * ((x - m) / (x < m ? s1 : s2)) ** 2);
const cmf = (l) => [1.056 * g(l, 599.8, 37.9, 31) + 0.362 * g(l, 442, 16, 26.7) - 0.065 * g(l, 501.1, 20.4, 26.2), 0.821 * g(l, 568.8, 46.9, 40.5) + 0.286 * g(l, 530.9, 16.3, 31.1), 1.217 * g(l, 437, 11.8, 36) + 0.681 * g(l, 459, 26, 13.8)];
function toRGB(spec) {
  let X = 0, Y = 0, Z = 0;
  for (let l = 380; l <= 720; l += 5) { const v = spec(l), [a, b, c] = cmf(l); X += v * a; Y += v * b; Z += v * c; }
  let rgb = [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.204 * Y + 1.057 * Z].map((v) => Math.max(0, v));
  const m = Math.max(...rgb, 1e-12);
  rgb = rgb.map((v) => v / m);
  return { rgb: rgb.map((v) => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055))), Y };
}
const sunSpec = (l) => S(l) * Math.exp(-tau(l) * airmass(state.h));
const skySpec = (l) => S(l) * (1 - Math.exp(-tau(l))) * Math.exp(-tau(l) * airmass(state.h));

// 光の粒のシミュレーション（画面の座標で）
const cv = $('plane'), ctx = cv.getContext('2d');
let W = 0, H = 0, photons = [];
const geo = () => ({ top: H * 0.22, ground: H * 0.9, eye: W * 0.72 });
function kOf(nm) { const { top, ground } = geo(); return (0.3 * (550 / nm) ** state.q) / (ground - top); }
function spawn() {
  const { top, ground, eye } = geo(), h = rad(Math.max(2, state.h)), dx = Math.cos(h), dy = Math.sin(h);
  const tx = eye + (Math.random() - 0.65) * W * 0.9;
  // 地面の点 tx から太陽の方へもどって、画面に入る点を求める
  let s = (ground - 0) / dy;
  if (tx - dx * s < 0) s = tx / dx;
  const x = tx - dx * s, y = ground - dy * s;
  const lam = LAMS[Math.floor(Math.random() * LAMS.length)];
  // 画面の外の大気の中で、すでに散らばった分は出さない
  // 外の道のりは、地球が丸いことも考えた大気路程 m（大気の厚さを単位にする）から、画面の中の分を引く
  const inside = (ground - Math.max(top, y)) / dy, outside = Math.max(0, airmass(state.h) * (ground - top) - inside);
  if (Math.random() > Math.exp(-kOf(lam) * outside)) return;
  photons.push({ x, y, dx, dy, lam, sc: false });
}
function step() {
  const { top, ground } = geo(), v = 5;
  for (let n = 0, tries = Math.min(120, Math.round(8 * airmass(state.h) ** 0.9)); n < tries; n++) spawn();
  for (const p of photons) {
    const inAir = p.y > top && p.y < ground;
    if (inAir && Math.random() < kOf(p.lam) * v) { const a = Math.random() * Math.PI * 2; p.dx = Math.cos(a); p.dy = Math.sin(a); p.sc = true; }
    p.x += p.dx * v; p.y += p.dy * v;
  }
  photons = photons.filter((p) => p.x > -10 && p.x < W + 10 && p.y > -10 && p.y < ground);
  if (photons.length > 2500) photons.splice(0, photons.length - 2500);
}
function drawScene() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  if (cv.width !== Math.round(r.width * dpr)) { cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  W = r.width; H = r.height;
  const { top, ground, eye } = geo(), hidden = lesson.answer !== 'show';
  ctx.fillStyle = '#08101c'; ctx.fillRect(0, 0, W, H);
  const sky = toRGB(skySpec).rgb;
  ctx.fillStyle = hidden && !state.shown.sky ? 'rgba(80,90,110,0.35)' : `rgba(${sky.join(',')},0.35)`; ctx.fillRect(0, top, W, ground - top);
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.moveTo(0, top); ctx.lineTo(W, top); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.font = `12px ${Plot.FONT}`; ctx.fillText('大気（空気の層）', 8, top + 16); ctx.fillText('宇宙', 8, 16);
  for (const p of photons) {
    const c = wlRGB(p.lam);
    ctx.fillStyle = `rgba(${c.join(',')},${p.sc ? 0.75 : 1})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.sc ? 2 : 2.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#3d5a2a'; ctx.fillRect(0, ground, W, H - ground);
  // 太陽の向き
  const h = rad(Math.max(2, state.h));
  ctx.strokeStyle = 'rgba(255,230,120,0.5)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
  ctx.beginPath(); ctx.moveTo(eye, ground); ctx.lineTo(eye - Math.cos(h) * W, ground - Math.sin(h) * W); ctx.stroke(); ctx.setLineDash([]);
  const sx = Math.max(20, eye - Math.cos(h) * Math.min((eye - 20) / Math.max(0.05, Math.cos(h)), (ground - 20) / Math.sin(h)));
  const sy = ground - (eye - sx) * Math.tan(h);
  const sun = toRGB(sunSpec).rgb;
  ctx.fillStyle = hidden && !state.shown.sun ? '#fff' : `rgb(${sun.join(',')})`; ctx.beginPath(); ctx.arc(sx, sy, 14, 0, Math.PI * 2); ctx.fill();
  ctx.font = `22px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText('👀', eye, ground + 4); ctx.textAlign = 'left';
}

// スペクトル
function drawSpec() {
  const c = $('spec'), r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  c.width = Math.max(1, r.width * dpr); c.height = Math.max(1, r.height * dpr);
  const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const Wd = r.width, Hd = r.height, L = 34, B = 22, T = 50, R = 10;
  const X = (l) => L + ((l - 380) / 340) * (Wd - L - R), Y = (v) => Hd - B - v * (Hd - B - T);
  x.clearRect(0, 0, Wd, Hd);
  x.font = `10px ${Plot.FONT}`; x.fillStyle = '#5b6672'; x.strokeStyle = '#e6e9ed';
  for (let l = 400; l <= 700; l += 50) { x.beginPath(); x.moveTo(X(l), Y(0)); x.lineTo(X(l), Y(1)); x.stroke(); x.textAlign = 'center'; x.fillText(`${l}`, X(l), Hd - 8); }
  x.textAlign = 'right'; x.fillText('nm', Wd - 2, Hd - 8);
  const hidden = lesson.answer !== 'show';
  // 地面に届く太陽の光（色でぬる）
  for (let l = 380; l < 720; l += 4) { const c3 = wlRGB(l), v = Math.min(1, sunSpec(l)); x.fillStyle = `rgba(${c3.join(',')},0.55)`; x.fillRect(X(l), Y(v), X(l + 4) - X(l) + 0.5, Y(0) - Y(v)); }
  const line = (f, col, dash, k = 1) => { x.strokeStyle = col; x.lineWidth = 2; x.setLineDash(dash); x.beginPath(); for (let l = 380; l <= 720; l += 4) { const v = Math.min(1.05, f(l) * k); if (l === 380) x.moveTo(X(l), Y(v)); else x.lineTo(X(l), Y(v)); } x.stroke(); x.setLineDash([]); };
  line(S, '#5b6672', [5, 4]);
  line(sunSpec, '#b4471a', []);
  if (!hidden || state.shown.sky) { let m = 0; for (let l = 380; l <= 720; l += 4) m = Math.max(m, skySpec(l)); line(skySpec, '#1f7ad1', [], 0.9 / m); }
  x.font = `11px ${Plot.FONT}`; x.textAlign = 'left';
  x.fillStyle = '#5b6672'; x.fillText('点線：大気に入る前の太陽の光', L + 6, 12);
  x.fillStyle = '#b4471a'; x.fillText('赤い線（色の帯）：地面に届く太陽の光', L + 6, 26);
  x.fillStyle = '#1f7ad1'; x.fillText('青い線：散らばって空から来る光（形をくらべるため大きくした）', L + 6, 40);
}

function swatch(el, key, spec, label) {
  const hidden = lesson.answer !== 'show' && !state.shown[key], c = toRGB(spec);
  el.classList.toggle('hid', hidden);
  el.style.background = hidden ? '' : `rgb(${c.rgb.join(',')})`;
  el.textContent = hidden ? `${label}（？ 押すと開く）` : label;
  el.onclick = hidden ? () => { state.shown[key] = true; update(); } : null;
}
function update() {
  document.querySelectorAll('#timeSeg button').forEach((b) => { b.classList.toggle('active', Number(b.dataset.h) === state.h); b.disabled = lesson.lock; });
  $('hR').value = state.h; $('hV').textContent = `${fmt(state.h, 1)}°`; $('hR').disabled = lesson.lock;
  $('qR').value = state.q; $('qV').textContent = state.q >= 4 ? '分子' : state.q <= 0 ? '水てき' : fmt(state.q, 1);
  $('playBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 動かす';
  const m = airmass(state.h), r = (700 / 450) ** state.q;
  $('calc').innerHTML = `青（450 nm）は赤（700 nm）の (700 ÷ 450)<sup>${fmt(state.q, 1)}</sup> ＝ ${fmt(r, 2)} 倍 散らばる<br>光が通る大気の量：真上から来るときの ${fmt(m, 1)} 倍<br>地面まで届く割合：青 ${fmt(Math.exp(-tau(450) * m) * 100, 1)}％、赤 ${fmt(Math.exp(-tau(700) * m) * 100, 1)}％`;
  swatch($('swSun'), 'sun', sunSpec, '太陽の色');
  swatch($('swSky'), 'sky', skySpec, '太陽の近くの空の色');
  drawSpec();
  if (!state.playing) drawScene();
}
function loop() { if (state.playing) { step(); drawScene(); } requestAnimationFrame(loop); }

document.querySelectorAll('#timeSeg button').forEach((b) => b.addEventListener('click', () => { state.h = Number(b.dataset.h); photons = []; update(); }));
$('hR').addEventListener('input', (e) => { state.h = Number(e.target.value); update(); });
$('qR').addEventListener('input', (e) => { state.q = Number(e.target.value); update(); });
$('playBtn').addEventListener('click', () => { state.playing = !state.playing; update(); });
const redraw = redrawer(() => { drawSpec(); drawScene(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();
requestAnimationFrame(loop);

window.Steps.init('sky-color', (v, { entered }) => {
  if (entered) {
    const h = Number(v.sun);
    if (v.sun !== null && v.sun !== '' && Number.isFinite(h)) { state.h = Math.max(0, Math.min(90, h)); photons = []; }
    const q = Number(v.particle);
    if (v.particle !== null && v.particle !== '' && Number.isFinite(q)) state.q = Math.max(0, Math.min(4, q));
    state.shown = { sun: false, sky: false };
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
