'use strict';

/*
 * 流れている曲を当てるしくみ（音声指紋、Shazam の考え方）。教材用に作った 5 曲（架空のメロディ）を 8 kHz で合成し、FFT でスペクトログラム→まわりで一番強い点→（f1, f2, Δt）のハッシュ→時間のずれの投票、を本当に計算する。
 */
const { $, canvas, rng, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const FS = 8000, NFFT = 512, HOP = 256, LEN = 20;
const NAMES = ['夕やけのマーチ', '星空ワルツ', '雨上がりポップ', '朝の体操', '冬の小道'];
const state = { song: 2, st: 5, noise: 0.3, len: 5, talk: false, res: null };
const lesson = { answer: 'show' };
const cv = $('cv');
function melody(seed, dur) { const R = rng(seed), scale = [[0, 2, 4, 5, 7, 9, 11, 12, 14, 16], [0, 2, 3, 5, 7, 8, 10, 12, 14, 15], [0, 2, 4, 7, 9, 12, 14, 16, 19, 21], [0, 1, 4, 5, 7, 8, 11, 12, 13, 16], [0, 3, 5, 6, 7, 10, 12, 15, 17, 18]][seed % 5], out = []; let t = 0, k = 4; while (t < dur) { k = Math.max(0, Math.min(scale.length - 1, k + R.int(5) - 2)); const d = [0.25, 0.25, 0.5, 0.5, 0.75][R.int(5)] * (0.7 + (seed % 3) * 0.1); out.push([t, d, 220 * 2 ** ((scale[k] + (seed % 4) * 2) / 12)]); t += d; } return out; }
function synth(notes, dur, bass) { const x = new Float32Array(Math.round(dur * FS)); notes.forEach(([t, d, f]) => { const a = Math.round(t * FS), n = Math.round(d * FS); for (let i = 0; i < n && a + i < x.length; i++) { const env = Math.min(1, i / 80) * Math.exp((-3 * i) / n), ph = (2 * Math.PI * f * i) / FS; x[a + i] += env * (Math.sin(ph) + 0.4 * Math.sin(2 * ph) + 0.2 * Math.sin(3 * ph)); } }); if (bass) for (let i = 0; i < x.length; i++) x[i] += 0.3 * Math.sin((2 * Math.PI * bass * i) / FS) * (0.5 + 0.5 * Math.sin((2 * Math.PI * i) / FS / 0.5)); return x; }
function fft(re, im) { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } } for (let len = 2; len <= n; len <<= 1) { const a = (-2 * Math.PI) / len, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let j = 0; j < len / 2; j++) { const ur = re[i + j], ui = im[i + j], vr = re[i + j + len / 2] * cr - im[i + j + len / 2] * ci, vi = re[i + j + len / 2] * ci + im[i + j + len / 2] * cr; re[i + j] = ur + vr; im[i + j] = ui + vi; re[i + j + len / 2] = ur - vr; im[i + j + len / 2] = ui - vi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } } }
const WIN = Float32Array.from({ length: NFFT }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / NFFT));
function spec(x) { const S = []; for (let a = 0; a + NFFT <= x.length; a += HOP) { const re = new Float32Array(NFFT), im = new Float32Array(NFFT); for (let i = 0; i < NFFT; i++) re[i] = x[a + i] * WIN[i]; fft(re, im); const m = new Float32Array(NFFT / 2); for (let k = 0; k < NFFT / 2; k++) m[k] = Math.log10(1e-6 + Math.hypot(re[k], im[k])); S.push(m); } return S; }
// まわり（時間 ±3 マス・高さ ±6 マス）で一番強く、そのフレームの中央値より十分大きい点だけを残す
function peaks(S) { const P = []; S.forEach((m, t) => { const srt = Array.from(m.slice(10, 180)).sort((p, q) => p - q), med = srt[85]; for (let k = 10; k < 180; k++) { const v = m[k]; if (v < med + 0.5 || v < 0.6) continue; let mx = true; for (let dt = -3; dt <= 3 && mx; dt++) { const row = S[t + dt]; if (!row) continue; for (let dk = -6; dk <= 6; dk++) if ((dt || dk) && row[k + dk] > v) { mx = false; break; } } if (mx) P.push([t, k]); } }); return P; }
function hashes(P) { const H = []; P.forEach(([t1, f1], i) => { let c = 0; for (let j = i + 1; j < P.length && c < 8; j++) { const [t2, f2] = P[j], dt = t2 - t1; if (dt < 1 || Math.abs(f2 - f1) < 3) continue; if (dt > 12) break; H.push([`${f1 >> 1}|${f2 >> 1}|${dt >> 1}`, t1]); c++; } }); return H; }
const DB = new Map(), SONGS = [];
function build() { NAMES.forEach((n, s) => { const x = synth(melody(11 + s * 7, LEN), LEN, 55 * (1 + s * 0.25)); SONGS.push(x); hashes(peaks(spec(x))).forEach(([h, t]) => { if (!DB.has(h)) DB.set(h, []); DB.get(h).push([s, t]); }); }); }
function record() {
  const src = SONGS[state.song], a = Math.round(state.st * FS), n = Math.round(state.len * FS), x = new Float32Array(n), R = rng(7 + Math.round(state.st * 10)), talk = state.talk ? synth(melody(999, 7), 7, 0) : null;
  for (let i = 0; i < n; i++) x[i] = 0.7 * (src[a + i] || 0) + state.noise * 0.5 * R.normal() + (talk ? 0.6 * talk[i] : 0);
  return x;
}
function search() {
  const x = record(), S = spec(x), P = peaks(S), Hq = hashes(P), votes = NAMES.map(() => new Map());
  Hq.forEach(([h, tq]) => (DB.get(h) || []).forEach(([s, t]) => { const off = t - tq; votes[s].set(off, (votes[s].get(off) || 0) + 1); votes[s].set(off + 1, (votes[s].get(off + 1) || 0) + 1); }));
  const score = votes.map((v) => { let bo = 0, bv = 0; v.forEach((c, o) => { if (c > bv) { bv = c; bo = o; } }); return { best: bv, off: bo, v }; });
  return { x, S, P, Hq, score };
}
function draw() {
  const { ctx, W, H } = canvas(cv), R = state.res; if (!R) return;
  const h1 = H * 0.55, nt = R.S.length, X = (t) => 8 + (t / Math.max(1, nt)) * (W - 16), Y = (k) => h1 - (k / 200) * (h1 - 16);
  ctx.fillStyle = '#1f2933'; ctx.fillRect(8, 8, W - 16, h1 - 8);
  R.S.forEach((m, t) => { for (let k = 0; k < 200; k += 2) { const v = Math.max(0, Math.min(1, (m[k] + 0.5) / 2.5)); if (v < 0.25) continue; ctx.fillStyle = `rgba(${Math.round(80 + 170 * v)},${Math.round(120 * v)},${Math.round(200 - 120 * v)},${v})`; ctx.fillRect(X(t), Y(k + 2), X(t + 1) - X(t) + 0.5, Y(k) - Y(k + 2) + 0.5); } });
  ctx.fillStyle = '#ffd34d'; R.P.forEach(([t, k]) => { ctx.beginPath(); ctx.arc(X(t + 0.5), Y(k), 2.6, 0, 7); ctx.fill(); });
  ctx.fillStyle = '#fff'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText(`録音のスペクトログラム（縦＝高さ 0〜${Math.round((200 * FS) / NFFT)} Hz）・黄色＝目立つ点 ${R.P.length} 個`, 12, 12);
  if (lesson.answer !== 'show') return;
  const top = h1 + 22, bot = H - 18, mx = Math.max(3, ...R.score.map((s) => s.best)), bw = (W - 16) / NAMES.length;
  R.score.forEach((s, i) => { const x0 = 8 + i * bw, bh = (s.best / mx) * (bot - top); ctx.fillStyle = s.best === mx ? COLORS.warm : '#9aa5b1'; ctx.fillRect(x0 + 10, bot - bh, bw - 20, bh); ctx.fillStyle = COLORS.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText(NAMES[i], x0 + bw / 2, bot + 2); ctx.textBaseline = 'bottom'; ctx.fillText(`${s.best}`, x0 + bw / 2, bot - bh - 2); });
  ctx.fillStyle = '#5b6672'; ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText('曲ごとの「同じずれ時間」で一致した目印の数（一番多いもの）', 8, h1 + 4);
}
const redraw = redrawer(draw);
const sec = (f) => (f * HOP) / FS;
function render(find) {
  const hide = lesson.answer !== 'show';
  $('stR').value = state.st; $('stV').textContent = `${state.st.toFixed(1)} 秒`; $('nR').value = state.noise; $('nV').textContent = state.noise.toFixed(2); $('lenR').value = state.len; $('lenV').textContent = `${state.len.toFixed(1)} 秒`; $('talkC').checked = state.talk;
  state.res = search(); const R = state.res, order = R.score.map((s, i) => [i, s]).sort((a, b) => b[1].best - a[1].best), top = order[0], second = order[1];
  $('tb').innerHTML = hide ? '<tr><td>どの曲か予想してから開こう。</td></tr>' : `<tr><th>曲</th><th class="num">一致の数</th><th class="num">ずれ時間</th></tr>${order.map(([i, s]) => `<tr class="${i === top[0] ? 'on' : ''}"><td>${NAMES[i]}</td><td class="num">${s.best}</td><td class="num">${s.best ? `${sec(s.off).toFixed(2)} 秒` : '—'}</td></tr>`).join('')}`;
  const sure = top[1].best >= 4 && top[1].best >= 2 * Math.max(1, second[1].best);
  $('ans').innerHTML = hide ? '答えは？' : sure ? `<span class="pill ok">見つけた</span> 「${NAMES[top[0]]}」の ${sec(top[1].off).toFixed(1)} 秒目あたり${top[0] === state.song ? '' : '（まちがい！）'}` : '<span class="pill warn">わからない</span> 一致が少なすぎる。もっと長く・静かな所で録音しよう。';
  $('calc').innerHTML = `録音から作った目印 ${R.Hq.length} 個、表にある目印 全部で ${[...DB.values()].reduce((a, v) => a + v.length, 0).toLocaleString()} 個<br>目印 ＝ （1 つ目の点の高さ, 2 つ目の点の高さ, 時間の差）<br>1 マス ＝ ${(HOP / FS * 1000).toFixed(0)} ミリ秒`;
  redraw();
}
let AC = null, nodeA = null;
function play(x) { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)({ sampleRate: FS }); AC.resume?.(); nodeA?.stop(); const b = AC.createBuffer(1, x.length, FS), d = b.getChannelData(0); let m = 0.01; x.forEach((v) => { m = Math.max(m, Math.abs(v)); }); for (let i = 0; i < x.length; i++) d[i] = (x[i] / m) * 0.3; nodeA = AC.createBufferSource(); nodeA.buffer = b; nodeA.connect(AC.destination); nodeA.start(); } catch { /* 音が出せない */ } }
$('songSel').innerHTML = NAMES.map((n, i) => `<option value="${i}">${n}</option>`).join('');
$('songSel').addEventListener('change', (e) => { state.song = Number(e.target.value); render(); });
$('playSong').addEventListener('click', () => play(SONGS[state.song].slice(0, 8 * FS)));
$('playRec').addEventListener('click', () => play(record()));
$('findBtn').addEventListener('click', () => render(true));
[['st', 'stR'], ['noise', 'nR'], ['len', 'lenR']].forEach(([k, r]) => $(r).addEventListener('input', (e) => { state[k] = Number(e.target.value); render(); }));
$('talkC').addEventListener('change', (e) => { state.talk = e.target.checked; render(); });
new ResizeObserver(redraw).observe(cv);
build(); $('songSel').value = state.song; render();
window.Steps.init('music-fingerprint', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (num(v.song)) { state.song = Math.max(0, Math.min(4, Math.round(num(v.song)) - 1)); $('songSel').value = state.song; } ['st', 'noise', 'len'].forEach((k) => { if (num(v[k]) !== null) state[k] = num(v[k]); }); if (v.talk) state.talk = v.talk === 'on'; }
  render();
});
