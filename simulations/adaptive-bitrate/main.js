'use strict';

/*
 * 動画の画質が変わるしくみ（適応ビットレート配信）。0.1 秒ずつ時間を進め、4 秒のかけらを回線の速さで本当にダウンロードし、バッファの増減と止まりを計算する。画質の選び方は、固定・スループット（直近 3 回の調和平均の 80%）・バッファ量（5〜25 秒を 6 段階に対応）の 3 つ。
 */
const { $, canvas, seg, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const LAD = [['240p', 0.4], ['360p', 0.8], ['480p', 1.5], ['720p', 3], ['1080p', 6], ['4K', 16]], SEG = 4, T = 120, MAXB = 30, DT = 0.1;
const QC = ['#c0392b', '#e67e22', '#f1c40f', '#27ae60', '#1f7ad1', '#8e44ad'];
const TR = { fiber: ['家の光回線（速くて安定）', (t) => 40 + 5 * Math.sin(t / 7)], train: ['電車で移動（トンネルあり）', (t) => 8 + 4 * Math.sin(t / 9) + (t >= 40 && t < 52 ? -11.5 : 0) + (t >= 80 && t < 84 ? -10 : 0)], wifi: ['混んだ Wi-Fi（ゆれる）', (t) => 4 + 2.5 * Math.sin(t / 5) + 1.5 * Math.sin(t / 2.3)], drop: ['急に遅くなる', (t) => (t < 50 ? 20 : t < 90 ? 1 : 12)] };
const state = { tr: 'train', bw: [], alg: 'thr', fix: 5, t: 45, res: null };
const lesson = { answer: 'show' };
const cv = $('cv');
function setTrace(k) { state.tr = k; state.bw = Array.from({ length: T }, (_, t) => Math.max(0.2, TR[k][1](t))); }
function sim() {
  const bw = state.bw, N = Math.round(T / DT), buf = new Float32Array(N), play = new Int8Array(N), qual = new Int8Array(N).fill(-1), dls = [], thr = [];
  let b = 0, playing = false, dl = null, last = null, sw = 0, mb = 0, stalls = 0, stallT = 0, played = 0; const segs = [];
  for (let s = 0; s < N; s++) {
    const now = s * DT, B = bw[Math.min(T - 1, Math.floor(now))];
    if (!dl && b < MAXB - SEG + 0.01) {
      let r;
      if (state.alg === 'fixed') r = state.fix;
      else if (state.alg === 'thr') { if (!thr.length) r = 0; else { const a = thr.slice(-3), h = a.length / a.reduce((x, y) => x + 1 / y, 0); r = 0; LAD.forEach(([, v], i) => { if (v <= 0.8 * h) r = i; }); } }
      else r = Math.max(0, Math.min(5, Math.floor(((b - 5) / 20) * 6)));
      dl = { r, left: LAD[r][1] * SEG, start: now }; if (last !== null && r !== last) sw++; last = r;
    }
    if (dl) { dl.left -= B * DT; if (dl.left <= 0) { b += SEG; mb += (LAD[dl.r][1] * SEG) / 8; thr.push((LAD[dl.r][1] * SEG) / (now + DT - dl.start)); segs.push(dl.r); dls.push({ t0: dl.start, t1: now + DT, r: dl.r }); dl = null; } }
    if (playing) { if (b > 0) { b = Math.max(0, b - DT); qual[s] = segs[Math.min(segs.length - 1, Math.floor(played / SEG))]; played += DT; } else { playing = false; stalls++; } }
    else if (b >= SEG) { playing = true; } else if (segs.length || now > 0.5) stallT += DT;
    buf[s] = b; play[s] = playing ? 1 : 0;
  }
  const avg = segs.reduce((a, r) => a + LAD[r][1], 0) / Math.max(1, segs.length);
  return { buf, play, qual, dls, stalls, stallT, avg, sw, mb, segs };
}
let view = null, drawing = false;
function draw() {
  const { ctx, W, H } = canvas(cv), R = state.res, hide = lesson.answer !== 'show';
  const L = 40, Rr = W - 8, X = (t) => L + (t / T) * (Rr - L), top = 8, mid = H * 0.6, bot = H - 20;
  const ymax = Math.max(20, ...state.bw) * 1.05, Y = (v) => mid - (Math.log10(Math.max(0.2, v) / 0.2) / Math.log10(ymax / 0.2)) * (mid - top);
  view = { X, Y, L, Rr, top, mid, ymax };
  // 目もり
  ctx.font = '10px sans-serif'; ctx.fillStyle = '#5b6672'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  [0.4, 1, 3, 6, 16, 40].filter((v) => v < ymax).forEach((v) => { ctx.strokeStyle = '#eef0f2'; ctx.beginPath(); ctx.moveTo(L, Y(v)); ctx.lineTo(Rr, Y(v)); ctx.stroke(); ctx.fillText(`${v}`, L - 4, Y(v)); });
  ctx.save(); ctx.translate(10, (top + mid) / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = 'center'; ctx.fillText('Mbps', 0, 0); ctx.restore();
  ctx.fillStyle = 'rgba(155,165,177,0.35)'; ctx.beginPath(); ctx.moveTo(X(0), mid); state.bw.forEach((v, t) => { ctx.lineTo(X(t), Y(v)); ctx.lineTo(X(t + 1), Y(v)); }); ctx.lineTo(X(T), mid); ctx.fill();
  if (!hide) R.dls.forEach((d) => { ctx.strokeStyle = QC[d.r]; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X(d.t0), Y(LAD[d.r][1])); ctx.lineTo(X(d.t1), Y(LAD[d.r][1])); ctx.stroke(); ctx.lineWidth = 1; });
  // バッファ
  const by = (v) => bot - (v / MAXB) * (bot - mid - 14);
  ctx.fillStyle = '#5b6672'; ctx.textAlign = 'right'; [0, 10, 20, 30].forEach((v) => ctx.fillText(`${v}`, L - 4, by(v))); ctx.textAlign = 'left'; ctx.fillText('バッファ（秒）', L + 4, mid + 6);
  if (!hide) {
    for (let s = 0; s < R.buf.length; s++) if (!R.play[s] && s * DT > 0.5) { ctx.fillStyle = 'rgba(192,57,43,0.18)'; ctx.fillRect(X(s * DT), mid + 12, X(DT) - X(0) + 0.5, bot - mid - 12); }
    ctx.strokeStyle = COLORS.main; ctx.lineWidth = 1.6; ctx.beginPath(); for (let s = 0; s < R.buf.length; s += 2) { const x = X(s * DT), y = by(R.buf[s]); if (s) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke(); ctx.lineWidth = 1;
  }
  ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.moveTo(L, mid + 12); ctx.lineTo(L, bot); ctx.lineTo(Rr, bot); ctx.stroke();
  ctx.fillStyle = '#5b6672'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; for (let t = 0; t <= T; t += 20) ctx.fillText(`${t} 秒`, X(t), bot + 3);
  ctx.strokeStyle = '#1f2933'; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(X(state.t), top); ctx.lineTo(X(state.t), bot); ctx.stroke(); ctx.setLineDash([]);
  ctx.textAlign = 'left'; ctx.textBaseline = 'top'; LAD.forEach(([n], i) => { ctx.fillStyle = QC[i]; ctx.fillRect(L + 6 + i * 48, top, 10, 4); ctx.fillStyle = '#5b6672'; ctx.fillText(n, L + 18 + i * 48, top - 4); });
}
const redraw = redrawer(draw);
function preview() {
  const c = $('pv'), g = c.getContext('2d'), R = state.res, s = Math.min(R.buf.length - 1, Math.round(state.t / DT)), q = R.qual[s], hide = lesson.answer !== 'show';
  g.fillStyle = '#000'; g.fillRect(0, 0, 320, 180);
  if (hide) { $('pvNote').textContent = '予想してから開こう。'; return; }
  if (q < 0) { g.strokeStyle = '#fff'; g.lineWidth = 4; const a = state.t * 4; g.beginPath(); g.arc(160, 90, 22, a, a + 4.5); g.stroke(); $('pvNote').textContent = `${state.t.toFixed(1)} 秒：止まっている（バッファ ${R.buf[s].toFixed(1)} 秒）`; return; }
  const blk = [16, 11, 8, 5, 3, 1][q], off = document.createElement('canvas'), w = Math.ceil(320 / blk), h = Math.ceil(180 / blk); off.width = w; off.height = h; const o = off.getContext('2d');
  o.scale(w / 320, h / 180); const sky = o.createLinearGradient(0, 0, 0, 180); sky.addColorStop(0, '#5aa9e6'); sky.addColorStop(1, '#ffe6a8'); o.fillStyle = sky; o.fillRect(0, 0, 320, 180);
  o.fillStyle = '#3f7d4e'; o.beginPath(); o.moveTo(0, 180); for (let x = 0; x <= 320; x += 10) o.lineTo(x, 130 + 14 * Math.sin(x / 30)); o.lineTo(320, 180); o.fill();
  const bx = 40 + ((state.t * 30) % 260); o.fillStyle = '#e2703a'; o.beginPath(); o.arc(bx, 110, 16, 0, 7); o.fill(); o.fillStyle = '#fff'; o.font = '700 22px sans-serif'; o.fillText('ABC', 20, 40);
  g.imageSmoothingEnabled = false; g.drawImage(off, 0, 0, 320, 180);
  g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(256, 6, 58, 20); g.fillStyle = '#fff'; g.font = '700 13px sans-serif'; g.fillText(LAD[q][0], 262, 21);
  $('pvNote').textContent = `${state.t.toFixed(1)} 秒：${LAD[q][0]}（${LAD[q][1]} Mbps）・バッファ ${R.buf[s].toFixed(1)} 秒`;
}
function render() {
  state.res = sim();
  const hide = lesson.answer !== 'show', R = state.res;
  $('fixSel').value = state.fix; $('fixSel').hidden = state.alg !== 'fixed';
  $('tR').value = state.t; $('tV').textContent = `${state.t.toFixed(1)} 秒`;
  $('sStall').textContent = hide ? '？' : `${R.stalls} 回`; $('sStall').className = `v ${hide ? '' : R.stalls ? 'bad' : 'good'}`;
  $('sAvg').textContent = hide ? '？' : `${R.avg.toFixed(2)} Mbps`; $('sSw').textContent = hide ? '？' : `${R.sw} 回`; $('sMB').textContent = hide ? '？' : `${R.mb.toFixed(1)} MB`;
  const d = R.dls.find((x) => state.t >= x.t0 && state.t < x.t1) || R.dls.filter((x) => x.t0 <= state.t).pop();
  $('calc').innerHTML = hide ? '' : d ? `${state.t.toFixed(1)} 秒ごろに取ったかけら：${LAD[d.r][0]}<br>大きさ ＝ ${LAD[d.r][1]} Mbps × ${SEG} 秒 ＝ ${(LAD[d.r][1] * SEG).toFixed(1)} Mb（${((LAD[d.r][1] * SEG) / 8).toFixed(2)} MB）<br>かかった時間 ${(d.t1 - d.t0).toFixed(1)} 秒 → 速さ ＝ ${((LAD[d.r][1] * SEG) / (d.t1 - d.t0)).toFixed(1)} Mbps<br><span class="note">${(d.t1 - d.t0) > SEG ? '4 秒分を取るのに 4 秒より長くかかった → バッファが減る' : '4 秒分を 4 秒より早く取れた → バッファが増える'}</span>` : 'まだかけらを取っていない。';
  redraw(); preview();
}
$('trSel').innerHTML = Object.entries(TR).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('') + '<option value="draw">（図をドラッグして自分で書く）</option>';
$('trSel').addEventListener('change', (e) => { if (TR[e.target.value]) { setTrace(e.target.value); render(); } });
$('fixSel').innerHTML = LAD.map(([n, v], i) => `<option value="${i}">${n}（${v} Mbps）</option>`).join('');
$('fixSel').addEventListener('change', (e) => { state.fix = Number(e.target.value); render(); });
const setAlg = seg('algSeg', (v) => { state.alg = v; render(); });
$('tR').addEventListener('input', (e) => { state.t = Number(e.target.value); $('tV').textContent = `${state.t.toFixed(1)} 秒`; render(); });
function paintBW(e) { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, { L, Rr, top, mid, ymax } = view; if (y > mid) return; const t = Math.floor(((x - L) / (Rr - L)) * T), v = 0.2 * (ymax / 0.2) ** ((mid - y) / (mid - top)); for (let k = t - 1; k <= t + 1; k++) if (k >= 0 && k < T) state.bw[k] = Math.max(0.2, Math.min(ymax, v)); $('trSel').value = 'draw'; render(); }
cv.addEventListener('pointerdown', (e) => { if (!view) return; drawing = true; cv.setPointerCapture?.(e.pointerId); paintBW(e); });
cv.addEventListener('pointermove', (e) => { if (drawing) paintBW(e); });
['pointerup', 'pointercancel'].forEach((t) => cv.addEventListener(t, () => { drawing = false; }));
cv.style.touchAction = 'none';
new ResizeObserver(redraw).observe(cv);
setTrace('train'); $('trSel').value = 'train'; render();
window.Steps.init('adaptive-bitrate', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.tr && TR[v.tr]) { setTrace(v.tr); $('trSel').value = v.tr; } if (v.alg) { state.alg = v.alg; setAlg(v.alg); } if (num(v.fix) !== null) state.fix = Math.max(0, Math.min(5, Math.round(num(v.fix)))); if (num(v.t) !== null) state.t = Math.max(0, Math.min(119.9, num(v.t))); }
  render();
});
