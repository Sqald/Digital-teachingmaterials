'use strict';

/*
 * 体の中の薬の量。1 コンパートメントモデル：1 回分 D を時刻 tᵢ に飲むと、体の中の量は
 *   すぐ吸収：D·e^(−ke·s)、吸収に時間がかかる：D·ka/(ka − ke)·(e^(−ke·s) − e^(−ka·s))（s ＝ t − tᵢ、ke ＝ ln2 ÷ 半減期、ka ＝ ln2 ÷ 吸収の半分の時間）
 * を全部の回について足す（重ね合わせ）。定常状態の山と谷（すぐ吸収のとき）は D ÷ (1 − r)・D·r ÷ (1 − r)、r ＝ (1/2)^(間かく ÷ 半減期)。
 * 「1 日のカフェイン」では、生徒が飲んだ時刻と量を入れ、寝る時刻に残る量を求める。効く量・多すぎる量は架空の薬の例。
 */
const { $, canvas, seg, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const EFF = 250, TOX = 700;
const state = { mode: 'drug', half: 6, ta: 0.5, d: 400, tau: 8, n: 9, skip: 0, dbl: false, bed: 23, w: 50, at: 15 };
const lesson = { answer: 'show' };
const cv = $('cv');
const fmtH = (h) => { const m = Math.round(h * 60), hh = Math.floor(m / 60), mm = m % 60; return `${hh % 24}:${String(mm).padStart(2, '0')}`; };

function unit(s) {
  if (s < 0) return 0;
  const ke = Math.LN2 / state.half;
  if (state.ta <= 0) return Math.exp(-ke * s);
  const ka = Math.LN2 / state.ta;
  if (Math.abs(ka - ke) < 1e-6) return ke * s * Math.exp(-ke * s);
  return (ka / (ka - ke)) * (Math.exp(-ke * s) - Math.exp(-ka * s));
}
function doses() {
  if (state.mode === 'caf') return parse();
  const out = [];
  for (let i = 1; i <= state.n; i++) {
    if (i === state.skip) continue;
    const twice = state.dbl && state.skip && i === state.skip + 1;
    out.push([(i - 1) * state.tau, state.d * (twice ? 2 : 1)]);
  }
  return out;
}
function parse() {
  return $('dIn').value.split('\n').map((l) => {
    const m = l.trim().match(/^(\d{1,2})(?:[:：時](\d{1,2})分?)?(?:\.(\d+))?\s*[ ,、　]\s*([\d.]+)/);
    if (!m) return null;
    let h = Number(m[1]) + (m[2] ? Number(m[2]) / 60 : 0) + (m[3] ? Number(`0.${m[3]}`) : 0);
    if (h < 5) h += 24;
    return [h, Number(m[4])];
  }).filter((p) => p && Number.isFinite(p[1]) && p[1] > 0).sort((a, b) => a[0] - b[0]);
}
const amount = (t, D = doses()) => D.reduce((a, [ti, d]) => a + d * unit(t - ti), 0);
function span() {
  if (state.mode === 'caf') return [6, 32];
  return [0, Math.max(24, Math.ceil(((state.n - 1) * state.tau + Math.max(state.tau, 3 * state.half)) / 6) * 6)];
}
function series() {
  const [a, b] = span(), D = doses(), pts = [];
  for (let i = 0; i <= 800; i++) { const t = a + ((b - a) * i) / 800; pts.push([t, amount(t, D)]); }
  return pts;
}

function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', [a, b] = span(), pts = series(), D = doses();
  const top = Math.max(state.mode === 'drug' ? TOX * 1.15 : 150, ...pts.map((p) => p[1] * 1.1));
  const ch = window.Kit.chart(ctx, { x: 0, y: 0, w: W, h: H }, {
    x: [a, b], y: [0, top], xLabel: state.mode === 'caf' ? '時刻' : '時間（時間）', yLabel: '体の中の量（mg）', padL: 50,
    xTicks: state.mode === 'caf' ? 3 : b > 72 ? 12 : 6, xFmt: state.mode === 'caf' ? (t) => `${t % 24}時` : undefined,
    series: hide ? [] : [{ data: pts, color: state.mode === 'caf' ? '#7a4b2a' : COLORS.main, width: 2.5 }],
  });
  ctx.save(); ctx.font = '11px sans-serif'; ctx.textAlign = 'left';
  if (state.mode === 'drug') {
    [[EFF, '効き目が出る量（例）', '#23885b'], [TOX, '多すぎる量（例）', '#c0392b']].forEach(([v, n, c]) => { ctx.strokeStyle = c; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(ch.x0, ch.Y(v)); ctx.lineTo(ch.x1, ch.Y(v)); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = c; ctx.textAlign = 'right'; ctx.fillText(n, ch.x1 - 4, ch.Y(v) - 4); });
  } else {
    ctx.strokeStyle = '#1f2933'; ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(ch.X(state.bed), ch.y1); ctx.lineTo(ch.X(state.bed), ch.y0); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#1f2933'; ctx.textAlign = 'center'; ctx.fillText('寝る', ch.X(state.bed), ch.y1 + 10);
    if (!hide) { const v = amount(state.bed, D); ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.arc(ch.X(state.bed), ch.Y(v), 5, 0, 7); ctx.fill(); }
  }
  // 飲んだ時刻の印
  D.forEach(([t, d]) => { if (t < a || t > b) return; ctx.fillStyle = d > state.d && state.mode === 'drug' ? '#c0392b' : '#5b6672'; ctx.beginPath(); ctx.moveTo(ch.X(t), ch.y0 - 1); ctx.lineTo(ch.X(t) - 4, ch.y0 - 9); ctx.lineTo(ch.X(t) + 4, ch.y0 - 9); ctx.fill(); });
  if (state.mode === 'drug' && state.skip && state.skip <= state.n) { const t = (state.skip - 1) * state.tau; ctx.fillStyle = '#c0392b'; ctx.textAlign = 'center'; ctx.fillText('×忘れた', ch.X(t), ch.y0 - 12); }
  ctx.restore();
}
const redraw = redrawer(draw);

function render() {
  document.body.dataset.mode = state.mode;
  const hide = lesson.answer !== 'show', D = doses(), pts = series(), r = Math.pow(0.5, state.tau / state.half);
  [['hR', 'hV', state.half, `${state.half.toFixed(1)} 時間`], ['kaR', 'kaV', state.ta, state.ta <= 0 ? 'すぐ' : `${state.ta.toFixed(2)} 時間で半分`], ['dR', 'dV', state.d, `${state.d} mg`], ['tauR', 'tauV', state.tau, `${state.tau} 時間ごと`], ['nR', 'nV', state.n, `${state.n} 回`], ['skR', 'skV', state.skip, state.skip ? `${state.skip} 回目` : 'なし'], ['bedR', 'bedV', state.bed, fmtH(state.bed)], ['wR', 'wV', state.w, `${state.w} kg`], ['atR', 'atV', state.at, fmtH(state.at)]].forEach(([r1, v, x, s]) => { $(r1).value = x; $(v).textContent = s; });
  $('dblBtn').setAttribute('aria-pressed', String(state.dbl));
  const q = (s) => (hide ? '？' : s);
  let st = [], calc = '';
  if (state.mode === 'drug') {
    const max = Math.max(...pts.map((p) => p[1])), dt = pts[1][0] - pts[0][0], first = pts.findIndex((p) => p[1] >= EFF), end = (state.n - 1) * state.tau + state.tau;
    let inside = 0, over = 0, under = 0;
    if (first >= 0) pts.forEach((p, i) => { if (i < first || p[0] > end) return; if (p[1] > TOX) over += dt; else if (p[1] < EFF) under += dt; else inside += dt; });
    st = [['一番多いとき', q(`${max.toFixed(0)} mg`)], ['効く範囲の時間', q(`${inside.toFixed(1)} 時間`)], ['足りない時間', q(`${under.toFixed(1)} 時間`)], ['多すぎた時間', q(`${over.toFixed(1)} 時間`)]];
    calc = hide ? '何回か飲むと、体の中の量はどうなっていく？ 予想してから開こう。' : `1 回の間かくで残る割合 r ＝ (1/2)^(${state.tau} ÷ ${state.half.toFixed(1)}) ＝ ${r.toFixed(3)}<br>ずっと飲み続けたときの山 ≒ D ÷ (1 − r) ＝ ${state.d} ÷ ${(1 - r).toFixed(3)} ＝ ${(state.d / (1 - r)).toFixed(0)} mg、谷 ≒ 山 × r ＝ ${((state.d * r) / (1 - r)).toFixed(0)} mg（すぐ吸収とした場合）<br>1 回だけのときの ${(1 / (1 - r)).toFixed(2)} 倍までたまる。落ち着くまで 半減期の 4〜5 倍 ≒ ${(4 * state.half).toFixed(0)}〜${(5 * state.half).toFixed(0)} 時間${state.skip ? `<br>${state.skip} 回目を忘れると、その間は ${EFF} mg より少なくなりやすい${state.dbl ? '。まとめて飲むと山が高くなる' : ''}` : ''}`;
  } else {
    const tot = D.reduce((a, p) => a + p[1], 0), atBed = amount(state.bed, D), perKg = tot / state.w, lim = 2.5 * state.w;
    let below = null; for (let t = state.bed; t <= state.bed + 48; t += 0.05) if (amount(t, D) < 25) { below = t; break; }
    st = [['寝るときに残る量', q(`${atBed.toFixed(0)} mg`)], ['コーヒーにすると', q(`${(atBed / 90).toFixed(2)} 杯分`)], ['1 日の合計', `${tot.toFixed(0)} mg`], ['体重 1 kg あたり', `${perKg.toFixed(1)} mg`]];
    calc = hide ? '寝る時刻に、体の中にどれくらい残っていると思う？' : `${D.length ? D.map(([t, d]) => `${fmtH(t)} の ${d} mg → ${d} × (1/2)^(${(state.bed - t).toFixed(1)} ÷ ${state.half.toFixed(1)}) ≒ ${(d * unit(state.bed - t)).toFixed(0)} mg`).join('<br>') : '飲んだものを入れよう。'}<br>寝る時刻（${fmtH(state.bed)}）の合計 ≒ ${atBed.toFixed(0)} mg${atBed < 25 ? '。寝るときには 25 mg より少ない' : below !== null ? `。25 mg より少なくなるのは ${fmtH(below)} ごろ` : ''}<br>目安：中高生は 1 日に体重 1 kg あたり 2.5 mg まで（${state.w} kg なら ${lim.toFixed(0)} mg）、大人は 400 mg まで（カナダ保健省）。${tot > lim ? '<b>目安をこえている。</b>' : ''}`;
  }
  $('stats').innerHTML = st.map(([k, v]) => `<div class="stat"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
  $('calc').innerHTML = calc;
  redraw();
}

const setMode = seg('modeSeg', (v) => { state.mode = v; render(); });
[['half', 'hR'], ['ta', 'kaR'], ['d', 'dR'], ['tau', 'tauR'], ['n', 'nR'], ['skip', 'skR'], ['bed', 'bedR'], ['w', 'wR'], ['at', 'atR']].forEach(([k, id]) => $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); render(); }));
$('dblBtn').addEventListener('click', () => { state.dbl = !state.dbl; render(); });
$('dIn').addEventListener('input', render);
document.querySelectorAll('[data-add]').forEach((b) => b.addEventListener('click', () => { const v = $('dIn').value.replace(/\s+$/, ''); $('dIn').value = `${v ? `${v}\n` : ''}${fmtH(state.at)} ${b.dataset.add}`; render(); }));
$('clrBtn').addEventListener('click', () => { $('dIn').value = ''; render(); });
$('dIn').value = '7:30 90\n12:30 45\n16:00 90';
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('caffeine-halflife', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    if (v.mode === 'drug' || v.mode === 'caf') { state.mode = v.mode; setMode(v.mode); }
    ['half', 'ta', 'd', 'tau', 'n', 'skip', 'bed'].forEach((k) => { if (num(v[k]) !== null) state[k] = num(v[k]); });
    if (v.dbl === true || v.dbl === false) state.dbl = v.dbl;
    if (v.drinks) $('dIn').value = v.drinks.trim() === '-' ? '' : String(v.drinks).replace(/\s*\/\s*/g, '\n');
  }
  render();
});
