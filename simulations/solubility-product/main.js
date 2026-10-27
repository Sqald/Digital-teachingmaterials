'use strict';

/*
 * 溶解度積と沈殿（化学 (2) 電離平衡）
 * 1 : 1 の塩。Ksp（25℃、mol²/L²）：AgCl 1.8 × 10⁻¹⁰、AgBr 5.2 × 10⁻¹³、BaSO₄ 1.0 × 10⁻¹⁰。
 * 混ぜたあとの濃度 a・b（混合の体積は考えない）。a·b ＞ Ksp なら (a − s)(b − s) ＝ Ksp となる s だけ沈殿する。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const SALT = {
  agcl: { n: 'AgCl', m: 'Ag⁺', x: 'Cl⁻', ksp: 1.8e-10, col: '#f4f4f4' },
  agbr: { n: 'AgBr', m: 'Ag⁺', x: 'Br⁻', ksp: 5.2e-13, col: '#f4ecc4' },
  baso4: { n: 'BaSO₄', m: 'Ba²⁺', x: 'SO₄²⁻', ksp: 1.0e-10, col: '#f8f8f8' },
};
const state = { s: 'agcl', lm: -4, lx: -4 };
const lesson = { answer: 'show', lock: false };
$('saltSeg').innerHTML = Object.entries(SALT).map(([k, v]) => `<button type="button" data-s="${k}">${v.n}</button>`).join('');
const sup = (n) => String(n).replace(/-/g, '⁻').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
const sci = (v) => { if (v <= 0) return '0'; const e = Math.floor(Math.log10(v) + 1e-9); return `${fmt(v / 10 ** e, 2)} × 10${sup(e)}`; };
function result() { const S = SALT[state.s], a = 10 ** state.lm, b = 10 ** state.lx, P = a * b; if (P <= S.ksp) return { a, b, P, ppt: 0 }; const B = a + b, s = (B - Math.sqrt(B * B - 4 * (P - S.ksp))) / 2; return { a, b, P, ppt: s, a2: a - s, b2: b - s }; }
const plane = new Plane($('plane'), { equal: false, xmin: -8, xmax: -1, ymin: -8, ymax: -1, pad: { l: 44, r: 10, t: 10, b: 26 } });
const sc = $('scene'), sctx = sc.getContext('2d');
function drawScene() {
  const hidden = lesson.answer !== 'show', S = SALT[state.s], R = result();
  const r = sc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; sc.width = Math.max(1, r.width * dpr); sc.height = Math.max(1, r.height * dpr); sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height; sctx.clearRect(0, 0, W, H);
  const bx = W * 0.15, bw = W * 0.7, bt = H * 0.18, bb = H * 0.88;
  const cloud = !hidden && R.ppt > 0 ? Math.min(0.85, 0.2 + 0.12 * (Math.log10(R.ppt) + 7)) : 0;
  sctx.fillStyle = 'rgba(120,170,230,0.2)'; sctx.fillRect(bx, bt + 20, bw, bb - bt - 20);
  if (cloud > 0) { sctx.fillStyle = `rgba(235,235,235,${cloud})`; sctx.fillRect(bx, bt + 20, bw, bb - bt - 20); sctx.fillStyle = S.col; sctx.strokeStyle = '#c3cad2'; for (let k = 0; k < 30 * cloud; k++) { sctx.beginPath(); sctx.arc(bx + 8 + ((k * 37) % (bw - 16)), bb - 6 - ((k * 13) % 14), 4, 0, 7); sctx.fill(); sctx.stroke(); } }
  sctx.strokeStyle = '#5b6672'; sctx.lineWidth = 3; sctx.beginPath(); sctx.moveTo(bx, bt); sctx.lineTo(bx, bb); sctx.lineTo(bx + bw, bb); sctx.lineTo(bx + bw, bt); sctx.stroke();
  sctx.fillStyle = '#1f2933'; sctx.font = `12px ${Plot.FONT}`; sctx.textAlign = 'center'; sctx.fillText(hidden ? '沈殿する？' : R.ppt > 0 ? `${S.n} の沈殿ができる` : 'とけたまま（沈殿なし）', W / 2, bt - 6);
}
function draw() {
  const hidden = lesson.answer !== 'show', S = SALT[state.s], lk = Math.log10(S.ksp);
  drawScene();
  plane.begin(); plane.grid(); plane.axes({ ox: -8, oy: -8, xFormat: (v) => `10${sup(v)}`, yFormat: (v) => `10${sup(v)}` });
  plane.text(`[${S.x}]`, -1.2, -7.6, { size: 12, bold: true, align: 'right' }); plane.text(`[${S.m}]`, -7.9, -1.3, { size: 12, bold: true });
  if (!hidden) { plane.poly([[-8, lk + 8], [lk + 8, -8], [-1, -8], [-1, -1], [-8, -1]], { fill: 'rgba(208,64,43,0.08)', close: true, clip: true }); plane.func((x) => lk - x, { color: COLORS.red, width: 2.5 }); plane.text('沈殿する', -2.5, -1.6, { size: 12, bold: true, color: COLORS.red }); plane.text('沈殿しない', -7.6, -7.3, { size: 12, bold: true, color: COLORS.main }); }
  const R = result(); plane.point(state.lx, state.lm, { r: 7, color: COLORS.warm });
  if (!hidden && R.ppt > 0) { plane.point(Math.log10(R.b2), Math.log10(R.a2), { r: 5, color: COLORS.red, hollow: true }); plane.segment(state.lx, state.lm, Math.log10(R.b2), Math.log10(R.a2), { color: 'rgba(208,64,43,0.6)', width: 1.5, dash: [4, 3] }); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', S = SALT[state.s], R = result();
  document.querySelectorAll('#saltSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.s === state.s); b.disabled = lesson.lock && b.dataset.s !== state.s; });
  $('mName').textContent = `[${S.m}]`; $('xName').textContent = `[${S.x}]`; $('mR').value = state.lm; $('xR').value = state.lx; $('mV').textContent = sci(R.a); $('xV').textContent = sci(R.b);
  $('calc').innerHTML = `Ksp（${S.n}）＝ ${sci(S.ksp)} mol²/L²<br>濃度の積 ＝ ${sci(R.a)} × ${sci(R.b)} ＝ ${sci(R.P)}<br>判定：<b></b><br>沈殿する量：<span></span><br>この ${S.x} の濃度の中で ${S.n} がとける量：${sci(S.ksp / R.b)} mol/L（純水では ${sci(Math.sqrt(S.ksp))}）`;
  hideable($('calc').querySelector('b'), R.P > S.ksp ? `Ksp より大きい → 沈殿する` : 'Ksp 以下 → 沈殿しない', hidden);
  hideable($('calc').querySelector('span'), R.ppt > 0 ? `${sci(R.ppt)} mol/L 分（残る ${S.m} ${sci(R.a2)}、${S.x} ${sci(R.b2)}）` : 'なし', hidden);
  redraw();
}
document.querySelectorAll('#saltSeg button').forEach((b) => b.addEventListener('click', () => { state.s = b.dataset.s; update(); }));
for (const [id, k] of [['mR', 'lm'], ['xR', 'lx']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('plane').addEventListener('click', (e) => { const p = plane.eventPos(e); if (p.x < -8 || p.x > -1 || p.y < -8 || p.y > -1) return; state.lx = Math.round(p.x * 100) / 100; state.lm = Math.round(p.y * 100) / 100; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('solubility-product', (v, { entered }) => {
  if (entered) { if (SALT[v.salt]) state.s = v.salt; for (const [k, key] of [['lm', 'cation'], ['lx', 'anion']]) { const x = Number(v[key]); if (v[key] !== null && v[key] !== '' && v[key] !== undefined && Number.isFinite(x) && x > 0) state[k] = Math.log10(x); } }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
