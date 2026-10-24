'use strict';

/*
 * 示相化石と示準化石・地質年代（中1 理2-(2) 地層の重なりと過去の様子）
 * 示相化石：限られた環境にすんでいた生物の化石で、地層ができた当時の環境がわかる（サンゴ → あたたかくて浅い海 など）。
 * 示準化石：短い期間に広い範囲で栄えた生物の化石で、地層ができた時代がわかる（三葉虫 → 古生代 など）。
 * 年代のスライダーを動かすと、その時代の名前と栄えていた生物がわかる。地層の化石から時代と環境を読みとる問題もある。
 */

const { hideable, fmt, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);
const ERAS = [['古生代', 541, 252, '#9ab36a'], ['中生代', 252, 66, '#7fb2e5'], ['新生代', 66, 0, '#e8b86a']];
// [名前, 絵文字, 種類, 時代（百万年前の範囲）または環境]
const FOSSILS = [
  ['三葉虫', '🪲', 'index', [520, 252], '海にすんでいた節足動物'],
  ['フズリナ', '🌾', 'index', [340, 252], '海にすんでいた小さな生物（石灰岩にふくまれる）'],
  ['アンモナイト', '🐚', 'index', [240, 66], '海にすんでいた、からをもつ生物'],
  ['恐竜', '🦖', 'index', [230, 66], '陸上にすんでいたは虫類'],
  ['ビカリア', '🐌', 'index', [23, 5], '河口付近にすんでいた巻き貝'],
  ['ナウマンゾウ', '🐘', 'index', [0.4, 0.02], '日本にもいたゾウ'],
  ['サンゴ', '🪸', 'phase', 'あたたかくて浅い海', '今もあたたかくて浅い海にすむ'],
  ['アサリ・ハマグリ', '🦪', 'phase', '浅い海（海岸付近）', '今も浅い海にすむ'],
  ['シジミ', '🫘', 'phase', '湖や河口（海水と淡水がまじる所）', '今も湖や河口にすむ'],
  ['ブナの葉', '🍂', 'phase', 'やや寒い気候の陸地', '今もやや寒い所に生える'],
];
const state = { y: 300, sel: 0, guess: null, q: [0, 7, 2] };
const lesson = { answer: 'show', lock: false };
const eraOf = (m) => ERAS.find(([, a, b]) => m <= a && m >= b) || ERAS[2];

const cv = $('time'), ctx = cv.getContext('2d');
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  const c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, X = (m) => 20 + (1 - m / 541) * (W - 40);
  c.clearRect(0, 0, W, H);
  ERAS.forEach(([n, a, b, col]) => { c.fillStyle = col; c.fillRect(X(a), H * 0.3, X(b) - X(a), H * 0.22); c.fillStyle = '#1f2933'; c.font = `700 14px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, (X(a) + X(b)) / 2, H * 0.41); });
  c.fillStyle = '#5b6672'; c.font = `11px ${FONT}`; for (const m of [541, 400, 252, 150, 66, 0]) { c.fillText(m >= 100 ? `${fmt(m / 100, 2)}億年前` : `${m === 0 ? '現在' : `${m}00万年前`.replace('6600万', '6600万')}`, X(m), H * 0.6); }
  // 示準化石が生きていた期間
  FOSSILS.filter((f) => f[2] === 'index').forEach((f, i) => {
    const [a, b] = f[3], y = H * 0.68 + (i % 3) * 18 + Math.floor(i / 3) * 0;
    const sel = FOSSILS.indexOf(f) === state.sel, show = lesson.answer === 'show' || sel && state.guess;
    if (!show && !sel) return;
    c.fillStyle = sel ? '#d0402b' : 'rgba(31,41,51,0.5)'; c.fillRect(X(a), y, Math.max(4, X(b) - X(a)), 6);
    c.font = `${sel ? 700 : 400} 11px ${FONT}`; c.textAlign = 'left'; c.fillText(f[0], X(b) + 6, y + 3);
  });
  // 年代の針
  const x = X(state.y);
  c.strokeStyle = '#1f2933'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, H * 0.12); c.lineTo(x, H * 0.56); c.stroke();
  c.fillStyle = '#1f2933'; c.font = `700 13px ${FONT}`; c.textAlign = 'center'; c.fillText(`${eraOf(state.y)[0]}`, x, H * 0.08);
  c.fillStyle = '#5b6672'; c.font = `11px ${FONT}`; c.textAlign = 'right'; c.fillText('（新生代・中生代はとても短いので、横の長さは時間に比例）', W - 4, H - 6);
}
function update() {
  const hidden = lesson.answer !== 'show' && !state.guess, f = FOSSILS[state.sel];
  $('yR').value = state.y; $('yV').textContent = state.y >= 100 ? `${fmt(state.y / 100, 2)} 億年前` : `${state.y * 100} 万年前`;
  $('cards').innerHTML = FOSSILS.map((x, i) => `<button class="btn" type="button" data-i="${i}" aria-pressed="${i === state.sel}">${x[1]} ${x[0]}</button>`).join('');
  $('cards').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { state.sel = Number(b.dataset.i); state.guess = null; update(); }));
  const alive = FOSSILS.filter((x) => x[2] === 'index' && state.y <= x[3][0] && state.y >= x[3][1]).map((x) => x[0]);
  $('info').innerHTML = `<b style="font-size:1.15rem;color:inherit">${f[1]} ${f[0]}</b><br>${f[4]}<br><small>${eraOf(state.y)[0]}（スライダーの年代）に栄えていた示準化石の生物：${alive.join('・') || 'なし'}</small>`;
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = state.guess ? (state.guess === f[2] ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === f[2] ? 'ok' : 'ng') : ''}`;
  $('ans').innerHTML = '<b></b>';
  hideable($('ans').querySelector('b'), f[2] === 'index' ? `示準化石：この化石をふくむ地層は ${eraOf((f[3][0] + f[3][1]) / 2)[0]} にできた（約 ${f[3][0] >= 100 ? `${fmt(f[3][0] / 100, 1)}億` : `${fmt(f[3][0] * 100, 0)}万`}〜${f[3][1] >= 100 ? `${fmt(f[3][1] / 100, 1)}億` : `${fmt(f[3][1] * 100, 0)}万`}年前）` : `示相化石：この化石をふくむ地層は「${f[3]}」でできた`, hidden);
  $('ans').querySelector('b').style.fontSize = '0.92rem';
  // 地層の問題
  const L = state.q.map((i) => FOSSILS[i]);
  $('quiz').innerHTML = `3つの層が重なっていて、化石が見つかった（下の層ほど古い）：<br>${L.map((x, i) => `${['いちばん下', 'まん中', 'いちばん上'][i]}の層：${x[1]} ${x[0]}`).reverse().join('<br>')}<br>→ <span id="qa"></span>`;
  const idx = L.filter((x) => x[2] === 'index').map((x) => eraOf((x[3][0] + x[3][1]) / 2)[0]), env = L.filter((x) => x[2] === 'phase').map((x) => x[3]);
  hideable($('qa'), `時代：${[...new Set(idx)].join('→') || 'この化石からはわからない'}、環境：${env.join('・') || 'この化石からはわからない'}`, lesson.answer !== 'show');
  draw();
}
$('yR').addEventListener('input', (e) => { state.y = Number(e.target.value); update(); });
document.querySelectorAll('#guess button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
$('newQ').addEventListener('click', () => {
  const idx = FOSSILS.map((_, i) => i);
  const q = [0, 1, 2].map(() => idx.splice(Math.floor(Math.random() * idx.length), 1)[0]);
  // 示準化石は、古いものほど下の層になるように並べかえる
  const pos = q.map((i, k) => (FOSSILS[i][2] === 'index' ? k : -1)).filter((k) => k >= 0);
  const sorted = pos.map((k) => q[k]).sort((a, b) => FOSSILS[b][3][0] - FOSSILS[a][3][0]);
  pos.forEach((k, j) => { q[k] = sorted[j]; });
  state.q = q; update();
});
new ResizeObserver(draw).observe(document.querySelector('.sim'));
update();

window.Steps.init('fossils', (v, { entered }) => {
  if (entered) { if (v.fossil) { const i = FOSSILS.findIndex((x) => x[0] === v.fossil); if (i >= 0) state.sel = i; } state.guess = null; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
