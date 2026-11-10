'use strict';

/*
 * 緯度と季節で変わる昼の長さ。太陽の赤緯 δ と均時差 E はスペンサーの式（1 年を 365 日とした近似）で計算する。
 *   cos H ＝ (sin(−0.833°) − sin φ sin δ) ÷ (cos φ cos δ)、昼の長さ ＝ 2H ÷ 15
 *   南中時刻 ＝ 12 ＋ (標準時の経度 − 経度) ÷ 15 − E、日の出 ＝ 南中 − H ÷ 15、日の入り ＝ 南中 ＋ H ÷ 15
 * cos H が 1 より大きいと極夜、−1 より小さいと白夜。南中高度 ＝ 90° − |φ − δ|。誤差は数分ていど。
 */
const { $, canvas, seg, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const CITY = { sapporo: ['札幌', 43.06, 141.35, 9], tokyo: ['東京', 35.68, 139.69, 9], naha: ['那覇', 26.21, 127.68, 9], singapore: ['シンガポール', 1.29, 103.85, 8], london: ['ロンドン', 51.51, -0.13, 0], tromso: ['トロムソ（ノルウェー）', 69.65, 18.96, 1], syowa: ['昭和基地（南極）', -69.0, 39.58, 3] };
const MD = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const state = { city: 'tokyo', lat: 35.68, lon: 139.69, tz: 9, n: 172 };
const lesson = { answer: 'show' };
const cv = $('cv');
const rad = Math.PI / 180;
const dateOf = (n) => { let m = 0; while (n > MD[m]) { n -= MD[m]; m++; } return [m + 1, n]; };
const fmtD = (n) => { const [m, d] = dateOf(n); return `${m}月${d}日`; };
const fmtH = (h) => { const m = Math.round((((h % 24) + 24) % 24) * 60), hh = Math.floor(m / 60) % 24; return `${hh}:${String(m % 60).padStart(2, '0')}`; };
function sun(n, lat = state.lat) {
  const g = (2 * Math.PI * (n - 1)) / 365;
  const d = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const E = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const c = (Math.sin(-0.833 * rad) - Math.sin(lat * rad) * Math.sin(d)) / (Math.cos(lat * rad) * Math.cos(d));
  const noon = 12 + (state.tz * 15 - state.lon) / 15 - E / 60;
  const H = c >= 1 ? 0 : c <= -1 ? 180 : Math.acos(c) / rad;
  return { dec: d / rad, E, c, noon, H, len: (2 * H) / 15, rise: noon - H / 15, set: noon + H / 15, alt: 90 - Math.abs(lat - d / rad), kind: c >= 1 ? '極夜' : c <= -1 ? '白夜' : '' };
}

function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', wide = W > 520;
  const gw = wide ? W * 0.64 : W, gh = wide ? H : H * 0.58;
  const ch = window.Kit.chart(ctx, { x: 0, y: 0, w: gw, h: gh }, {
    x: [1, 365], y: [0, 24], xLabel: '月', yLabel: '昼の長さ（時間）', padL: 40, yTicks: 6, xTicks: 1000,
    series: [
      ...[[0, '#9aa5b1'], [66.6, '#c9ced6']].map(([la, c]) => ({ data: Array.from({ length: 73 }, (_, i) => [1 + i * 5, sun(1 + i * 5, la).len]), color: c, width: 1, dash: [4, 3] })),
      ...(hide ? [] : [{ data: Array.from({ length: 365 }, (_, i) => [i + 1, sun(i + 1).len]), color: COLORS.warm, width: 2.6 }]),
    ],
  });
  ctx.font = '10px sans-serif'; ctx.fillStyle = '#5b6672'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  let acc = 1; MD.forEach((d, i) => { ctx.fillText(`${i + 1}`, ch.X(acc + d / 2), ch.y0 + 4); acc += d; });
  ctx.textAlign = 'left'; ctx.textBaseline = 'bottom'; ctx.fillStyle = '#9aa5b1'; ctx.fillText('赤道', ch.X(8), ch.Y(sun(8, 0).len) - 2); ctx.fillText('北緯 66.6°', ch.X(40), ch.Y(sun(40, 66.6).len) - 2);
  ctx.strokeStyle = '#1f2933'; ctx.beginPath(); ctx.moveTo(ch.X(state.n), ch.y1); ctx.lineTo(ch.X(state.n), ch.y0); ctx.stroke();
  const S = sun(state.n);
  if (!hide) { ctx.fillStyle = COLORS.warm; ctx.beginPath(); ctx.arc(ch.X(state.n), ch.Y(S.len), 5, 0, 7); ctx.fill(); }
  // 24 時間の時計
  const cx = wide ? gw + (W - gw) / 2 : W / 2, cy = wide ? H / 2 + 6 : gh + (H - gh) / 2 + 6, r = Math.max(20, Math.min(wide ? (W - gw) / 2 - 22 : W / 2 - 30, wide ? H / 2 - 36 : (H - gh) / 2 - 30));
  const A = (h) => Math.PI / 2 + (h / 24) * 2 * Math.PI; // 0 時が下、12 時が上
  ctx.fillStyle = '#1d2b53'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
  if (!hide) {
    ctx.fillStyle = '#f4c430';
    if (S.kind === '白夜') { ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); }
    else if (!S.kind) { ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, A(S.rise), A(S.set)); ctx.closePath(); ctx.fill(); }
  } else { ctx.fillStyle = '#5b6672'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '700 16px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('？', cx, cy); }
  ctx.fillStyle = '#1f2933'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  [0, 6, 12, 18].forEach((h) => ctx.fillText(`${h}時`, cx + Math.cos(A(h)) * (r + 12), cy + Math.sin(A(h)) * (r + 12)));
  ctx.font = '700 12px sans-serif'; ctx.textBaseline = 'bottom'; ctx.fillText(`${fmtD(state.n)}・${CITY[state.city] ? CITY[state.city][0] : '選んだ場所'}`, cx, Math.max(12, cy - r - 22));
}
const redraw = redrawer(draw);

function render() {
  const hide = lesson.answer !== 'show', S = sun(state.n), q = (s) => (hide ? '？' : s);
  [['latR', 'latV', state.lat, `${state.lat >= 0 ? '北緯' : '南緯'} ${Math.abs(state.lat).toFixed(1)}°`], ['lonR', 'lonV', state.lon, `${state.lon >= 0 ? '東経' : '西経'} ${Math.abs(state.lon).toFixed(1)}°`], ['tzR', 'tzV', state.tz, `世界時${state.tz >= 0 ? '＋' : '−'}${Math.abs(state.tz)}`], ['nR', 'nV', state.n, fmtD(state.n)]].forEach(([r, v, x, s]) => { $(r).value = x; $(v).textContent = s; });
  const hm = (h) => `${Math.floor(h)} 時間 ${Math.round((h % 1) * 60)} 分`;
  $('stats').innerHTML = [['昼の長さ', q(S.kind ? `${S.kind}（${S.kind === '白夜' ? 24 : 0} 時間）` : hm(S.len))], ['日の出', q(S.kind ? '—' : fmtH(S.rise))], ['日の入り', q(S.kind ? '—' : fmtH(S.set))], ['南中高度', q(`${S.alt > 90 ? (180 - S.alt).toFixed(1) : S.alt.toFixed(1)}°`)]].map(([k, v]) => `<div class="stat"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
  $('calc').innerHTML = hide ? '昼の長さは何時間？ 日の出は何時？ 予想してから開こう。' : `太陽の赤緯 δ ＝ ${S.dec.toFixed(2)}°（太陽が真上に来る緯度）<br>cos H ＝ (sin(−0.83°) − sin ${state.lat.toFixed(1)}° × sin ${S.dec.toFixed(2)}°) ÷ (cos ${state.lat.toFixed(1)}° × cos ${S.dec.toFixed(2)}°) ＝ ${S.c.toFixed(3)}${S.kind ? `<br>${S.c >= 1 ? '1 より大きい → 太陽はのぼらない（極夜）' : '−1 より小さい → 太陽はしずまない（白夜）'}` : `<br>H ＝ ${S.H.toFixed(2)}° → 昼の長さ ＝ 2 × ${S.H.toFixed(2)} ÷ 15 ＝ ${S.len.toFixed(2)} 時間`}<br>南中 ${fmtH(S.noon)}（経度のずれ ${(((state.tz * 15 - state.lon) / 15) * 60).toFixed(0)} 分、均時差 ${S.E.toFixed(1)} 分）`;
  compare(S);
  redraw();
}
function compare(S) {
  const p = (s) => { const m = String(s).trim().match(/^(\d{1,2})[:：時](\d{1,2})/); return m ? Number(m[1]) + Number(m[2]) / 60 : null; };
  const r = p($('myRise').value), s = p($('mySet').value), out = [];
  if (lesson.answer === 'show' && !S.kind) { if (r !== null) out.push(`日の出のちがい ${Math.round((r - S.rise) * 60)} 分`); if (s !== null) out.push(`日の入りのちがい ${Math.round((s - S.set) * 60)} 分`); }
  $('myOut').textContent = out.join('・');
}
const setCity = seg('citySeg', (v) => { state.city = v; [, state.lat, state.lon, state.tz] = CITY[v]; render(); });
[['lat', 'latR'], ['lon', 'lonR'], ['tz', 'tzR'], ['n', 'nR']].forEach(([k, id]) => $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); if (k !== 'n') { state.city = ''; setCity(''); } render(); }));
['myRise', 'mySet'].forEach((id) => $(id).addEventListener('input', () => compare(sun(state.n))));
$('todayBtn').addEventListener('click', () => { const d = new Date(); let n = d.getDate(); for (let m = 0; m < d.getMonth(); m++) n += MD[m]; state.n = Math.min(365, n); render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('day-length', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    if (v.city && CITY[v.city]) { state.city = v.city; [, state.lat, state.lon, state.tz] = CITY[v.city]; setCity(v.city); }
    ['lat', 'lon', 'tz', 'n'].forEach((k) => { if (num(v[k]) !== null) { state[k] = num(v[k]); if (k !== 'n') { state.city = ''; setCity(''); } } });
  }
  render();
});
