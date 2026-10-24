'use strict';

/*
 * 有理数と無理数（中3 A(1) 平方根）
 * 分数を小数にするわり算で、余りが 0 になれば有限小数、同じ余りが出ればそこから循環小数になる（分母の素因数が 2 と 5 だけなら有限小数）。
 * 循環小数は 10ⁿx − x を使って分数にもどせる。√n は直角三角形を重ねて作図し、コンパスで数直線にうつす。
 * √n の小数は終わりも循環もしない（無理数）ことを、はさみうちで近似して見る。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { mode: 'frac', n: 3, d: 7, s: 2 };
const lesson = { answer: 'show', lock: false };
const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };

// わり算：整数部分・くり返さない部分・くり返す部分
function divide(n, d) {
  const ip = Math.floor(n / d);
  let r = n % d;
  const seen = new Map(), digits = [], rems = [];
  while (r !== 0 && !seen.has(r) && digits.length < 120) {
    seen.set(r, digits.length); rems.push(r);
    r *= 10; digits.push(Math.floor(r / d)); r %= d;
  }
  if (r === 0) return { ip, pre: digits.join(''), rep: '', rems: [...rems, 0] };
  const s = seen.get(r);
  return { ip, pre: digits.slice(0, s).join(''), rep: digits.slice(s).join(''), rems: [...rems, r], again: r };
}
const factors = (m) => { const f = []; for (let p = 2; p * p <= m; p++) while (m % p === 0) { f.push(p); m /= p; } if (m > 1) f.push(m); return f; };

const plane = new Plane($('plane'), { xmin: -1, xmax: 5.5, ymin: -1.2, ymax: 4.5 });

function drawSqrt() {
  const n = state.s, hidden = lesson.answer !== 'show';
  // らせんの点の範囲に合わせて表示する
  const ext = [[0, 0], [Math.sqrt(n), 0]];
  for (let k = 1, a = 0; k <= n; k++) { ext.push([Math.sqrt(k) * Math.cos(a), Math.sqrt(k) * Math.sin(a)]); a += Math.atan2(1, Math.sqrt(k)); }
  const xs = ext.map((p) => p[0]), ys = ext.map((p) => p[1]);
  plane.setView({ xmin: Math.min(...xs) - 0.8, xmax: Math.max(...xs, 2) + 0.8, ymin: Math.min(...ys) - 0.8, ymax: Math.max(...ys, 1) + 0.6 });
  plane.begin(); plane.grid();
  const { r } = plane;
  plane.segment(r.xmin, 0, r.xmax, 0, { color: COLORS.ink, width: 2 });
  for (let k = Math.ceil(r.xmin); k <= r.xmax; k++) { plane.segment(k, -0.08, k, 0.08, { color: COLORS.ink }); if (k) plane.text(String(k), k, 0, { dy: 16, align: 'center', size: 13 }); }
  // テオドロスのらせん：辺 1 と √k の直角三角形を重ねる（最初の三角形は x 軸の上）
  let ang = 0;
  const pts = [{ x: 1, y: 0 }];
  for (let k = 1; k < n; k++) {
    const L = Math.sqrt(k);
    const P = { x: L * Math.cos(ang), y: L * Math.sin(ang) };
    const Q = { x: P.x - Math.sin(ang), y: P.y + Math.cos(ang) };
    plane.poly([[0, 0], [P.x, P.y], [Q.x, Q.y]], { close: true, fill: k === n - 1 ? 'rgba(226,112,58,0.22)' : 'rgba(31,122,209,0.07)', color: '#9aa5b1', width: 1.2 });
    ang += Math.atan2(1, L);
    pts.push(Q);
    if (n <= 8 || k >= n - 2) plane.text(`√${k + 1}`, Q.x / 2, Q.y / 2, { size: 12, color: COLORS.soft, dx: -6, dy: -6 });
  }
  const E = pts[pts.length - 1], R = Math.sqrt(n);
  plane.segment(0, 0, E.x, E.y, { color: COLORS.red, width: 3 });
  // コンパスで数直線へ
  const { ctx } = plane;
  ctx.save(); ctx.strokeStyle = COLORS.red; ctx.setLineDash([6, 5]); ctx.lineWidth = 1.8;
  const th = Math.atan2(E.y, E.x);
  ctx.beginPath(); ctx.arc(plane.X(0), plane.Y(0), R * plane.sx, -th, 0, th < 0); ctx.stroke(); ctx.restore();
  plane.point(R, 0, { r: 6, color: COLORS.red, label: hidden ? '？' : `√${n} ≒ ${fmt(R, 4)}`, dy: -14 });
  plane.point(0, 0, { r: 4, color: COLORS.ink, label: 'O', dx: -16, dy: 16 });
}

function update() {
  const hidden = lesson.answer !== 'show', frac = state.mode === 'frac';
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === state.mode); b.disabled = lesson.lock && b.dataset.m !== state.mode; });
  $('fracPane').hidden = !frac; $('fracCtl').hidden = !frac; $('backCtl').hidden = !frac;
  $('sqrtPane').hidden = frac; $('sqrtCtl').hidden = frac;
  for (const k of ['n', 'd', 's']) { $(`${k}R`).value = state[k]; $(`${k}V`).textContent = state[k]; $(`${k}R`).disabled = lesson.lock; }
  if (frac) {
    const { n, d } = state, r = divide(n, d), g = gcd(n, d);
    $('fracEq').innerHTML = `<span class="frac"><span>${n}</span><span>${d}</span></span>${g > 1 ? `＝ <span class="frac"><span>${n / g}</span><span>${d / g}</span></span>` : ''} ＝`;
    const repHTML = r.rep ? [...r.rep].map((c, i) => `<span class="rep${i === 0 || i === r.rep.length - 1 ? ' dot' : ''}">${c}</span>`).join('') : '';
    const decHTML = `${r.ip}${r.pre || r.rep ? '.' : ''}${r.pre}${repHTML}${r.rep ? `<span class="rep">${r.rep.slice(0, Math.min(6, r.rep.length))}…</span>` : ''}`;
    $('dec').innerHTML = '<span></span>';
    hideable($('dec').firstChild, decHTML, hidden);
    $('rem').innerHTML = r.rems.slice(0, 40).map((x, i) => `<span class="${r.again !== undefined && x === r.again ? 'again' : ''}">${x}</span>`).join('') + (r.rems.length > 40 ? '<span>…</span>' : '');
    if (hidden) $('rem').innerHTML = '<span>（答えを開くと表示）</span>';
    const dd = d / g, fs = factors(dd);
    $('kind').innerHTML = `約分した分母 ${dd} ＝ ${fs.length ? fs.join(' × ') : '1'}<br><b></b>`;
    hideable($('kind').querySelector('b'), r.rep ? `循環小数（くり返しは ${r.rep.length} けた）` : '有限小数（わりきれる）', hidden);
    $('kind').querySelector('b').insertAdjacentHTML('afterend', `<br><small>分母の素因数が 2 と 5 だけなら有限小数、それ以外があると循環小数</small>`);
    if (r.rep) {
      const p = r.pre.length, q = r.rep.length;
      const lines = [`x ＝ ${r.ip}.${r.pre}${r.rep}${r.rep}… とおく`,
        `${p ? `10${p > 1 ? `<sup>${p}</sup>` : ''}x` : 'x'} と 10${p + q > 1 ? `<sup>${p + q}</sup>` : ''}x の小数部分は同じ`,
        `10${p + q > 1 ? `<sup>${p + q}</sup>` : ''}x − ${p ? `10${p > 1 ? `<sup>${p}</sup>` : ''}x` : 'x'} ＝ ${Number(`${r.ip}${r.pre}${r.rep}`) - Number(`${r.ip}${r.pre}`)}`,
        `x ＝ ${Number(`${r.ip}${r.pre}${r.rep}`) - Number(`${r.ip}${r.pre}`)} ÷ ${10 ** (p + q) - 10 ** p} ＝ ${n / g}/${dd}`];
      $('back').innerHTML = lines.map(() => '<span class="ln"></span>').join('<br>');
      $('back').querySelectorAll('.ln').forEach((s, i) => hideable(s, lines[i], hidden && i > 0));
    } else $('back').textContent = '有限小数は、10・100・1000… を分母にした分数で表せます。';
  } else {
    const n = state.s, R = Math.sqrt(n), sq = Number.isInteger(R);
    const rows = [];
    if (!sq) for (let k = 0; k <= 4; k++) { const lo = Math.floor(R * 10 ** k) / 10 ** k, hi = lo + 10 ** -k; rows.push(`${fmt(lo, k)}² ＝ ${fmt(lo * lo, 2 * k)} ＜ ${n} ＜ ${fmt(hi * hi, 2 * k)} ＝ ${fmt(hi, k)}²`); }
    $('approx').innerHTML = (sq ? `√${n} ＝ ${R}（整数なので有理数）` : `<span class="lbl">はさみうちで近づける</span><br>${rows.map(() => '<span class="ln"></span>').join('<br>')}<br><b></b>`);
    if (!sq) {
      $('approx').querySelectorAll('.ln').forEach((s, i) => hideable(s, rows[i], hidden && i > 0));
      hideable($('approx').querySelector('b'), `√${n} ＝ ${R.toFixed(8)}…（終わりも循環もしない → 無理数）`, hidden);
    }
    drawSqrt();
  }
}

document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
for (const k of ['n', 'd', 's']) $(`${k}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
const redraw = redrawer(() => { if (state.mode === 'sqrt') drawSqrt(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('rational-irrational', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    for (const [k, key, max] of [['n', 'num', 100], ['d', 'den', 100], ['s', 'root', 20]]) { const x = Number(v[key]); if (v[key] !== null && v[key] !== '' && Number.isFinite(x)) state[k] = Math.min(max, Math.max(1, Math.round(x))); }
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
