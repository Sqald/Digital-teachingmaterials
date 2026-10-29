'use strict';

const { hideable, COLORS, FONT, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const cv = $('plane'), ctx = cv.getContext('2d');
const setup = () => { const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, r.width, r.height); return [r.width, r.height]; };
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const slider = (id, key, state, upd, f = Number) => $(id).addEventListener('input', (e) => { state[key] = f(Number(e.target.value)); upd(); });
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const lcm = (a, b) => (a / gcd(a, b)) * b;
const fr = (n, d) => { if (d < 0) { n = -n; d = -d; } return d === 1 ? String(n) : `${n}/${d}`; };
const red = (n, d) => { const g = gcd(n, d); return [n / g, d / g]; };

/*
 * 暗号（シーザー暗号と頻度分析）（情報Ⅰ (4)）
 * enc：平文を鍵 k だけずらして暗号文に。crack：かくれた鍵で暗号化した文を、円盤（鍵）を回して読めるようにする。
 * 円盤は外側が平文の文字、内側が暗号文の文字。内側をドラッグで回す。頻度グラフは暗号文の文字の回数。
 */

const AL = { en: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', jp: 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん' };
const CRACK = { en: ['MEET ME AT THE STATION AT SEVEN', 'THE SECRET PASSWORD IS ORANGE', 'SEE YOU AFTER SCHOOL AT THE PARK', 'THERE ARE THREE TREES NEAR THE GREEN HOUSE', 'KEEP THIS MESSAGE A SECRET FROM EVERYONE'], jp: ['あしたのほうかこはとしよかんであいましよう', 'たからはさくらのきのしたにうめてある', 'ひみつのあいことはりんこてす'] };
const state = { mode: 'enc', al: 'en', k: 3, text: 'HELLO WORLD', secretK: 7, src: 0, freq: false };
const lesson = { answer: 'show', lock: false };
const shift = (s, k) => { const A = AL[state.al], n = A.length; return [...s].map((c) => { const i = A.indexOf(c); return i < 0 ? c : A[(((i + k) % n) + n) % n]; }).join(''); };
const norm = (s) => (state.al === 'en' ? s.toUpperCase() : s.normalize('NFKC').replace(/[ぁぃぅぇぉっゃゅょゎ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 1)).replace(/[がぎぐげござじずぜぞだぢづでどばびぶべぼ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 1)).replace(/[ぱぴぷぺぽ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 2)));
const cipherText = () => (state.mode === 'enc' ? shift(norm(state.text), state.k) : shift(norm(CRACK[state.al][state.src % CRACK[state.al].length]), state.secretK));
let geo = null, drag = null;
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), A = AL[state.al], n = A.length, cx = state.freq ? W * 0.28 : W / 2, cy = H / 2, R = Math.min(state.freq ? W * 0.26 : W * 0.4, H * 0.46), k = state.k;
  geo = { cx, cy, R };
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#eef3fb'; ctx.beginPath(); ctx.arc(cx, cy, R * 0.74, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx, cy, R * 0.48, 0, 7); ctx.fill(); ctx.stroke();
  const fs = Math.min(18, (2 * Math.PI * R * 0.86) / n * 0.6);
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i / n) * 2 * Math.PI; ctx.save(); ctx.translate(cx + R * 0.87 * Math.cos(a), cy + R * 0.87 * Math.sin(a)); ctx.rotate(a + Math.PI / 2); ctx.fillStyle = '#1f2933'; ctx.font = `700 ${fs}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(A[i], 0, 0); ctx.restore();
    ctx.save(); ctx.translate(cx + R * 0.61 * Math.cos(a), cy + R * 0.61 * Math.sin(a)); ctx.rotate(a + Math.PI / 2); ctx.fillStyle = COLORS.red; ctx.font = `700 ${fs}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(A[(i + k) % n], 0, 0); ctx.restore(); }
  ctx.fillStyle = 'rgba(232,184,48,0.35)'; const a0 = -Math.PI / 2; ctx.beginPath(); ctx.moveTo(cx + R * 0.48 * Math.cos(a0 - Math.PI / n), cy + R * 0.48 * Math.sin(a0 - Math.PI / n)); ctx.arc(cx, cy, R, a0 - Math.PI / n, a0 + Math.PI / n); ctx.arc(cx, cy, R * 0.48, a0 + Math.PI / n, a0 - Math.PI / n, true); ctx.fill();
  ctx.fillStyle = '#1f2933'; ctx.font = `700 14px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(state.mode === 'crack' && hidden ? '鍵 ？' : `鍵 ${k}`, cx, cy - 8); ctx.font = `11px ${FONT}`; ctx.fillStyle = '#5b6672'; ctx.fillText('外：平文 → 内：暗号文', cx, cy + 12); ctx.textBaseline = 'alphabetic';
  if (state.freq) { const ct = cipherText(), cnt = A.split('').map((c) => [...ct].filter((x) => x === c).length), mx = Math.max(1, ...cnt), gx0 = W * 0.56, gx1 = W - 14, gy0 = H - 30, gy1 = 30, bw = (gx1 - gx0) / n; ctx.fillStyle = '#1f2933'; ctx.font = `700 12px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText('暗号文の文字の回数', gx0, 18); cnt.forEach((c, i) => { const h = (c / mx) * (gy0 - gy1); ctx.fillStyle = c === mx ? COLORS.red : 'rgba(31,122,209,0.6)'; ctx.fillRect(gx0 + i * bw + 1, gy0 - h, bw - 2, h); if (n <= 26 || i % 5 === 0) { ctx.fillStyle = '#1f2933'; ctx.font = `${Math.min(11, bw * 0.9)}px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(A[i], gx0 + (i + 0.5) * bw, gy0 + 14); } }); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', A = AL[state.al], ct = cipherText(), crack = state.mode === 'crack', dec = shift(ct, -state.k), solved = crack && ((state.k - state.secretK) % A.length + A.length) % A.length === 0;
  $('kR').max = A.length - 1; $('kR').value = state.k; $('kV').textContent = crack && hidden ? '？' : state.k; $('modeSel').value = state.mode; $('alphaSel').value = state.al; $('newBtn').hidden = !crack; $('freqChk').checked = state.freq; $('modeSel').disabled = $('alphaSel').disabled = lesson.lock;
  $('inLbl').textContent = crack ? '暗号文（これを読めるようにしよう）' : 'ふつうの文（平文）'; $('txtIn').readOnly = crack; if (document.activeElement !== $('txtIn')) $('txtIn').value = crack ? ct : state.text;
  $('judge').hidden = !crack; $('judge').innerHTML = solved ? '<b style="color:#2e9e5b">解読できた！</b>' : '円盤を回して、意味のある文になる鍵をさがそう';
  if (crack) { $('calc').innerHTML = `鍵 ${hidden ? '？' : state.k} でもどすと：<br><span style="font-size:1.15em">${dec.replace(/[<&]/g, '')}</span><br>本当の鍵：<b></b>`; hideable($('calc').querySelector('b'), `${state.secretK}（いちばん多い文字を E とすると：${(() => { const c = A.split('').map((x) => [...ct].filter((y) => y === x).length), m = c.indexOf(Math.max(...c)); return state.al === 'en' ? `${A[m]} − E ＝ ${(m - 4 + 26) % 26}` : '（日本語は 1 文字ずつの頻度のかたよりが英語より小さい）'; })()}）`, hidden && !solved); }
  else { $('calc').innerHTML = `暗号文：<br><b></b><br>鍵の種類：${A.length} 通り（総当たりですぐ解ける）`; hideable($('calc').querySelector('b'), ct.replace(/[<&]/g, ''), false); }
  redraw();
}
const angle = (e) => { const r = cv.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - geo.cy, e.clientX - r.left - geo.cx); };
cv.addEventListener('pointerdown', (e) => { if (!geo) return; const r = cv.getBoundingClientRect(), d = Math.hypot(e.clientX - r.left - geo.cx, e.clientY - r.top - geo.cy); if (d < geo.R * 0.48 || d > geo.R * 0.74) return; drag = { a: angle(e), k: state.k }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', (e) => { if (!drag) return; const n = AL[state.al].length, da = angle(e) - drag.a, steps = Math.round((-da / (2 * Math.PI)) * n); state.k = (((drag.k + steps) % n) + n) % n; update(); });
cv.addEventListener('pointerup', () => { drag = null; }); cv.addEventListener('pointercancel', () => { drag = null; });
slider('kR', 'k', state, update, Math.round);
$('txtIn').addEventListener('input', (e) => { if (state.mode === 'enc') { state.text = e.target.value.slice(0, 200); update(); } });
const newSecret = () => { state.src = Math.floor(Math.random() * 100); state.secretK = 1 + Math.floor(Math.random() * (AL[state.al].length - 1)); state.k = 0; };
$('modeSel').addEventListener('change', (e) => { state.mode = e.target.value; if (state.mode === 'crack') newSecret(); update(); });
$('alphaSel').addEventListener('change', (e) => { state.al = e.target.value; state.text = state.al === 'en' ? 'HELLO WORLD' : 'こんにちは'; state.k = Math.min(state.k, AL[state.al].length - 1); if (state.mode === 'crack') newSecret(); update(); });
$('newBtn').addEventListener('click', () => { newSecret(); update(); });
$('freqChk').addEventListener('change', (e) => { state.freq = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('caesar-cipher', (v, { entered }) => {
  if (entered) { if (v.mode === 'enc' || v.mode === 'crack') state.mode = v.mode; if (v.alpha === 'en' || v.alpha === 'jp') state.al = v.alpha; if (v.text) state.text = String(v.text); if (num(v.key) !== null) state.k = Math.round(num(v.key)); if (v.freq !== undefined && v.freq !== null) state.freq = !!v.freq; if (state.mode === 'crack') { newSecret(); if (num(v.secret) !== null) state.secretK = Math.round(num(v.secret)); } }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
