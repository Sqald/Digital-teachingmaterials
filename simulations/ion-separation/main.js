'use strict';

/*
 * 金属イオンの系統分離（化学 (3) 無機物質）
 * 教科書の 6 段階（めやす）。各段階で沈殿するイオンと沈殿の色。
 */

const { hideable, COLORS, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const ION = {
  Ag: ['Ag⁺', 0, 'AgCl', '#f4f4f4'], Pb: ['Pb²⁺', 0, 'PbCl₂', '#f4f4f4'], Cu: ['Cu²⁺', 1, 'CuS', '#1f1f1f'],
  Fe: ['Fe³⁺', 2, 'Fe(OH)₃', '#a0501e'], Al: ['Al³⁺', 2, 'Al(OH)₃', '#f0f0f0'], Zn: ['Zn²⁺', 3, 'ZnS', '#f4f4f4'],
  Ca: ['Ca²⁺', 4, 'CaCO₃', '#f4f4f4'], Ba: ['Ba²⁺', 4, 'BaCO₃', '#f4f4f4'], Na: ['Na⁺', 5, '炎色反応（黄）', '#ffb000'], K: ['K⁺', 5, '炎色反応（赤紫）', '#c060c8'],
};
const STEP = ['うすい塩酸 HCl を加える', '（酸性のまま）硫化水素 H₂S を通じる', '煮沸して H₂S を追い出し、硝酸で酸化してから、アンモニア水を多めに加える', '（塩基性で）H₂S を通じる', '炭酸アンモニウム (NH₄)₂CO₃ 水溶液を加える', 'ろ液の炎色反応を調べる'];
const state = { mix: ['Ag', 'Cu', 'Fe', 'Zn', 'Ca', 'Na'], step: 0, mystery: false };
const lesson = { answer: 'show', lock: false };
function renderIons() {
  const hidden = state.mystery;
  $('ions').innerHTML = Object.entries(ION).map(([k, v]) => `<label class="check"><input type="checkbox" data-i="${k}" ${state.mix.includes(k) ? 'checked' : ''} ${hidden || lesson.lock ? 'disabled' : ''}> ${hidden ? '？' : v[0]}</label>`).join('');
  if (hidden) $('ions').innerHTML = '<span>なぞの水溶液（ふくまれるイオンは、結果から考えよう）</span>';
  $('ions').querySelectorAll('input').forEach((c) => c.addEventListener('change', () => { const k = c.dataset.i; state.mix = c.checked ? [...state.mix, k] : state.mix.filter((x) => x !== k); state.step = 0; update(); }));
}
const cv = $('plane'), ctx = cv.getContext('2d');
function tube(x, y, w, h, liquid, ppt, label, sub) {
  ctx.fillStyle = liquid; ctx.fillRect(x, y + h * 0.25, w, h * 0.75 - w / 2); ctx.beginPath(); ctx.arc(x + w / 2, y + h - w / 2, w / 2, 0, Math.PI); ctx.fill();
  if (ppt.length) { ppt.forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + w / 2, y + h - w / 2 - i * 6, w / 2 - 2, 0, Math.PI); ctx.fill(); ctx.fillRect(x + 2, y + h - w / 2 - 6 - i * 6, w - 4, 6); }); }
  ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + h - w / 2); ctx.arc(x + w / 2, y + h - w / 2, w / 2, Math.PI, 0, true); ctx.lineTo(x + w, y); ctx.stroke();
  ctx.fillStyle = '#1f2933'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(label, x + w / 2, y + h + 14); if (sub) ctx.fillText(sub, x + w / 2, y + h + 28);
}
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height; ctx.clearRect(0, 0, W, H);
  const tw = Math.min(34, W / 16), th = H * 0.5, y = H * 0.12;
  for (let s = 0; s < state.step; s++) {
    const got = state.mix.filter((k) => ION[k][1] === s), x = W * 0.04 + s * (W * 0.15);
    const ppt = s === 5 ? [] : got.map((k) => ION[k][3]);
    const label = s === 5 ? (got.length ? '炎の色' : '色なし') : got.length ? '沈殿あり' : '沈殿なし';
    if (s === 5) { ctx.fillStyle = got.length ? ION[got[0]][3] : '#9ab0d8'; ctx.beginPath(); ctx.ellipse(x + tw / 2, y + th * 0.5, 14, 36, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#1f2933'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(label, x + tw / 2, y + th + 14); }
    else tube(x, y, tw, th, 'rgba(120,170,230,0.15)', ppt, label, hidden || state.mystery ? '' : got.map((k) => ION[k][2]).join('・'));
    ctx.fillStyle = '#5b6672'; ctx.font = `700 12px ${Plot.FONT}`; ctx.textAlign = 'center'; ctx.fillText(`${s + 1}`, x + tw / 2, y - 8);
  }
  if (state.step < 6) { const x = W * 0.04 + state.step * (W * 0.15); const left = state.mix.filter((k) => ION[k][1] >= state.step); tube(x, y, tw, th, Cu2(left) ? 'rgba(60,140,230,0.35)' : 'rgba(120,170,230,0.15)', [], 'ろ液', ''); ctx.fillStyle = COLORS.red; ctx.font = `700 12px ${Plot.FONT}`; ctx.fillText('次は？', x + tw / 2, y - 8); }
}
const Cu2 = (left) => left.includes('Cu');
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show';
  renderIons();
  $('steps').innerHTML = STEP.map((t, i) => `<li class="${i < state.step ? 'done' : i === state.step ? 'next' : ''}">${t}</li>`).join('');
  $('nextBtn').disabled = state.step >= 6;
  const found = state.mix.filter((k) => ION[k][1] < state.step);
  $('calc').innerHTML = `ここまでにわかったイオン：<b></b>${state.mystery ? '<br>ふくまれていたイオン：<span></span>' : ''}`;
  hideable($('calc').querySelector('b'), found.length ? found.map((k) => `${ION[k][0]}（${ION[k][2]}）`).join('、') : 'まだなし', hidden || state.mystery);
  if (state.mystery) hideable($('calc').querySelector('span'), state.mix.map((k) => ION[k][0]).join('、'), true);
  redraw();
}
$('nextBtn').addEventListener('click', () => { state.step = Math.min(6, state.step + 1); update(); });
$('resetBtn').addEventListener('click', () => { state.step = 0; update(); });
$('mysteryBtn').addEventListener('click', () => { const ks = Object.keys(ION); state.mix = ks.filter(() => Math.random() < 0.4); if (!state.mix.length) state.mix = ['Fe']; state.mystery = true; state.step = 0; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('ion-separation', (v, { entered }) => {
  if (entered) { if (v.ions) { state.mix = String(v.ions).split(',').map((s) => s.trim()).filter((s) => ION[s]); state.mystery = false; } if (v.mystery) { const ks = Object.keys(ION); state.mix = ks.filter(() => Math.random() < 0.4); if (!state.mix.length) state.mix = ['Fe']; state.mystery = true; } state.step = 0; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
