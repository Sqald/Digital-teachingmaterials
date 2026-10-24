'use strict';

/*
 * 葉のつくりと気孔（中2 理2-(3) 植物の体のつくりとはたらき）
 * 葉の断面（表皮・さく状組織・海綿状組織・葉脈〔道管・師管〕・気孔）と、葉の裏の表皮の気孔（孔辺細胞）を見る。
 * 光が強く、土に水が十分あると気孔が開き、蒸散と光合成（二酸化炭素のとり入れ）がさかんになる。
 * 水が足りないと、しおれないように気孔を閉じる。湿度が高いと蒸散は少なくなる。値は考え方のめやす。
 */

const { hideable, fmt, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { view: 'section', light: 80, water: 80, hum: 50, lab: true, flow: true, guess: null, t: 0 };
const lesson = { answer: 'show', lock: false };
const open = () => Math.max(0, Math.min(1, (state.light / 100) * 1.2 - 0.1)) * Math.max(0, Math.min(1, (state.water - 15) / 45));
const transp = () => open() * (1 - state.hum / 110);
const photo = () => Math.min(1, open() * (state.light / 100) * 1.3);

const cv = $('scene'), ctx = cv.getContext('2d');
function label(c, t, x, y, tx, ty) { if (!state.lab) return; c.strokeStyle = '#5b6672'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(tx, ty); c.stroke(); c.fillStyle = '#1f2933'; c.font = `700 12px ${FONT}`; c.textAlign = tx < x ? 'right' : 'left'; c.fillText(t, tx + (tx < x ? -4 : 4), ty); }
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  const c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, o = lesson.answer === 'show' || state.guess ? open() : 0.5;
  c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, H);
  c.textBaseline = 'middle';
  if (state.view === 'section') {
    const x0 = W * 0.12, x1 = W * 0.78, top = H * 0.18, bot = H * 0.82;
    // 上の表皮
    c.fillStyle = '#e9f5d8'; c.strokeStyle = '#6a8f3a'; c.lineWidth = 1;
    const cw = (x1 - x0) / 14;
    for (let i = 0; i < 14; i++) { c.fillRect(x0 + i * cw, top, cw - 1, 14); c.strokeRect(x0 + i * cw, top, cw - 1, 14); }
    // さく状組織
    for (let i = 0; i < 18; i++) { const w = (x1 - x0) / 18; c.fillStyle = '#9fd36b'; c.beginPath(); c.roundRect(x0 + i * w + 1, top + 16, w - 2, (bot - top) * 0.32, 6); c.fill(); c.stroke(); c.fillStyle = '#3f8f2a'; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(x0 + i * w + w / 2, top + 26 + k * 14, 2.5, 0, Math.PI * 2); c.fill(); } }
    // 海綿状組織
    const sy = top + 18 + (bot - top) * 0.32;
    for (let k = 0; k < 26; k++) { const x = x0 + 10 + ((k * 61) % 100) / 100 * (x1 - x0 - 20), y = sy + 10 + ((k * 37) % 100) / 100 * (bot - sy - 34); c.fillStyle = '#b9e08b'; c.beginPath(); c.ellipse(x, y, 16, 10, (k % 3) * 0.6, 0, Math.PI * 2); c.fill(); c.stroke(); }
    // 葉脈
    const vx = (x0 + x1) / 2, vy = sy + (bot - sy) * 0.4;
    c.fillStyle = '#4f7fc0'; c.beginPath(); c.arc(vx - 10, vy, 12, 0, Math.PI * 2); c.fill(); c.fillStyle = '#e08a4a'; c.beginPath(); c.arc(vx + 12, vy + 6, 9, 0, Math.PI * 2); c.fill();
    // 下の表皮と気孔
    const by = bot - 14;
    const gx = x0 + (x1 - x0) * 0.3, gx2 = x0 + (x1 - x0) * 0.75;
    for (let i = 0; i < 14; i++) { const x = x0 + i * cw; if (Math.abs(x + cw / 2 - gx) < cw || Math.abs(x + cw / 2 - gx2) < cw) continue; c.fillStyle = '#e9f5d8'; c.fillRect(x, by, cw - 1, 14); c.strokeRect(x, by, cw - 1, 14); }
    for (const g of [gx, gx2]) { const gap = 2 + o * 12; c.fillStyle = '#7cc04a'; c.beginPath(); c.ellipse(g - gap / 2 - 10, by + 7, 10, 8, 0, 0, Math.PI * 2); c.fill(); c.stroke(); c.beginPath(); c.ellipse(g + gap / 2 + 10, by + 7, 10, 8, 0, 0, Math.PI * 2); c.fill(); c.stroke(); }
    label(c, '表皮', x0, top + 7, x0 - 10, top - 4);
    label(c, 'さく状組織', x1, top + 50, x1 + 20, top + 50);
    label(c, '海綿状組織', x1 - 10, sy + 30, x1 + 20, sy + 30);
    label(c, '道管（水の通り道）', vx - 10, vy, x1 + 20, vy - 6);
    label(c, '師管（養分の通り道）', vx + 12, vy + 6, x1 + 20, vy + 22);
    label(c, '気孔', gx, by + 14, gx - 30, bot + 24);
    label(c, '葉緑体', x0 + (x1 - x0) / 36, top + 40, x0 - 10, top + 60);
    // 出入り
    if (state.flow && (lesson.answer === 'show' || state.guess)) {
      const tr = transp(), ph = photo();
      c.font = `700 12px ${FONT}`; c.textAlign = 'center';
      for (const g of [gx, gx2]) {
        for (let k = 0; k < Math.round(tr * 5); k++) { const y = by + 20 + ((state.t * 30 + k * 12) % 50); c.fillStyle = 'rgba(31,122,209,0.6)'; c.beginPath(); c.arc(g + (k % 2 ? 6 : -6), y, 3, 0, Math.PI * 2); c.fill(); }
        if (tr > 0.05) { c.fillStyle = '#1f7ad1'; c.fillText('水蒸気 ↓', g, bot + 50); }
        if (ph > 0.05) { c.fillStyle = '#5b6672'; c.fillText('CO₂ ↑　O₂ ↓', g, bot + 66); }
      }
    }
  } else {
    // 表皮を上から見た図：孔辺細胞のペアを並べる
    c.fillStyle = '#eef7e4'; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#9ab87a'; c.lineWidth = 1;
    for (let k = 0; k < 30; k++) { const x = ((k * 97) % 100) / 100 * W, y = ((k * 53) % 100) / 100 * H; c.beginPath(); c.ellipse(x, y, 50, 30, (k % 4) * 0.4, 0, Math.PI * 2); c.stroke(); }
    const sp = [[0.25, 0.3], [0.62, 0.25], [0.4, 0.65], [0.78, 0.68]];
    sp.forEach(([px, py], i) => {
      const x = px * W, y = py * H, gap = 3 + o * 14, s = i === 0 ? 1.6 : 1;
      c.fillStyle = '#7cc04a'; c.strokeStyle = '#3f6f2a';
      for (const d of [-1, 1]) { c.beginPath(); c.ellipse(x + d * (gap / 2 + 9) * s, y, 10 * s, 26 * s, 0, 0, Math.PI * 2); c.fill(); c.stroke(); c.fillStyle = '#2f7a1a'; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(x + d * (gap / 2 + 9) * s, y - 14 * s + k * 9 * s, 2.5, 0, Math.PI * 2); c.fill(); } c.fillStyle = '#7cc04a'; }
      c.fillStyle = '#3b4a2a'; c.beginPath(); c.ellipse(x, y, Math.max(1, gap / 2 * s), 18 * s, 0, 0, Math.PI * 2); c.fill();
    });
    label(c, '孔辺細胞', sp[0][0] * W + 24, sp[0][1] * H - 20, sp[0][0] * W + 90, sp[0][1] * H - 60);
    label(c, '気孔（すきま）', sp[0][0] * W, sp[0][1] * H + 30, sp[0][0] * W - 30, sp[0][1] * H + 90);
  }
}
function update() {
  const hidden = lesson.answer !== 'show' && !state.guess;
  document.querySelectorAll('#viewSeg button').forEach((b) => b.classList.toggle('active', b.dataset.v === state.view));
  for (const [k, id, u] of [['light', 'l', '%'], ['water', 'w', '%'], ['hum', 'h', '%']]) { $(`${id}R`).value = state[k]; $(`${id}V`).textContent = `${state[k]}${u}`; $(`${id}R`).disabled = lesson.lock; }
  $('labChk').checked = state.lab; $('flowChk').checked = state.flow;
  const key = open() > 0.4 ? 'open' : 'close';
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = state.guess ? (state.guess === key ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === key ? 'ok' : 'ng') : ''}`;
  const rows = [['気孔の開き', open(), '#3f8f2a'], ['蒸散', transp(), '#1f7ad1'], ['光合成', photo(), '#e2703a']];
  $('bars').innerHTML = rows.map(([n, v, col]) => `<div><span>${n}</span><i style="background:${hidden ? '#e6e9ed' : col};width:${hidden ? 100 : Math.max(2, v * 100)}%"></i><span>${hidden ? '？' : fmt(v * 100, 0)}</span></div>`).join('');
  const txt = state.water < 30 ? '土の水が少ないので、気孔を閉じて水が出ていくのを防ぐ（そのかわり CO₂ もとり入れにくい）' : state.light < 15 ? '暗いので気孔はほとんど閉じている（夜は光合成をしない）' : `光が当たって気孔が開き、水蒸気が出ていき（蒸散）、CO₂ をとり入れて光合成をする。${state.hum > 80 ? '湿度が高いので蒸散は少ない。' : ''}蒸散で根から水を吸い上げる力が生まれる`;
  $('info').innerHTML = '<b></b>';
  hideable($('info').querySelector('b'), txt, hidden);
  $('info').querySelector('b').style.fontSize = '0.92rem';
}
let last = performance.now();
function tick(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; state.t += dt; draw(); requestAnimationFrame(tick); }
document.querySelectorAll('#viewSeg button').forEach((b) => b.addEventListener('click', () => { state.view = b.dataset.v; update(); }));
for (const [k, id] of [['light', 'l'], ['water', 'w'], ['hum', 'h']]) $(`${id}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); state.guess = null; update(); });
$('labChk').addEventListener('change', (e) => { state.lab = e.target.checked; });
$('flowChk').addEventListener('change', (e) => { state.flow = e.target.checked; });
document.querySelectorAll('#guess button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
update();
requestAnimationFrame(tick);

window.Steps.init('stomata', (v, { entered }) => {
  if (entered) {
    const P = { day: [80, 80, 50], night: [0, 80, 60], dry: [90, 10, 30], humid: [80, 80, 95] }[v.cond];
    if (P) [state.light, state.water, state.hum] = P;
    if (v.labels === 'on') state.lab = true; else if (v.labels === 'off') state.lab = false;
    if (v.view) state.view = v.view;
    state.guess = null;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
