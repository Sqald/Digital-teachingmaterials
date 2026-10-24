'use strict';

/*
 * 分解（中2 理1-(4) 化学変化）
 * 1種類の物質が2種類以上の物質に分かれる化学変化。
 * 炭酸水素ナトリウム → 炭酸ナトリウム ＋ 水 ＋ 二酸化炭素、酸化銀 → 銀 ＋ 酸素（加熱）、水 → 水素 ＋ 酸素（電流）。
 * 量を無段階で変えると、できる物の質量・体積を計算する（式量：NaHCO₃ 84、Na₂CO₃ 106、H₂O 18、CO₂ 44、Ag₂O 232、Ag 108）。
 * 電気分解では、水素と酸素の体積の比が 2：1 になる。
 */

const { hideable, fmt, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);
const F = 96500, VM = 24.0;
const state = { mode: 'nahco3', m: 4.2, I: 0.5, min: 10, p: 0, play: false };
const lesson = { answer: 'show', lock: false };
const SL = {
  nahco3: [['m', '質量（g）', 0.5, 10, 0.1]],
  ag2o: [['m', '質量（g）', 0.5, 10, 0.1]],
  water: [['I', '電流（A）', 0.1, 2, 0.1], ['min', '時間（分）', 1, 30, 1]],
};
function amounts() {
  const p = state.p;
  if (state.mode === 'nahco3') { const n = state.m / 84 * p; return { left: state.m * (1 - p), na2co3: n / 2 * 106, h2o: n / 2 * 18, co2: n / 2 * 44, co2V: n / 2 * VM * 1000 }; }
  if (state.mode === 'ag2o') { const n = state.m / 232 * p; return { left: state.m * (1 - p), ag: n * 2 * 108, o2: n / 2 * 32, o2V: n / 2 * VM * 1000 }; }
  const ne = state.I * state.min * 60 * p / F; return { h2V: ne / 2 * VM * 1000, o2V: ne / 4 * VM * 1000, h2o: ne / 2 * 18 };
}

const cv = $('scene'), ctx = cv.getContext('2d');
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  const c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, a = amounts(), p = state.p;
  c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, H);
  c.font = `700 13px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  if (state.mode !== 'water') {
    // 試験管（口を少し下げる）
    c.save(); c.translate(W * 0.32, H * 0.42); c.rotate(-0.08);
    c.strokeStyle = '#1f2933'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-150, -18); c.lineTo(110, -18); c.arc(110, 0, 18, -Math.PI / 2, Math.PI / 2); c.lineTo(-150, 18); c.stroke();
    // 粉
    const col = state.mode === 'nahco3' ? '#ffffff' : p > 0.5 ? `rgb(${Math.round(30 + 170 * p)},${Math.round(30 + 170 * p)},${Math.round(30 + 170 * p)})` : '#2b2b2b';
    c.fillStyle = col; c.strokeStyle = '#9aa5b1'; c.lineWidth = 1; c.beginPath(); c.ellipse(80, 8, 40, 9, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    if (state.mode === 'nahco3' && p > 0.05) { c.fillStyle = 'rgba(31,122,209,0.6)'; for (let k = 0; k < Math.min(8, p * 12); k++) { c.beginPath(); c.arc(-130 + k * 8, 14 - (k % 2) * 4, 3, 0, Math.PI * 2); c.fill(); } }
    c.restore();
    c.fillStyle = state.play ? '#ff8a3c' : '#ffd2a8'; c.beginPath(); c.moveTo(W * 0.4, H * 0.75); c.quadraticCurveTo(W * 0.37, H * 0.62, W * 0.4, H * 0.55); c.quadraticCurveTo(W * 0.43, H * 0.62, W * 0.4, H * 0.75); c.fill();
    // ガラス管と石灰水（または水上置換の試験管）
    c.strokeStyle = '#5b6672'; c.lineWidth = 4; c.beginPath(); c.moveTo(W * 0.32 - 140, H * 0.4); c.lineTo(W * 0.1, H * 0.4); c.lineTo(W * 0.1, H * 0.2); c.lineTo(W * 0.78, H * 0.2); c.lineTo(W * 0.78, H * 0.75); c.stroke();
    const lime = state.mode === 'nahco3';
    c.strokeStyle = '#1f2933'; c.lineWidth = 2; c.strokeRect(W * 0.78 - 26, H * 0.5, 52, H * 0.4);
    c.fillStyle = lime ? `rgba(${255},${255},${255},${0.3 + 0.6 * p})` : 'rgba(31,122,209,0.25)'; c.fillRect(W * 0.78 - 25, H * 0.6, 50, H * 0.3 - 1);
    if (lime) { c.fillStyle = `rgba(220,220,220,${p})`; c.fillRect(W * 0.78 - 25, H * 0.6, 50, H * 0.3 - 1); }
    if (state.play) { c.fillStyle = 'rgba(255,255,255,0.9)'; c.strokeStyle = '#9aa5b1'; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(W * 0.78 + (Math.random() - 0.5) * 20, H * 0.85 - Math.random() * H * 0.2, 3, 0, Math.PI * 2); c.fill(); c.stroke(); } }
    c.fillStyle = '#1f2933'; c.fillText(lime ? '石灰水' : '酸素を集める', W * 0.78, H * 0.94);
  } else {
    // H 字管（電気分解装置）
    const xs = [W * 0.35, W * 0.65], top = H * 0.12, bot = H * 0.78, tw = 46;
    const scale = (bot - top) * 0.8 / Math.max(10, (state.I * state.min * 60 / F / 2) * VM * 1000);
    [['−極', a.h2V, '水素'], ['＋極', a.o2V, '酸素']].forEach(([n, V, g], i) => {
      const x = xs[i];
      c.strokeStyle = '#1f2933'; c.lineWidth = 2; c.strokeRect(x - tw / 2, top, tw, bot - top);
      c.fillStyle = 'rgba(31,122,209,0.22)'; c.fillRect(x - tw / 2 + 1, top + V * scale, tw - 2, bot - top - V * scale);
      c.fillStyle = 'rgba(255,255,255,0.9)'; c.fillRect(x - tw / 2 + 1, top + 1, tw - 2, V * scale);
      c.fillStyle = '#5b6672'; c.fillRect(x - 6, bot - 30, 12, 26);
      c.fillStyle = '#1f2933'; c.fillText(n, x, bot + 14);
      if (lesson.answer === 'show' && V > 0.05) c.fillText(`${g} ${fmt(V, 1)} mL`, x, top - 12);
      if (state.play) { c.fillStyle = '#fff'; c.strokeStyle = '#9aa5b1'; for (let k = 0; k < (i ? 2 : 4); k++) { c.beginPath(); c.arc(x + (Math.random() - 0.5) * 18, bot - 40 - Math.random() * (bot - top - V * scale - 50), 2.5, 0, Math.PI * 2); c.fill(); c.stroke(); } }
    });
    c.strokeStyle = '#1f2933'; c.lineWidth = 2; c.strokeRect(xs[0] + tw / 2, bot - 40, xs[1] - xs[0] - tw, 30);
    c.fillStyle = 'rgba(31,122,209,0.22)'; c.fillRect(xs[0] + tw / 2, bot - 39, xs[1] - xs[0] - tw, 28);
    c.fillStyle = '#5b6672'; c.font = `12px ${FONT}`; c.fillText('水に少し水酸化ナトリウムをとかして電流を流しやすくする', W / 2, H * 0.95);
  }
}

function update() {
  const hidden = lesson.answer !== 'show', a = amounts(), m = state.mode;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === m); b.disabled = lesson.lock && b.dataset.m !== m; });
  $('eq').innerHTML = { nahco3: '2NaHCO<sub>3</sub> → Na<sub>2</sub>CO<sub>3</sub> ＋ H<sub>2</sub>O ＋ CO<sub>2</sub>', ag2o: '2Ag<sub>2</sub>O → 4Ag ＋ O<sub>2</sub>', water: '2H<sub>2</sub>O → 2H<sub>2</sub> ＋ O<sub>2</sub>' }[m];
  if ($('sliders').dataset.m !== m) {
    $('sliders').innerHTML = SL[m].map(([k, n, mn, mx, st]) => `<div class="slider"><span class="name">${n}</span><input type="range" id="s-${k}" min="${mn}" max="${mx}" step="${st}" aria-label="${n}"><span class="val" id="sv-${k}"></span></div>`).join('');
    $('sliders').dataset.m = m;
    SL[m].forEach(([k]) => $(`s-${k}`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); }));
  }
  SL[m].forEach(([k]) => { $(`s-${k}`).value = state[k]; $(`sv-${k}`).textContent = fmt(state[k], 2); $(`s-${k}`).disabled = lesson.lock || state.p > 0; });
  let rows;
  if (m === 'nahco3') rows = [['残った炭酸水素ナトリウム', `${fmt(a.left, 2)} g`], ['炭酸ナトリウム（白い固体）', `${fmt(a.na2co3, 2)} g`], ['水（試験管の口の液体）', `${fmt(a.h2o, 2)} g`], ['二酸化炭素', `${fmt(a.co2, 2)} g（約 ${fmt(a.co2V, 0)} mL）`]];
  else if (m === 'ag2o') rows = [['残った酸化銀', `${fmt(a.left, 2)} g`], ['銀（白い固体）', `${fmt(a.ag, 2)} g`], ['酸素', `${fmt(a.o2, 3)} g（約 ${fmt(a.o2V, 1)} mL）`]];
  else rows = [['水素（−極）', `${fmt(a.h2V, 1)} mL`], ['酸素（＋極）', `${fmt(a.o2V, 1)} mL`], ['体積の比 水素：酸素', a.o2V > 0 ? `${fmt(a.h2V / a.o2V, 2)} ： 1` : '—'], ['分解した水', `${fmt(a.h2o, 4)} g`]];
  $('prod').innerHTML = rows.map(([n]) => `${n}：<b></b>`).join('<br>') + `<br><small>${state.p >= 1 ? 'すべて分解した' : `分解した割合 ${fmt(state.p * 100, 0)}%`}</small>`;
  $('prod').querySelectorAll('b').forEach((b, i) => { hideable(b, rows[i][1], hidden && i > 0); b.style.fontSize = '1rem'; });
  const T = { nahco3: ['試験管の口の液体：青色の塩化コバルト紙が赤（桃）色になる → 水', '石灰水が白くにごる → 二酸化炭素', '残った固体：水によくとけ、フェノールフタレイン液で濃い赤色（もとの物質はうすい赤色） → 炭酸ナトリウム'], ag2o: ['集めた気体に火のついた線香を入れると激しく燃える → 酸素', '残った白い固体をみがくと光る・たたくとうすく広がる・電気を通す → 銀（金属）'], water: ['−極の気体にマッチの火を近づけるとポンと音を立てて燃える → 水素', '＋極の気体に火のついた線香を入れると激しく燃える → 酸素'] }[m];
  $('tests').innerHTML = T.map(() => '<span class="ln"></span>').join('<br>');
  $('tests').querySelectorAll('.ln').forEach((s, i) => hideable(s, T[i], hidden));
  $('playBtn').textContent = state.play ? '❚❚ 止める' : '▶ 始める';
  draw();
}
let last = 0;
function tick(now) {
  if (!state.play) return;
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  state.p = Math.min(1, state.p + dt * 0.12);
  if (state.p >= 1) state.play = false;
  update();
  if (state.play) requestAnimationFrame(tick);
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.p = 0; state.play = false; if (b.dataset.m === 'ag2o') state.m = 2.32; if (b.dataset.m === 'nahco3') state.m = 4.2; update(); }));
$('playBtn').addEventListener('click', () => { state.play = !state.play; if (state.play) { last = performance.now(); requestAnimationFrame(tick); } update(); });
$('resetBtn').addEventListener('click', () => { state.p = 0; state.play = false; update(); });
new ResizeObserver(draw).observe(document.querySelector('.sim'));
update();

window.Steps.init('decomposition', (v, { entered }) => {
  if (entered) {
    if (v.mode) { state.mode = v.mode; if (v.mode === 'ag2o') state.m = 2.32; if (v.mode === 'nahco3') state.m = 4.2; }
    state.p = 0; state.play = false;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
