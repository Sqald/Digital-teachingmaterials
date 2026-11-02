'use strict';

/*
 * 水溶液の性質（小6 理科 水溶液の性質）
 * 水溶液ごとに、性質（酸性・中性・アルカリ性）、とけている物（固体か気体か）、蒸発させて残る物、においをもつ。
 * 金属：アルミニウムは塩酸にも水酸化ナトリウム水溶液にもとける。鉄は塩酸にとける。食塩水・水にはとけない。
 *   あわの出方ととける速さはこさに比例させた（めやす）。
 */

const { hideable, COLORS, FONT, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const cv = $('scene');
const fit = () => { const c = cv.getContext('2d'), r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, r.width, r.height); return [c, r.width, r.height]; };
// [id, 名前, 性質 (acid/neutral/alkali), とけている物, 固体か, 残る物, におい]
const SOLS = [
  ['salt', '食塩水', 'neutral', '食塩', true, '白い食塩のつぶ', 'なし'],
  ['soda', '炭酸水', 'acid', '二酸化炭素', false, '', 'なし（あわが出る）'],
  ['hcl', 'うすい塩酸', 'acid', '塩化水素', false, '', 'つんとしたにおい'],
  ['nh3', 'アンモニア水', 'alkali', 'アンモニア', false, '', 'つんとしたにおい'],
  ['lime', '石灰水', 'alkali', '消石灰（水酸化カルシウム）', true, '白い粉', 'なし'],
  ['naoh', '水酸化ナトリウム水溶液', 'alkali', '水酸化ナトリウム', true, '白い固体', 'なし'],
  ['baking', '重そう水', 'alkali', '重そう（炭酸水素ナトリウム）', true, '白い粉', 'なし'],
  ['vinegar', '酢', 'acid', '酢酸など', false, '', '酢のにおい'],
  ['water', '水（くらべる）', 'neutral', 'なし', false, '', 'なし'],
];
const sol = (id) => SOLS.find((s) => s[0] === id) || SOLS[0];
const MET = { al: ['アルミニウム', '#d9dee3', '白い粉（塩化アルミニウム）'], fe: ['鉄', '#6b7682', 'うすい黄色の粉（塩化鉄）'] };
const reacts = (m, s) => (s === 'hcl' ? true : s === 'naoh' ? m === 'al' : false);
const state = { mode: 'litmus', sol: 'hcl', metal: 'al', conc: 3, done: false, prog: 0, evapMetal: false, guess: null, t: 0 };
const lesson = { answer: 'show', lock: false };
const hidden = () => lesson.answer !== 'show' && !state.guess;
const NAME = { acid: '酸性', neutral: '中性', alkali: 'アルカリ性' };

function strip(c, x, y, w, h, col, label) { c.fillStyle = col; c.fillRect(x, y, w, h); c.strokeStyle = COLORS.ink; c.lineWidth = 1; c.strokeRect(x, y, w, h); c.fillStyle = COLORS.soft; c.font = `12px ${FONT}`; c.textAlign = 'center'; c.fillText(label, x + w / 2, y + h + 16); }
function draw() {
  const [c, W, H] = fit(), s = sol(state.sol), show = state.done && !hidden();
  c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, H);
  // ビーカー
  const bx = W * 0.08, bw = W * 0.22, bb = H * 0.85, bh = H * 0.5;
  c.fillStyle = s[0] === 'lime' ? 'rgba(220,235,245,0.7)' : 'rgba(170,210,240,0.45)'; c.fillRect(bx, bb - bh * 0.7, bw, bh * 0.7);
  c.strokeStyle = COLORS.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(bx, bb - bh); c.lineTo(bx, bb); c.lineTo(bx + bw, bb); c.lineTo(bx + bw, bb - bh); c.stroke();
  c.fillStyle = COLORS.ink; c.font = `700 13px ${FONT}`; c.textAlign = 'center'; c.fillText(s[1], bx + bw / 2, bb + 18);
  if (s[0] === 'soda') { c.strokeStyle = 'rgba(255,255,255,0.95)'; for (let k = 0; k < 8; k++) { const y = bb - ((state.t * 0.5 + k / 8) % 1) * bh * 0.7; c.beginPath(); c.arc(bx + 12 + ((k * 37) % 100) / 100 * (bw - 24), y, 3, 0, 7); c.stroke(); } }
  const x0 = W * 0.4;
  if (state.mode === 'litmus') {
    const blue = '#5b7fd6', red = '#d6626b', a = s[2];
    strip(c, x0, H * 0.2, 50, 130, show && a === 'acid' ? red : blue, '青色リトマス紙');
    strip(c, x0 + 110, H * 0.2, 50, 130, show && a === 'alkali' ? blue : red, '赤色リトマス紙');
    if (state.done) { c.fillStyle = 'rgba(170,210,240,0.8)'; [x0 + 25, x0 + 135].forEach((x) => { c.beginPath(); c.arc(x, H * 0.2 + 65, 10, 0, 7); c.fill(); }); }
    if (!state.done) { c.fillStyle = COLORS.soft; c.font = `13px ${FONT}`; c.textAlign = 'left'; c.fillText('「調べる」で、ガラス棒で液をつける', x0, H * 0.12); }
  } else if (state.mode === 'evap') {
    const cx = x0 + W * 0.18, cy = H * 0.45;
    c.fillStyle = '#eef1f4'; c.beginPath(); c.ellipse(cx, cy, 80, 22, 0, 0, Math.PI); c.fill(); c.strokeStyle = COLORS.ink; c.lineWidth = 2; c.beginPath(); c.ellipse(cx, cy, 80, 22, 0, 0, Math.PI); c.stroke(); c.beginPath(); c.moveTo(cx - 80, cy); c.lineTo(cx + 80, cy); c.stroke();
    c.fillStyle = '#5b6672'; c.fillRect(cx - 90, cy + 26, 180, 5); c.fillStyle = '#ff7a2f'; c.beginPath(); c.moveTo(cx - 12, H * 0.82); c.quadraticCurveTo(cx, H * 0.6, cx + 12, H * 0.82); c.fill();
    const left = 1 - state.prog;
    if (left > 0.02) { c.fillStyle = 'rgba(170,210,240,0.7)'; c.beginPath(); c.ellipse(cx, cy + 4, 70 * Math.sqrt(left), 12 * Math.sqrt(left), 0, 0, 7); c.fill(); }
    if (state.prog >= 1 && !hidden()) { if (s[4]) { c.fillStyle = '#fff'; c.strokeStyle = '#9aa5b1'; for (let k = 0; k < 26; k++) { c.beginPath(); c.arc(cx - 40 + ((k * 31) % 80), cy + 6 + ((k * 17) % 10), 2.5, 0, 7); c.fill(); c.stroke(); } c.fillStyle = COLORS.ink; c.font = `700 14px ${FONT}`; c.textAlign = 'center'; c.fillText(`${s[5]}が残った`, cx, cy - 34); } else { c.fillStyle = COLORS.ink; c.font = `700 14px ${FONT}`; c.textAlign = 'center'; c.fillText('何も残らない', cx, cy - 34); } }
  } else {
    const m = MET[state.metal], tx = x0 + 40, tb = H * 0.85, tw = 60, th = H * 0.6, r = reacts(state.metal, state.sol), go = state.done && r && !hidden();
    c.fillStyle = 'rgba(170,210,240,0.45)'; c.fillRect(tx, tb - th * 0.6, tw, th * 0.6);
    c.strokeStyle = COLORS.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(tx, tb - th); c.lineTo(tx, tb); c.lineTo(tx + tw, tb); c.lineTo(tx + tw, tb - th); c.stroke();
    if (state.done) {
      const left = go ? 1 - state.prog : 1;
      if (left > 0.01) { c.fillStyle = m[1]; if (state.metal === 'al') c.fillRect(tx + 12, tb - 18 * left - 4, tw - 24, 18 * left); else { c.strokeStyle = m[1]; c.lineWidth = 1; for (let k = 0; k < 30 * left; k++) { c.beginPath(); c.arc(tx + 15 + ((k * 13) % 30), tb - 10 - ((k * 7) % 12), 6, 0, 3); c.stroke(); } } }
      if (go && state.prog < 1) { c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 1.2; const n = Math.round(4 + state.conc * 2); for (let k = 0; k < n; k++) { const y = tb - 12 - ((state.t * (0.3 + state.conc * 0.08) + k / n) % 1) * th * 0.55; c.beginPath(); c.arc(tx + 10 + ((k * 41) % 100) / 100 * (tw - 20), y, 2.5, 0, 7); c.stroke(); } }
      if (go) { c.fillStyle = COLORS.ink; c.font = `700 13px ${FONT}`; c.textAlign = 'left'; c.fillText(state.prog >= 1 ? '金属がとけてなくなった' : 'あわを出してとける', tx + tw + 14, tb - th * 0.5); }
      else if (!hidden()) { c.fillStyle = COLORS.ink; c.font = `700 13px ${FONT}`; c.textAlign = 'left'; c.fillText('変化しない（とけない）', tx + tw + 14, tb - th * 0.5); }
    } else { c.fillStyle = COLORS.soft; c.font = `13px ${FONT}`; c.textAlign = 'left'; c.fillText(`「調べる」で${m[0]}を入れる`, tx + tw + 14, tb - th * 0.5); }
    if (state.evapMetal && go && state.prog >= 1) { const ex = W * 0.78, ey = H * 0.4; c.fillStyle = '#eef1f4'; c.beginPath(); c.ellipse(ex, ey, 60, 18, 0, 0, Math.PI); c.fill(); c.strokeStyle = COLORS.ink; c.beginPath(); c.ellipse(ex, ey, 60, 18, 0, 0, Math.PI); c.stroke(); c.fillStyle = state.metal === 'al' ? '#fff' : '#f3e2a0'; c.strokeStyle = '#9aa5b1'; for (let k = 0; k < 18; k++) { c.beginPath(); c.arc(ex - 30 + ((k * 31) % 60), ey + 6 + ((k * 17) % 8), 2.5, 0, 7); c.fill(); c.stroke(); } c.fillStyle = COLORS.ink; c.font = `12px ${FONT}`; c.textAlign = 'center'; c.fillText(m[2], ex, ey + 40); c.fillText('塩酸に入れても、あわを出さずにとける', ex, ey + 56); c.fillText('→ もとの金属とはちがう物', ex, ey + 72); }
  }
}
const redraw = redrawer(draw);

function key() {
  const s = sol(state.sol);
  if (state.mode === 'litmus') return s[2];
  if (state.mode === 'evap') return s[4] ? 'yes' : 'no';
  return reacts(state.metal, state.sol) ? 'yes' : 'no';
}
function update() {
  const m = state.mode, s = sol(state.sol);
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === m); b.disabled = lesson.lock && b.dataset.m !== m; });
  document.querySelectorAll('#metalSeg button').forEach((b) => b.classList.toggle('active', b.dataset.k === state.metal));
  $('metalCtl').hidden = m !== 'metal'; $('evapMetalBtn').hidden = m !== 'metal'; $('evapMetalBtn').disabled = !(state.done && state.prog >= 1 && reacts(state.metal, state.sol));
  $('solSel').value = state.sol; $('solSel').disabled = lesson.lock; $('cR').value = state.conc; $('cV').textContent = `${fmt(state.conc, 1)}%`;
  $('doBtn').disabled = state.done;
  const opts = m === 'litmus' ? [['acid', '青 → 赤（酸性）'], ['neutral', 'どちらも変わらない'], ['alkali', '赤 → 青（アルカリ性）']] : m === 'evap' ? [['yes', '何か残る'], ['no', '何も残らない']] : [['yes', 'とける'], ['no', 'とけない']];
  if ($('guess').dataset.m !== m) { $('guess').innerHTML = opts.map(([k, t]) => `<button class="btn" type="button" data-g="${k}">${t}</button>`).join('') + '<span class="result" id="guessRes"></span>'; $('guess').dataset.m = m; $('guess').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); })); }
  $('guessLabel').textContent = m === 'litmus' ? '予想：リトマス紙の色は？' : m === 'evap' ? '予想：蒸発させると？' : `予想：${MET[state.metal][0]}は${s[1]}にとける？`;
  const k = key();
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = state.guess ? (state.guess === k ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === k ? 'ok' : 'ng') : ''}`;
  let txt;
  if (m === 'litmus') txt = `${s[1]}は${NAME[s[2]]}`;
  else if (m === 'evap') txt = s[4] ? `${s[3]}（固体）がとけている → ${s[5]}が残る` : s[0] === 'water' ? '何もとけていない → 何も残らない' : s[0] === 'vinegar' ? '酢酸（液体）などがとけている。水といっしょに出ていき、ほとんど残らない' : `${s[3]}（気体）がとけている → 何も残らない`;
  else txt = reacts(state.metal, state.sol) ? `${MET[state.metal][0]}は${s[1]}にあわ（水素）を出してとける。こさ ${fmt(state.conc, 1)}% → とける速さ ${fmt(state.conc / 3, 2)} 倍（3% のときをもとに）` : `${MET[state.metal][0]}は${s[1]}にはとけない`;
  $('calc').innerHTML = `とけている物：${s[3]}　におい：${s[6]}<br><b></b>`;
  hideable($('calc').querySelector('b'), txt, hidden()); $('calc').querySelector('b').style.fontSize = '0.95rem';
  redraw();
}
let last = performance.now();
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; state.t += dt;
  if (state.done && state.prog < 1) { const sp = state.mode === 'evap' ? 0.25 : state.mode === 'metal' && reacts(state.metal, state.sol) ? 0.012 * state.conc : 0; if (sp) { state.prog = Math.min(1, state.prog + dt * sp); if (state.prog >= 1) update(); } }
  redraw(); requestAnimationFrame(tick);
}
requestAnimationFrame(tick);
SOLS.forEach(([id, n]) => { const o = document.createElement('option'); o.value = id; o.textContent = n; $('solSel').append(o); });
const reset = () => { state.done = false; state.prog = 0; state.evapMetal = false; state.guess = null; };
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; reset(); update(); }));
document.querySelectorAll('#metalSeg button').forEach((b) => b.addEventListener('click', () => { state.metal = b.dataset.k; reset(); update(); }));
$('solSel').addEventListener('change', (e) => { state.sol = e.target.value; reset(); update(); });
$('cR').addEventListener('input', (e) => { state.conc = Number(e.target.value); update(); });
$('doBtn').addEventListener('click', () => { state.done = true; state.prog = state.mode === 'litmus' ? 1 : 0; update(); });
$('resetBtn').addEventListener('click', () => { reset(); update(); });
$('evapMetalBtn').addEventListener('click', () => { state.evapMetal = true; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('aqueous-elem', (v, { entered }) => {
  if (entered) {
    if (['litmus', 'evap', 'metal'].includes(v.mode)) state.mode = v.mode;
    if (SOLS.some((s) => s[0] === v.sol)) state.sol = v.sol;
    if (MET[v.metal]) state.metal = v.metal;
    if (num(v.conc) !== null) state.conc = Math.max(0, Math.min(10, num(v.conc)));
    reset();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
