'use strict';

/*
 * ページの表示が遅い理由（ウォーターフォール）。1 ミリ秒ずつ時間を進め、ファイルの見つかり方（HTML→CSS・JS・画像、CSS→フォント）、接続（TCP＋TLS で 2 往復）、要求から最初のバイトまで 1 往復、受信（同時に受信中のファイルで回線を等分）を本当にシミュレーションする。大きさは目安。
 */
const { $, canvas, seg, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const state = { proto: 'h1', rtt: 100, bw: 20, n: 12, sprite: false, res: null };
const lesson = { answer: 'show' };
const cv = $('cv');
function files() {
  const F = [{ n: 'index.html', kb: 30, dep: -1, c: '#1f7ad1' }, { n: 'style.css', kb: 40, dep: 0, c: '#e2703a' }, { n: 'app.js', kb: 120, dep: 0, c: '#23885b' }, { n: 'font.woff2', kb: 60, dep: 1, c: '#c0392b' }, { n: 'photo.jpg', kb: 250, dep: 0, c: '#8e44ad' }];
  if (state.sprite && state.n) F.push({ n: `icons.png（${state.n} 個をまとめた）`, kb: 6 * state.n, dep: 0, c: '#8e44ad' }); else for (let i = 0; i < state.n; i++) F.push({ n: `icon${i + 1}.png`, kb: 6, dep: 0, c: '#8e44ad' });
  return F;
}
function sim() {
  const F = files().map((f) => ({ ...f, found: f.dep < 0 ? 0 : null, start: null, conn: null, req: null, recv: null, done: null, left: f.kb * 8 })), maxC = state.proto === 'h1' ? 6 : 1, conns = []; let t = 0;
  const rate = state.bw; // kbit / ms ＝ Mbps
  while (F.some((f) => f.done === null) && t < 60000) {
    F.forEach((f) => { if (f.found === null && F[f.dep].done !== null) f.found = F[f.dep].done; });
    // 接続を割り当てる
    F.filter((f) => f.found !== null && f.found <= t && f.start === null).forEach((f) => {
      let c = conns.find((k) => (state.proto === 'h2' ? true : k.busy === null));
      if (!c && conns.length < maxC) { c = { ready: t + 2 * state.rtt, busy: null }; conns.push(c); f.connNew = true; }
      if (c && (state.proto === 'h2' || c.busy === null)) { c.busy = f; f.start = t; f.req = Math.max(t, c.ready); f.recv = f.req + state.rtt; f.c2 = c; }
    });
    const active = F.filter((f) => f.recv !== null && f.recv <= t && f.done === null);
    active.forEach((f) => { f.left -= rate / active.length; if (f.left <= 0) { f.done = t + 1; if (state.proto === 'h1') f.c2.busy = null; } });
    t++;
  }
  return F;
}
function draw() {
  const { ctx, W, H } = canvas(cv), F = state.res, hide = lesson.answer !== 'show', end = Math.max(...F.map((f) => f.done)), L = 120, R = W - 10, X = (ms) => L + (ms / (end * 1.05)) * (R - L), rh = Math.min(18, (H - 30) / F.length);
  ctx.font = `${Math.min(11, rh * 0.75)}px sans-serif`; ctx.textBaseline = 'middle';
  const step = end > 3000 ? 1000 : end > 1000 ? 500 : 100; for (let s = 0; s <= end; s += step) { ctx.strokeStyle = '#eef0f2'; ctx.beginPath(); ctx.moveTo(X(s), 4); ctx.lineTo(X(s), H - 18); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.textAlign = 'center'; ctx.fillText(`${(s / 1000).toFixed(1)} 秒`, X(s), H - 8); }
  F.forEach((f, i) => { const y = 6 + i * rh; ctx.fillStyle = COLORS.ink; ctx.textAlign = 'right'; ctx.fillText(f.n.length > 16 ? `${f.n.slice(0, 15)}…` : f.n, L - 6, y + rh / 2); if (hide) return;
    const bar = (a, b, c) => { if (b > a) { ctx.fillStyle = c; ctx.fillRect(X(a), y + 2, Math.max(1, X(b) - X(a)), rh - 4); } };
    bar(f.found, f.start, '#eef0f2'); bar(f.start, f.req, '#f7e29c'); bar(f.req, f.recv, '#c4ccd4'); bar(f.recv, f.done, f.c); });
  if (!hide) { ctx.strokeStyle = '#c0392b'; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(X(end), 4); ctx.lineTo(X(end), H - 18); ctx.stroke(); ctx.setLineDash([]); }
}
const redraw = redrawer(draw);
function render() {
  state.res = sim(); const hide = lesson.answer !== 'show', F = state.res, end = Math.max(...F.map((f) => f.done)), kb = F.reduce((a, f) => a + f.kb, 0);
  $('rR').value = state.rtt; $('rV').textContent = `${state.rtt} ms`; $('bR').value = state.bw; $('bV').textContent = `${state.bw} Mbps`; $('nR').value = state.n; $('nV').textContent = `${state.n} 個`; $('spriteC').checked = state.sprite;
  $('sT').textContent = hide ? '？' : `${(end / 1000).toFixed(2)} 秒`; $('sN').textContent = `${F.length} 個`; $('sB').textContent = `${kb} KB`;
  const conns = state.proto === 'h1' ? Math.min(6, F.length) : 1;
  $('calc').innerHTML = hide ? '予想してから開こう。' : `全部のデータを受け取るだけなら ${kb} KB × 8 ÷ ${state.bw} Mbps ＝ ${((kb * 8) / state.bw / 1000).toFixed(2)} 秒<br>実際は ${(end / 1000).toFixed(2)} 秒（往復の時間による待ちが ${Math.max(0, (end - (kb * 8) / state.bw) / 1000).toFixed(2)} 秒）<br>接続 ${conns} 本 × あいさつ 2 往復${state.proto === 'h1' ? '、1 本の接続で 1 ファイルずつ' : '、1 本で全部を同時に'}<br><span class="note">灰色＝順番待ち、黄＝接続のあいさつ、うす灰＝返事待ち、色＝受信</span>`;
  redraw();
}
const setProto = seg('protoSeg', (v) => { state.proto = v; render(); });
$('spriteC').addEventListener('change', (e) => { state.sprite = e.target.checked; render(); });
[['rtt', 'rR'], ['bw', 'bR'], ['n', 'nR']].forEach(([k, r]) => $(r).addEventListener('input', (e) => { state[k] = Math.round(Number(e.target.value)); render(); }));
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('page-load-waterfall', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.proto) { state.proto = v.proto; setProto(v.proto); } ['rtt', 'bw', 'n'].forEach((k) => { if (num(v[k]) !== null) state[k] = num(v[k]); }); if (v.sprite) state.sprite = v.sprite === 'on'; }
  render();
});
