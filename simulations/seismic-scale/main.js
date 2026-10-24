'use strict';

/*
 * 震度とマグニチュード（中1 理2-(2) 火山と地震）
 * マグニチュード（M）は地震の規模。M が 1 大きいとエネルギーは約 32 倍、2 大きいと 1000 倍（10^(1.5 × 差)）。
 * 震度はある地点のゆれの大きさで、ふつう震央から遠いほど小さい。震度は 0〜7 の 10 段階（5 弱・5 強・6 弱・6 強がある）。
 * 震度は「0.5 ＋ 1.6M − 3 log₁₀(距離 ＋ 10)」をめやすとして計算した。
 */

const { hideable, fmt, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { M: 7, M2: 6, d: 50 };
const lesson = { answer: 'show', lock: false };
const LV = [['0', '#ffffff'], ['1', '#f2f2ff'], ['2', '#cfe3ff'], ['3', '#8fc4ff'], ['4', '#ffe98a'], ['5弱', '#ffc04a'], ['5強', '#ff9a2a'], ['6弱', '#f05a2a'], ['6強', '#c8281e'], ['7', '#7a1a5a']];
const inst = (M, d) => 0.5 + 1.6 * M - 3 * Math.log10(d + 10);
function level(I) { if (I < 0.5) return 0; if (I < 1.5) return 1; if (I < 2.5) return 2; if (I < 3.5) return 3; if (I < 4.5) return 4; if (I < 5.0) return 5; if (I < 5.5) return 6; if (I < 6.0) return 7; if (I < 6.5) return 8; return 9; }

const mc = $('map'), mctx = mc.getContext('2d');
function drawMap() {
  const r = mc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  mc.width = r.width * dpr; mc.height = r.height * dpr;
  const c = mctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, k = W / 900, cx = W * 0.4, cy = H * 0.5;
  // 遠い所から震度の色の輪
  for (let d = 450; d >= 0; d -= 5) { c.fillStyle = LV[level(inst(state.M, d))][1]; c.beginPath(); c.arc(cx, cy, d * k * 1, 0, Math.PI * 2); c.fill(); }
  c.strokeStyle = 'rgba(0,0,0,0.15)'; for (let d = 100; d <= 400; d += 100) { c.beginPath(); c.arc(cx, cy, d * k, 0, Math.PI * 2); c.stroke(); c.fillStyle = '#5b6672'; c.font = `11px ${FONT}`; c.fillText(`${d} km`, cx + d * k + 2, cy - 4); }
  c.strokeStyle = '#1f2933'; c.lineWidth = 3; c.beginPath(); c.moveTo(cx - 8, cy - 8); c.lineTo(cx + 8, cy + 8); c.moveTo(cx + 8, cy - 8); c.lineTo(cx - 8, cy + 8); c.stroke();
  const px = cx + state.d * k;
  c.fillStyle = '#1f2933'; c.beginPath(); c.arc(px, cy, 6, 0, Math.PI * 2); c.fill();
  c.font = `700 13px ${FONT}`; c.fillText('ここ', px - 12, cy + 22);
}
const ec = $('energy'), ectx = ec.getContext('2d');
function drawEnergy() {
  const r = ec.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  ec.width = r.width * dpr; ec.height = r.height * dpr;
  const c = ectx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height;
  c.clearRect(0, 0, W, H);
  // エネルギーを面積で（大きい方を基準）
  const e1 = 10 ** (1.5 * state.M), e2 = 10 ** (1.5 * state.M2), big = Math.max(e1, e2), S = H * 0.85;
  const s1 = S * Math.sqrt(e1 / big), s2 = S * Math.sqrt(e2 / big);
  c.fillStyle = 'rgba(208,64,43,0.7)'; c.fillRect(W * 0.25 - s1 / 2, H - s1 - 4, s1, s1);
  c.fillStyle = 'rgba(31,122,209,0.7)'; c.fillRect(W * 0.7 - s2 / 2, H - Math.max(1, s2) - 4, Math.max(1, s2), Math.max(1, s2));
  c.fillStyle = '#1f2933'; c.font = `700 13px ${FONT}`; c.textAlign = 'center';
  c.fillText(`M${fmt(state.M, 1)}`, W * 0.25, 14); c.fillText(`M${fmt(state.M2, 1)}`, W * 0.7, 14);
  c.font = `11px ${FONT}`; c.fillStyle = '#5b6672'; c.fillText('面積がエネルギーの大きさ', W / 2, 28);
}
function update() {
  const hidden = lesson.answer !== 'show';
  $('mR').value = state.M; $('mV').textContent = `M${fmt(state.M, 1)}`; $('m2R').value = state.M2; $('m2V').textContent = `M${fmt(state.M2, 1)}`; $('dR').value = state.d; $('dV').textContent = `${state.d} km`;
  $('mR').disabled = $('m2R').disabled = lesson.lock;
  $('legend').innerHTML = '震度　' + LV.map(([n, col]) => `<span><b style="background:${col};border:1px solid #c3cad2"></b>${n}</span>`).join('');
  const diff = state.M - state.M2, ratio = 10 ** (1.5 * diff);
  $('calc').innerHTML = `M の差 ${fmt(diff, 1)} → エネルギーは<br>10<sup>1.5 × ${fmt(diff, 1)}</sup> ＝ <b></b>`;
  hideable($('calc').querySelector('b'), ratio >= 1 ? `約 ${ratio >= 100 ? fmt(ratio, 0) : fmt(ratio, 1)} 倍` : `約 ${fmt(1 / ratio, 1)} 分の 1`, hidden);
  const lv = level(inst(state.M, state.d));
  $('local').innerHTML = `震央から ${state.d} km の地点の震度：<b></b>`;
  hideable($('local').querySelector('b'), `震度 ${LV[lv][0]}（めやす）`, hidden);
  drawMap(); drawEnergy();
}
for (const [k, id] of [['M', 'm'], ['M2', 'm2'], ['d', 'd']]) $(`${id}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(() => { drawMap(); drawEnergy(); }).observe(document.querySelector('.sim'));
update();

window.Steps.init('seismic-scale', (v, { entered }) => {
  if (entered) { for (const [k, key] of [['M', 'm'], ['M2', 'm2']]) { const x = Number(v[key]); if (v[key] !== null && v[key] !== '' && Number.isFinite(x)) state[k] = Math.min(9, Math.max(3, x)); } }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
