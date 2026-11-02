'use strict';

/*
 * 発芽と成長の条件（小5 理科 植物の発芽、成長、結実）
 * 発芽：水・空気があり、温度が 5〜40℃ のとき。発芽までの日数 ＝ 3 ÷ g(温度)、g ＝ e^(−((温度 − 25) ÷ 10)²)（g が 0.15 未満なら発芽しない）。
 *   光・肥料は発芽に関係しない。
 * 成長（発芽したなえから）：高さ・葉の数のふえ方 ＝ 基本 ×（日光あり 1、なし 0.6）×（肥料あり 1、なし 0.55）。
 *   日光がないと、くきが細く葉が黄色くなる。水がないとしおれる。
 */

const { hideable, COLORS, FONT, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const cv = $('scene');
const fit = () => { const c = cv.getContext('2d'), r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, r.width, r.height); return [c, r.width, r.height]; };
const KEYS = [['water', '水'], ['air', '空気'], ['temp', '温度'], ['light', '日光'], ['fert', '肥料']];
const base = () => ({ water: true, air: true, temp: 22, light: true, fert: false });
const state = { mode: 'germ', day: 0, A: base(), B: { ...base(), water: false }, play: false, guess: null };
const lesson = { answer: 'show', lock: false };
const hidden = () => lesson.answer !== 'show' && !state.guess;
const g = (T) => Math.exp(-(((T - 25) / 10) ** 2));
function germDay(p) { if (!p.water || !p.air || p.temp < 5 || p.temp > 40 || g(p.temp) < 0.15) return null; return 3 / g(p.temp); }
// 成長：高さ（cm）と葉の数・葉の色
function growth(p, day) {
  if (state.mode === 'germ') { const d0 = germDay(p); if (d0 === null || day < d0) return null; const t = day - d0; return { h: Math.min(12, t * 1.6), leaves: t > 2 ? 2 : 0, green: p.light ? 1 : 0.15, thin: !p.light, wilt: false }; }
  if (!p.water) return { h: 6, leaves: 2, green: 0.6, thin: false, wilt: Math.min(1, day / 4) };
  const rate = (p.light ? 1 : 0.6) * (p.fert ? 1 : 0.55) * (p.temp < 10 ? 0.2 : p.temp > 35 ? 0.4 : 1);
  return { h: 6 + day * 2.2 * rate * (p.light ? 1 : 1.5), leaves: 2 + Math.floor(day * 0.9 * rate), green: p.light ? 1 : Math.max(0.15, 1 - day * 0.12), thin: !p.light, wilt: false };
}
function drawPot(c, x, y, w, p, name) {
  const show = !hidden(), gr = show ? growth(p, state.day) : null;
  // 入れ物
  if (state.mode === 'germ') {
    c.fillStyle = p.air ? (p.water ? 'rgba(31,122,209,0.25)' : '#f4efe1') : 'rgba(31,122,209,0.55)';
    const lvl = p.air ? 0.2 : 0.9; c.fillRect(x - w / 2, y - 120 * lvl, w, 120 * lvl);
    c.strokeStyle = COLORS.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(x - w / 2, y - 130); c.lineTo(x - w / 2, y); c.lineTo(x + w / 2, y); c.lineTo(x + w / 2, y - 130); c.stroke();
    c.fillStyle = '#fffdf4'; c.fillRect(x - w / 2 + 3, y - 22, w - 6, 8); // だっし綿
    // 種子
    const sy = p.air ? y - 30 : y - 26; c.fillStyle = '#b8794a'; c.beginPath(); c.ellipse(x, sy, 12, 8, 0, 0, 7); c.fill();
    if (gr) { const top = sy - 10 - gr.h * 6, col = `rgb(${Math.round(200 - 140 * gr.green)},${Math.round(180 + 10 * gr.green)},${Math.round(90 - 40 * gr.green)})`; c.strokeStyle = col; c.lineWidth = gr.thin ? 2 : 4; c.beginPath(); c.moveTo(x, sy); c.quadraticCurveTo(x + 6, (sy + top) / 2, x, top); c.stroke(); c.strokeStyle = '#e8e2d0'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, sy + 4); c.lineTo(x - 6, sy + 16); c.moveTo(x, sy + 4); c.lineTo(x + 5, sy + 18); c.stroke(); if (gr.leaves) { c.fillStyle = col; c.beginPath(); c.ellipse(x - 10, top, 10, 5, -0.4, 0, 7); c.fill(); c.beginPath(); c.ellipse(x + 10, top, 10, 5, 0.4, 0, 7); c.fill(); } }
  } else {
    c.fillStyle = '#b5652d'; c.beginPath(); c.moveTo(x - w / 2, y - 40); c.lineTo(x + w / 2, y - 40); c.lineTo(x + w / 2 - 10, y); c.lineTo(x - w / 2 + 10, y); c.fill(); c.fillStyle = '#6b4a2b'; c.fillRect(x - w / 2, y - 44, w, 6);
    if (gr) {
      const sy = y - 44, top = sy - gr.h * 5, col = `rgb(${Math.round(200 - 150 * gr.green)},${Math.round(180 + 10 * gr.green)},${Math.round(90 - 50 * gr.green)})`, droop = gr.wilt * 0.9;
      c.strokeStyle = col; c.lineWidth = gr.thin ? 2.5 : 5; c.beginPath(); c.moveTo(x, sy); c.quadraticCurveTo(x + droop * 30, (sy + top) / 2, x + droop * 40, top + droop * 30); c.stroke();
      for (let k = 0; k < gr.leaves; k++) { const t = (k + 1) / (gr.leaves + 1), lx = x + droop * 40 * t, ly = sy + (top + droop * 30 - sy) * t, s = gr.thin ? 0.6 : 1, dir = k % 2 ? 1 : -1; c.fillStyle = col; c.beginPath(); c.ellipse(lx + dir * 12 * s, ly + droop * 10, 13 * s, 6 * s, dir * (0.5 + droop), 0, 7); c.fill(); }
    }
    if (!p.light) { c.fillStyle = 'rgba(40,40,40,0.25)'; c.fillRect(x - w / 2 - 14, 30, w + 28, y - 26); }
  }
  c.fillStyle = COLORS.ink; c.font = `700 16px ${FONT}`; c.textAlign = 'center'; c.fillText(name, x, 24);
  if (!show) { c.fillStyle = COLORS.soft; c.font = `700 22px ${FONT}`; c.fillText('？', x, y - 70); }
}
function draw() { const [c, W, H] = fit(); c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, H); drawPot(c, W * 0.28, H * 0.92, W * 0.22, state.A, 'A'); drawPot(c, W * 0.72, H * 0.92, W * 0.22, state.B, 'B'); c.fillStyle = COLORS.soft; c.font = `13px ${FONT}`; c.textAlign = 'center'; c.fillText(`${fmt(state.day, 1)} 日目`, W / 2, 24); }
const redraw = redrawer(draw);

function condRow([k, n]) {
  const cell = (s) => k === 'temp'
    ? `<input type="range" min="0" max="40" step="1" data-snap="5,22" data-s="${s}" data-k="temp" value="${state[s].temp}" aria-label="${s} の温度"><span>${fmt(state[s].temp, 0)}℃</span>`
    : `<label class="check"><input type="checkbox" data-s="${s}" data-k="${k}" ${state[s][k] ? 'checked' : ''}>${k === 'air' ? (state[s][k] ? 'ふれる' : '水にしずめる') : state[s][k] ? 'あり' : 'なし'}</label>`;
  const diff = state.A[k] !== state.B[k] ? ' diff' : '';
  return `<span class="${diff.trim()}">${n}</span><span class="${diff.trim()}">${cell('A')}</span><span class="${diff.trim()}">${cell('B')}</span>`;
}
function buildConds() {
  const keys = KEYS.filter(([k]) => state.mode === 'germ' || k !== 'air');
  $('conds').innerHTML = '<span></span><span class="h">A</span><span class="h">B</span>' + keys.map(condRow).join('');
  $('conds').querySelectorAll('input').forEach((el) => {
    el.disabled = lesson.lock;
    el.addEventListener(el.type === 'range' ? 'input' : 'change', () => { const s = el.dataset.s, k = el.dataset.k; state[s][k] = el.type === 'range' ? Math.round(Number(el.value)) : el.checked; state.guess = null; if (el.type === 'range') { el.nextElementSibling.textContent = `${state[s][k]}℃`; refresh(); } else { buildConds(); refresh(); } });
  });
}
function answerKey() {
  if (state.mode === 'germ') { const a = germDay(state.A) !== null, b = germDay(state.B) !== null; return a && b ? 'both' : a ? 'A' : b ? 'B' : 'none'; }
  const ga = growth(state.A, 14), gb = growth(state.B, 14), sa = ga.h * ga.green + ga.leaves * 3 - ga.wilt * 40, sb = gb.h * gb.green + gb.leaves * 3 - gb.wilt * 40;
  return Math.abs(sa - sb) < 1 ? 'same' : sa > sb ? 'A' : 'B';
}
function refresh() {
  const m = state.mode;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === m); b.disabled = lesson.lock && b.dataset.m !== m; });
  $('dR').value = state.day; $('dV').textContent = `${fmt(state.day, 1)} 日`; $('playBtn').textContent = state.play ? '⏸ 止める' : '▶ 日にちを進める';
  const n = KEYS.filter(([k]) => (m === 'germ' || k !== 'air') && state.A[k] !== state.B[k]).length;
  $('warn').textContent = n === 0 ? 'A と B の条件が同じ。調べたい条件を 1 つだけ変えよう。' : n >= 2 ? `⚠ ちがう条件が ${n} つある。どの条件のせいかわからなくなる。` : `ちがう条件は 1 つ（${KEYS.find(([k]) => state.A[k] !== state.B[k])[1]}）。`;
  const opts = m === 'germ' ? [['both', '両方発芽する'], ['A', 'A だけ'], ['B', 'B だけ'], ['none', 'どちらもしない']] : [['A', 'A がよく育つ'], ['B', 'B がよく育つ'], ['same', '同じ']];
  if ($('guess').dataset.m !== m) { $('guess').innerHTML = opts.map(([k, t]) => `<button class="btn" type="button" data-g="${k}">${t}</button>`).join('') + '<span class="result" id="guessRes"></span>'; $('guess').dataset.m = m; $('guess').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; refresh(); })); }
  $('guessLabel').textContent = m === 'germ' ? '予想：発芽するのは？' : '予想：2 週間後、よく育っているのは？';
  const key = answerKey();
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = state.guess ? (state.guess === key ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === key ? 'ok' : 'ng') : ''}`;
  const desc = (p) => { if (m === 'germ') { const d = germDay(p); if (d === null) return !p.water ? '水がないので発芽しない' : !p.air ? '空気がないので発芽しない' : '温度が合わないので発芽しない'; return `約 ${fmt(d, 1)} 日で発芽`; } const gr = growth(p, state.day); return gr.wilt > 0 ? 'しおれる' : `高さ約 ${fmt(gr.h, 0)} cm、葉 ${gr.leaves} 枚${p.light ? '' : '、くきが細く葉が黄色い'}`; };
  $('calc').innerHTML = 'A：<b></b><br>B：<span></span>';
  hideable($('calc').querySelector('b'), desc(state.A), hidden()); hideable($('calc').querySelector('span'), desc(state.B), hidden());
  redraw();
}
let last = performance.now();
function tick(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (state.play) { state.day = Math.min(14, state.day + dt * 1.5); if (state.day >= 14) state.play = false; refresh(); } requestAnimationFrame(tick); }
requestAnimationFrame(tick);
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.day = 0; state.guess = null; buildConds(); refresh(); }));
$('dR').addEventListener('input', (e) => { state.day = Number(e.target.value); refresh(); });
$('playBtn').addEventListener('click', () => { state.play = !state.play; if (state.play && state.day >= 14) state.day = 0; refresh(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
buildConds();
refresh();

const PRESET = {
  water: ['germ', { water: false }], air: ['germ', { air: false }], temp: ['germ', { temp: 5 }], light: ['germ', { light: false }],
  growLight: ['grow', { light: false }], growFert: ['grow', { fert: false }],
};
window.Steps.init('germination', (v, { entered }) => {
  if (entered) {
    if (PRESET[v.compare]) { const [m, diff] = PRESET[v.compare]; state.mode = m; state.A = { ...base(), fert: m === 'grow' }; state.B = { ...state.A, ...diff }; state.day = 0; }
    else if (['germ', 'grow'].includes(v.mode)) state.mode = v.mode;
    if (num(v.day) !== null) state.day = Math.max(0, Math.min(14, num(v.day)));
    state.play = false; state.guess = null;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  buildConds();
  refresh();
});
