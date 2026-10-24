'use strict';

/*
 * 酸・アルカリと pH（中3 理1-(6) 酸・アルカリとイオン）
 * pH を無段階で変えると、BTB 液・フェノールフタレイン液・ムラサキキャベツ液の色、リトマス紙の色が変わる。
 * 酸性は H⁺（水素イオン）、アルカリ性は OH⁻（水酸化物イオン）が多い。pH が 1 小さくなると H⁺ は 10 倍。
 * 身近な水溶液の pH の例も選べる（値はめやす）。マグネシウムリボンを入れると、酸性の水溶液では水素が発生する。
 */

const { hideable, fmt, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);
const SOLS = [['', 'pH を自分で決める', null], ['hcl', 'うすい塩酸', 1], ['lemon', 'レモン果汁', 2.5], ['vinegar', '食酢', 3], ['soda', '炭酸水', 4.5], ['salt', '食塩水', 7], ['sugar', '砂糖水', 7], ['baking', '重曹水（炭酸水素ナトリウム）', 8.5], ['soap', 'せっけん水', 10], ['nh3', 'アンモニア水', 11.5], ['naoh', 'うすい水酸化ナトリウム水溶液', 13]];
const state = { sol: 'vinegar', ph: 3, guess: null };
const lesson = { answer: 'show', lock: false };

const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * Math.max(0, Math.min(1, t))));
const rgb = (c) => `rgb(${c.join(',')})`;
function ramp(stops, x) { for (let i = 1; i < stops.length; i++) if (x <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], (x - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0])); return stops[stops.length - 1][1]; }
const BTB = (p) => ramp([[0, [240, 200, 30]], [6, [240, 210, 40]], [6.8, [90, 170, 80]], [7.6, [60, 140, 190]], [14, [30, 80, 200]]], p);
const PP = (p) => ramp([[0, [255, 255, 255]], [8.2, [255, 255, 255]], [9.5, [240, 80, 170]], [12.5, [220, 30, 140]], [14, [240, 200, 225]]], p);
const CAB = (p) => ramp([[0, [210, 30, 50]], [3, [230, 70, 120]], [5, [170, 80, 170]], [7, [120, 80, 180]], [8.5, [60, 110, 200]], [10, [40, 160, 140]], [12, [120, 190, 60]], [14, [230, 210, 50]]], p);
const RED_L = (p) => (p > 8 ? [80, 110, 220] : [230, 110, 110]);
const BLUE_L = (p) => (p < 5 ? [230, 110, 110] : [80, 110, 220]);
const kind = (p) => (p < 7 - 1e-9 ? 'acid' : p > 7 + 1e-9 ? 'alk' : 'neutral');

const cv = $('ions'), ctx = cv.getContext('2d');
function drawIons() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  const c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, p = state.ph, hidden = lesson.answer !== 'show' && !state.guess;
  c.clearRect(0, 0, W, H);
  // H⁺ と OH⁻ の数（対数で見せる）。pH 7 で同じ数
  const nH = Math.max(0, Math.round(10 + (7 - p) * 3)), nOH = Math.max(0, Math.round(10 + (p - 7) * 3));
  const half = W / 2;
  c.font = `700 13px ${FONT}`; c.textAlign = 'left'; c.textBaseline = 'middle';
  c.fillStyle = '#d0402b'; c.fillText('H⁺（水素イオン）', 8, 14);
  c.fillStyle = '#1f7ad1'; c.fillText('OH⁻（水酸化物イオン）', half + 8, 14);
  if (hidden) { c.fillStyle = '#5b6672'; c.fillText('（予想すると表示）', 8, H / 2); return; }
  const dot = (x, y, col, t) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, 9, 0, Math.PI * 2); c.fill(); c.fillStyle = '#fff'; c.font = `700 9px ${FONT}`; c.textAlign = 'center'; c.fillText(t, x, y + 0.5); };
  const cols = Math.floor((half - 20) / 22);
  for (let i = 0; i < Math.min(nH, 60); i++) dot(18 + (i % cols) * 22, 36 + Math.floor(i / cols) * 22, '#d0402b', 'H⁺');
  for (let i = 0; i < Math.min(nOH, 60); i++) dot(half + 18 + (i % cols) * 22, 36 + Math.floor(i / cols) * 22, '#1f7ad1', 'OH⁻');
  c.fillStyle = '#5b6672'; c.font = `11px ${FONT}`; c.textAlign = 'right'; c.fillText('（数は H⁺ の量の 10 の何乗かを表すめやす）', W - 6, H - 8);
}

function update() {
  const p = state.ph, hidden = lesson.answer !== 'show' && !state.guess;
  $('solSel').value = state.sol; $('solSel').disabled = lesson.lock;
  $('phR').value = p; $('phR').disabled = lesson.lock || state.sol !== '';
  $('phV').textContent = lesson.answer !== 'show' && !state.guess && state.sol ? '？' : fmt(p, 1);
  const items = [['BTB 液', BTB(p), 'tube'], ['フェノールフタレイン液', PP(p), 'tube'], ['ムラサキキャベツ液', CAB(p), 'tube'], ['赤色リトマス紙', RED_L(p), 'paper', [230, 110, 110]], ['青色リトマス紙', BLUE_L(p), 'paper', [80, 110, 220]]];
  $('tubes').innerHTML = items.map(([n, col, t, base]) => `<div><div class="${t}" ${t === 'paper' ? `style="background:${rgb(base)}"` : ''}><i style="background:${rgb(col)}"></i></div><div style="margin-top:4px">${n}</div></div>`).join('');
  $('phMark').style.left = `${(p / 14) * 100}%`;
  $('phMark').hidden = hidden;
  const K = { acid: '酸性', neutral: '中性', alk: 'アルカリ性' }[kind(p)];
  const mg = p < 6 ? 'マグネシウムリボンを入れると、水素が発生する' : 'マグネシウムリボンを入れても、気体はほとんど発生しない';
  $('info').innerHTML = `<b></b><br><span id="mg"></span><br><small ${hidden ? 'hidden' : ''}>pH が 1 小さいと H⁺ の量は 10 倍。pH ${fmt(p, 1)} は pH 7 の ${p < 7 ? `${fmt(10 ** (7 - p), 0)} 倍の H⁺` : p > 7 ? `${fmt(10 ** (p - 7), 0)} 倍の OH⁻` : '同じ量'}</small>`;
  hideable($('info').querySelector('b'), `${K}（pH ${fmt(p, 1)}）`, hidden);
  hideable($('mg'), mg, hidden);
  $('info').querySelector('b').style.fontSize = '1.05rem';
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = state.guess ? (state.guess === kind(p) ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === kind(p) ? 'ok' : 'ng') : ''}`;
  drawIons();
}
for (const [k, n] of SOLS) { const o = document.createElement('option'); o.value = k; o.textContent = n; $('solSel').append(o); }
$('solSel').addEventListener('change', (e) => { state.sol = e.target.value; const s = SOLS.find((x) => x[0] === state.sol); if (s[2] !== null) state.ph = s[2]; state.guess = null; update(); });
$('phR').addEventListener('input', (e) => { state.ph = Number(e.target.value); update(); });
document.querySelectorAll('#guess button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
new ResizeObserver(drawIons).observe(document.querySelector('.sim'));
update();

window.Steps.init('acid-alkali-ph', (v, { entered }) => {
  if (entered) {
    if (v.sol !== undefined && v.sol !== '' && SOLS.some((s) => s[0] === v.sol)) { state.sol = v.sol; const s = SOLS.find((x) => x[0] === v.sol); if (s[2] !== null) state.ph = s[2]; }
    if (v.sol === 'free') state.sol = '';
    state.guess = null;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
