'use strict';

/*
 * n 進法（数A (4) 数学と人間の活動）
 * 整数部分は n でわった余りを下から読む。小数部分は n をかけた整数部分を上から読む（8 けたまで）。
 * 図は位ごとに、その位の数字の個数だけ「位の重みのかたまり」をならべる（2 進法の 1・2・4・8 … のかたまりなど）。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const DIG = '0123456789ABCDEF';
const state = { N: 45, b: 2, f: 0 };
const lesson = { answer: 'show', lock: false };
function toBase(N, b) { if (N === 0) return '0'; let s = ''; while (N > 0) { s = DIG[N % b] + s; N = Math.floor(N / b); } return s; }
function fracBase(f, b, k = 8) { let s = '', x = f, steps = []; for (let i = 0; i < k && x > 1e-12; i++) { const y = x * b, d = Math.floor(y + 1e-12); steps.push([x, y, d]); s += DIG[d]; x = y - d; } return { s, steps, exact: x <= 1e-12 }; }
function parse(str, b) { str = str.trim().toUpperCase(); if (!str) return null; const [ip, fp = ''] = str.split('.'); let v = 0; for (const ch of ip) { const d = DIG.indexOf(ch); if (d < 0 || d >= b) return null; v = v * b + d; } let w = 1 / b; for (const ch of fp) { const d = DIG.indexOf(ch); if (d < 0 || d >= b) return null; v += d * w; w /= b; } return v; }

const cv = $('plane'), ctx = cv.getContext('2d');
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, hidden = lesson.answer !== 'show', s = toBase(state.N, state.b), k = s.length;
  ctx.clearRect(0, 0, W, H);
  const colW = Math.min(150, (W - 20) / Math.max(k, 3));
  for (let i = 0; i < k; i++) {
    const p = k - 1 - i, d = DIG.indexOf(s[i]), x = 10 + i * colW + (W - 20 - k * colW) / 2, w = Math.pow(state.b, p);
    ctx.fillStyle = '#f4f6f8'; ctx.fillRect(x + 2, 4, colW - 4, H - 8);
    ctx.fillStyle = '#5b6672'; ctx.font = `12px ${Plot.FONT}`; ctx.textAlign = 'center';
    ctx.fillText(`${state.b}^${p}（${w}）の位`, x + colW / 2, 20);
    ctx.font = `700 30px ui-monospace, Menlo, monospace`; ctx.fillStyle = hidden ? '#9aa5b1' : '#1f2933';
    ctx.fillText(hidden ? '？' : s[i], x + colW / 2, H - 16);
    // かたまり：位の重みに合わせた小さな四角（多すぎるときは数字だけ）
    const unit = Math.min(10, (colW - 16) / Math.ceil(Math.sqrt(Math.min(w, 64))));
    if (!hidden && w <= 64) {
      const side = Math.ceil(Math.sqrt(w));
      for (let j = 0; j < d; j++) {
        const bx = x + 8 + (j % 3) * (side * unit * 0.95 + 4), by = 30 + Math.floor(j / 3) * (side * unit * 0.95 + 6);
        ctx.fillStyle = `hsla(${(p * 70) % 360},60%,55%,0.85)`;
        for (let q = 0; q < w; q++) ctx.fillRect(bx + (q % side) * unit * 0.95, by + Math.floor(q / side) * unit * 0.95, unit * 0.85, unit * 0.85);
      }
    } else if (!hidden) { ctx.fillStyle = '#5b6672'; ctx.font = `13px ${Plot.FONT}`; ctx.fillText(`${w} が ${d} こ`, x + colW / 2, H / 2); }
  }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', { N, b, f } = state, s = toBase(N, b), fr = fracBase(f, b);
  document.querySelectorAll('#baseSeg button').forEach((x) => x.classList.toggle('active', Number(x.dataset.b) === b));
  $('nR').value = N; $('bR').value = b; $('fR').value = f; $('nV').textContent = N; $('bV').textContent = b; $('fV').textContent = fmt(f, 2);
  $('nR').disabled = $('bR').disabled = $('fR').disabled = lesson.lock;
  const terms = s.split('').map((ch, i) => `${DIG.indexOf(ch)}×${b}^${s.length - 1 - i}`).join(' ＋ ');
  $('calc').innerHTML = `<span class="big">${N}${f ? fmt(f, 2).slice(1) : ''}</span>（10 進法）<br>＝ <b class="big"></b>（${b} 進法）<br><small>確かめ：${terms} ＝ ${N}</small>${f ? `<br><small>小数部分は ${fr.exact ? 'ちょうど終わる' : '8 けたで打ち切り（終わらない）'}</small>` : ''}`;
  hideable($('calc').querySelector('b'), `${s}${f ? `.${fr.s}` : ''}`, hidden);
  // わり算の筆算
  let lines = '', x = N;
  if (N > 0) { while (x > 0) { lines += `${String(b).padStart(3)} ) ${String(x).padStart(5)}　… 余り ${hidden ? '？' : DIG[x % b]}\n`; x = Math.floor(x / b); } lines += `        ${'0'.padStart(5)}\n↑ 余りを下から読む\n`; }
  if (f) { lines += '\n小数部分（n をかけて、整数部分を上から読む）\n'; for (const [a, y, d] of fr.steps) lines += `${fmt(a, 6)} × ${b} ＝ ${fmt(y, 6)}　→ ${hidden ? '？' : DIG[d]}\n`; }
  $('divBox').textContent = lines;
  redraw();
}
document.querySelectorAll('#baseSeg button').forEach((x) => x.addEventListener('click', () => { state.b = Number(x.dataset.b); update(); }));
for (const [id, k] of [['nR', 'N'], ['bR', 'b'], ['fR', 'f']]) $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
$('codeBtn').addEventListener('click', () => {
  const v = parse($('codeIn').value, state.b);
  if (v === null) { $('codeIn').style.borderColor = '#d0402b'; return; }
  $('codeIn').style.borderColor = '';
  state.N = Math.min(1023, Math.floor(v)); state.f = Math.round((v - Math.floor(v)) * 100) / 100; update();
});
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('base-n', (v, { entered }) => {
  if (entered) {
    const n = Number(v.N), b = Number(v.base);
    if (v.N !== null && v.N !== '' && Number.isFinite(n)) state.N = Math.max(0, Math.min(1023, Math.round(n)));
    if (v.base !== null && v.base !== '' && Number.isFinite(b)) state.b = Math.max(2, Math.min(16, Math.round(b)));
    state.f = 0;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
