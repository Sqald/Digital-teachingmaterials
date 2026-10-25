'use strict';

/*
 * 電波の変調（中3 理科 エネルギー・科学技術／情報Ⅰ (4) 通信）
 * 搬送波 cos(2π fc t) は同じゆれのくり返しなので、そのままでは何も伝わらない。送りたい信号に合わせて
 *   AM：振幅を変える s ＝ (1 ＋ m x) cos(2π fc t)　　FM：周波数を変える s ＝ cos(2π fc t ＋ (Δf ÷ fm) sin 2π fm t)
 *   ASK・FSK・PSK：0・1 で振幅・周波数・位相を切りかえる　　16QAM：振幅と位相の組み合わせ 16 通りで 1 回に 4 ビット
 * 受信側の計算もそのまま行う（AM は包絡線検波、FM は I・Q に分けて位相の変わる速さ、デジタルは 1 記号ごとに cos・sin とかけて平均）。
 * 「聞きくらべる」は、48 kHz の音の中で fc ＝ 12 kHz の AM・FM を作り、同じ強さの雑音をまぜて受信した音を鳴らす。
 * 使う周波数の幅のめやす：AM 2fm、FM 2(Δf ＋ fm)（カーソンの式）、ASK・PSK・QAM 2R、FSK 2Δ ＋ 2R（R：1 秒に送る記号の数）。
 */

const { Plane, Sketch, predictTools, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const DIGITAL = ['ask', 'fsk', 'psk', 'qam'];
const DEPTH = {
  am: { name: '変調の深さ m', min: 0, max: 1.5, step: 0.05, snap: '1', def: 0.7, fmt: (v) => fmt(v, 2) },
  fm: { name: '周波数のずれ Δf', min: 0.5, max: 20, step: 0.5, snap: '', def: 4, fmt: (v) => `${fmt(v, 1)} kHz` },
  fsk: { name: '周波数のずれ Δ', min: 0.5, max: 15, step: 0.5, snap: '', def: 3, fmt: (v) => `±${fmt(v, 1)} kHz` },
};
const state = { mode: 'am', fc: 20, fm: 1, rate: 2, depth: { am: 0.7, fm: 4, fsk: 3 }, noise: 0, seed: 7, revealed: false };
const lesson = { answer: 'show', modeLock: false, lock: false };

// 乱数（毎回同じ雑音になるように種を決める）
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function gauss(n, seed) { const r = rng(seed), out = new Float32Array(n); for (let i = 0; i < n; i += 2) { const u = Math.max(1e-12, r()), v = r(), m = Math.sqrt(-2 * Math.log(u)); out[i] = m * Math.cos(2 * Math.PI * v); if (i + 1 < n) out[i + 1] = m * Math.sin(2 * Math.PI * v); } return out; }
function bits() { const r = rng(state.seed * 31 + 3), n = state.mode === 'qam' ? 32 : 16; return Array.from({ length: n }, () => (r() < 0.5 ? 0 : 1)); }

// 2 次の低域フィルター（何回か通す）。zero: true なら前後から通して遅れをなくす
function lowpass(x, fc, fs, passes = 2, zero = true) {
  const w = (2 * Math.PI * Math.min(fc, fs * 0.45)) / fs, al = Math.sin(w) / (2 * Math.SQRT1_2), cw = Math.cos(w);
  const b0 = (1 - cw) / 2 / (1 + al), b1 = (1 - cw) / (1 + al), b2 = b0, a1 = (-2 * cw) / (1 + al), a2 = (1 - al) / (1 + al);
  let y = Float32Array.from(x);
  const run = (arr) => { let x1 = arr[0], x2 = arr[0], y1 = arr[0], y2 = arr[0]; for (let i = 0; i < arr.length; i++) { const x0 = arr[i], v = b0 * x0 + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x0; y2 = y1; y1 = v; arr[i] = v; } };
  for (let p = 0; p < passes; p++) { run(y); if (zero) { y.reverse(); run(y); y.reverse(); } }
  return y;
}
function amDemod(r, fs, fm, m) {
  const env = lowpass(r.map(Math.abs), Math.max(2.5 * fm, 1500), fs, 2);
  // 雑音を整流すると平均が上がるので、ラジオと同じように直流の分を取り除く（コンデンサーで切る）
  let mean = 0; for (const v of env) mean += v; mean /= env.length;
  return env.map((v) => (m > 0.01 ? (((v - mean) * Math.PI) / 2) / m : 0));
}
function fmDemod(r, fs, fc, df, fm) {
  const n = r.length, I = new Float32Array(n), Q = new Float32Array(n);
  for (let i = 0; i < n; i++) { const p = (2 * Math.PI * fc * i) / fs; I[i] = r[i] * Math.cos(p); Q[i] = -r[i] * Math.sin(p); }
  const bw = Math.min(df + 2 * fm, fc * 0.9);
  const Il = lowpass(I, bw, fs, 2), Ql = lowpass(Q, bw, fs, 2), f = new Float32Array(n);
  for (let i = 1; i < n; i++) { const d = Math.atan2(Ql[i] * Il[i - 1] - Il[i] * Ql[i - 1], Il[i] * Il[i - 1] + Ql[i] * Ql[i - 1]); f[i] = (d * fs) / (2 * Math.PI); }
  f[0] = f[1];
  return lowpass(f, Math.max(2.5 * fm, 1500), fs, 2).map((v) => v / df);
}

// 見せる波形を計算する（時間の単位は ms、周波数は kHz → 内部では Hz）
function compute() {
  const dig = DIGITAL.includes(state.mode), fc = state.fc * 1000;
  let Tw, nsym = 0, bpsym = 1, b = null;
  if (dig) { b = bits(); bpsym = state.mode === 'qam' ? 4 : 1; nsym = b.length / bpsym; Tw = nsym / state.rate; } else Tw = 3;
  const pad = dig ? 0 : 1, N = 7000, fs = (N / Tw) * 1000, n0 = Math.round((pad / Tw) * N), total = N + 2 * n0;
  const t = (i) => (i - n0) / fs; // 秒
  const msg = new Float32Array(total), car = new Float32Array(total), s = new Float32Array(total);
  const fm = state.fm * 1000, m = state.depth.am, df = state.depth.fm * 1000, dk = state.depth.fsk * 1000;
  const syms = [];
  if (dig) {
    for (let k = 0; k < nsym; k++) {
      const bb = b.slice(k * bpsym, (k + 1) * bpsym);
      if (state.mode === 'qam') { const lv = (x, y) => [-3, -1, 3, 1][x * 2 + y] / 3; syms.push({ I: lv(bb[0], bb[1]), Q: lv(bb[2], bb[3]), bits: bb }); } else syms.push({ bit: bb[0], bits: bb });
    }
  }
  let ph = 0;
  for (let i = 0; i < total; i++) {
    const tt = t(i), p = 2 * Math.PI * fc * tt;
    car[i] = Math.cos(p);
    if (!dig) {
      msg[i] = Math.cos(2 * Math.PI * fm * tt);
      s[i] = state.mode === 'am' ? (1 + m * msg[i]) * Math.cos(p) : Math.cos(p + (df / fm) * Math.sin(2 * Math.PI * fm * tt));
    } else {
      const k = Math.min(nsym - 1, Math.max(0, Math.floor((tt * 1000 * state.rate))));
      const sy = syms[k];
      if (state.mode === 'qam') { msg[i] = sy.I; s[i] = sy.I * Math.cos(p) - sy.Q * Math.sin(p); } else {
        msg[i] = sy.bit;
        if (state.mode === 'ask') s[i] = sy.bit * Math.cos(p);
        else if (state.mode === 'psk') s[i] = Math.cos(p + (sy.bit ? 0 : Math.PI));
        else { ph += (2 * Math.PI * (fc + (sy.bit ? dk : -dk))) / fs; s[i] = Math.cos(ph); }
      }
    }
  }
  const nz = gauss(total, state.seed * 7 + DIGITAL.indexOf(state.mode) + 11), sig = state.noise * 0.6;
  const r = s.map((v, i) => v + sig * nz[i]);
  // 受信
  let dem = null, rx = null, nerr = 0;
  if (!dig) dem = state.mode === 'am' ? amDemod(r, fs, fm, m) : fmDemod(r, fs, fc, df, fm);
  else {
    rx = [];
    const ns = N / nsym;
    for (let k = 0; k < nsym; k++) {
      let I = 0, Q = 0, e0 = [0, 0], e1 = [0, 0];
      const a = Math.round(n0 + k * ns), z = Math.round(n0 + (k + 1) * ns);
      for (let i = a; i < z; i++) {
        const tt = t(i), p = 2 * Math.PI * fc * tt;
        I += r[i] * Math.cos(p); Q -= r[i] * Math.sin(p);
        if (state.mode === 'fsk') { const p0 = 2 * Math.PI * (fc - dk) * tt, p1 = 2 * Math.PI * (fc + dk) * tt; e0[0] += r[i] * Math.cos(p0); e0[1] += r[i] * Math.sin(p0); e1[0] += r[i] * Math.cos(p1); e1[1] += r[i] * Math.sin(p1); }
      }
      const L = z - a; I *= 2 / L; Q *= 2 / L;
      let got;
      if (state.mode === 'ask') got = [Math.hypot(I, Q) > 0.5 ? 1 : 0];
      else if (state.mode === 'psk') got = [I > 0 ? 1 : 0];
      else if (state.mode === 'fsk') { const a0 = Math.hypot(...e0) * 2 / L, a1 = Math.hypot(...e1) * 2 / L; got = [a1 > a0 ? 1 : 0]; I = a1; Q = a0; }
      else { const dec = (v) => { const L4 = [-1, -1 / 3, 1 / 3, 1]; let bi = 0; L4.forEach((x, j) => { if (Math.abs(v - x) < Math.abs(v - L4[bi])) bi = j; }); return [[0, 0], [0, 1], [1, 1], [1, 0]][bi]; }; got = [...dec(I), ...dec(Q)]; }
      got.forEach((g, j) => { if (g !== syms[k].bits[j]) nerr++; });
      rx.push({ I, Q, got });
    }
  }
  return { dig, Tw, N, n0, fs, msg, car, s, r, dem, b, syms, rx, nerr, nsym, bpsym };
}

// 波形のグラフ
function mkPlane(id) { return new Plane($(id), { equal: false, xmin: 0, xmax: 3, ymin: -1.5, ymax: 1.5, pad: { l: 30, r: 20, t: 6, b: 16 } }); }
const P = { msg: mkPlane('msgC'), car: mkPlane('carC'), mod: mkPlane('modC'), dem: mkPlane('demC') };
const sketch = new Sketch(P.mod, { onChange: () => redraw() });
const predict = predictTools(sketch, { onChange: () => redraw() });
function trace(pl, arr, c, ymax, opts) {
  pl.setView({ xmin: 0, xmax: c.Tw, ymin: -ymax, ymax });
  pl.begin();
  const { ctx } = pl;
  ctx.save(); ctx.strokeStyle = '#e6e9ed'; ctx.lineWidth = 1;
  const step = c.Tw > 8 ? 2 : c.Tw > 4 ? 1 : 0.5;
  ctx.font = `10px ${Plot.FONT}`; ctx.fillStyle = '#5b6672'; ctx.textAlign = 'center';
  for (let x = 0; x <= c.Tw + 1e-9; x += step) { ctx.beginPath(); ctx.moveTo(pl.X(x), pl.Y(ymax)); ctx.lineTo(pl.X(x), pl.Y(-ymax)); ctx.stroke(); ctx.fillText(`${fmt(x, 1)} ms`, pl.X(x), pl.h - 3); }
  ctx.restore();
  pl.segment(0, 0, c.Tw, 0, { color: '#c3cad2', width: 1 });
  if (c.dig) for (let k = 1; k < c.nsym; k++) pl.segment(k / state.rate, -ymax, k / state.rate, ymax, { color: 'rgba(138,79,209,0.25)', width: 1, dash: [3, 3] });
  if (arr) {
    const pts = [], stepI = Math.max(1, Math.floor(c.N / Math.max(400, pl.w * 1.5)));
    for (let i = 0; i < c.N; i += stepI) pts.push([((i) / c.N) * c.Tw, arr[i + c.n0]]);
    pl.poly(pts, { color: opts.color, width: opts.width || 1.6 });
  }
  if (opts.extra) opts.extra(pl);
}
let cache = null;
function draw() {
  const c = cache || (cache = compute()), hidden = lesson.answer !== 'show' && !state.revealed;
  const amp = state.mode === 'am' ? Math.max(1.3, 1 + state.depth.am + 0.2) : 1.3;
  const msgY = c.dig ? 1.9 : 1.4;
  trace(P.msg, c.msg, c, msgY, { color: COLORS.second, width: 2.4, extra: (pl) => {
    if (c.dig) c.syms.forEach((sy, k) => pl.text(sy.bits.join(''), (k + 0.5) / state.rate, msgY * 0.8, { align: 'center', size: c.nsym > 10 ? 11 : 13, bold: true, color: COLORS.third }));
  } });
  trace(P.car, c.car, c, 1.4, { color: COLORS.soft, width: 1.2 });
  const noisy = state.noise > 0;
  trace(P.mod, hidden ? null : (noisy ? c.r : c.s), c, amp + state.noise * 0.9, { color: COLORS.main, width: 1.3, extra: (pl) => {
    if (!hidden && state.mode === 'am') { const pts = []; for (let i = 0; i < c.N; i += 20) pts.push([(i / c.N) * c.Tw, 1 + state.depth.am * c.msg[i + c.n0]]); pl.poly(pts, { color: 'rgba(226,112,58,0.8)', width: 2, dash: [5, 4] }); }
    if (hidden) { pl.rect(0, -10, c.Tw, 10, { fill: '#eef1f4' }); pl.text('？　①の信号で、②の電波をどう変える？', c.Tw / 2, 0, { align: 'center', size: 14, bold: true, color: COLORS.soft }); }
    sketch.draw();
  } });
  if (!c.dig) trace(P.dem, c.dem, c, state.mode === 'am' && state.depth.am > 1 ? 2 : 1.6, { color: COLORS.red, width: 2, extra: (pl) => { const pts = []; for (let i = 0; i < c.N; i += 20) pts.push([(i / c.N) * c.Tw, c.msg[i + c.n0]]); pl.poly(pts, { color: 'rgba(35,136,91,0.55)', width: 1.5, dash: [5, 4] }); } });
  else trace(P.dem, null, c, 1.4, { extra: (pl) => {
    c.rx.forEach((rx, k) => { const ok = rx.got.every((g, j) => g === c.syms[k].bits[j]); pl.text(rx.got.join(''), (k + 0.5) / state.rate, 0, { align: 'center', size: c.nsym > 10 ? 12 : 15, bold: true, color: ok ? COLORS.second : COLORS.red }); });
  } });
  drawSpec(c, hidden);
  drawCons(c);
}
const redraw = redrawer(draw);

// スペクトル（ハン窓をかけて FFT）
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = (-2 * Math.PI) / len, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let j = 0; j < len / 2; j++) { const k = i + j, l = k + len / 2, tr = re[l] * cr - im[l] * ci, ti = re[l] * ci + im[l] * cr; re[l] = re[k] - tr; im[l] = im[k] - ti; re[k] += tr; im[k] += ti; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } }
  }
}
function bandwidth() {
  const R = state.rate;
  switch (state.mode) {
    case 'am': return 2 * state.fm;
    case 'fm': return 2 * (state.depth.fm + state.fm);
    case 'fsk': return 2 * state.depth.fsk + 2 * R;
    default: return 2 * R;
  }
}
const sc = $('spec'), sctx = sc.getContext('2d');
function drawSpec(c, hidden) {
  const r = sc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  sc.width = Math.max(1, r.width * dpr); sc.height = Math.max(1, r.height * dpr);
  const ctx = sctx; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, L = 34, B = 22, Tp = 8, Rt = 8;
  ctx.clearRect(0, 0, W, H);
  const fmax = Math.max(state.fc * 2, state.fc + bandwidth() * 1.2);
  const X = (f) => L + (f / fmax) * (W - L - Rt), Y = (db) => Tp + (-db / 50) * (H - B - Tp);
  ctx.font = `10px ${Plot.FONT}`; ctx.fillStyle = '#5b6672'; ctx.strokeStyle = '#e6e9ed';
  const fs = Plot.niceStep(fmax, 6);
  for (let f = 0; f <= fmax + 1e-9; f += fs) { ctx.beginPath(); ctx.moveTo(X(f), Y(0)); ctx.lineTo(X(f), Y(-50)); ctx.stroke(); ctx.textAlign = 'center'; if (X(f) < W - 34) ctx.fillText(`${fmt(f, 1)}`, X(f), H - 8); }
  ctx.textAlign = 'right'; ctx.fillText('kHz', W - 2, H - 8);
  for (let d = 0; d >= -50; d -= 10) { ctx.beginPath(); ctx.moveTo(X(0), Y(d)); ctx.lineTo(X(fmax), Y(d)); ctx.stroke(); ctx.fillText(`${d}`, L - 4, Y(d) + 3); }
  if (hidden) { ctx.fillStyle = '#5b6672'; ctx.textAlign = 'center'; ctx.font = `700 14px ${Plot.FONT}`; ctx.fillText('？', W / 2, H / 2); return; }
  // 使う幅
  const bw = bandwidth();
  ctx.fillStyle = 'rgba(226,112,58,0.15)'; ctx.fillRect(X(state.fc - bw / 2), Y(0), X(state.fc + bw / 2) - X(state.fc - bw / 2), Y(-50) - Y(0));
  const n = 16384, re = new Float32Array(n), im = new Float32Array(n), src = state.noise > 0 ? c.r : c.s;
  for (let i = 0; i < c.N; i++) re[i] = src[i + c.n0] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (c.N - 1)));
  fft(re, im);
  const mags = []; let mx = 1e-12;
  const df = c.fs / n / 1000;
  for (let k = 0; k * df <= fmax; k++) { const v = Math.hypot(re[k], im[k]); mags.push(v); if (v > mx) mx = v; }
  ctx.strokeStyle = COLORS.main; ctx.lineWidth = 1.5; ctx.beginPath();
  mags.forEach((v, k) => { const db = Math.max(-50, 20 * Math.log10(v / mx + 1e-12)); const x = X(k * df), y = Y(db); if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
  ctx.stroke();
}

// I・Q の図
const cc = $('cons'), cctx = cc.getContext('2d');
function drawCons(c) {
  $('consPanel').hidden = !c.dig;
  if (!c.dig) return;
  const r = cc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cc.width = Math.max(1, r.width * dpr); cc.height = Math.max(1, r.height * dpr);
  const ctx = cctx; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const S = r.width, X = (v) => S / 2 + v * S * 0.36, Y = (v) => S / 2 - v * S * 0.36;
  ctx.clearRect(0, 0, S, S);
  ctx.strokeStyle = '#c3cad2'; ctx.beginPath(); ctx.moveTo(0, S / 2); ctx.lineTo(S, S / 2); ctx.moveTo(S / 2, 0); ctx.lineTo(S / 2, S); ctx.stroke();
  ctx.font = `11px ${Plot.FONT}`; ctx.fillStyle = '#5b6672'; ctx.fillText(state.mode === 'fsk' ? 'f₁ の強さ' : 'I（cos）', S - 52, S / 2 - 6); ctx.fillText(state.mode === 'fsk' ? 'f₀ の強さ' : 'Q（sin）', S / 2 + 6, 12);
  const ref = state.mode === 'qam' ? [-1, -1 / 3, 1 / 3, 1].flatMap((a) => [-1, -1 / 3, 1 / 3, 1].map((b) => [a, b])) : state.mode === 'ask' ? [[0, 0], [1, 0]] : state.mode === 'psk' ? [[-1, 0], [1, 0]] : [[1, 0], [0, 1]];
  ctx.strokeStyle = '#8a4fd1'; ref.forEach(([a, b]) => { ctx.beginPath(); ctx.arc(X(a), Y(b), 7, 0, Math.PI * 2); ctx.stroke(); });
  c.rx.forEach((p, k) => { const ok = p.got.every((g, j) => g === c.syms[k].bits[j]); ctx.fillStyle = ok ? '#23885b' : '#d0402b'; ctx.beginPath(); ctx.arc(X(Math.max(-1.35, Math.min(1.35, p.I))), Y(Math.max(-1.35, Math.min(1.35, p.Q))), 4, 0, Math.PI * 2); ctx.fill(); });
}

const WHY = {
  am: ['振幅（ゆれの大きさ）を信号に合わせて変える。電波の「つつみ線」が信号の形になる。', '雑音は振幅をゆらすので、そのまま音にまざる（ザーという音）。', '使う幅は 2 × 信号の周波数。AM ラジオは 1 局 約 9〜15 kHz。', 'm が 1 をこえると、つつみ線が折れ返って音がひずむ。'],
  fm: ['周波数（ゆれの細かさ）を信号に合わせて変える。振幅はいつも同じ。', '雑音は主に振幅をゆらすが、FM は振幅を見ないので雑音に強い。', 'そのかわり幅を広く使う：2(Δf ＋ fm)。FM ラジオは 1 局 約 200 kHz。Δf を大きくするほど雑音に強くなる。', '雑音が強すぎると、急に「プツッ」という雑音が出る（しきい値）。'],
  ask: ['0 のとき電波を止め、1 のとき出す（振幅で 0・1）。', '雑音で振幅がゆれると、まちがえやすい。'],
  fsk: ['0 のとき低い周波数 fc − Δ、1 のとき高い周波数 fc ＋ Δ。', '2 つの周波数のどちらが強いかで決めるので、振幅の雑音に強い。そのかわり幅を広く使う。'],
  psk: ['0 と 1 で、波の山と谷を入れかえる（位相を 180° ずらす）。', '受信側は cos とかけて平均した値（I）がプラスかマイナスかで決める。雑音に強い。'],
  qam: ['振幅と位相の組み合わせ 16 通り（I・Q がそれぞれ 4 段階）で、1 回に 4 ビットを送る。', '同じ幅で 4 倍の情報を送れるが、点の間がせまいので雑音に弱い。Wi-Fi や携帯電話は、電波の状態に合わせて 4・16・64・256…通りを切りかえる。'],
};

function update() {
  cache = null;
  const dig = DIGITAL.includes(state.mode), hidden = lesson.answer !== 'show' && !state.revealed;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.modeLock && b.dataset.m !== state.mode; });
  $('fcR').value = state.fc; $('fcV').textContent = `${fmt(state.fc, 1)} kHz`;
  $('fmRow').hidden = dig; $('fmR').value = state.fm; $('fmV').textContent = `${fmt(state.fm, 1)} kHz`;
  $('rateRow').hidden = !dig; $('rateR').value = state.rate; $('rateV').textContent = `${fmt(state.rate, 1)} k/秒`;
  const D = DEPTH[state.mode];
  $('depthRow').hidden = !D;
  if (D) {
    const r = $('depthR');
    if (r.dataset.m !== state.mode) { r.min = D.min; r.max = D.max; r.step = D.step; r.dataset.snap = D.snap; r.dataset.m = state.mode; }
    r.value = state.depth[state.mode]; $('depthName').textContent = D.name; $('depthV').textContent = D.fmt(state.depth[state.mode]);
  }
  $('noiseR').value = state.noise; $('noiseV').textContent = fmt(state.noise, 2);
  for (const id of ['fcR', 'fmR', 'rateR', 'depthR']) $(id).disabled = lesson.lock;
  $('bitsCtl').hidden = !dig; $('listenPanel').hidden = dig;
  $('revealBtn').hidden = !hidden;
  $('why').innerHTML = WHY[state.mode].map((x) => `<li>${x}</li>`).join('');
  const c = cache = compute();
  const bw = bandwidth();
  $('msgNote').textContent = dig ? `0・1 を ${c.bpsym} ビットずつ記号にする` : `${fmt(state.fm, 1)} kHz の音`;
  $('modNote').textContent = state.mode === 'am' ? '点線：つつみ線' : '';
  $('demNote').textContent = dig ? '緑：正しい　赤：まちがい' : '赤：取り出した信号　緑の点線：もとの信号';
  let calc;
  if (dig) {
    const bps = state.rate * c.bpsym;
    calc = `1 秒に送る記号の数 R ＝ ${fmt(state.rate, 1)} 千個<br>1 記号に ${c.bpsym} ビット → 通信速度 ${fmt(bps, 1)} kbps<br>1 記号の間の搬送波のゆれ：fc ÷ R ＝ ${fmt(state.fc / state.rate, 1)} 回<br>使う周波数の幅 ≈ ${fmt(bw, 1)} kHz（1 Hz あたり ${fmt(bps / bw, 2)} bps）<br>まちがえたビット：${c.nerr} ／ ${c.b.length}`;
    $('bitRow').hidden = false;
    $('bitRow').innerHTML = `送った：<span class="bits">${c.b.join('')}</span><br>受けた：<span class="bits">${c.rx.flatMap((rx) => rx.got).map((g, i) => (g === c.b[i] ? g : `<span class="err">${g}</span>`)).join('')}</span>`;
  } else {
    calc = state.mode === 'am'
      ? `使う周波数の幅 ＝ 2 × fm ＝ 2 × ${fmt(state.fm, 1)} ＝ ${fmt(bw, 1)} kHz<br>（${fmt(state.fc - state.fm, 1)}〜${fmt(state.fc + state.fm, 1)} kHz）`
      : `使う周波数の幅 ≈ 2(Δf ＋ fm) ＝ 2 × (${fmt(state.depth.fm, 1)} ＋ ${fmt(state.fm, 1)}) ＝ ${fmt(bw, 1)} kHz`;
    $('bitRow').hidden = true;
  }
  if (bw / 2 > state.fc) calc += '<br><b style="color:#d0402b">幅の半分が fc より大きい → 0 Hz より下にはみ出すので、この fc では送れない</b>';
  $('calc').innerHTML = calc;
  $('specNote').textContent = `だいだい色の帯：使う周波数の幅（めやす ${fmt(bw, 1)} kHz）。となりの局（チャンネル）は、この幅だけずらして並べる。`;
  redraw();
}

// 音で聞きくらべる
let actx = null;
function melody(fs, dur) {
  const notes = [523, 659, 784, 1047, 784, 659, 523, 392], n = Math.round(fs * dur), x = new Float32Array(n), nd = dur / notes.length;
  let ph = 0;
  for (let i = 0; i < n; i++) { const t = i / fs, k = Math.min(notes.length - 1, Math.floor(t / nd)), tl = t - k * nd; ph += (2 * Math.PI * notes[k]) / fs; x[i] = 0.8 * Math.sin(ph) * Math.min(1, tl / 0.02, (nd - tl) / 0.02); }
  return x;
}
function play(kind) {
  actx = actx || new (window.AudioContext || window.webkitAudioContext)();
  const fs = 48000, x = melody(fs, 2.4), n = x.length, fc = 12000;
  let out;
  if (kind === 'orig') out = x;
  else {
    const nz = gauss(n, 99), sig = state.noise * 0.6, r = new Float32Array(n);
    if (kind === 'am') { const m = Math.min(1, state.depth.am || 0.7) || 0.7; for (let i = 0; i < n; i++) r[i] = (1 + m * x[i]) * Math.cos((2 * Math.PI * fc * i) / fs) + sig * nz[i]; out = amDemod(r, fs, 1100, m); }
    else {
      const df = Math.min(8000, state.depth.fm * 1000); let ph = 0;
      for (let i = 0; i < n; i++) { ph += (2 * Math.PI * (fc + df * x[i])) / fs; r[i] = Math.cos(ph) + sig * nz[i]; }
      out = fmDemod(r, fs, fc, df, 1100);
    }
    out = lowpass(out, 3000, fs, 1);
  }
  let mx = 1e-6; for (const v of out) mx = Math.max(mx, Math.abs(v));
  const buf = actx.createBuffer(1, n, fs), ch = buf.getChannelData(0);
  for (let i = 0; i < n; i++) ch[i] = (out[i] / Math.max(mx, 0.8)) * 0.8;
  const srcN = actx.createBufferSource(); srcN.buffer = buf; srcN.connect(actx.destination); srcN.start();
}

document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; sketch.clear(); update(); }));
$('fcR').addEventListener('input', (e) => { state.fc = Number(e.target.value); update(); });
$('fmR').addEventListener('input', (e) => { state.fm = Number(e.target.value); update(); });
$('rateR').addEventListener('input', (e) => { state.rate = Number(e.target.value); update(); });
$('depthR').addEventListener('input', (e) => { state.depth[state.mode] = Number(e.target.value); update(); });
$('noiseR').addEventListener('input', (e) => { state.noise = Number(e.target.value); update(); });
$('randBtn').addEventListener('click', () => { state.seed = Math.floor(Math.random() * 1e6); update(); });
$('revealBtn').addEventListener('click', () => { state.revealed = true; update(); });
$('playOrig').addEventListener('click', () => play('orig'));
$('playAM').addEventListener('click', () => play('am'));
$('playFM').addEventListener('click', () => play('fm'));
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('modulation', (v, { entered }) => {
  if (entered) {
    if (v.mode && WHY[v.mode]) state.mode = v.mode;
    const nz = Number(v.noise);
    if (v.noise !== null && v.noise !== '' && Number.isFinite(nz)) state.noise = Math.max(0, Math.min(1.5, nz));
    state.revealed = false;
    if (v.predict !== 'on') sketch.clear();
  }
  lesson.modeLock = !!v.modeLock;
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  predict.apply(v.predict, entered);
  update();
});
