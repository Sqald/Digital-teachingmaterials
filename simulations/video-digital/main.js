'use strict';

/*
 * 動画のデジタル化とデータ量（情報Ⅰ (2)）
 * データ量 ＝ 横 × たて × 色のビット × コマ/秒 × 秒。圧縮率と通信速度から送る時間も出す（計算ツール）。
 * 見本の動画は左だけ、画素を間引き、コマ数に合わせて更新する。
 */
const { $, canvas, loop, num, seg, duration } = window.Kit;
const { hideable, redrawer, FONT, COLORS } = window.Plot;
const state = { w: 1920, h: 1080, b: 24, f: 30, t: 10, c: 100, n: 100 };
const lesson = { answer: 'show' };
const cv = $('cv');
const off = document.createElement('canvas');
let time = 0, shown = -1, playing = true;
function scene(c, W, H, T) {
  c.fillStyle = '#eaf3fb'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#7cc47f'; c.fillRect(0, H * 0.78, W, H * 0.22);
  const x = (T * 0.35 % 1.2 - 0.1) * W, y = H * 0.74 - Math.abs(Math.sin(T * 3.2)) * H * 0.45;
  c.fillStyle = COLORS.red; c.beginPath(); c.arc(x, y, H * 0.09, 0, 7); c.fill();
  c.fillStyle = '#1f2933'; c.font = `700 ${H * 0.13}px ${FONT}`; c.textAlign = 'center'; c.fillText('動画', W * 0.5, H * 0.3);
  c.strokeStyle = '#1f7ad1'; c.lineWidth = H * 0.012; c.beginPath(); c.moveTo(W * 0.5, H * 0.5); c.lineTo(W * 0.5 + Math.cos(T * 2) * H * 0.28, H * 0.5 + Math.sin(T * 2) * H * 0.28); c.stroke();
}
function draw() {
  const { ctx, W, H } = canvas(cv), pw = W / 2 - 6, ph = Math.min(H - 24, (pw * 9) / 16);
  ctx.fillStyle = COLORS.ink; ctx.font = `700 12px ${FONT}`; ctx.textAlign = 'left';
  ctx.fillText(`${state.w}×${state.h}・${state.f} コマ/秒`, 2, 14); ctx.fillText('見本（なめらか）', W / 2 + 6, 14);
  // 画面の左半分より細かい画素は見分けがつかないので、右にくらべて細かいときは見本と同じ細かさでかく
  const lowW = Math.max(2, Math.min(Math.round(pw), state.w)), lowH = Math.max(2, Math.min(Math.round(ph), state.h));
  off.width = lowW; off.height = lowH;
  const frame = Math.floor(time * state.f) / state.f;
  const oc = off.getContext('2d'); scene(oc, lowW, lowH, frame);
  ctx.imageSmoothingEnabled = false; ctx.drawImage(off, 2, 22, pw, ph);
  ctx.save(); ctx.translate(W / 2 + 6, 22); ctx.beginPath(); ctx.rect(0, 0, pw, ph); ctx.clip(); scene(ctx, pw, ph, time); ctx.restore();
  ctx.strokeStyle = '#c9ced4'; ctx.strokeRect(2, 22, pw, ph); ctx.strokeRect(W / 2 + 6, 22, pw, ph);
}
const human = (b) => { const u = ['B', 'KB', 'MB', 'GB', 'TB', 'PB']; let i = 0; while (b >= 1000 && i < u.length - 1) { b /= 1000; i++; } return `${b >= 100 ? b.toFixed(0) : b >= 10 ? b.toFixed(1) : b.toFixed(2)} ${u[i]}`; };
const anim = loop((dt) => { if (playing) { time += dt / 1000; draw(); } return true; });
function update() {
  for (const [k, r, v, f] of [['w', 'wR', 'wV', (x) => x], ['h', 'hR', 'hV', (x) => x], ['b', 'bR', 'bV', (x) => `${x} bit`], ['f', 'fR', 'fV', (x) => x], ['t', 'tR', 'tV', (x) => `${x} 分`], ['c', 'cR', 'cV', (x) => `1/${x}`], ['n', 'nR', 'nV', (x) => x]]) { $(r).value = state[k]; $(v).textContent = f(state[k]); }
  const s = state, bits = s.w * s.h * s.b * s.f * s.t * 60, bytes = bits / 8, comp = bytes / s.c, hidden = lesson.answer !== 'show';
  const bps = s.n * 1e6, send = (comp * 8) / bps, rate = (s.w * s.h * s.b * s.f) / s.c / 1e6;
  $('calc').innerHTML = `1 コマ ＝ ${s.w}×${s.h}×${s.b} ＝ ${(s.w * s.h * s.b).toLocaleString('ja-JP')} ビット<br>1 秒 ＝ 1 コマ × ${s.f} ＝ ${((s.w * s.h * s.b * s.f) / 1e6).toLocaleString('ja-JP', { maximumFractionDigits: 1 })} Mbit<br>全部 ＝ 1 秒 × ${s.t * 60} 秒 ÷ 8（バイト）`;
  hideable($('raw'), human(bytes), hidden); hideable($('comp'), human(comp), hidden); hideable($('send'), duration(send), hidden);
  hideable($('fit'), duration((128e9 * 8) / (rate * 1e6)), hidden);
  $('stream').innerHTML = `再生に必要な速さ <b>${rate.toFixed(1)} Mbps</b>　${rate <= s.n ? '<span class="pill ok">止まらず見られる</span>' : '<span class="pill warn">途中で止まる</span>'}`;
}
for (const [k, r] of [['w', 'wR'], ['h', 'hR'], ['b', 'bR'], ['f', 'fR'], ['t', 'tR'], ['c', 'cR'], ['n', 'nR']]) $(r).addEventListener('input', (e) => { state[k] = Math.max(1, Math.round(Number(e.target.value))); update(); });
const P = { sd: [640, 360], hd: [1920, 1080], '4k': [3840, 2160] };
const setP = seg('presetSeg', (v) => { [state.w, state.h] = P[v]; update(); });
$('pauseBtn').addEventListener('click', () => { playing = !playing; $('pauseBtn').textContent = playing ? '⏸ 止める' : '▶ 動かす'; });
new ResizeObserver(() => draw()).observe(cv);
update(); anim.start();
window.Steps.init('video-digital', (v, { entered }) => {
  if (entered) { for (const k of ['w', 'h', 'b', 'f', 't', 'c', 'n']) if (num(v[k])) state[k] = num(v[k]); }
  lesson.answer = v.answer;
  update();
});
