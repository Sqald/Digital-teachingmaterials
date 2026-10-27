'use strict';

/*
 * バイオームと気候（生物基礎 (3) 植生とバイオーム）
 * 年平均気温 T（℃）と年降水量 P（mm）から、教科書の図に近い境目（めやす）でバイオームを決める。標高 h で T − 0.6h/100。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const BIO = {
  tundra: ['ツンドラ', '#c9d6df', 'コケ植物・地衣類。木はほとんど育たない。'],
  boreal: ['針葉樹林', '#3f6f5a', 'トウヒ・モミなどの針葉樹。'],
  summer: ['夏緑樹林', '#7fae5a', 'ブナ・ミズナラなど、冬に葉を落とす落葉広葉樹。'],
  laurel: ['照葉樹林', '#3f8f3f', 'スダジイ・タブノキなど、葉の表面に光沢のある常緑広葉樹。'],
  subtrop: ['亜熱帯多雨林', '#2f7a4f', 'ガジュマル・ヘゴ・マングローブなど。'],
  trop: ['熱帯多雨林', '#1f5f3f', '高い木が何層にもなる。種類がとても多い。'],
  rainG: ['雨緑樹林', '#9ab040', '雨季に葉をつけ、乾季に落葉する（チークなど）。'],
  sclero: ['硬葉樹林', '#a8a050', 'オリーブ・コルクガシなど、冬に雨が多く夏に乾燥する地域。'],
  savanna: ['サバンナ', '#d8c070', 'イネのなかまの草原に、木がまばらに生える。'],
  steppe: ['ステップ', '#d8d090', 'イネのなかまの草原。木はほとんどない。'],
  desert: ['砂漠', '#ead9a8', 'サボテンなど、乾燥にたえる植物がわずかに生える。'],
};
function classify(T, P) {
  if (T < -5) return 'tundra';
  if (P < 200 + 10 * Math.max(0, T)) return 'desert';
  if (T < 3) return P < 300 ? 'steppe' : 'boreal';
  if (T < 24 && (T < 20 || P >= 1500)) {
    if (T < 20 && P < 500 + 15 * T) return 'steppe';
    if (T >= 12 && P < 900) return 'sclero';
    if (T < 12) return 'summer';
    if (T < 18) return 'laurel';
    return P >= 1500 ? 'subtrop' : 'laurel';
  }
  if (P < 900) return 'savanna'; if (P < 2000) return 'rainG'; return 'trop';
}
const PLACES = [['自由に動かす', null], ['那覇', [23.1, 2040]], ['東京', [15.4, 1530]], ['札幌', [8.9, 1150]], ['マナウス（ブラジル）', [27, 2300]], ['ローマ（イタリア）', [15.7, 800]], ['カイロ（エジプト）', [22, 25]], ['ウランバートル（モンゴル）', [-0.4, 250]], ['イルクーツク（ロシア）', [0.9, 480]], ['バロー（アラスカ）', [-11, 120]], ['バンコク（タイ）', [28.6, 1500]], ['ニアメ（ニジェール）', [29.6, 540]]];
const state = { T: 15.4, P: 1530, h: 0, place: 2 };
const lesson = { answer: 'show', lock: false };
$('placeSel').innerHTML = PLACES.map(([n], i) => `<option value="${i}">${n}</option>`).join('');
const plane = new Plane($('plane'), { equal: false, xmin: -15, xmax: 30, ymin: 0, ymax: 4500, pad: { l: 46, r: 10, t: 10, b: 26 } });
const Te = () => state.T - (0.6 * state.h) / 100;
function draw() {
  const hidden = lesson.answer !== 'show', c = plane.ctx;
  plane.begin();
  for (let T = -15; T < 30; T += 0.5) for (let P = 0; P < 4500; P += 50) { const b = classify(T + 0.25, P + 25); c.fillStyle = hidden ? `hsl(0,0%,${88 + (Object.keys(BIO).indexOf(b) % 2) * 4}%)` : BIO[b][1]; c.globalAlpha = hidden ? 1 : 0.55; c.fillRect(plane.X(T), plane.Y(P + 50), plane.X(T + 0.5) - plane.X(T) + 0.6, plane.Y(P) - plane.Y(P + 50) + 0.6); }
  c.globalAlpha = 1;
  if (!hidden) { const lab = {}; for (let T = -14; T < 30; T += 1) for (let P = 25; P < 4500; P += 100) { const b = classify(T, P); (lab[b] = lab[b] || []).push([T, P]); } Object.entries(lab).forEach(([b, pts]) => { const mx = pts.reduce((a, p) => a + p[0], 0) / pts.length, my = pts.reduce((a, p) => a + p[1], 0) / pts.length; if (classify(mx, my) === b) plane.text(BIO[b][0], mx, my, { size: 11, bold: true, align: 'center' }); }); }
  plane.grid(); plane.axes({ ox: -15, oy: 0, xFormat: (v) => `${v}℃`, yFormat: (v) => `${v}` });
  plane.text('年降水量 mm', -14.5, 4380, { size: 11, color: '#5b6672' });
  if (state.h > 0) { plane.segment(state.T, state.P, Te(), state.P, { color: '#5b6672', width: 2, dash: [4, 3] }); plane.point(state.T, state.P, { r: 4, color: '#5b6672', hollow: true }); }
  plane.point(Te(), state.P, { r: 7, color: COLORS.red });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', b = classify(Te(), state.P);
  $('placeSel').value = state.place; $('placeSel').disabled = lesson.lock;
  $('tR').value = state.T; $('tV').textContent = `${fmt(state.T, 1)}℃`; $('pR').value = state.P; $('pV').textContent = `${state.P} mm`; $('hR').value = state.h; $('hV').textContent = `${state.h} m`;
  $('calc').innerHTML = `${state.h > 0 ? `標高 ${state.h} m の気温：${fmt(state.T, 1)} − 0.6 × ${state.h / 100} ＝ ${fmt(Te(), 1)}℃<br>` : ''}バイオーム：<b></b><br>植生：<span></span>`;
  hideable($('calc').querySelector('b'), BIO[b][0], hidden); hideable($('calc').querySelector('span'), BIO[b][2], hidden);
  redraw();
}
$('placeSel').addEventListener('change', (e) => { state.place = Number(e.target.value); const p = PLACES[state.place][1]; if (p) { [state.T, state.P] = p; state.h = 0; } update(); });
for (const [id, k] of [['tR', 'T'], ['pR', 'P'], ['hR', 'h']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); if (k !== 'h') state.place = 0; update(); });
let drag = false;
const setFrom = (e) => { const p = plane.eventPos(e); state.T = Math.round(Math.max(-15, Math.min(30, p.x)) * 10) / 10; state.P = Math.round(Math.max(0, Math.min(4500, p.y)) / 10) * 10; state.h = 0; state.place = 0; update(); };
$('plane').addEventListener('pointerdown', (e) => { if (lesson.lock) return; drag = true; setFrom(e); });
$('plane').addEventListener('pointermove', (e) => { if (drag) setFrom(e); });
window.addEventListener('pointerup', () => { drag = false; });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('biome', (v, { entered }) => {
  if (entered) { const x = Number(v.place); if (v.place !== null && v.place !== '' && v.place !== undefined && Number.isFinite(x)) { state.place = Math.max(0, Math.min(PLACES.length - 1, Math.round(x))); const p = PLACES[state.place][1]; if (p) [state.T, state.P] = p; } const h = Number(v.h); if (v.h !== null && v.h !== '' && v.h !== undefined && Number.isFinite(h)) state.h = h; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
