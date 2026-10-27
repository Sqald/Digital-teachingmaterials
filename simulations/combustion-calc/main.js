'use strict';

/*
 * 燃焼の量的関係（化学基礎 (3) 化学反応式と量的関係）
 * CₓHᵧOz ＋ (x ＋ y/4 − z/2) O₂ → x CO₂ ＋ (y/2) H₂O。原子量 H 1.0、C 12、O 16。気体は標準状態 22.4 L/mol。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const F = {
  ch4: { n: 'メタン CH₄', x: 1, y: 4, z: 0, eq: 'CH₄ ＋ 2O₂ → CO₂ ＋ 2H₂O' },
  c3h8: { n: 'プロパン C₃H₈', x: 3, y: 8, z: 0, eq: 'C₃H₈ ＋ 5O₂ → 3CO₂ ＋ 4H₂O' },
  etoh: { n: 'エタノール C₂H₅OH', x: 2, y: 6, z: 1, eq: 'C₂H₅OH ＋ 3O₂ → 2CO₂ ＋ 3H₂O' },
  oct: { n: 'オクタン C₈H₁₈', x: 8, y: 18, z: 0, eq: '2C₈H₁₈ ＋ 25O₂ → 16CO₂ ＋ 18H₂O' },
  c: { n: '炭素 C', x: 1, y: 0, z: 0, eq: 'C ＋ O₂ → CO₂' },
  h2: { n: '水素 H₂', x: 0, y: 2, z: 0, eq: '2H₂ ＋ O₂ → 2H₂O' },
};
const state = { f: 'ch4', m: 16 };
const lesson = { answer: 'show', lock: false };
$('fuelSeg').innerHTML = Object.entries(F).map(([k, v]) => `<button type="button" data-f="${k}">${v.n.split(' ')[0]}</button>`).join('');
function calc() { const f = F[state.f], M = 12 * f.x + 1 * f.y + 16 * f.z, n = state.m / M, o2 = n * (f.x + f.y / 4 - f.z / 2), co2 = n * f.x, h2o = (n * f.y) / 2; return { M, n, o2, co2, h2o, mO2: o2 * 32, mCO2: co2 * 44, mH2O: h2o * 18 }; }
const cv = $('plane'), ctx = cv.getContext('2d');
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, c = calc(), items = [['燃料', state.m, '#8a6b4a'], ['酸素', c.mO2, '#d0402b'], ['二酸化炭素', c.mCO2, '#5b6672'], ['水', c.mH2O, '#1f7ad1']];
  ctx.clearRect(0, 0, W, H);
  const mx = Math.max(...items.map((i) => i[1]), 1), base = H - 40, sc = (H - 90) / mx, bw = W * 0.12;
  items.forEach(([n, v, col], i) => { const x = W * (0.08 + i * 0.22) + (i >= 2 ? W * 0.04 : 0), hid = hidden && i > 0; ctx.fillStyle = hid ? '#e6e9ed' : col; const h = hid ? 30 : v * sc; ctx.fillRect(x, base - h, bw, h); ctx.fillStyle = '#1f2933'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(n, x + bw / 2, base + 16); ctx.font = `700 12px ${Plot.FONT}`; ctx.fillText(hid ? '？ g' : `${fmt(v, 1)} g`, x + bw / 2, base - h - 6); });
  ctx.fillStyle = '#1f2933'; ctx.font = `700 22px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText('＋', W * 0.30 + bw * 0.1, base - 30); ctx.fillText('→', W * 0.52 + bw * 0.1, base - 30); ctx.fillText('＋', W * 0.78 + bw * 0.1, base - 30);
  ctx.font = `13px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText(F[state.f].eq, 10, 20);
  if (!hidden) { ctx.fillStyle = '#5b6672'; ctx.fillText(`質量の合計：${fmt(state.m + c.mO2, 1)} g → ${fmt(c.mCO2 + c.mH2O, 1)} g（変わらない）`, 10, 40); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', f = F[state.f], c = calc();
  document.querySelectorAll('#fuelSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.f === state.f); b.disabled = lesson.lock && b.dataset.f !== state.f; });
  $('mR').value = state.m; $('mV').textContent = `${state.m} g`;
  $('calc').innerHTML = `${f.n}：分子量（式量）${c.M}<br>物質量 n ＝ ${state.m} ÷ ${c.M} ＝ ${fmt(c.n, 4)} mol<br>必要な空気（標準状態）：<b></b>`;
  hideable($('calc').querySelector('b'), `酸素 ${fmt(c.o2 * 22.4, 2)} L の約 5 倍 → ${fmt(c.o2 * 22.4 * 5, 1)} L`, hidden);
  const row = (n, mol, g, L) => `<tr><td style="text-align:left">${n}</td><td>${hidden && n !== '燃料' ? '？' : fmt(mol, 4)}</td><td>${hidden && n !== '燃料' ? '？' : fmt(g, 2)}</td><td>${L === null ? '－' : hidden ? '？' : fmt(L, 2)}</td></tr>`;
  $('tbl').innerHTML = `<table class="tbl"><tr><th>物質</th><th>物質量〔mol〕</th><th>質量〔g〕</th><th>体積〔L〕（標準状態の気体）</th></tr>${row('燃料', c.n, state.m, state.f === 'ch4' || state.f === 'c3h8' || state.f === 'h2' ? c.n * 22.4 : null)}${row('酸素 O₂', c.o2, c.mO2, c.o2 * 22.4)}${row('二酸化炭素 CO₂', c.co2, c.mCO2, c.co2 * 22.4)}${row('水 H₂O', c.h2o, c.mH2O, null)}</table>`;
  redraw();
}
document.querySelectorAll('#fuelSeg button').forEach((b) => b.addEventListener('click', () => { state.f = b.dataset.f; update(); }));
$('mR').addEventListener('input', (e) => { state.m = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('combustion-calc', (v, { entered }) => {
  if (entered) { if (F[v.fuel]) state.f = v.fuel; const x = Number(v.m); if (v.m !== null && v.m !== '' && v.m !== undefined && Number.isFinite(x)) state.m = x; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
