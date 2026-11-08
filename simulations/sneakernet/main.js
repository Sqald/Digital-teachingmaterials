'use strict';

/*
 * データはトラックで運ぶほうが速い？（帯域幅と遅延）。回線の時間＝量×8÷速さ、運ぶ時間＝書きこみ＋移動＋読み出し（記録装置の速さで量に比例）を本当に計算し、逆転する量を求める。数値は目安。
 */
const { $, canvas, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const CARS = [['walk', '歩いて（となりの教室、5 分）', 300], ['bike', '自転車（町の中、30 分）', 1800], ['car', '車（となりの県、2 時間）', 7200], ['plane', '飛行機（海外、12 時間）', 43200], ['pigeon', '伝書バト（80 km、1 時間）', 3600]];
const PRE = [['写真 1 枚', -2.5], ['映画 1 本', 0.6], ['クラス全員の写真 1 年分', 2], ['学校のサーバ全部', 4], ['データセンター', 6]];
const state = { ls: 3, lb: 2, car: 'car', copy: 1 };
const lesson = { answer: 'show' };
const cv = $('cv');
const fmtGB = (g) => (g >= 1e6 ? `${Number((g / 1e6).toPrecision(3))} PB` : g >= 1e3 ? `${Number((g / 1e3).toPrecision(3))} TB` : g >= 1 ? `${Number(g.toPrecision(3))} GB` : `${Number((g * 1000).toPrecision(3))} MB`);
const fmtB = (m) => (m >= 1000 ? `${Number((m / 1000).toPrecision(3))} Gbps` : `${Number(m.toPrecision(3))} Mbps`);
const fs = (x) => (x >= 100 ? Math.round(x).toLocaleString() : `${Number(x.toPrecision(3))}`);
const tNet = (g) => (g * 8000) / 10 ** state.lb;
const tCar = (g) => CARS.find((c) => c[0] === state.car)[2] + (2 * g) / state.copy;
const cross = () => { const travel = CARS.find((c) => c[0] === state.car)[2], a = 8000 / 10 ** state.lb - 2 / state.copy; return a > 0 ? travel / a : Infinity; };
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', L = 64, R = W - 10, T = 24, B = H - 30, X = (lg) => L + ((lg + 3) / 9) * (R - L), ylo = -1, yhi = 9, Y = (s) => B - ((Math.log10(Math.max(0.1, s)) - ylo) / (yhi - ylo)) * (B - T);
  ctx.font = '10px sans-serif'; ctx.fillStyle = '#5b6672'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  [[1, '1 秒'], [60, '1 分'], [3600, '1 時間'], [86400, '1 日'], [31557600, '1 年'], [3.15576e9, '100 年']].forEach(([s, n]) => { ctx.strokeStyle = '#eef0f2'; ctx.beginPath(); ctx.moveTo(L, Y(s)); ctx.lineTo(R, Y(s)); ctx.stroke(); ctx.fillText(n, L - 4, Y(s)); });
  ctx.textAlign = 'center'; ctx.textBaseline = 'top'; [-3, 0, 3, 6].forEach((lg) => ctx.fillText(fmtGB(10 ** lg), X(lg), B + 4));
  if (!hide) [[tNet, COLORS.main], [tCar, COLORS.warm]].forEach(([f, c]) => { ctx.strokeStyle = c; ctx.lineWidth = 2.5; ctx.beginPath(); for (let k = 0; k <= 180; k++) { const lg = -3 + (k / 180) * 9, y = Y(f(10 ** lg)); if (k) ctx.lineTo(X(lg), y); else ctx.moveTo(X(lg), y); } ctx.stroke(); ctx.lineWidth = 1; });
  ctx.strokeStyle = '#1f2933'; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(X(state.ls), T); ctx.lineTo(X(state.ls), B); ctx.stroke(); ctx.setLineDash([]);
  if (!hide && Number.isFinite(cross())) { const c = Math.log10(cross()); if (c > -3 && c < 6) { ctx.fillStyle = '#c0392b'; ctx.beginPath(); ctx.arc(X(c), Y(tNet(cross())), 5, 0, 7); ctx.fill(); ctx.fillText('逆転', X(c), Y(tNet(cross())) + 8); } }
  ctx.fillStyle = COLORS.main; ctx.textAlign = 'left'; ctx.fillText('青＝回線', L + 6, T); ctx.fillStyle = COLORS.warm; ctx.fillText('オレンジ＝運ぶ', L + 70, T);
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', g = 10 ** state.ls, n = tNet(g), c = tCar(g), car = CARS.find((x) => x[0] === state.car), X = cross();
  $('sR').value = state.ls; $('sV').textContent = fmtGB(g); $('bR').value = state.lb; $('bV').textContent = fmtB(10 ** state.lb); $('cR').value = state.copy; $('cV').textContent = `${state.copy} GB/秒`; $('carSel').value = state.car;
  $('sNet').textContent = hide ? '？' : window.Kit.duration(n); $('sCar').textContent = hide ? '？' : window.Kit.duration(c);
  $('sNet').className = `v ${hide ? '' : n <= c ? 'good' : ''}`; $('sCar').className = `v ${hide ? '' : c < n ? 'good' : ''}`;
  $('calc').innerHTML = hide ? '予想してから開こう。' : `回線：${fmtGB(g)} × 8,000 ÷ ${fmtB(10 ** state.lb)} ＝ ${fs(n)} 秒<br>運ぶ：書きこみ ${fs(g / state.copy)} 秒 ＋ 移動 ${car[2].toLocaleString()} 秒 ＋ 読み出し ${fs(g / state.copy)} 秒 ＝ ${fs(c)} 秒<br>${Number.isFinite(X) ? `<b>${fmtGB(X)}</b> より多いと運ぶほうが速い` : '記録装置が回線より遅いので、運ぶほうが速くなることはない'}<br><span class="note">運ぶ方法の速さ ＝ ${fmtB((g * 8000) / c)} 相当（でも最初のデータが届くのに ${window.Kit.duration(car[2])} かかる）</span>`;
  redraw();
}
$('pre').innerHTML = PRE.map(([n], i) => `<button class="btn" data-p="${i}">${n}</button>`).join('');
$('pre').addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (b) { state.ls = PRE[Number(b.dataset.p)][1]; render(); } });
$('carSel').innerHTML = CARS.map(([k, n]) => `<option value="${k}">${n}</option>`).join('');
$('carSel').addEventListener('change', (e) => { state.car = e.target.value; render(); });
$('sR').addEventListener('input', (e) => { state.ls = Number(e.target.value); render(); });
$('bR').addEventListener('input', (e) => { state.lb = Number(e.target.value); render(); });
$('cR').addEventListener('input', (e) => { state.copy = Number(e.target.value); render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('sneakernet', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (num(v.GB)) state.ls = Math.log10(num(v.GB)); if (num(v.Mbps)) state.lb = Math.log10(num(v.Mbps)); if (v.car) state.car = v.car; if (num(v.copy)) state.copy = num(v.copy); }
  render();
});
