'use strict';

/*
 * 目のしくみと盲斑（生物 (4) 動物の反応・中学の「感覚器官」の発展）
 * 目を 1 枚のレンズのモデルにする。レンズから網膜まで 17 mm。焦点距離 f は水晶体の厚さ 0〜1 で 17.0〜15.0 mm（めやす、近点はおよそ 13 cm）。
 * 像の位置 di ＝ 1/(1/f − 1/do)。網膜とのずれから、ぼけの円の大きさをかく。盲斑は見つめる点から耳側へ約 15°（13〜18°）。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const RET = 17;
const state = { mode: 'focus', d: 0.5, th: 0.2, ang: 5 };
const lesson = { answer: 'show', lock: false };
const fOf = (th) => 17 - 2 * th;
const thFor = (dm) => { const f = 1 / (1 / RET + 1 / (dm * 1000)); return Math.max(0, Math.min(1, (17 - f) / 2)); };
const di = () => { const f = fOf(state.th), d = state.d * 1000; return 1 / (1 / f - 1 / d); };
const cv = $('plane'), ctx = cv.getContext('2d');
function eye(cx, cy, R) {
  ctx.fillStyle = '#fbf6ef'; ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#d06a6a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, R - 3, -Math.PI * 0.75, Math.PI * 0.75); ctx.stroke();
}
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height; ctx.clearRect(0, 0, W, H);
  if (H < 40) return;
  const R = H * 0.36, cx = W * 0.68, cy = H * 0.5, lensX = cx - R * 0.78, k = (R * 1.7) / RET; // mm → px
  eye(cx, cy, R);
  const retX = lensX + RET * k;
  if (state.mode === 'focus') {
    const lw = 8 + 10 * state.th; ctx.fillStyle = 'rgba(120,180,240,0.6)'; ctx.beginPath(); ctx.ellipse(lensX, cy, lw, R * 0.45, 0, 0, 7); ctx.fill(); ctx.strokeStyle = '#1f7ad1'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#c86a3a'; ctx.fillRect(lensX - 6, cy - R * 0.62, 12, 14); ctx.fillRect(lensX - 6, cy + R * 0.62 - 14, 12, 14); ctx.fillStyle = '#5b6672'; ctx.font = `10px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText('毛様体', lensX, cy - R * 0.68);
    const objX = Math.max(14, lensX - (W * 0.5) * Math.min(1, state.d / 2)), objH = R * 0.35;
    ctx.strokeStyle = '#2f9a4a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(objX, cy); ctx.lineTo(objX, cy - objH); ctx.stroke(); ctx.fillStyle = '#2f9a4a'; ctx.beginPath(); ctx.moveTo(objX, cy - objH - 8); ctx.lineTo(objX - 6, cy - objH + 2); ctx.lineTo(objX + 6, cy - objH + 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1f2933'; ctx.font = `11px ${Plot.FONT}`; ctx.fillText(`${fmt(state.d, 2)} m${state.d > 2 ? '（図は縮めている）' : ''}`, objX + 4, cy + 16);
    const D = di(), imgX = lensX + D * k, blur = Math.abs(D - RET) / D * R * 0.45 * 2;
    ctx.strokeStyle = 'rgba(232,150,40,0.85)'; ctx.lineWidth = 1.5;
    for (const yy of [-R * 0.4, 0, R * 0.4]) { ctx.beginPath(); ctx.moveTo(objX, cy - objH); ctx.lineTo(lensX, cy + yy); const imgY = cy + objH * (D / (state.d * 1000)); const tx = Math.min(retX, imgX), t = (tx - lensX) / (imgX - lensX); ctx.lineTo(tx, cy + yy + (imgY - (cy + yy)) * t); if (imgX < retX) { const sl = (imgY - (cy + yy)) / (imgX - lensX); ctx.lineTo(retX, imgY + sl * (retX - imgX)); } ctx.stroke(); }
    if (!hidden) { ctx.fillStyle = COLORS.red; ctx.beginPath(); ctx.arc(retX - 2, cy + objH * (D / (state.d * 1000)), Math.max(2, blur / 2), 0, 7); ctx.globalAlpha = 0.4; ctx.fill(); ctx.globalAlpha = 1; }
  } else {
    ctx.fillStyle = 'rgba(120,180,240,0.6)'; ctx.beginPath(); ctx.ellipse(lensX, cy, 10, R * 0.45, 0, 0, 7); ctx.fill();
    // 視神経（耳側から見ると鼻側にある：図では下側）
    const bsA = (15 * Math.PI) / 180, bx = cx + Math.cos(bsA) * R, by = cy + Math.sin(bsA) * R;
    ctx.fillStyle = '#e8c860'; ctx.beginPath(); ctx.arc(bx, by, 8, 0, 7); ctx.fill(); ctx.strokeStyle = '#e8c860'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + 40, by + 30); ctx.stroke();
    ctx.fillStyle = '#1f2933'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText('視神経', bx + 30, by + 46); ctx.fillText('盲斑', bx + 10, by - 6);
    const fx = cx + R, fy = cy; ctx.fillStyle = '#9a4ab0'; ctx.beginPath(); ctx.arc(fx - 3, fy, 5, 0, 7); ctx.fill(); ctx.fillText('黄斑（見つめた物の像）', fx - 120, fy - 10);
    const a = (state.ang * Math.PI) / 180, px = lensX - W * 0.4, py = cy - Math.tan(a) * W * 0.4;
    ctx.strokeStyle = 'rgba(232,150,40,0.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(lensX, cy); const ia = a; ctx.lineTo(cx + Math.cos(ia) * R, cy + Math.sin(ia) * R); ctx.stroke();
    ctx.fillStyle = COLORS.red; ctx.beginPath(); ctx.arc(px, py, 6, 0, 7); ctx.fill(); ctx.fillStyle = '#1f2933'; ctx.fillText('●', px - 4, py - 10);
    ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 1; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(lensX - W * 0.4, cy); ctx.lineTo(fx, cy); ctx.stroke(); ctx.setLineDash([]); ctx.fillText('＋（見つめる点）', lensX - W * 0.4, cy - 8);
    const onBS = Math.abs(state.ang - 15) < 2.5; if (!hidden) { ctx.fillStyle = onBS ? COLORS.red : '#2f9a4a'; ctx.font = `700 14px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(onBS ? '像が盲斑に → ● が見えない！' : '● は見える', W * 0.35, H * 0.92); }
  }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show';
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  const f = state.mode === 'focus'; $('dRow').hidden = $('fRow').hidden = $('autoRow').hidden = !f; $('aRow').hidden = f; $('testBox').hidden = f;
  $('dR').value = state.d; $('dV').textContent = `${fmt(state.d, 2)} m`; $('fR').value = state.th; $('fV').textContent = state.th < 0.33 ? 'うすい' : state.th < 0.66 ? 'ふつう' : '厚い'; $('aR').value = state.ang; $('aV').textContent = `${fmt(state.ang, 1)}°`;
  if (f) {
    const D = di(), off = D - RET, need = thFor(state.d);
    $('calc').innerHTML = `焦点距離 ${fmt(fOf(state.th), 2)} mm、像はレンズから ${fmt(D, 2)} mm（網膜は ${RET} mm）<br>見え方：<b></b><br>この距離にピントを合わせる水晶体：<span></span>`;
    hideable($('calc').querySelector('b'), Math.abs(off) < 0.08 ? 'はっきり見える' : off > 0 ? 'ぼやける（像が網膜より後ろ → 水晶体を厚くする）' : 'ぼやける（像が網膜より前 → 水晶体をうすくする）', hidden);
    hideable($('calc').querySelector('span'), state.d < 0.13 ? '近すぎて合わせられない（近点より近い）' : `${need < 0.33 ? 'うすい' : need < 0.66 ? 'ふつう' : '厚い'}（焦点距離 ${fmt(fOf(need), 2)} mm）`, hidden);
  } else {
    $('calc').innerHTML = `見つめる点から ${fmt(state.ang, 1)}° の方向の物<br>像のできる場所：<b></b>`;
    hideable($('calc').querySelector('b'), Math.abs(state.ang - 15) < 2.5 ? '盲斑の上（見えない）' : '視細胞のある網膜の上（見える）', hidden);
  }
  redraw();
}
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
for (const [id, k] of [['dR', 'd'], ['fR', 'th'], ['aR', 'ang']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('autoBtn').addEventListener('click', () => { state.th = thFor(state.d); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('eye-vision', (v, { entered }) => {
  if (entered) { if (v.mode === 'focus' || v.mode === 'blind') state.mode = v.mode; const d = Number(v.d); if (v.d !== null && v.d !== '' && v.d !== undefined && Number.isFinite(d) && d > 0) state.d = d; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
