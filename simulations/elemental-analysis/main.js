'use strict';

/*
 * 元素分析と組成式（化学 (4) 有機化合物）
 * 原子量 H 1.0、C 12、O 16。試料の分子式から、燃やしてできる CO₂・H₂O の質量を計算し、生徒の手順どおりに組成式へもどす。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const SM = [
  { n: '試料 A', real: 'エタノール', f: [2, 6, 1] }, { n: '試料 B', real: '酢酸', f: [2, 4, 2] }, { n: '試料 C', real: 'グルコース', f: [6, 12, 6] },
  { n: '試料 D', real: '酢酸エチル', f: [4, 8, 2] }, { n: '試料 E', real: '安息香酸', f: [7, 6, 2] }, { n: '試料 F', real: 'ジエチルエーテル', f: [4, 10, 1] },
];
const state = { sm: 0, m: 23, p: 1, swap: false };
const lesson = { answer: 'show', lock: false };
$('smSel').innerHTML = SM.map((s, i) => `<option value="${i}">${s.n}</option>`).join('');
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
function calc() {
  const [c, h, o] = SM[state.sm].f, M = 12 * c + h + 16 * o, n = state.m / M;
  const co2 = n * c * 44 * state.p, h2o = (n * h) / 2 * 18 * state.p;
  const mC = (co2 * 12) / 44, mH = (h2o * 2) / 18, mO = state.m * state.p - mC - mH;
  const g = gcd(gcd(c, h), o || c), emp = [c / g, h / g, o / g];
  return { M, co2, h2o, mC, mH, mO, emp, k: g };
}
const fml = ([c, h, o]) => `C${c > 1 ? sub(c) : ''}H${h > 1 ? sub(h) : ''}${o ? `O${o > 1 ? sub(o) : ''}` : ''}`;
const sub = (n) => String(n).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[d]);
const cv = $('plane'), ctx = cv.getContext('2d');
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, R = calc(), y = H * 0.45; ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#5b6672'; ctx.font = `11px ${Plot.FONT}`; ctx.textAlign = 'center';
  // 酸素 → 燃焼管 → 管1 → 管2
  ctx.fillText('乾いた O₂ →', W * 0.06, y - 12);
  ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 2; ctx.strokeRect(W * 0.12, y - 18, W * 0.34, 36);
  ctx.fillStyle = `rgba(200,${200 - 120 * state.p},${120 - 80 * state.p},0.35)`; ctx.fillRect(W * 0.14, y - 10, W * 0.08, 20); ctx.fillStyle = '#1f2933'; ctx.fillText('試料', W * 0.18, y + 34);
  ctx.fillStyle = '#3a2a20'; ctx.fillRect(W * 0.28, y - 12, W * 0.12, 24); ctx.fillStyle = '#1f2933'; ctx.fillText('酸化銅(Ⅱ)', W * 0.34, y + 34);
  ctx.fillStyle = '#e2703a'; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(W * (0.15 + k * 0.08), y + 40); ctx.quadraticCurveTo(W * (0.17 + k * 0.08), y + 22, W * (0.19 + k * 0.08), y + 40); ctx.fill(); }
  const tubes = state.swap ? [['ソーダ石灰', '#d8dde3', R.co2 + R.h2o, 'CO₂ と H₂O'], ['塩化カルシウム', '#f4f4f4', 0, '（何も残っていない）']] : [['塩化カルシウム', '#f4f4f4', R.h2o, 'H₂O'], ['ソーダ石灰', '#d8dde3', R.co2, 'CO₂']];
  tubes.forEach(([n, col, dm, what], i) => { const x = W * (0.52 + i * 0.24), w = W * 0.18; ctx.fillStyle = col; ctx.fillRect(x, y - 18, w, 36); ctx.strokeStyle = '#5b6672'; ctx.strokeRect(x, y - 18, w, 36); ctx.fillStyle = '#1f2933'; ctx.font = `12px ${Plot.FONT}`; ctx.fillText(n, x + w / 2, y + 34); ctx.font = `700 12px ${Plot.FONT}`; ctx.fillStyle = COLORS.red; ctx.fillText(`＋${fmt(dm, 2)} mg`, x + w / 2, y - 26); ctx.font = `11px ${Plot.FONT}`; ctx.fillStyle = '#5b6672'; ctx.fillText(`吸収：${what}`, x + w / 2, y + 50); ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(x - W * 0.06, y); ctx.lineTo(x, y); ctx.stroke(); });
  if (state.swap) { ctx.fillStyle = COLORS.red; ctx.font = `700 13px ${Plot.FONT}`; ctx.fillText('順番が逆だと、H₂O と CO₂ を分けて測れない！', W / 2, H * 0.9); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', R = calc(), S = SM[state.sm];
  $('smSel').value = state.sm; $('smSel').disabled = lesson.lock; $('swapBtn').textContent = state.swap ? '正しい順番にもどす' : '吸収管の順番を入れかえる';
  $('mR').value = state.m; $('mV').textContent = `${fmt(state.m, 1)} mg`; $('pR').value = state.p; $('pV').textContent = `${Math.round(state.p * 100)}%`;
  const full = state.p >= 0.999 && !state.swap;
  const nC = R.mC / 12, nH = R.mH / 1, nO = R.mO / 16, mn = Math.min(nC, nH, nO > 1e-9 ? nO : Infinity);
  $('tbl').innerHTML = `<table class="tbl"><tr><th></th><th>C</th><th>H</th><th>O</th></tr><tr><th>質量〔mg〕</th><td>${fmt(R.mC, 2)}</td><td>${fmt(R.mH, 2)}</td><td>${fmt(Math.max(0, R.mO), 2)}</td></tr><tr><th>÷ 原子量</th><td>${fmt(nC, 3)}</td><td>${fmt(nH, 3)}</td><td>${fmt(Math.max(0, nO), 3)}</td></tr><tr><th>いちばん小さい数で割る</th><td>${fmt(nC / mn, 2)}</td><td>${fmt(nH / mn, 2)}</td><td>${fmt(Math.max(0, nO) / mn, 2)}</td></tr></table>`;
  $('calc').innerHTML = `CO₂ ${fmt(R.co2, 2)} mg → C ＝ ${fmt(R.co2, 2)} × 12/44 ＝ ${fmt(R.mC, 2)} mg<br>H₂O ${fmt(R.h2o, 2)} mg → H ＝ ${fmt(R.h2o, 2)} × 2/18 ＝ ${fmt(R.mH, 2)} mg<br>O ＝ ${fmt(state.m * state.p, 2)} − ${fmt(R.mC, 2)} − ${fmt(R.mH, 2)} ＝ ${fmt(R.mO, 2)} mg${full ? '' : '<br>（まだ燃やし終わっていない／順番がちがうので正しく求められない）'}<br>組成式：<b></b><br>分子量 ${R.M} のとき分子式：<span></span><br>この物質：<i></i>`;
  hideable($('calc').querySelector('b'), full ? fml(R.emp) : '－', hidden);
  hideable($('calc').querySelector('i'), S.real, hidden);
  hideable($('calc').querySelector('span'), full ? `${fml(S.f)}（組成式 × ${R.k}）` : '－', hidden);
  redraw();
}
$('smSel').addEventListener('change', (e) => { state.sm = Number(e.target.value); update(); });
$('swapBtn').addEventListener('click', () => { state.swap = !state.swap; update(); });
for (const [id, k] of [['mR', 'm'], ['pR', 'p']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('elemental-analysis', (v, { entered }) => {
  if (entered) { const x = Number(v.sample); if (v.sample !== null && v.sample !== '' && v.sample !== undefined && Number.isFinite(x)) state.sm = Math.max(0, Math.min(SM.length - 1, Math.round(x))); const m = Number(v.m); if (v.m !== null && v.m !== '' && v.m !== undefined && Number.isFinite(m)) state.m = m; state.swap = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
