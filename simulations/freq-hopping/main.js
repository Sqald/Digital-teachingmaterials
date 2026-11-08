'use strict';

/*
 * 周波数ホッピング（Bluetooth）。2 台が共有する種から乱数でホップの順番を作り、Wi-Fi（22 チャネル分）と電子レンジ（ときどき広い範囲）のじゃまと重なったパケットを失敗として本当に数える。AFH ではじゃまなチャネルを外して飛ぶ。
 */
const { $, canvas, seg, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const NC = 79, NP = 200, WIFI = [1, 22];
const state = { wifi: true, mw: false, afh: false, mode: 'hop', fix: 10, eve: 40, seed: 1 };
const lesson = { answer: 'show' };
const cv = $('cv');
function run() {
  const R = rng(state.seed * 77), M = rng(state.seed * 31 + 5), bad = (c) => state.wifi && c >= WIFI[0] && c <= WIFI[1];
  const mwOn = Array.from({ length: NP }, (_, t) => state.mw && Math.floor(t / 10) % 2 === 0), mwBand = [45, 70];
  const allowed = Array.from({ length: NC }, (_, c) => c).filter((c) => !(state.afh && (bad(c) || (state.mw && c >= mwBand[0] && c <= mwBand[1]))));
  const P = [];
  for (let t = 0; t < NP; t++) { const ch = state.mode === 'fix' ? state.fix : allowed[R.int(allowed.length)], hit = bad(ch) || (mwOn[t] && ch >= mwBand[0] && ch <= mwBand[1]) ; P.push({ t, ch, ok: !hit, eve: ch === state.eve }); }
  return { P, mwOn, mwBand, allowed };
}
function draw() {
  const { ctx, W, H } = canvas(cv), R = run(), hide = lesson.answer !== 'show', L = 34, X = (t) => L + (t / NP) * (W - L - 6), Y = (c) => 6 + ((NC - 1 - c) / NC) * (H - 26), ch = (H - 26) / NC;
  ctx.fillStyle = '#f7f9fb'; ctx.fillRect(L, 6, W - L - 6, H - 26);
  if (state.wifi) { ctx.fillStyle = 'rgba(226,112,58,0.25)'; ctx.fillRect(L, Y(WIFI[1]), W - L - 6, (WIFI[1] - WIFI[0] + 1) * ch); ctx.fillStyle = '#b4471a'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('Wi-Fi', L + 4, Y(WIFI[1]) + 12); }
  R.mwOn.forEach((on, t) => { if (on) { ctx.fillStyle = 'rgba(142,68,173,0.18)'; ctx.fillRect(X(t), Y(R.mwBand[1]), X(1) - X(0) + 0.5, (R.mwBand[1] - R.mwBand[0] + 1) * ch); } });
  ctx.strokeStyle = 'rgba(31,41,51,0.35)'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(L, Y(state.eve) + ch / 2); ctx.lineTo(W - 6, Y(state.eve) + ch / 2); ctx.stroke(); ctx.setLineDash([]);
  R.P.forEach((p) => { ctx.fillStyle = hide ? COLORS.main : p.ok ? (p.eve ? '#1f2933' : COLORS.main) : '#c0392b'; ctx.fillRect(X(p.t) + 0.5, Y(p.ch), Math.max(1.5, X(1) - X(0) - 1), Math.max(2, ch)); });
  ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; [0, 20, 40, 60, 78].forEach((c) => ctx.fillText(c, L - 4, Y(c) + ch / 2));
  ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText(`時間 →（200 パケット ＝ ${(NP * 0.625).toFixed(0)} ミリ秒）　点線＝ぬすみ聞きしているチャネル`, (L + W) / 2, H - 16);
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', R = run(), ok = R.P.filter((p) => p.ok).length, eve = R.P.filter((p) => p.eve).length;
  $('fR').value = state.fix; $('fV').textContent = state.fix; $('eR').value = state.eve; $('eV').textContent = state.eve;
  ['wifiC', 'mwC', 'afhC'].forEach((id, i) => { $(id).checked = [state.wifi, state.mw, state.afh][i]; });
  $('sOk').textContent = hide ? '？' : `${ok} 個（${Math.round((ok / NP) * 100)}%）`; $('sEve').textContent = hide ? '？' : `${eve} 個`;
  const badN = state.wifi ? WIFI[1] - WIFI[0] + 1 : 0;
  $('calc').innerHTML = hide ? '予想してから開こう。' : state.mode === 'fix' ? `1 つのチャネルに固定：${state.wifi && state.fix >= WIFI[0] && state.fix <= WIFI[1] ? 'Wi-Fi と重なっていて、ほとんど届かない' : 'じゃまがなければ全部届くが、ぬすみ聞きする人に全部聞かれる'}` : `飛び移る先 ${R.allowed.length} チャネル${state.afh ? '（じゃまなチャネルを外した）' : ''}<br>Wi-Fi に当たる確率 ＝ ${state.afh ? 0 : badN} ÷ ${R.allowed.length} ＝ ${((state.afh ? 0 : badN) / R.allowed.length * 100).toFixed(1)}%<br>ぬすみ聞きが聞ける確率 ＝ 1 ÷ ${R.allowed.length} ＝ ${(100 / R.allowed.length).toFixed(1)}%（1 つのチャネルで待つ場合）<br><span class="note">1 パケット 0.625 ミリ秒 → 1 秒に 1600 回飛び移る</span>`;
  redraw();
}
$('wifiC').addEventListener('change', (e) => { state.wifi = e.target.checked; render(); });
$('mwC').addEventListener('change', (e) => { state.mw = e.target.checked; render(); });
$('afhC').addEventListener('change', (e) => { state.afh = e.target.checked; render(); });
$('runBtn').addEventListener('click', () => { state.seed++; render(); });
const setMode = seg('modeSeg', (v) => { state.mode = v; render(); });
$('fR').addEventListener('input', (e) => { state.fix = Math.round(Number(e.target.value)); render(); });
$('eR').addEventListener('input', (e) => { state.eve = Math.round(Number(e.target.value)); render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('freq-hopping', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.mode) { state.mode = v.mode; setMode(v.mode); } if (v.wifi) state.wifi = v.wifi === 'on'; if (v.mw) state.mw = v.mw === 'on'; if (v.afh) state.afh = v.afh === 'on'; if (num(v.fix) !== null) state.fix = num(v.fix); }
  render();
});
