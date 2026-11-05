'use strict';

/*
 * チェックディジット（情報Ⅰ (2)(4)）。JAN-13（重み 1,3 で mod 10）と ISBN-10（重み 10〜1 で mod 11）。本物の EAN-13 のバーコードをかく。
 */
const { $, canvas, seg, rng, num } = window.Kit;
const { hideable, redrawer, COLORS, FONT } = window.Plot;
const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'], G = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'], R0 = ['1110010', '1100110', '1101100', '1000010', '1011100', '1001110', '1010000', '1000100', '1001000', '1110100'], PAR = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
const state = { kind: 'jan', num: '490123456789', orig: '' };
const lesson = { answer: 'show' };
const cv = $('cv');
const size = () => (state.kind === 'jan' ? 13 : 10);
const janCheck = (s) => { let t = 0; for (let i = 0; i < 12; i++) t += Number(s[i]) * (i % 2 ? 3 : 1); return (10 - (t % 10)) % 10; };
const isbnCheck = (s) => { let t = 0; for (let i = 0; i < 9; i++) t += Number(s[i]) * (10 - i); const c = (11 - (t % 11)) % 11; return c === 10 ? 'X' : String(c); };
const isValid = (s) => { if (state.kind === 'jan') return /^\d{13}$/.test(s) && String(janCheck(s)) === s[12]; if (!/^\d{9}[\dX]$/.test(s)) return false; return isbnCheck(s) === s[9]; };
const clean = (s) => s.toUpperCase().replace(/[^0-9X]/g, '');
const full = () => { const c = clean(state.num), n = size(); if (c.length === n - 1) return c + (state.kind === 'jan' ? janCheck(c) : isbnCheck(c)); return c; };
function bars(code) { if (!/^\d{13}$/.test(code)) return null; const p = PAR[Number(code[0])]; let b = '101'; for (let i = 0; i < 6; i++) b += (p[i] === 'L' ? L : G)[Number(code[i + 1])]; b += '01010'; for (let i = 7; i < 13; i++) b += R0[Number(code[i])]; b += '101'; return b; }
function draw() {
  const { ctx, W, H } = canvas(cv), f = full(); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
  const b = state.kind === 'jan' ? bars(f) : null;
  if (!b) { ctx.fillStyle = COLORS.soft; ctx.font = `13px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(state.kind === 'jan' ? '13 けたの数字を入れるとバーコードが出ます' : 'ISBN-10 はここでは数字の計算だけを見ます', W / 2, H / 2); return; }
  const u = Math.max(1, Math.floor((W - 40) / 95)), x0 = (W - u * 95) / 2, top = 8, bh = H - 34;
  [...b].forEach((c, i) => { if (c === '1') { const g = i < 3 || (i >= 45 && i < 50) || i >= 92; ctx.fillStyle = '#000'; ctx.fillRect(x0 + i * u, top, u, bh + (g ? 8 : 0)); } });
  ctx.fillStyle = COLORS.ink; ctx.font = `14px ui-monospace,monospace`; ctx.textAlign = 'center'; ctx.fillText(f[0], x0 - 12, top + bh + 14); for (let i = 1; i < 7; i++) ctx.fillText(f[i], x0 + (3 + (i - 0.5) * 7) * u, top + bh + 14); for (let i = 7; i < 13; i++) { if (i === 12) ctx.fillStyle = COLORS.red; ctx.fillText(f[i], x0 + (50 + (i - 6.5) * 7) * u, top + bh + 14); }
}
const redraw = redrawer(draw);
function rates() { const n = size(), f = full(); if (f.length !== n || !isValid(f)) return null; let s1 = 0, c1 = 0, s2 = 0, c2 = 0; for (let i = 0; i < n; i++) for (let d = 0; d < 10; d++) { if (String(d) === f[i]) continue; const t = f.slice(0, i) + d + f.slice(i + 1); c1++; if (!isValid(t)) s1++; } for (let i = 0; i + 1 < n; i++) { if (f[i] === f[i + 1]) continue; const t = f.slice(0, i) + f[i + 1] + f[i] + f.slice(i + 2); c2++; if (!isValid(t)) s2++; } return { r1: s1 / c1, r2: c2 ? s2 / c2 : 1 }; }
function update() {
  const f = full(), n = size(), good = f.length === n && isValid(f), hidden = lesson.answer !== 'show';
  if (document.activeElement !== $('num')) $('num').value = state.num;
  $('valid').innerHTML = f.length !== n ? `<span class="pill">${f.length} / ${n} けた</span>` : good ? '<span class="pill ok">正しい番号</span>' : '<span class="pill warn">読みまちがいがある！</span>';
  const w = Array.from({ length: n - 1 }, (_, i) => (state.kind === 'jan' ? (i % 2 ? 3 : 1) : 10 - i));
  if (/^[\dX]+$/.test(f) && f.length >= n - 1) {
    const dig = [...f.slice(0, n - 1)], p = dig.map((d, i) => Number(d) * w[i]), sum = p.reduce((a, b) => a + b, 0), M = state.kind === 'jan' ? 10 : 11, c = (M - (sum % M)) % M;
    $('tbl').innerHTML = `<tr><th>けた</th>${dig.map((d) => `<td>${d}</td>`).join('')}</tr><tr><th>重み</th>${w.map((d) => `<td>${d}</td>`).join('')}</tr><tr><th>かけ算</th>${p.map((d) => `<td>${d}</td>`).join('')}</tr>`;
    $('calc').innerHTML = `合計 ＝ ${p.join(' ＋ ')} ＝ <b>${sum}</b><br>${M} で割った余り ＝ ${sum % M}<br>チェックディジット ＝ (${M} − ${sum % M}) を ${M} で割った余り ＝ <b id="cd"></b>`;
    hideable($('cd'), c === 10 ? 'X（10 のかわり）' : c, hidden);
  } else { $('tbl').innerHTML = ''; $('calc').textContent = `番号を ${n - 1} けたまで入れると、計算が出ます。`; }
  const box = $('digits'); box.innerHTML = ''; [...f].forEach((d, i) => { const b = document.createElement('button'); b.className = 'btn mono'; b.style.padding = '4px 7px'; b.textContent = d; if (i === n - 1) b.style.color = COLORS.red; b.addEventListener('click', () => { if (!state.orig) state.orig = f; const nd = d === 'X' ? '0' : String((Number(d) + 1) % 10); state.num = f.slice(0, i) + nd + f.slice(i + 1); update(); }); box.append(b); });
  $('detect').innerHTML = !state.orig ? '数字を押して読みまちがいを作ろう。' : good ? (f === state.orig ? 'もとの番号です。' : '<span class="pill warn">まちがいなのに気づけなかった！</span> こういう場合もある。') : '<span class="pill ok">まちがいに気づいた！</span> 計算が合わないのでレジは「読み直し」にする。';
  const r = rates(); hideable($('r1'), r ? `${(r.r1 * 100).toFixed(1)}%` : '—', hidden); hideable($('r2'), r ? `${(r.r2 * 100).toFixed(1)}%` : '—', hidden);
  redraw();
}
$('num').addEventListener('input', (e) => { state.num = e.target.value; state.orig = ''; update(); });
const setK = seg('kindSeg', (v) => { state.kind = v; state.num = v === 'jan' ? '490123456789' : '487311778'; state.orig = ''; update(); });
$('randBtn').addEventListener('click', () => { const r = rng(Date.now() & 0xffff); state.num = (state.kind === 'jan' ? '49' : '4') + Array.from({ length: state.kind === 'jan' ? 10 : 8 }, () => r.int(10)).join(''); state.orig = ''; update(); });
$('swapBtn').addEventListener('click', () => { const f = full(), n = size(); if (f.length !== n) return; if (!state.orig) state.orig = f; let i = -1; const r = rng((f.charCodeAt(5) || 1) * 7 + 3); for (let k = 0; k < 30; k++) { const q = r.int(n - 1); if (f[q] !== f[q + 1]) { i = q; break; } } if (i >= 0) { state.num = f.slice(0, i) + f[i + 1] + f[i] + f.slice(i + 2); update(); } });
$('fixBtn').addEventListener('click', () => { if (state.orig) { state.num = state.orig; state.orig = ''; update(); } });
new ResizeObserver(redraw).observe(cv);
update();
window.Steps.init('check-digit', (v, { entered }) => {
  if (entered) { if (v.kind) { state.kind = v.kind; setK(v.kind); state.num = v.kind === 'jan' ? '490123456789' : '487311778'; } if (v.num) state.num = String(v.num); state.orig = ''; }
  lesson.answer = v.answer;
  update();
});
