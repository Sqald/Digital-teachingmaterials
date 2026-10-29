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
 * 長さ・かさ・重さの単位（算数 小2〜小3）
 * 長さ：えんぴつを 15 cm のものさしで測る（値は mm）。かさ：1 L ます（10 dL の目もり）を何こか（値は mL、0〜3000 を dL 単位）。
 * 重さ：はかり（1 kg 用は 1 目もり 5 g、4 kg 用は 1 目もり 20 g）の針（値は g）。
 */

const state = { kind: 'len', len: 87, vol: 1300, wt: 350, scale: 0 };
const lesson = { answer: 'show', lock: false };
function draw() {
  const [W, H] = setup(), k = state.kind;
  if (k === 'len') {
    const L = state.len, mm = (W - 60) / 150, x0 = 30, yR = H * 0.55;
    ctx.fillStyle = '#f6e7b9'; ctx.fillRect(x0 - 10, yR, 150 * mm + 20, 50); ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 1.5; ctx.strokeRect(x0 - 10, yR, 150 * mm + 20, 50);
    for (let i = 0; i <= 150; i++) { const h = i % 10 === 0 ? 22 : i % 5 === 0 ? 15 : 9; ctx.lineWidth = i % 10 === 0 ? 1.5 : 1; ctx.beginPath(); ctx.moveTo(x0 + i * mm, yR); ctx.lineTo(x0 + i * mm, yR + h); ctx.stroke(); if (i % 10 === 0) { ctx.fillStyle = '#1f2933'; ctx.font = `12px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(String(i / 10), x0 + i * mm, yR + 36); } }
    ctx.fillText('cm', x0 + 150 * mm + 2, yR + 36);
    const yP = yR - 26; ctx.fillStyle = '#2e9e5b'; ctx.fillRect(x0, yP - 9, Math.max(0, L * mm - 14), 18); ctx.fillStyle = '#f2d39b'; ctx.beginPath(); ctx.moveTo(x0 + L * mm - 14, yP - 9); ctx.lineTo(x0 + L * mm, yP); ctx.lineTo(x0 + L * mm - 14, yP + 9); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#1f2933'; ctx.beginPath(); ctx.moveTo(x0 + L * mm - 4, yP - 3); ctx.lineTo(x0 + L * mm, yP); ctx.lineTo(x0 + L * mm - 4, yP + 3); ctx.fill();
    ctx.strokeStyle = COLORS.red; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(x0 + L * mm, yP); ctx.lineTo(x0 + L * mm, yR + 22); ctx.stroke(); ctx.setLineDash([]);
  } else if (k === 'vol') {
    const v = state.vol, n = Math.max(1, Math.ceil(v / 1000)), cw = Math.min(140, (W - 40) / Math.max(3, n) - 20), ch = H - 70;
    for (let j = 0; j < Math.max(n, 1); j++) { const x = 20 + j * (cw + 20), fill = Math.min(1000, Math.max(0, v - j * 1000)) / 1000; ctx.fillStyle = 'rgba(31,122,209,0.35)'; ctx.fillRect(x, 30 + ch * (1 - fill), cw, ch * fill); ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, 30); ctx.lineTo(x, 30 + ch); ctx.lineTo(x + cw, 30 + ch); ctx.lineTo(x + cw, 30); ctx.stroke();
      ctx.lineWidth = 1; for (let d = 1; d < 10; d++) { const y = 30 + ch * (1 - d / 10); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (d === 5 ? 22 : 12), y); ctx.stroke(); } ctx.fillStyle = '#5b6672'; ctx.font = `12px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('1 L ます', x + cw / 2, 30 + ch + 18); }
  } else {
    const big = state.scale === 1, full = big ? 4000 : 1000, minor = big ? 20 : 5, g = Math.min(state.wt, full), cx = W / 2, cy = H * 0.55, R = Math.min(W, H) * 0.4;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill(); ctx.stroke();
    for (let v = 0; v < full; v += minor) { const a = -Math.PI / 2 + (v / full) * 2 * Math.PI, major = v % (big ? 500 : 100) === 0, mid = v % (big ? 100 : 50) === 0, l = major ? 16 : mid ? 11 : 6; ctx.lineWidth = major ? 2 : 1; ctx.beginPath(); ctx.moveTo(cx + R * 0.95 * Math.cos(a), cy + R * 0.95 * Math.sin(a)); ctx.lineTo(cx + (R * 0.95 - l) * Math.cos(a), cy + (R * 0.95 - l) * Math.sin(a)); ctx.stroke();
      if (major) { ctx.fillStyle = '#1f2933'; ctx.font = `${Math.round(R * 0.08)}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(big ? (v % 1000 === 0 ? `${v / 1000}kg` : String(v % 1000)) : v === 0 ? '0' : String(v), cx + R * 0.72 * Math.cos(a), cy + R * 0.72 * Math.sin(a)); ctx.textBaseline = 'alphabetic'; } }
    ctx.fillStyle = '#5b6672'; ctx.font = `12px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(big ? '4 kg まで（1 目もり 20 g）' : '1 kg まで（1 目もり 5 g）', cx, cy + R * 0.4);
    const a = -Math.PI / 2 + (g / full) * 2 * Math.PI; ctx.strokeStyle = COLORS.red; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + R * 0.88 * Math.cos(a), cy + R * 0.88 * Math.sin(a)); ctx.stroke(); ctx.fillStyle = COLORS.red; ctx.beginPath(); ctx.arc(cx, cy, 6, 0, 7); ctx.fill();
  }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', k = state.kind, R = $('vR');
  $('kindSel').value = k; $('kindSel').disabled = lesson.lock; $('wRow').hidden = k !== 'wt'; $('wR').value = state.scale; $('wV').textContent = state.scale ? '4 kg' : '1 kg';
  let txt;
  if (k === 'len') { R.min = 0; R.max = 150; R.step = 1; R.value = state.len; $('vName').textContent = '長さ（mm）'; $('vV').textContent = hidden ? '？' : state.len; const c = Math.floor(state.len / 10), m = state.len % 10; txt = `${c ? `${c} cm` : ''}${m ? ` ${m} mm` : ''}${!c && !m ? '0 cm' : ''}（${state.len} mm、${state.len / 10} cm）`; }
  else if (k === 'vol') { R.min = 0; R.max = 3000; R.step = 100; R.value = state.vol; $('vName').textContent = 'かさ（dL）'; $('vV').textContent = hidden ? '？' : state.vol / 100; const l = Math.floor(state.vol / 1000), d = (state.vol % 1000) / 100; txt = `${l ? `${l} L` : ''}${d ? ` ${d} dL` : ''}${!l && !d ? '0 L' : ''}（${state.vol / 100} dL、${state.vol} mL）`; }
  else { const full = state.scale ? 4000 : 1000, mn = state.scale ? 20 : 5; state.wt = Math.min(full, Math.round(state.wt / mn) * mn); R.min = 0; R.max = full; R.step = mn; R.value = state.wt; $('vName').textContent = '重さ（g）'; $('vV').textContent = hidden ? '？' : state.wt; const kg = Math.floor(state.wt / 1000), g = state.wt % 1000; txt = `${kg ? `${kg} kg` : ''}${g ? ` ${g} g` : ''}${!kg && !g ? '0 g' : ''}（${state.wt} g）`; }
  R.disabled = lesson.lock; $('calc').innerHTML = `読み：<b></b>`; hideable($('calc').querySelector('b'), txt, hidden);
  redraw();
}
$('vR').addEventListener('input', (e) => { const v = Math.round(Number(e.target.value)); if (state.kind === 'len') state.len = v; else if (state.kind === 'vol') state.vol = Math.round(v / 100) * 100; else state.wt = v; update(); });
$('wR').addEventListener('input', (e) => { state.scale = Math.round(Number(e.target.value)); update(); });
$('kindSel').addEventListener('change', (e) => { state.kind = e.target.value; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('units-measure', (v, { entered }) => {
  if (entered) { if (['len', 'vol', 'wt'].includes(v.kind)) state.kind = v.kind; if (num(v.value) !== null) { const x = Math.round(num(v.value)); if (state.kind === 'len') state.len = Math.max(0, Math.min(150, x)); else if (state.kind === 'vol') state.vol = Math.max(0, Math.min(3000, Math.round(x / 100) * 100)); else state.wt = Math.max(0, Math.min(4000, x)); } if (num(v.scale) !== null) state.scale = num(v.scale) >= 4 ? 1 : 0; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
