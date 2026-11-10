'use strict';

/*
 * 通信の速さを自分で測る。このサイトのファイルを fetch で取りに行き（毎回ちがうクエリを付けてキャッシュを使わない）、
 * performance.now() で、たのんでから全部届くまでの時間を測る。Resource Timing が使えるときは、
 * 待ち時間（たのんでから最初の 1 バイトまで）と受け取り時間（最初から最後まで）に分ける。
 * 外のサイトには通信しない。光ファイバーの中の光の速さは 1 秒に 20 万 km とした。
 */
const { $, canvas, seg, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const TGT = { small: '../../assets/color.js', big: '../../assets/materials.js' };
const state = { tgt: 'small', rec: { small: [], big: [] }, running: false, d: 400, last: null };
const lesson = { answer: 'show' };
const cv = $('cv');
const median = (a) => { if (!a.length) return NaN; const s = a.slice().sort((p, q) => p - q), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
async function measureOnce() {
  const url = `${TGT[state.tgt]}?t=${Date.now()}-${Math.random().toString(36).slice(2)}`, t0 = performance.now();
  const res = await fetch(url, { cache: 'no-store' }); const buf = await res.arrayBuffer(); const t1 = performance.now();
  let ttfb = null, recv = null; try { const e = performance.getEntriesByName(new URL(url, location.href).href).pop(); if (e && e.responseStart > 0) { ttfb = e.responseStart - e.requestStart; recv = e.responseEnd - e.responseStart; } } catch (er) { /* 細かい時間は取れない */ }
  return { ms: t1 - t0, bytes: buf.byteLength, ttfb, recv };
}
async function run() {
  if (state.running) return; state.running = true; render();
  for (let i = 0; i < 20; i++) { try { const r = await measureOnce(); state.rec[state.tgt].push(r); state.last = r; } catch (e) { $('phase').textContent = '測れなかった（ネットワークにつながっていないかもしれない）'; break; } render(); await new Promise((r) => setTimeout(r, 120)); }
  state.running = false; render();
}
function draw() {
  const { ctx, W, H } = canvas(cv); if (W < 40) return;
  const hide = lesson.answer !== 'show', R = state.rec[state.tgt], ms = R.map((r) => r.ms), mx = Math.max(5, ...ms) * 1.15, top = H * 0.5;
  const c1 = window.Kit.chart(ctx, { x: 0, y: 0, w: W, h: top }, { x: [0, Math.max(20, R.length)], y: [0, mx], xLabel: '回', yLabel: 'かかった時間（ミリ秒）', padL: 46, series: [{ data: ms.map((v, i) => [i + 1, v]), color: state.tgt === 'small' ? COLORS.main : COLORS.warm, width: 1.5, dots: 3.5 }] });
  if (!hide && ms.length) { const md = median(ms); ctx.strokeStyle = '#1f2933'; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(c1.x0, c1.Y(md)); ctx.lineTo(c1.x1, c1.Y(md)); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#1f2933'; ctx.font = '11px sans-serif'; ctx.textAlign = 'right'; ctx.fillText(`中央値 ${md.toFixed(1)} ms`, c1.x1 - 4, c1.Y(md) - 4); }
  // ヒストグラム
  const bins = 12, w = mx / bins, cnt = new Array(bins).fill(0); ms.forEach((v) => { cnt[Math.min(bins - 1, Math.floor(v / w))]++; });
  const c2 = window.Kit.chart(ctx, { x: 0, y: top, w: W, h: H - top }, { x: [0, mx], y: [0, Math.max(3, ...cnt) * 1.2], xLabel: 'ミリ秒', yLabel: '回数', padL: 46 });
  if (!hide) cnt.forEach((c, i) => { ctx.fillStyle = state.tgt === 'small' ? COLORS.main : COLORS.warm; ctx.fillRect(c2.X(i * w) + 1, c2.Y(c), c2.X(w) - c2.X(0) - 2, c2.y0 - c2.Y(c)); });
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show', R = state.rec[state.tgt], ms = R.map((r) => r.ms), q = (s) => (hide ? '？' : s);
  $('runBtn').textContent = state.running ? '測っています…' : '▶ 20 回測る'; $('runBtn').disabled = state.running;
  $('dR').value = state.d; $('dV').textContent = `${state.d.toLocaleString('ja-JP')} km`;
  const jit = ms.length > 1 ? ms.slice(1).reduce((s, v, i) => s + Math.abs(v - ms[i]), 0) / (ms.length - 1) : NaN;
  $('stats').innerHTML = [['回数', `${ms.length} 回`], ['いちばん短い', q(ms.length ? `${Math.min(...ms).toFixed(1)} ms` : '—')], ['中央値', q(ms.length ? `${median(ms).toFixed(1)} ms` : '—')], ['ゆらぎ（となりとの差の平均）', q(Number.isFinite(jit) ? `${jit.toFixed(1)} ms` : '—')]].map(([k, v]) => `<div class="stat"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
  const L = state.last, sm = state.rec.small.map((r) => r.ms), bg = state.rec.big.map((r) => r.ms);
  let txt = hide ? '何ミリ秒くらいかかると思う？ 測る前に予想しよう。' : ms.length ? `1 回目は ${ms[0].toFixed(1)} ms、いちばん短いのは ${Math.min(...ms).toFixed(1)} ms。` : '「20 回測る」を押そう。';
  if (!hide && L) txt += `<br>最後の 1 回：${(L.bytes / 1024).toFixed(1)} KB を ${L.ms.toFixed(1)} ms で受け取った${L.ttfb !== null ? `（待ち時間 ${L.ttfb.toFixed(1)} ms ＋ 受け取り ${L.recv.toFixed(1)} ms）` : ''}`;
  if (!hide && sm.length && bg.length) { const ds = median(bg) - median(sm), kb = (state.rec.big[0].bytes - state.rec.small[0].bytes) / 1024; txt += `<br>大きいファイルは中央値で ${ds.toFixed(1)} ms 長い。${kb.toFixed(0)} KB 多いので、回線の速さはおよそ ${ds > 0 ? ((kb * 8) / 1024 / (ds / 1000)).toFixed(1) : '—'} Mbps（ほかの待ち時間もふくむので目安）`; }
  $('calc').innerHTML = txt;
  const lim = (2 * state.d) / 200000 * 1000;
  $('lim').innerHTML = `往復 ${(state.d * 2).toLocaleString('ja-JP')} km ÷ 20 万 km/秒 ＝ <b>${lim.toFixed(2)} ms</b>（これより速くはならない）${ms.length && !hide ? `<br>今測った最短 ${Math.min(...ms).toFixed(1)} ms は、この ${(Math.min(...ms) / lim).toFixed(1)} 倍。機器の処理・順番待ちの時間もふくまれる` : ''}`;
  $('phase').textContent = location.hostname === 'localhost' || location.hostname === '127.0.0.1' ? 'いまは同じパソコンの中のサーバに通信しているので、とても速く出ます。' : `いまは ${location.hostname} のサーバまで測っています。`;
  redraw();
}
const setTgt = seg('tgtSeg', (v) => { state.tgt = v; render(); });
$('runBtn').addEventListener('click', run);
$('clearBtn').addEventListener('click', () => { state.rec = { small: [], big: [] }; state.last = null; render(); });
$('dR').addEventListener('input', (e) => { state.d = Number(e.target.value); render(); });
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('ping-measure', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    if (v.tgt === 'small' || v.tgt === 'big') { state.tgt = v.tgt; setTgt(v.tgt); }
    if (num(v.d) !== null) state.d = num(v.d);
  }
  render();
});
