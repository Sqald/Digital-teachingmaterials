'use strict';

/*
 * イオン化エネルギーと電子親和力（化学基礎 (2) 周期表）
 * 第一イオン化エネルギー・電子親和力（kJ/mol）。電子親和力が負（陰イオンになりにくい）の原子は 0 としてかく。
 */

const { Plane, Sketch, predictTools, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const SYM = 'H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr'.split(' ');
const NAME = '水素 ヘリウム リチウム ベリリウム ホウ素 炭素 窒素 酸素 フッ素 ネオン ナトリウム マグネシウム アルミニウム ケイ素 リン 硫黄 塩素 アルゴン カリウム カルシウム スカンジウム チタン バナジウム クロム マンガン 鉄 コバルト ニッケル 銅 亜鉛 ガリウム ゲルマニウム ヒ素 セレン 臭素 クリプトン'.split(' ');
const IE = [1312, 2372, 520, 900, 801, 1086, 1402, 1314, 1681, 2081, 496, 738, 578, 787, 1012, 1000, 1251, 1521, 419, 590, 633, 659, 651, 653, 717, 763, 760, 737, 746, 906, 579, 762, 947, 941, 1140, 1351];
const EA = [73, 0, 60, 0, 27, 122, 0, 141, 328, 0, 53, 0, 42, 134, 72, 200, 349, 0, 48, 2, 18, 8, 51, 65, 0, 15, 64, 112, 119, 0, 41, 119, 78, 195, 325, 0];
const NOBLE = [2, 10, 18, 36], ALK = [3, 11, 19], HAL = [9, 17, 35];
function place(Z) { if (Z <= 2) return [1, Z === 1 ? 1 : 18]; if (Z <= 10) return [2, Z <= 4 ? Z - 2 : Z + 8]; if (Z <= 18) return [3, Z <= 12 ? Z - 10 : Z]; return [4, Z - 18]; }
const state = { kind: 'ie', Z: 11 };
const lesson = { answer: 'show', lock: false };
const plane = new Plane($('plane'), { equal: false, xmin: 0, xmax: 37, ymin: 0, ymax: 2600, pad: { l: 50, r: 10, t: 10, b: 26 } });
const sketch = new Sketch(plane, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
const data = () => (state.kind === 'ie' ? IE : EA);
function draw() {
  const hidden = lesson.answer !== 'show', D = data();
  plane.setView({ xmin: 0, xmax: 37, ymin: 0, ymax: state.kind === 'ie' ? 2600 : 400 });
  plane.begin();
  for (const [a, b] of [[2.5, 10.5], [18.5, 36.5]]) plane.rect(a, 0, b, plane.r.ymax, { fill: 'rgba(31,122,209,0.05)' });
  plane.grid(); plane.axes({ ox: 0, oy: 0, yFormat: (v) => `${v}` });
  plane.text('kJ/mol', 0.3, plane.r.ymax * 0.97, { size: 11, color: '#5b6672' });
  sketch.draw();
  if (!hidden) {
    plane.poly(D.map((v, i) => [i + 1, v]), { color: COLORS.main, width: 2 });
    D.forEach((v, i) => { const Z = i + 1, col = NOBLE.includes(Z) ? COLORS.red : ALK.includes(Z) ? COLORS.second : HAL.includes(Z) ? COLORS.warm : COLORS.main; plane.point(Z, v, { r: 4, color: col }); if (NOBLE.includes(Z) || ALK.includes(Z) || (state.kind === 'ea' && HAL.includes(Z))) plane.text(SYM[i], Z, v, { dy: -12, align: 'center', size: 11, bold: true, color: col }); });
  }
  const v = D[state.Z - 1]; plane.segment(state.Z, 0, state.Z, plane.r.ymax, { color: 'rgba(208,64,43,0.35)', width: 1.5, dash: [4, 4] });
  if (!hidden) plane.point(state.Z, v, { r: 7, color: COLORS.red, hollow: true });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', i = state.Z - 1, [per, grp] = place(state.Z);
  document.querySelectorAll('#kindSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.k === state.kind); b.disabled = lesson.lock && b.dataset.k !== state.kind; });
  $('zR').value = state.Z; $('zV').textContent = `${state.Z} ${SYM[i]}`;
  const tag = NOBLE.includes(state.Z) ? '貴ガス' : ALK.includes(state.Z) ? 'アルカリ金属' : HAL.includes(state.Z) ? 'ハロゲン' : '';
  $('calc').innerHTML = `${NAME[i]} ${SYM[i]}：第 ${per} 周期・${grp} 族${tag ? `（${tag}）` : ''}<br>イオン化エネルギー：<b></b><br>電子親和力：<span></span>`;
  hideable($('calc').querySelector('b'), `${IE[i]} kJ/mol`, hidden && state.kind === 'ie');
  hideable($('calc').querySelector('span'), EA[i] ? `${EA[i]} kJ/mol` : 'ほぼ 0 以下（陰イオンになりにくい）', hidden && state.kind === 'ea');
  redraw();
}
document.querySelectorAll('#kindSeg button').forEach((b) => b.addEventListener('click', () => { state.kind = b.dataset.k; sketch.clear(); update(); }));
$('zR').addEventListener('input', (e) => { state.Z = Number(e.target.value); update(); });
$('plane').addEventListener('click', (e) => { if (sketch.enabled) return; const Z = Math.round(plane.eventPos(e).x); if (Z >= 1 && Z <= 36) { state.Z = Z; update(); } });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('ionization-energy', (v, { entered }) => {
  if (entered) { if (v.kind === 'ie' || v.kind === 'ea') state.kind = v.kind; const x = Number(v.Z); if (v.Z !== null && v.Z !== '' && v.Z !== undefined && Number.isFinite(x)) state.Z = Math.max(1, Math.min(36, Math.round(x))); if (v.predict !== 'on') sketch.clear(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});
