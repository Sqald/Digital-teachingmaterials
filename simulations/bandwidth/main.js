'use strict';

/*
 * 高い周波数ほど多くの情報を送れるわけ（中3 理科 科学技術／情報Ⅰ (4) 通信）
 * ① 0・1 を位相で送る（PSK）。0 か 1 かを見分けるには 1 ビットの間に n 回ゆれる必要があるとすると、
 *    1 秒に送れるビット数 R ＝ f ÷ n。使う周波数の帯はおよそ f − R 〜 f ＋ R（幅 2R）で、下のはしは 0 Hz より下にできない。
 * ② 実際の電波の割り当て（日本のめやす）と、1 チャンネルの幅。同じ割合の幅でも、周波数が高いほど Hz では広い。
 * ③ シャノンの式：通信速度の上限 C ＝ B log₂(1 ＋ S/N)〔bps〕（B：周波数の幅、S/N：信号と雑音の強さの比）。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { tab: 'cycles', fL: 10, fH: 100, n: 4, t0: 0, playing: true, fcExp: 9, pct: 10, bExp: 6, snr: 20 };
const lesson = { answer: 'show', lock: false, tabLock: false };

function fHz(v) { const a = Math.abs(v); if (a >= 1e9) return `${fmt(v / 1e9, a >= 1e10 ? 1 : 2)} GHz`; if (a >= 1e6) return `${fmt(v / 1e6, a >= 1e7 ? 1 : 2)} MHz`; if (a >= 1e3) return `${fmt(v / 1e3, a >= 1e4 ? 1 : 2)} kHz`; return `${fmt(v, 1)} Hz`; }
function fBps(v) { const a = Math.abs(v); if (a >= 1e9) return `${fmt(v / 1e9, 2)} Gbps`; if (a >= 1e6) return `${fmt(v / 1e6, 2)} Mbps`; if (a >= 1e3) return `${fmt(v / 1e3, 2)} kbps`; return `${fmt(v, 1)} bps`; }
function fSec(s) { if (s < 1e-3) return `${fmt(s * 1e6, 1)} マイクロ秒`; if (s < 1) return `${fmt(s * 1000, 1)} ミリ秒`; if (s < 120) return `${fmt(s, 1)} 秒`; if (s < 7200) return `${fmt(s / 60, 1)} 分`; if (s < 172800) return `${fmt(s / 3600, 1)} 時間`; return `${fmt(s / 86400, 1)} 日`; }
const bitAt = (k) => { let x = (k * 2654435761) >>> 0; x ^= x >>> 13; x = Math.imul(x, 0x5bd1e995) >>> 0; x ^= x >>> 15; return x & 1; };

// ① 1 ビットに何回ゆれる？
const W = 1; // 見せる時間〔ms〕
function mk(id) { return new Plane($(id), { equal: false, xmin: 0, xmax: W, ymin: -1.6, ymax: 1.9, pad: { l: 8, r: 8, t: 4, b: 14 } }); }
const PL = mk('lowC'), PH = mk('highC'), PS = new Plane($('specC'), { equal: false, xmin: 0, xmax: 1, ymin: 0, ymax: 1.25, pad: { l: 30, r: 12, t: 6, b: 18 } });
function drawCarrier(pl, f, color) {
  pl.begin();
  const R = f / state.n, { ctx } = pl;
  // ビットの区切りと 0・1
  const k0 = Math.floor(state.t0 * R), k1 = Math.ceil((state.t0 + W) * R);
  const wpx = (pl.X(W) - pl.X(0)) / (W * R);
  for (let k = k0; k <= k1; k++) {
    const x = k / R - state.t0;
    if (x > 0 && x < W) pl.segment(x, -1.5, x, 1.5, { color: 'rgba(138,79,209,0.35)', width: 1, dash: [3, 3] });
    if (wpx >= 16) { const xm = (k + 0.5) / R - state.t0; if (xm > 0 && xm < W) pl.text(String(bitAt(k)), xm, 1.55, { align: 'center', size: Math.min(15, wpx * 0.6), bold: true, color: COLORS.third }); }
  }
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 1.4; ctx.beginPath();
  const n = Math.max(600, Math.round(pl.w * 3));
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * W, t = state.t0 + x, k = Math.floor(t * R);
    const y = Math.cos(2 * Math.PI * f * t + (bitAt(k) ? 0 : Math.PI));
    if (i === 0) ctx.moveTo(pl.X(x), pl.Y(y)); else ctx.lineTo(pl.X(x), pl.Y(y));
  }
  ctx.stroke(); ctx.restore();
  ctx.save(); ctx.font = `10px ${Plot.FONT}`; ctx.fillStyle = '#5b6672'; ctx.textAlign = 'center';
  for (let x = 0; x <= W + 1e-9; x += 0.2) ctx.fillText(`${fmt(x, 1)} ms`, pl.X(x) + (x === 0 ? 14 : x >= W ? -16 : 0), pl.h - 2);
  ctx.restore();
}
function drawSpec() {
  const fmax = Math.max(state.fH * 1.8, state.fL * 3);
  PS.setView({ xmin: -fmax * 0.06, xmax: fmax, ymin: 0, ymax: 1.25 });
  PS.begin();
  const { ctx } = PS;
  ctx.save(); ctx.font = `10px ${Plot.FONT}`; ctx.fillStyle = '#5b6672'; ctx.textAlign = 'center';
  const st = Plot.niceStep(fmax, 6);
  for (let f = 0; f <= fmax; f += st) { PS.segment(f, 0, f, 1.2, { color: '#eef1f4', width: 1 }); ctx.fillText(`${fmt(f, 0)}`, PS.X(f), PS.h - 4); }
  ctx.textAlign = 'right'; ctx.fillText('kHz', PS.w - 2, PS.h - 4); ctx.restore();
  PS.segment(0, 0, 0, 1.2, { color: COLORS.ink, width: 2 });
  PS.text('0 Hz', 0, 1.15, { dx: 4, size: 11, bold: true });
  for (const [f, col] of [[state.fL, '31,122,209'], [state.fH, '208,64,43']]) {
    const R = f / state.n, pts = [];
    for (let x = f - R; x <= f + R + 1e-9; x += R / 40) { const u = (x - f) / R; const v = Math.abs(u) < 1e-9 ? 1 : (Math.sin(Math.PI * u) / (Math.PI * u)) ** 2; pts.push([x, v]); }
    PS.poly([[f - R, 0], ...pts, [f + R, 0]], { close: true, fill: `rgba(${col},0.25)`, color: `rgb(${col})`, width: 1.5 });
    if (f - R < 0) PS.rect(f - R, 0, 0, 1.05, { fill: 'rgba(208,64,43,0.35)' });
  }
  PS.segment(0, 0, fmax, 0, { color: COLORS.soft, width: 1 });
}

// ② 電波の割り当て（日本のめやす）
const SYS = [
  ['AM ラジオ', 526.5e3, 1606.5e3, 9e3],
  ['FM ラジオ', 76e6, 95e6, 200e3],
  ['地上デジタル放送', 470e6, 710e6, 6e6],
  ['携帯電話（4G）', 700e6, 3.5e9, 20e6],
  ['Wi-Fi（2.4 GHz）', 2.4e9, 2.4835e9, 20e6],
  ['5G（3.7・4.5 GHz）', 3.6e9, 4.9e9, 100e6],
  ['Wi-Fi（5 GHz）', 5.15e9, 5.73e9, 160e6],
  ['Wi-Fi（6 GHz）', 5.925e9, 6.425e9, 320e6],
  ['5G ミリ波（28 GHz）', 27e9, 29.5e9, 400e6],
];
const bc = $('bands'), bctx = bc.getContext('2d');
function drawBands() {
  const r = bc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  bc.width = Math.max(1, r.width * dpr); bc.height = Math.max(1, r.height * dpr);
  const ctx = bctx; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const Wd = r.width, H = r.height, narrow = Wd < 560;
  const L = narrow ? 8 : 150, Rt = 26, Tp = 26, B = 26, rowH = (H - Tp - B) / SYS.length;
  const X = (f) => L + ((Math.log10(f) - 3) / 8) * (Wd - L - Rt);
  ctx.clearRect(0, 0, Wd, H);
  ctx.font = `11px ${Plot.FONT}`;
  const names = ['1 kHz', '10 kHz', '100 kHz', '1 MHz', '10 MHz', '100 MHz', '1 GHz', '10 GHz', '100 GHz'];
  for (let e = 3; e <= 11; e++) { const x = X(10 ** e); ctx.strokeStyle = '#e6e9ed'; ctx.beginPath(); ctx.moveTo(x, Tp - 6); ctx.lineTo(x, H - B); ctx.stroke(); ctx.fillStyle = '#5b6672'; ctx.textAlign = 'center'; ctx.fillText(names[e - 3], x, H - 8); }
  // スライダーで選んだ周波数と幅
  const fc = 10 ** state.fcExp, bw = (fc * state.pct) / 100;
  ctx.fillStyle = 'rgba(226,112,58,0.18)'; ctx.fillRect(X(Math.max(1e3, fc - bw / 2)), Tp - 8, Math.max(2, X(fc + bw / 2) - X(Math.max(1e3, fc - bw / 2))), H - B - Tp + 8);
  ctx.fillStyle = '#b4471a'; ctx.textAlign = 'center'; ctx.font = `700 12px ${Plot.FONT}`; ctx.fillText(`${fHz(fc)} の ${fmt(state.pct, 1)}％ ＝ ${fHz(bw)}`, Math.min(Wd - 90, Math.max(90, X(fc))), Tp - 12);
  SYS.forEach(([name, lo, hi, ch], i) => {
    const y = Tp + rowH * (i + 0.5);
    ctx.fillStyle = '#c9d6e6'; ctx.fillRect(X(lo), y - 7, Math.max(3, X(hi) - X(lo)), 14);
    // 1 チャンネルの幅（中央に、同じ目もりで）
    const c = Math.sqrt(lo * hi);
    ctx.fillStyle = '#1559a0'; ctx.fillRect(X(Math.max(1e3, c - ch / 2)), y - 5, Math.max(5, X(c + ch / 2) - X(Math.max(1e3, c - ch / 2))), 10);
    ctx.font = `700 12px ${Plot.FONT}`; ctx.fillStyle = '#1f2933';
    const label = `1ch ${fHz(ch)}（${fmt((ch / c) * 100, ch / c < 0.01 ? 2 : 1)}％）`;
    if (narrow) { ctx.textAlign = X(c) > Wd / 2 ? 'right' : 'left'; ctx.fillText(`${name}　${label}`, X(c) > Wd / 2 ? X(lo) - 6 : X(hi) + 6, y + 4); }
    else { ctx.textAlign = 'right'; ctx.fillText(name, L - 8, y + 4); ctx.textAlign = X(c) > Wd * 0.62 ? 'right' : 'left'; ctx.font = `12px ${Plot.FONT}`; ctx.fillText(label, X(c) > Wd * 0.62 ? X(lo) - 6 : X(hi) + 6, y + 4); }
  });
}

// ③ シャノンの式
const shc = $('shan'), shctx = shc.getContext('2d');
const cap = (B, db) => B * Math.log2(1 + 10 ** (db / 10));
function drawShannon() {
  const r = shc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  shc.width = Math.max(1, r.width * dpr); shc.height = Math.max(1, r.height * dpr);
  const ctx = shctx; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const Wd = r.width, H = r.height, L = 64, B = 34, Tp = 12, Rt = 14;
  const X = (e) => L + ((e - 3) / 6) * (Wd - L - Rt), Y = (e) => H - B - ((e - 2) / 8) * (H - B - Tp);
  ctx.clearRect(0, 0, Wd, H);
  ctx.font = `11px ${Plot.FONT}`; ctx.fillStyle = '#5b6672'; ctx.strokeStyle = '#e6e9ed';
  const bn = ['1 kHz', '10 kHz', '100 kHz', '1 MHz', '10 MHz', '100 MHz', '1 GHz'];
  for (let e = 3; e <= 9; e++) { ctx.beginPath(); ctx.moveTo(X(e), Y(2)); ctx.lineTo(X(e), Y(11)); ctx.stroke(); ctx.textAlign = 'center'; ctx.fillText(bn[e - 3], X(e), H - 18); }
  ctx.fillText('周波数の幅 B', (L + Wd) / 2, H - 4);
  const cn = { 3: '1 kbps', 6: '1 Mbps', 9: '1 Gbps', 10: '10 Gbps' };
  for (let e = 2; e <= 10; e++) { ctx.beginPath(); ctx.moveTo(X(3), Y(e)); ctx.lineTo(X(9), Y(e)); ctx.stroke(); if (cn[e]) { ctx.textAlign = 'right'; ctx.fillText(cn[e], L - 6, Y(e) + 4); } }
  const hidden = lesson.answer !== 'show';
  for (const db of [0, 10, 20, 30]) {
    ctx.strokeStyle = db === state.snr ? '#d0402b' : 'rgba(31,122,209,0.45)'; ctx.lineWidth = db === state.snr ? 3 : 1.5; ctx.beginPath();
    for (let e = 3; e <= 9; e += 0.05) { const y = Y(Math.log10(cap(10 ** e, db))); if (e === 3) ctx.moveTo(X(e), y); else ctx.lineTo(X(e), y); }
    ctx.stroke();
  }
  ctx.fillStyle = '#1f7ad1'; ctx.textAlign = 'left'; ctx.fillText('青い線：S/N ＝ 0・10・20・30 dB（下から）', X(3) + 6, Tp + 10);
  ctx.fillStyle = '#d0402b'; ctx.fillText(`赤い線：S/N ＝ ${fmt(state.snr, 1)} dB`, X(3) + 6, Tp + 26);
  if (![0, 10, 20, 30].includes(state.snr)) {
    ctx.strokeStyle = '#d0402b'; ctx.lineWidth = 3; ctx.beginPath();
    for (let e = 3; e <= 9; e += 0.05) { const y = Y(Math.log10(cap(10 ** e, state.snr))); if (e === 3) ctx.moveTo(X(e), y); else ctx.lineTo(X(e), y); }
    ctx.stroke();
  }
  if (!hidden) { const c = cap(10 ** state.bExp, state.snr); ctx.fillStyle = '#e2703a'; ctx.beginPath(); ctx.arc(X(state.bExp), Y(Math.log10(c)), 7, 0, Math.PI * 2); ctx.fill(); }
}

function draw() {
  if (state.tab === 'cycles') { drawCarrier(PL, state.fL, COLORS.main); drawCarrier(PH, state.fH, COLORS.red); drawSpec(); }
  if (state.tab === 'bands') drawBands();
  if (state.tab === 'shannon') drawShannon();
}
const redraw = redrawer(draw);

function update() {
  const hidden = lesson.answer !== 'show';
  document.querySelectorAll('#tabSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.t === state.tab); b.disabled = lesson.tabLock && b.dataset.t !== state.tab; });
  for (const [v, c] of [['cyclesView', 'cyclesCtl'], ['bandsView', 'bandsCtl'], ['shannonView', 'shanCtl']]) { const on = v.startsWith(state.tab); $(v).hidden = !on; $(c).hidden = !on; }
  $('fLR').value = state.fL; $('fHR').value = state.fH; $('nR').value = state.n;
  $('fLV').textContent = `${fmt(state.fL, 1)} kHz`; $('fHV').textContent = `${fmt(state.fH, 1)} kHz`; $('nV').textContent = `${fmt(state.n, 1)} 回`;
  for (const id of ['fLR', 'fHR', 'nR']) $(id).disabled = lesson.lock;
  const RL = (state.fL * 1000) / state.n, RH = (state.fH * 1000) / state.n;
  $('lowNote').textContent = `${fmt(state.fL, 1)} kHz：1 ms に ${fmt(state.fL, 1)} 回ゆれる`;
  $('highNote').textContent = `${fmt(state.fH, 1)} kHz：1 ms に ${fmt(state.fH, 1)} 回ゆれる`;
  $('playBtn').textContent = state.playing ? '❚❚ 止める' : '▶ 動かす';
  let warn = '';
  if (state.n < 1) warn = '<br><b style="color:#d0402b">1 ビットの間に 1 回もゆれない → 帯の下のはしが 0 Hz より下にはみ出す。この速さでは送れない</b>';
  else if (state.n < 2) warn = '<br><small style="color:#b4471a">ゆれが少なく、0・1 の見分けがぎりぎり（雑音に弱い）</small>';
  $('calcC').innerHTML = `1 秒に送れるビット数 ＝ 周波数 ÷ 1 ビットのゆれ<br><span style="color:#1f7ad1">低い電波：${fmt(state.fL * 1000, 0)} ÷ ${fmt(state.n, 1)} ＝ <b></b></span><br><span style="color:#d0402b">高い電波：${fmt(state.fH * 1000, 0)} ÷ ${fmt(state.n, 1)} ＝ <b></b></span><br>高い電波は <b></b><br><small>使う幅 ≈ 2 × ビット数 ＝ 周波数の ${fmt(200 / state.n, 0)}％（低い：${fHz(2 * RL)}、高い：${fHz(2 * RH)}）</small>${warn}`;
  const bs = $('calcC').querySelectorAll('b');
  hideable(bs[0], fBps(RL), false);
  hideable(bs[1], fBps(RH), hidden);
  hideable(bs[2], `${fmt(state.fH / state.fL, 2)} 倍 速く送れる`, hidden);
  // ②
  $('fcR').value = state.fcExp; $('pctR').value = state.pct;
  const fc = 10 ** state.fcExp, bw = (fc * state.pct) / 100;
  $('fcV').textContent = fHz(fc); $('pctV').textContent = `${fmt(state.pct, 1)}％`;
  $('calcB').innerHTML = `使える幅 ＝ ${fHz(fc)} × ${fmt(state.pct, 1)}％ ＝ ${fHz(bw)}<br>S/N ＝ 20 dB のときの速さの上限：<b></b><br><small>3 MB の写真を送る時間：<span></span></small>`;
  const cB = cap(bw, 20);
  hideable($('calcB').querySelector('b'), fBps(cB), hidden);
  hideable($('calcB').querySelector('span'), fSec(24e6 / cB), hidden);
  // ③
  $('bR').value = state.bExp; $('snrR').value = state.snr;
  const Bv = 10 ** state.bExp, sn = 10 ** (state.snr / 10), C = cap(Bv, state.snr);
  $('bV').textContent = fHz(Bv); $('snrV').textContent = `${fmt(state.snr, 1)} dB`;
  $('calcS').innerHTML = `S/N ＝ 10<sup>${fmt(state.snr, 1)}÷10</sup> ＝ ${fmt(sn, sn < 10 ? 2 : 0)} 倍<br>C ＝ B log₂(1 ＋ S/N) ＝ ${fHz(Bv)} × log₂(${fmt(1 + sn, sn < 10 ? 2 : 0)})<br>＝ ${fHz(Bv)} × ${fmt(Math.log2(1 + sn), 2)} ＝ <b class="big"></b><br>3 MB の写真：<span></span>　1 GB の動画：<i></i>`;
  hideable($('calcS').querySelector('b'), fBps(C), hidden);
  hideable($('calcS').querySelector('span'), fSec(24e6 / C), hidden);
  hideable($('calcS').querySelector('i'), fSec(8e9 / C), hidden);
  redraw();
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (state.playing && state.tab === 'cycles') { state.t0 += dt * 0.15; draw(); }
  requestAnimationFrame(loop);
}

document.querySelectorAll('#tabSeg button').forEach((b) => b.addEventListener('click', () => { state.tab = b.dataset.t; update(); }));
for (const [id, k] of [['fLR', 'fL'], ['fHR', 'fH'], ['nR', 'n'], ['fcR', 'fcExp'], ['pctR', 'pct'], ['bR', 'bExp'], ['snrR', 'snr']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('playBtn').addEventListener('click', () => { state.playing = !state.playing; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();
requestAnimationFrame(loop);

window.Steps.init('bandwidth', (v, { entered }) => {
  if (entered) {
    if (['cycles', 'bands', 'shannon'].includes(v.tab)) state.tab = v.tab;
    const n = Number(v.cycles);
    if (v.cycles !== null && v.cycles !== '' && Number.isFinite(n)) state.n = Math.max(0.5, Math.min(20, n));
  }
  lesson.tabLock = !!v.tabLock;
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
