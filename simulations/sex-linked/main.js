'use strict';

/*
 * 伴性遺伝（生物 (2) 遺伝）
 * 母 XᴬXᴬ・XᴬXᵃ・XᵃXᵃ、父 XᴬY・XᵃY。2 × 2 の表で、娘・息子それぞれの中での割合を出す。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const MOM = { AA: ['A', 'A'], Aa: ['A', 'a'], aa: ['a', 'a'] }, DAD = { A: ['A', 'Y'], a: ['a', 'Y'] };
const xs = (g) => (g === 'Y' ? 'Y' : `X${g === 'A' ? 'ᴬ' : 'ᵃ'}`);
const state = { m: 'Aa', f: 'A', kids: { d: 0, dc: 0, s: 0, sc: 0 } };
const lesson = { answer: 'show', lock: false };
$('mSel').innerHTML = Object.keys(MOM).map((k) => `<option value="${k}">${MOM[k].map(xs).join('')}（${k === 'aa' ? '特徴が現れる' : k === 'Aa' ? '現れない・保因者' : '現れない'}）</option>`).join('');
$('fSel').innerHTML = Object.keys(DAD).map((k) => `<option value="${k}">${DAD[k].map(xs).join('')}（${k === 'a' ? '特徴が現れる' : '現れない'}）</option>`).join('');
function cells() { const out = []; for (const a of MOM[state.m]) for (const b of DAD[state.f]) { const son = b === 'Y', shows = son ? a === 'a' : a === 'a' && b === 'a'; out.push({ g: [a, b], son, shows, carrier: !son && !shows && (a === 'a' || b === 'a') }); } return out; }
const ratios = () => { const c = cells(), d = c.filter((x) => !x.son), s = c.filter((x) => x.son); return { d: d.filter((x) => x.shows).length / d.length, s: s.filter((x) => x.shows).length / s.length, all: c.filter((x) => x.shows).length / 4 }; };
const gc = $('grid'), gctx = gc.getContext('2d'), bc = $('bars'), bctx = bc.getContext('2d');
const fit = (cv, ctx) => { const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); return [r.width, r.height]; };
function draw() {
  const hidden = lesson.answer !== 'show';
  let [W, H] = fit(gc, gctx); gctx.clearRect(0, 0, W, H);
  const s = Math.min(W, H) / 3.2, x0 = (W - 3 * s) / 2, y0 = (H - 3 * s) / 2;
  gctx.textAlign = 'center'; gctx.textBaseline = 'middle'; gctx.font = `700 16px ${Plot.FONT}`;
  gctx.fillStyle = '#5b6672'; gctx.fillText('母＼父', x0 + s / 2, y0 + s / 2);
  for (let i = 0; i < 2; i++) { gctx.fillStyle = '#e9eef5'; gctx.fillRect(x0 + (i + 1) * s, y0, s, s); gctx.fillRect(x0, y0 + (i + 1) * s, s, s); gctx.fillStyle = '#1f2933'; gctx.fillText(xs(DAD[state.f][i]), x0 + (i + 1.5) * s, y0 + s / 2); gctx.fillText(xs(MOM[state.m][i]), x0 + s / 2, y0 + (i + 1.5) * s); }
  cells().forEach((c, k) => { const i = Math.floor(k / 2), j = k % 2, x = x0 + (j + 1) * s, y = y0 + (i + 1) * s; gctx.fillStyle = hidden ? '#fff' : c.shows ? 'rgba(208,64,43,0.18)' : c.carrier ? 'rgba(232,184,48,0.2)' : '#fff'; gctx.fillRect(x, y, s, s); gctx.fillStyle = '#1f2933'; gctx.font = `700 15px ${Plot.FONT}`; gctx.fillText(hidden ? '？' : c.g.map(xs).join(''), x + s / 2, y + s / 2 - 10); gctx.font = `12px ${Plot.FONT}`; gctx.fillStyle = '#5b6672'; gctx.fillText(c.son ? '息子' : '娘', x + s / 2, y + s / 2 + 10); if (!hidden) { gctx.fillStyle = c.shows ? COLORS.red : c.carrier ? '#a07a10' : '#5b6672'; gctx.fillText(c.shows ? '現れる' : c.carrier ? '保因者' : '現れない', x + s / 2, y + s / 2 + 26); } });
  gctx.strokeStyle = '#9aa5b1'; gctx.lineWidth = 1.5; for (let i = 0; i <= 3; i++) { gctx.beginPath(); gctx.moveTo(x0, y0 + i * s); gctx.lineTo(x0 + 3 * s, y0 + i * s); gctx.stroke(); gctx.beginPath(); gctx.moveTo(x0 + i * s, y0); gctx.lineTo(x0 + i * s, y0 + 3 * s); gctx.stroke(); }
  gctx.textBaseline = 'alphabetic';
  [W, H] = fit(bc, bctx); bctx.clearRect(0, 0, W, H);
  const R = ratios(), base = H - 30, top = 20, bars = [['娘', R.d, state.kids.d ? state.kids.dc / state.kids.d : null], ['息子', R.s, state.kids.s ? state.kids.sc / state.kids.s : null]], bw = W * 0.18;
  bctx.strokeStyle = '#e1e5ea'; bctx.fillStyle = '#5b6672'; bctx.font = `10px ${Plot.FONT}`; bctx.textAlign = 'right'; for (let p = 0; p <= 1; p += 0.25) { const y = base - (base - top) * p; bctx.beginPath(); bctx.moveTo(30, y); bctx.lineTo(W, y); bctx.stroke(); bctx.fillText(`${p * 100}%`, 28, y + 3); }
  bars.forEach(([n, p, obs], i) => { const x = 30 + ((W - 30) / 2) * (i + 0.5); if (!hidden) { bctx.fillStyle = i ? COLORS.main : '#d06aa0'; bctx.globalAlpha = 0.75; bctx.fillRect(x - bw / 2, base - (base - top) * p, bw, (base - top) * p); bctx.globalAlpha = 1; } if (obs !== null) { bctx.fillStyle = '#1f2933'; bctx.beginPath(); bctx.arc(x, base - (base - top) * obs, 5, 0, 7); bctx.fill(); } bctx.fillStyle = '#1f2933'; bctx.font = `700 13px ${Plot.FONT}`; bctx.textAlign = 'center'; bctx.fillText(n, x, base + 18); });
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', R = ratios();
  $('mSel').value = state.m; $('fSel').value = state.f; $('mSel').disabled = $('fSel').disabled = lesson.lock;
  $('calc').innerHTML = `娘のうち特徴が現れる割合：<b></b><br>息子のうち特徴が現れる割合：<span></span><br>子全体では：<i></i><br>生まれた子：娘 ${state.kids.d} 人（現れる ${state.kids.dc}）、息子 ${state.kids.s} 人（現れる ${state.kids.sc}）`;
  hideable($('calc').querySelector('b'), `${fmt(R.d * 100, 0)}%`, hidden); hideable($('calc').querySelector('span'), `${fmt(R.s * 100, 0)}%`, hidden); hideable($('calc').querySelector('i'), `${fmt(R.all * 100, 0)}%`, hidden);
  redraw();
}
$('mSel').addEventListener('change', (e) => { state.m = e.target.value; state.kids = { d: 0, dc: 0, s: 0, sc: 0 }; update(); });
$('fSel').addEventListener('change', (e) => { state.f = e.target.value; state.kids = { d: 0, dc: 0, s: 0, sc: 0 }; update(); });
$('birthBtn').addEventListener('click', () => { const c = cells(); for (let i = 0; i < 100; i++) { const x = c[Math.floor(Math.random() * 4)]; if (x.son) { state.kids.s++; if (x.shows) state.kids.sc++; } else { state.kids.d++; if (x.shows) state.kids.dc++; } } update(); });
$('clearBtn').addEventListener('click', () => { state.kids = { d: 0, dc: 0, s: 0, sc: 0 }; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('sex-linked', (v, { entered }) => {
  if (entered) { if (MOM[v.mother]) state.m = v.mother; if (DAD[v.father]) state.f = v.father; state.kids = { d: 0, dc: 0, s: 0, sc: 0 }; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
