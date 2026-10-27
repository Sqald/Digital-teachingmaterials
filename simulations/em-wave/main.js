'use strict';

/*
 * 電磁波の種類と性質（物理 (3) 電磁波）
 * 波長 λ ＝ 10^s m（s ＝ −12〜3）。f ＝ c/λ、光子のエネルギー E ＝ hf（eV も）。区分の境目はおよその値。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const C = 2.998e8, H = 6.626e-34, EV = 1.602e-19;
const BANDS = [
  [-13, -11, 'γ 線', '#7a4fc0', '放射性物質・がんの治療・滅菌', 'とても強い透過力。原子核から出る'],
  [-11, -8, 'X 線', '#5a6fd0', 'レントゲン写真・CT・空港の検査', '体を通りぬけ、骨でさえぎられる'],
  [-8, -6.41, '紫外線', '#8a6be0', '日焼け・殺菌灯・ブラックライト', '化学変化を起こしやすい（日焼け）'],
  [-6.41, -6.11, '可視光線', '#e2703a', '目に見える光（紫〜赤）', '波長で色がちがう'],
  [-6.11, -3, '赤外線', '#d0402b', 'リモコン・赤外線カメラ・ヒーター', '物をあたためる（熱線）'],
  [-3, -1, 'マイクロ波', '#c08a2a', '電子レンジ・携帯電話・Wi-Fi・レーダー', '水分子をゆらしてあたためる'],
  [-1, 4, '電波', '#23885b', 'テレビ・FM／AM ラジオ・電波時計', '遠くまで届き、回りこみやすい'],
];
const state = { s: -6.27 };
const lesson = { answer: 'show', lock: false };
const band = (s) => BANDS.find((b) => s >= b[0] && s < b[1]) || BANDS[BANDS.length - 1];
const SIZE = [[-12, '原子核くらい'], [-10, '原子くらい'], [-8, 'ウイルスくらい'], [-6, '細菌くらい'], [-4, '髪の毛の太さくらい'], [-2, '指のはばくらい'], [0, 'ドアのはばくらい'], [2, 'サッカー場くらい']];
const cv = $('scene'), ctx = cv.getContext('2d');
function draw() {
  const hidden = lesson.answer !== 'show';
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, Hh = r.height, x0 = 20, x1 = W - 20, X = (s) => x0 + ((s + 12) / 15) * (x1 - x0), y0 = 20, bh = 34;
  ctx.clearRect(0, 0, W, Hh);
  for (const [a, b, name, col] of BANDS) { const xa = X(Math.max(a, -12)), xb = X(Math.min(b, 3)); ctx.fillStyle = col; ctx.globalAlpha = 0.25; ctx.fillRect(xa, y0, xb - xa, bh); ctx.globalAlpha = 1; ctx.fillStyle = '#1f2933'; ctx.font = `700 11px ${Plot.FONT}`; ctx.textAlign = 'center'; if (!hidden && xb - xa > 26) ctx.fillText(name, (xa + xb) / 2, y0 + bh / 2 + 4); }
  for (let k = 0; k < 120; k++) { const s = -6.41 + (0.3 * k) / 120; ctx.fillStyle = Color.css(10 ** (s + 9)); ctx.fillRect(X(s), y0, Math.max(1, (X(-6.11) - X(-6.41)) / 120 + 0.5), bh); }
  ctx.fillStyle = '#5b6672'; ctx.font = `10px ${Plot.FONT}`; ctx.textAlign = 'center';
  for (let s = -12; s <= 3; s += 3) { ctx.fillRect(X(s), y0 + bh, 1, 5); ctx.fillText(`10^${s} m`, X(s), y0 + bh + 16); }
  ctx.fillText('← 波長が短い（振動数が大きい・エネルギーが大きい）', W * 0.3, y0 - 6); ctx.fillText('波長が長い →', W * 0.85, y0 - 6);
  const xs = X(state.s); ctx.fillStyle = '#1f2933'; ctx.beginPath(); ctx.moveTo(xs, y0 + bh + 2); ctx.lineTo(xs - 7, y0 + bh + 14); ctx.lineTo(xs + 7, y0 + bh + 14); ctx.fill(); ctx.fillRect(xs - 1, y0 - 2, 2, bh + 4);
  // 波
  const B = band(state.s), wy = Hh * 0.68, amp = Hh * 0.12, frac = state.s - Math.floor(state.s), nW = 2 + 6 * (1 - frac);
  ctx.strokeStyle = B[3]; if (B[2] === '可視光線') ctx.strokeStyle = Color.css(10 ** (state.s + 9)); ctx.lineWidth = 3; ctx.beginPath();
  for (let x = x0; x <= x1; x += 2) { const y = wy - amp * Math.sin((2 * Math.PI * nW * (x - x0)) / (x1 - x0)); x === x0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke();
  const sz = SIZE.reduce((p, q) => (Math.abs(q[0] - state.s) < Math.abs(p[0] - state.s) ? q : p));
  ctx.fillStyle = '#1f2933'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'left'; ctx.fillText(`波長は ${sz[1]}`, x0, Hh - 10);
  ctx.textAlign = 'right'; ctx.fillText(hidden ? '例：？' : `例：${B[4]}`, x1, Hh - 10);
}
const redraw = redrawer(draw);
function fmtLen(l) { if (l >= 1) return `${fmt(l, 2)} m`; if (l >= 1e-3) return `${fmt(l * 1e3, 2)} mm`; if (l >= 1e-6) return `${fmt(l * 1e6, 2)} μm`; if (l >= 1e-9) return `${fmt(l * 1e9, 1)} nm`; return `${(l).toExponential(2)} m`; }
function fmtF(f) { if (f >= 1e18) return `${(f).toExponential(2)} Hz`; if (f >= 1e12) return `${fmt(f / 1e12, 2)} THz`; if (f >= 1e9) return `${fmt(f / 1e9, 2)} GHz`; if (f >= 1e6) return `${fmt(f / 1e6, 2)} MHz`; if (f >= 1e3) return `${fmt(f / 1e3, 2)} kHz`; return `${fmt(f, 1)} Hz`; }
function update() {
  const hidden = lesson.answer !== 'show', l = 10 ** state.s, f = C / l, E = H * f, B = band(state.s);
  $('lR').value = state.s; $('lV').textContent = fmtLen(l); $('lR').disabled = lesson.lock;
  $('calc').innerHTML = `波長 λ ＝ ${fmtLen(l)}<br>振動数 f ＝ c/λ ＝ ${fmtF(f)}<br>光子 1 個のエネルギー E ＝ hf ＝ ${E.toExponential(2)} J（${(E / EV).toPrecision(3)} eV）<br>種類：<b></b><br>性質・使われ方：<span></span>`;
  hideable($('calc').querySelector('b'), B[2] === '可視光線' ? `可視光線（${fmt(l * 1e9, 0)} nm の色）` : B[2], hidden);
  hideable($('calc').querySelector('span'), `${B[5]}。${B[4]}`, hidden);
  redraw();
}
$('lR').addEventListener('input', (e) => { state.s = Number(e.target.value); update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('em-wave', (v, { entered }) => {
  if (entered) { const x = Number(v.s); if (v.s !== null && v.s !== '' && v.s !== undefined && Number.isFinite(x)) state.s = x; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
