'use strict';

/*
 * 文字と背景のコントラスト比（WCAG 2.x）。
 *   sRGB の各色 c（0〜1）を直線の値にする：c ≦ 0.04045 なら c/12.92、それ以外は ((c＋0.055)/1.055)^2.4
 *   相対輝度 L ＝ 0.2126R ＋ 0.7152G ＋ 0.0722B、コントラスト比 ＝ (明るい方 ＋ 0.05) ÷ (暗い方 ＋ 0.05)
 * 色覚のちがいの見え方は、Machado ら（2009）の重さ 1.0 の行列を直線の値にかけて近似する。白黒は相対輝度。
 * 「直す」は、文字の色の色相を保ったまま明るさ（HSL の L）を少しずつ変え、4.5：1 をこえる一番近い色をさがす。
 */
const { $, seg, esc } = window.Kit;
const PRE = [['#777777', '#ffffff', '灰色と白'], ['#ff0000', '#00aa00', '赤と緑'], ['#ffff00', '#ffffff', '黄色と白'], ['#1f2933', '#ffffff', '黒に近い色と白'], ['#ffffff', '#1f7ad1', '白と青'], ['#0000ff', '#ff0000', '青と赤'], ['#e2703a', '#ffffff', 'オレンジと白']];
const M = { protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]], deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]] };
const state = { fg: '#777777', bg: '#ffffff', cvd: 'none' };
const lesson = { answer: 'show' };
const hexTo = (h) => { const m = h.replace('#', '').match(/^([0-9a-f]{6})$/i); if (!m) return null; const n = parseInt(m[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const toHex = (c) => `#${c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')}`;
const lin = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const unlin = (c) => 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const lum = (rgb) => { const [r, g, b] = rgb.map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const L1 = lum(a), L2 = lum(b); return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05); };
function simulate(rgb, k) { if (k === 'none') return rgb; if (k === 'gray') { const y = unlin(lum(rgb)); return [y, y, y]; } const l = rgb.map(lin), m = M[k]; return m.map((row) => unlin(Math.max(0, Math.min(1, row[0] * l[0] + row[1] * l[1] + row[2] * l[2])))); }
function rgb2hsl([r, g, b]) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0; if (mx !== mn) { const d = mx - mn; s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; } return [h, s, l]; }
function hsl2rgb([h, s, l]) { const f = (p, q, t) => { if (t < 0) t += 1; if (t > 1) t -= 1; if (t < 1 / 6) return p + (q - p) * 6 * t; if (t < 1 / 2) return q; if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6; return p; }; if (!s) return [l * 255, l * 255, l * 255]; const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q; return [f(p, q, h + 1 / 3) * 255, f(p, q, h) * 255, f(p, q, h - 1 / 3) * 255]; }
function fix(target = 4.5) { const fg = hexTo(state.fg), bg = hexTo(state.bg), [h, s, l] = rgb2hsl(fg); for (let d = 0; d <= 1; d += 0.005) for (const sg of [-1, 1]) { const L = l + sg * d; if (L < 0 || L > 1) continue; const c = hsl2rgb([h, s, L]), hx = toHex(c); if (ratio(hexTo(hx), bg) >= target) return hx; } return null; } // 明るさの変え方が小さい順にさがし、最初に基準をこえた色
function render() {
  const hide = lesson.answer !== 'show', fg = hexTo(state.fg) || [0, 0, 0], bg = hexTo(state.bg) || [255, 255, 255], r = ratio(fg, bg);
  $('fgC').value = state.fg; $('bgC').value = state.bg; if (document.activeElement !== $('fgT')) $('fgT').value = state.fg; if (document.activeElement !== $('bgT')) $('bgT').value = state.bg;
  const sf = simulate(fg, state.cvd), sb = simulate(bg, state.cvd), rs = ratio(sf, sb);
  $('prev').style.color = toHex(sf); $('prev').style.background = toHex(sb);
  const pf = (ok) => (hide ? '？' : ok ? '<span class="pass">OK</span>' : '<span class="fail">足りない</span>');
  $('stats').innerHTML = [['コントラスト比', hide ? '？' : `${r.toFixed(2)} : 1`], ['ふつうの文字 AA（4.5）', pf(r >= 4.5)], ['大きい文字 AA（3）', pf(r >= 3)], ['ふつうの文字 AAA（7）', pf(r >= 7)]].map(([k, v]) => `<div class="stat"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
  $('calc').innerHTML = hide ? 'この組み合わせは読みやすい？ コントラスト比を予想しよう。' : `文字 ${state.fg}：相対輝度 ${lum(fg).toFixed(3)}、背景 ${state.bg}：${lum(bg).toFixed(3)}<br>コントラスト比 ＝ (${Math.max(lum(fg), lum(bg)).toFixed(3)} ＋ 0.05) ÷ (${Math.min(lum(fg), lum(bg)).toFixed(3)} ＋ 0.05) ＝ ${r.toFixed(2)}${state.cvd !== 'none' ? `<br>${{ protan: 'P 型', deutan: 'D 型', gray: '白黒' }[state.cvd]}の見え方では ${rs.toFixed(2)} : 1` : ''}`;
}
$('pre').innerHTML = PRE.map(([f, b, n], i) => `<button data-i="${i}" style="color:${f};background:${b}" aria-label="${esc(n)}">${esc(n)}</button>`).join('');
$('pre').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; [state.fg, state.bg] = PRE[Number(b.dataset.i)]; render(); });
$('fgC').addEventListener('input', (e) => { state.fg = e.target.value; render(); }); $('bgC').addEventListener('input', (e) => { state.bg = e.target.value; render(); });
$('fgT').addEventListener('input', (e) => { const v = e.target.value.trim(), h = v.startsWith('#') ? v : `#${v}`; if (hexTo(h)) { state.fg = h.toLowerCase(); render(); } });
$('bgT').addEventListener('input', (e) => { const v = e.target.value.trim(), h = v.startsWith('#') ? v : `#${v}`; if (hexTo(h)) { state.bg = h.toLowerCase(); render(); } });
const setCvd = seg('cvdSeg', (v) => { state.cvd = v; render(); });
$('fixBtn').addEventListener('click', () => { const h = fix(); if (h) state.fg = h; render(); });
$('swapBtn').addEventListener('click', () => { [state.fg, state.bg] = [state.bg, state.fg]; render(); });
render();
window.Steps.init('contrast-checker', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    if (v.pre !== '' && v.pre !== undefined && PRE[Number(v.pre)]) [state.fg, state.bg] = PRE[Number(v.pre)];
    if (['none', 'protan', 'deutan', 'gray'].includes(v.cvd)) { state.cvd = v.cvd; setCvd(v.cvd); }
  }
  render();
});
