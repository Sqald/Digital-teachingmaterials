'use strict';

/*
 * 体液の濃度の調節（生物基礎 (2) 体内環境の維持）
 * 血しょう中の濃度（mg/mL、教科書の表のめやす）：グルコース 1.0、尿素 0.3、Na⁺ 3.2、イヌリン 1.0（注射した値）。
 * 尿の濃度：イヌリン ＝ 1.0 × 濃縮率、尿素 ≒ 0.3 × 濃縮率 × 0.5（半分は再吸収）、Na⁺ ≒ 3.5 × (1.5/尿の量)^0.5、グルコース 0。
 * バソプレシン：尿の量を 0.6 倍、イヌリンの濃縮率を 1/0.6 倍（原尿の量は変えない）。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { u: 1.5, k: 120, adh: false };
const lesson = { answer: 'show', lock: false };
function calc() {
  const u = state.adh ? state.u * 0.6 : state.u, k = state.adh ? state.k / 0.6 : state.k, F = u * k; // L/日
  const S = [['グルコース', 1.0, 0], ['尿素', 0.3, 0.3 * k * 0.5], ['ナトリウムイオン', 3.2, Math.min(3.2 * k, 3.5 * Math.sqrt(1.5 / u))], ['イヌリン', 1.0, 1.0 * k]];
  return { u, k, F, rows: S.map(([n, p, c]) => { const fil = p * F, exc = c * u, re = fil - exc; return { n, p, c, fil, exc, re, rate: fil > 0 ? re / fil : 0, conc: p > 0 ? c / p : 0 }; }) };
}
const cv = $('plane'), ctx = cv.getContext('2d');
let anim = 0;
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, C = calc(); ctx.clearRect(0, 0, W, H);
  // 糸球体とボーマンのう
  const gx = W * 0.12, gy = H * 0.3; ctx.strokeStyle = '#c0583a'; ctx.lineWidth = 3; ctx.beginPath(); for (let k = 0; k < 30; k++) { const a = k * 0.8; ctx.lineTo(gx + Math.cos(a) * 16 + k * 0.4, gy + Math.sin(a) * 16); } ctx.stroke();
  ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(gx + 6, gy, 30, -Math.PI * 0.35, Math.PI * 1.35, false); ctx.stroke();
  ctx.fillStyle = '#1f2933'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText('糸球体・ボーマンのう', gx + 6, gy - 40);
  // 細尿管
  const path = [[gx + 30, gy + 16], [W * 0.35, gy + 16], [W * 0.38, H * 0.8], [W * 0.45, H * 0.8], [W * 0.48, gy + 16], [W * 0.7, gy + 16], [W * 0.75, H * 0.9]];
  ctx.strokeStyle = '#e8c860'; ctx.lineWidth = 12; ctx.lineJoin = 'round'; ctx.beginPath(); path.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
  ctx.fillStyle = '#1f2933'; ctx.fillText('細尿管', W * 0.25, gy + 4); ctx.fillText('集合管', W * 0.76, H * 0.62); ctx.fillText(`尿 ${fmt(C.u, 2)} L/日`, W * 0.75, H * 0.98);
  // 再吸収の矢印
  ctx.strokeStyle = 'rgba(31,122,209,0.7)'; ctx.lineWidth = 2; for (const [x, y] of [[W * 0.22, gy + 26], [W * 0.3, gy + 26], [W * 0.38, H * 0.55], [W * 0.58, gy + 26], [W * 0.72, H * 0.6]]) { const w = x > W * 0.7 && state.adh ? 3.5 : 2; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 26); ctx.lineTo(x - 5, y + 20); ctx.moveTo(x, y + 26); ctx.lineTo(x + 5, y + 20); ctx.stroke(); }
  ctx.fillStyle = '#1f7ad1'; ctx.fillText('再吸収（血液へもどる）', W * 0.3, H * 0.62);
  ctx.fillStyle = '#5b6672'; ctx.textAlign = 'left'; ctx.fillText(`原尿 ${fmt(C.F, 0)} L/日 → 尿 ${fmt(C.u, 2)} L/日（水の ${fmt(100 * (1 - C.u / C.F), 1)}% が再吸収）`, 10, H - 8);
  // 流れる粒
  ctx.fillStyle = '#1f7ad1'; for (let k = 0; k < 10; k++) { const s = (k / 10 + anim * 0.15) % 1, seg = s * (path.length - 1), i = Math.floor(seg), f = seg - i, [x1, y1] = path[i], [x2, y2] = path[Math.min(i + 1, path.length - 1)]; ctx.globalAlpha = 1 - s * 0.85; ctx.beginPath(); ctx.arc(x1 + (x2 - x1) * f, y1 + (y2 - y1) * f, 3, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', C = calc();
  $('uR').value = state.u; $('uV').textContent = `${fmt(state.u, 2)} L`; $('iR').value = state.k; $('iV').textContent = `${state.k} 倍`; $('adhChk').checked = state.adh;
  const cell = (v, d) => (hidden ? '？' : fmt(v, d));
  $('tbl').innerHTML = `<table class="tbl"><tr><th>物質</th><th>血しょう〔mg/mL〕</th><th>尿〔mg/mL〕</th><th>濃縮率</th><th>こし出された〔g/日〕</th><th>再吸収〔g/日〕</th><th>再吸収率</th></tr>${C.rows.map((r) => `<tr><td style="text-align:left">${r.n}</td><td>${fmt(r.p, 1)}</td><td>${fmt(r.c, 1)}</td><td>${fmt(r.conc, 1)}</td><td>${cell(r.fil, 1)}</td><td>${cell(r.re, 1)}</td><td>${hidden ? '？' : `${fmt(r.rate * 100, 1)}%`}</td></tr>`).join('')}</table>`;
  $('calc').innerHTML = `原尿の量 ＝ 尿の量 × イヌリンの濃縮率<br>　＝ ${fmt(C.u, 2)} × ${fmt(C.k, 0)} ＝ <b></b>${state.adh ? '<br>バソプレシンで水の再吸収がふえ、尿は少なく・こくなる' : ''}`;
  hideable($('calc').querySelector('b'), `${fmt(C.F, 0)} L/日`, hidden);
  redraw();
}
let last = 0;
function loop(now) { anim += Math.min(0.05, (now - last) / 1000); last = now; draw(); requestAnimationFrame(loop); }
for (const [id, k] of [['uR', 'u'], ['iR', 'k']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('adhChk').addEventListener('change', (e) => { state.adh = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update(); requestAnimationFrame(loop);

window.Steps.init('body-fluid', (v, { entered }) => {
  if (entered) { for (const [k, key] of [['u', 'urine'], ['k', 'inulin']]) { const x = Number(v[key]); if (v[key] !== null && v[key] !== '' && v[key] !== undefined && Number.isFinite(x)) state[k] = x; } if (v.adh !== undefined) state.adh = !!v.adh; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
