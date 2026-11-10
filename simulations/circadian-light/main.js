'use strict';

/*
 * 体内時計と光。体温が一番低い時刻 c（その日の朝の時刻）を体内時計の針とみなす。1 日ごとに
 *   c(次の日) ＝ c ＋ (τ − 24) − Σ 光の強さ × f(t − c) × Δt
 * f(x) ＝ k·(x/σ)·e^(0.5 − x²/(2σ²))（k ＝ 0.4 時間/時間、σ ＝ 2.5 時間）は光の位相反応曲線の簡単な形：体温最低よりあと（x > 0）の光は時計を早め、前（x < 0）の光はおそくする。
 * 光の強さ：朝の外の光 1、寝る前の画面 0.3、ふつうの部屋の明かり 0.12（明るさがちがっても、ききめは大きさほどは変わらないことを考えた例）。ねている間は 0。
 * 眠くなる時刻 ≒ c − 6 時間、自然に目がさめる時刻 ≒ c ＋ 2 時間とした。係数は教材用に決めた例。
 */
const { $, canvas, num } = window.Kit;
const { redrawer } = window.Plot;
const K = 0.4, SIG = 2.5;
const state = { wake: 7, bed: 23, sun: 30, scr: 60, wk: 0, tau: 24.2, c0: 5, days: 14 };
const lesson = { answer: 'show' };
const cv = $('cv');
const DAYN = ['月', '火', '水', '木', '金', '土', '日'];
const fmtH = (h) => { const m = Math.round((((h % 24) + 24) % 24) * 60), hh = Math.floor(m / 60) % 24, mm = m % 60; return `${hh}:${String(mm).padStart(2, '0')}`; };
const prc = (x) => K * (x / SIG) * Math.exp(0.5 - (x * x) / (2 * SIG * SIG));
// d 日目（0 ＝ 月曜）の起きる時刻と、その日の夜に寝る時刻（その日の 0 時から数えた時間）
const wakeOf = (d) => state.wake + ((d % 7) >= 5 ? state.wk : 0);
const bedOf = (d) => Math.max(wakeOf(d) + 4, state.bed + ((d % 7) === 4 || (d % 7) === 5 ? state.wk : 0));
function lightAt(d, t) {
  const w = wakeOf(d), b = bedOf(d);
  if (t < w || t >= b) return [0, ''];
  if (t < w + state.sun / 60) return [1, 'sun'];
  if (t >= b - state.scr / 60) return [0.3, 'scr'];
  return [0.12, 'room'];
}
function simulate() {
  const out = []; let c = state.c0;
  for (let d = 0; d < state.days; d++) {
    const parts = { sun: 0, scr: 0, room: 0 }, dt = 0.05;
    for (let t = wakeOf(d); t < bedOf(d); t += dt) { const [I, k] = lightAt(d, t); const x = ((((t - c) % 24) + 36) % 24) - 12; parts[k] += I * prc(x) * dt; }
    out.push({ c, parts, next: c + (state.tau - 24) - parts.sun - parts.scr - parts.room });
    c = out[d].next;
  }
  return out;
}

function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', S = simulate(), n = state.days;
  const L = 44, R = W - 10, T = 22, B = H - 8, rh = (B - T) / n, X = (h) => L + ((h + 6) / 24) * (R - L); // 横は −6（前の日の 18 時）〜 18 時
  ctx.font = '10px sans-serif'; ctx.fillStyle = '#5b6672'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
  for (let h = -6; h <= 18; h += 3) { ctx.fillText(`${(h + 24) % 24}時`, X(h), T - 4); ctx.strokeStyle = '#eef0f3'; ctx.beginPath(); ctx.moveTo(X(h), T); ctx.lineTo(X(h), B); ctx.stroke(); }
  const seg = (a, b, y, h, col) => { const x1 = X(Math.max(-6, a)), x2 = X(Math.min(18, b)); if (x2 > x1) { ctx.fillStyle = col; ctx.fillRect(x1, y, x2 - x1, h); } };
  for (let d = 0; d < n; d++) {
    const y = T + d * rh, pb = d ? bedOf(d - 1) - 24 : state.bed - 24, pscr = state.scr / 60;
    ctx.fillStyle = (d % 7) >= 5 ? '#fff4e6' : '#fff'; ctx.fillRect(L, y, R - L, rh);
    seg(pb, wakeOf(d), y + rh * 0.2, rh * 0.6, '#cfd5dc');
    if (d) seg(Math.max(pb - pscr, wakeOf(d - 1) - 24), pb, y + rh * 0.2, rh * 0.6, '#7cc6f2');
    seg(wakeOf(d), wakeOf(d) + state.sun / 60, y + rh * 0.2, rh * 0.6, '#f4c430');
    seg(bedOf(d) - pscr, Math.min(bedOf(d), 18), y + rh * 0.2, rh * 0.6, '#7cc6f2');
    if (!hide || d === 0) {
      const c = S[d].c; seg(c - 6, c + 2, y + rh * 0.05, rh * 0.9, 'rgba(142,68,173,0.3)');
      ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(X(c), y + rh / 2, Math.max(2, Math.min(5, rh * 0.28)), 0, 7); ctx.fill();
    }
    ctx.fillStyle = (d % 7) >= 5 ? '#b4471a' : '#5b6672'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; if (rh >= 9 || d % 7 === 0) ctx.fillText(`${d + 1}${DAYN[d % 7]}`, L - 4, y + rh / 2);
  }
  if (hide) { ctx.fillStyle = '#5b6672'; ctx.font = '700 13px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('体の「夜」は、だんだんどうなる？', (L + R) / 2, T + rh * 2.5); }
  ctx.strokeStyle = '#5b6672'; ctx.strokeRect(L, T, R - L, B - T);
}
const redraw = redrawer(draw);

function render() {
  const hide = lesson.answer !== 'show', S = simulate(), last = S[S.length - 1], c = last.c, d = S.length - 1;
  [['wakeR', 'wakeV', state.wake, fmtH(state.wake)], ['bedR', 'bedV', state.bed, fmtH(state.bed)], ['sunR', 'sunV', state.sun, `${state.sun} 分`], ['scrR', 'scrV', state.scr, `${state.scr} 分`], ['wkR', 'wkV', state.wk, state.wk ? `${state.wk} 時間` : 'なし'], ['tauR', 'tauV', state.tau, `${state.tau.toFixed(2)} 時間`], ['c0R', 'c0V', state.c0, fmtH(state.c0)], ['daysR', 'daysV', state.days, `${state.days} 日`]].forEach(([r, v, x, s]) => { $(r).value = x; $(v).textContent = s; });
  const q = (s) => (hide ? '？' : s), sleepy = c - 6, natural = c + 2, gap = natural - wakeOf(d), lag = (sleepy + 24) - state.bed;
  $('stats').innerHTML = [['体温が一番低い', q(fmtH(c))], ['眠くなる', q(fmtH(sleepy))], ['自然に目がさめる', q(fmtH(natural))], ['起きるとき', q(gap > 0.25 ? `体はまだ夜（あと ${gap.toFixed(1)} 時間）` : '体も朝')]].map(([k, v]) => `<div class="stat"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
  const p = last.parts, f = (v) => `${v >= 0 ? '' : '−'}${Math.abs(v * 60).toFixed(0)} 分`;
  $('calc').innerHTML = hide ? '朝の光・夜の画面で、体内時計は早まる？ おそくなる？ 予想してから開こう。' : `1 日目 → ${state.days} 日目で、体温が一番低い時刻は ${fmtH(state.c0)} → ${fmtH(c)}（${f(c - state.c0)} ${c > state.c0 ? 'おそく' : '早く'}なった）<br>${state.days} 日目の 1 日のずれ：ほうっておくと ＋${((state.tau - 24) * 60).toFixed(0)} 分、朝の光 ${f(-p.sun)}、部屋の明かり ${f(-p.room)}、画面 ${f(-p.scr)} → 合計 ${f(last.next - c)}（マイナスは早まる）<br>寝る時刻（${fmtH(state.bed)}）に対して、眠くなるのは ${lag > 0.1 ? `${lag.toFixed(1)} 時間あと` : lag < -0.1 ? `${(-lag).toFixed(1)} 時間前` : 'ちょうど'}${state.wk ? `<br>週末の夜ふかし・寝坊は、時差のある国へ行ったのと同じ（社会的時差ぼけ）。月曜の朝がつらくなる` : ''}`;
  redraw();
}
[['wake', 'wakeR'], ['bed', 'bedR'], ['sun', 'sunR'], ['scr', 'scrR'], ['wk', 'wkR'], ['tau', 'tauR'], ['c0', 'c0R'], ['days', 'daysR']].forEach(([k, id]) => $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); render(); }));
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('circadian-light', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) ['wake', 'bed', 'sun', 'scr', 'wk', 'tau', 'c0', 'days'].forEach((k) => { if (num(v[k]) !== null) state[k] = num(v[k]); });
  render();
});
