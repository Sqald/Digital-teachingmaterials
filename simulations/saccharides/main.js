'use strict';

/*
 * 糖類の構造と反応（化学 (5) 高分子化合物）
 * 単糖は六角形（グルコース・ガラクトース）・五角形（フルクトース）でかく。結合の点の印は還元性を示す部分（めやす）。
 */

const { hideable, COLORS, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const S = {
  glc: { n: 'グルコース（ブドウ糖）', kind: '単糖', f: 'C₆H₁₂O₆', units: ['G'], red: true, starch: false, hyd: null },
  fru: { n: 'フルクトース（果糖）', kind: '単糖', f: 'C₆H₁₂O₆', units: ['F'], red: true, starch: false, hyd: null },
  mal: { n: 'マルトース（麦芽糖）', kind: '二糖', f: 'C₁₂H₂₂O₁₁', units: ['G', 'G'], red: true, starch: false, hyd: ['glc', 'glc'], enz: 'マルターゼ' },
  suc: { n: 'スクロース（ショ糖）', kind: '二糖', f: 'C₁₂H₂₂O₁₁', units: ['G', 'F'], red: false, starch: false, hyd: ['glc', 'fru'], enz: 'インベルターゼ' },
  lac: { n: 'ラクトース（乳糖）', kind: '二糖', f: 'C₁₂H₂₂O₁₁', units: ['Ga', 'G'], red: true, starch: false, hyd: ['gal', 'glc'], enz: 'ラクターゼ' },
  sta: { n: 'デンプン', kind: '多糖', f: '(C₆H₁₀O₅)ₙ', units: ['G', 'G', 'G', 'G', 'G', 'G', 'G'], red: false, starch: true, hyd: ['mal'], enz: 'アミラーゼ（→ マルトース）' },
  cel: { n: 'セルロース', kind: '多糖', f: '(C₆H₁₀O₅)ₙ', units: ['G', 'G', 'G', 'G', 'G', 'G', 'G'], red: false, starch: false, hyd: ['glc'], enz: 'セルラーゼ（→ セロビオース → グルコース）' },
  gal: { n: 'ガラクトース', kind: '単糖', f: 'C₆H₁₂O₆', units: ['Ga'], red: true, starch: false, hyd: null },
};
const LIST = ['glc', 'fru', 'mal', 'suc', 'lac', 'sta', 'cel'];
const state = { s: 'suc', fehl: false, iod: false, hyd: false };
const lesson = { answer: 'show', lock: false };
$('sSel').innerHTML = LIST.map((k) => `<option value="${k}">${S[k].n}</option>`).join('');
const now = () => { const s = S[state.s]; if (!state.hyd || !s.hyd) return { red: s.red, starch: s.starch, units: s.units, label: s.n }; const parts = s.hyd.map((k) => S[k]); return { red: true, starch: false, units: parts.flatMap((p) => p.units), label: `${parts.map((p) => p.n.split('（')[0]).join(' ＋ ')}（加水分解後）`, split: true }; };
const cv = $('plane'), ctx = cv.getContext('2d');
function ring(x, y, r, t) { const n = t === 'F' ? 5 : 6; ctx.beginPath(); for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (2 * Math.PI * i) / n; const px = x + r * Math.cos(a), py = y + r * Math.sin(a); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.closePath(); ctx.fillStyle = t === 'F' ? 'rgba(226,112,58,0.25)' : t === 'Ga' ? 'rgba(154,74,176,0.2)' : 'rgba(31,122,209,0.2)'; ctx.fill(); ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = '#1f2933'; ctx.font = `700 12px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(t === 'F' ? 'Fru' : t === 'Ga' ? 'Gal' : 'Glc', x, y + 4); }
function draw() {
  const hidden = lesson.answer !== 'show', N = now();
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height; ctx.clearRect(0, 0, W, H);
  const k = N.units.length, rr = Math.min(26, (W * 0.7) / (k * 2.8)), gap = rr * 2.6, x0 = W * 0.35 - ((k - 1) * gap) / 2, y = H * 0.25;
  N.units.forEach((u, i) => { const x = x0 + i * gap; if (i > 0 && !N.split) { ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - gap + rr, y); ctx.lineTo(x - rr, y); ctx.stroke(); ctx.fillStyle = COLORS.red; ctx.font = `10px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText('O', x - gap / 2, y - 4); } ring(x + (N.split ? (i - (k - 1) / 2) * 10 : 0), y, rr, u); });
  ctx.fillStyle = '#5b6672'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(N.label, W * 0.35, y + rr + 22);
  // 試験管 2 本
  [['フェーリング液', state.fehl, N.red ? '#c0381e' : '#3a8ad0', '#3a8ad0'], ['ヨウ素液', state.iod, N.starch ? '#3a2a80' : '#c89a40', '#c89a40']].forEach(([n, done, after, before], i) => {
    const tx = W * (0.75 + i * 0.12), tw = 30, ty = H * 0.35, th = H * 0.5, col = done ? (hidden && false ? before : after) : before;
    ctx.fillStyle = col; ctx.globalAlpha = 0.6; ctx.fillRect(tx, ty + th * 0.3, tw, th * 0.7 - tw / 2); ctx.beginPath(); ctx.arc(tx + tw / 2, ty + th - tw / 2, tw / 2, 0, Math.PI); ctx.fill(); ctx.globalAlpha = 1;
    if (done && i === 0 && N.red) { ctx.fillStyle = '#b02a10'; ctx.beginPath(); ctx.arc(tx + tw / 2, ty + th - tw / 2, tw / 2 - 2, 0, Math.PI); ctx.fill(); }
    ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx, ty + th - tw / 2); ctx.arc(tx + tw / 2, ty + th - tw / 2, tw / 2, Math.PI, 0, true); ctx.lineTo(tx + tw, ty); ctx.stroke();
    ctx.fillStyle = '#1f2933'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(n, tx + tw / 2, ty + th + 14); ctx.fillStyle = done ? COLORS.red : '#9aa5b1'; ctx.fillText(done ? (i === 0 ? (N.red ? '赤い沈殿' : '変化なし') : N.starch ? '青紫色' : '変化なし') : 'まだ', tx + tw / 2, ty + th + 28);
  });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', s = S[state.s], N = now();
  $('sSel').value = state.s; $('sSel').disabled = lesson.lock; $('hydBtn').disabled = !s.hyd || state.hyd;
  $('calc').innerHTML = `${s.n}：${s.kind} ${s.f}<br>還元性：<b></b>${s.hyd ? `<br>加水分解すると：<span></span>` : ''}`;
  hideable($('calc').querySelector('b'), N.red ? 'ある（フェーリング液を還元する）' : 'ない', hidden);
  if (s.hyd) hideable($('calc').querySelector('span'), `${s.hyd.map((k) => S[k].n).join(' ＋ ')}（酵素：${s.enz}）`, hidden);
  redraw();
}
$('sSel').addEventListener('change', (e) => { state.s = e.target.value; state.fehl = state.iod = state.hyd = false; update(); });
$('fehBtn').addEventListener('click', () => { state.fehl = true; update(); });
$('iodBtn').addEventListener('click', () => { state.iod = true; update(); });
$('hydBtn').addEventListener('click', () => { state.hyd = true; state.fehl = state.iod = false; update(); });
$('resetBtn').addEventListener('click', () => { state.fehl = state.iod = state.hyd = false; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('saccharides', (v, { entered }) => {
  if (entered) { if (S[v.sugar]) state.s = v.sugar; state.fehl = state.iod = state.hyd = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
