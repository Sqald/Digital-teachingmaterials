'use strict';

/*
 * 電解質と電離（中3 理1-(6) 化学変化とイオン）
 * 水にとかすと陽イオンと陰イオンに分かれる（電離する）物質を電解質といい、その水溶液には電流が流れる。
 * 砂糖やエタノールは電離しない（非電解質）。電圧をかけると、陽イオンは −極へ、陰イオンは ＋極へ動く。
 * 塩化銅水溶液の電気分解：−極に銅（Cu²⁺ ＋ 2e⁻ → Cu）、＋極に塩素（2Cl⁻ → Cl₂ ＋ 2e⁻）。流した電気の量から銅の質量を計算する。
 */

const { hideable, fmt, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);
const F = 96500;
const SOLS = {
  nacl: { name: '食塩水（塩化ナトリウム）', ions: [['Na⁺', 1, '#9b59b6'], ['Cl⁻', -1, '#23885b']], eq: 'NaCl → Na⁺ ＋ Cl⁻' },
  hcl: { name: 'うすい塩酸（塩化水素）', ions: [['H⁺', 1, '#d0402b'], ['Cl⁻', -1, '#23885b']], eq: 'HCl → H⁺ ＋ Cl⁻' },
  naoh: { name: '水酸化ナトリウム水溶液', ions: [['Na⁺', 1, '#9b59b6'], ['OH⁻', -1, '#1f7ad1']], eq: 'NaOH → Na⁺ ＋ OH⁻' },
  cucl2: { name: '塩化銅水溶液', ions: [['Cu²⁺', 2, '#1f8fbf'], ['Cl⁻', -1, '#23885b'], ['Cl⁻', -1, '#23885b']], eq: 'CuCl₂ → Cu²⁺ ＋ 2Cl⁻' },
  sugar: { name: '砂糖水', mol: ['砂糖', '#e2b04a'], eq: '電離しない（分子のまま）' },
  eth: { name: 'エタノール水溶液', mol: ['エタノール', '#e2703a'], eq: '電離しない（分子のまま）' },
  pure: { name: '精製水', mol: null, eq: '水はほとんど電離しない' },
};
const state = { mode: 'conduct', sol: 'nacl', pow: false, ions: true, I: 0.5, q: 0, guess: null };
const lesson = { answer: 'show', lock: false };
let parts = [];
function makeParts() {
  const s = state.mode === 'cucl2' ? SOLS.cucl2 : SOLS[state.sol];
  parts = [];
  for (let k = 0; k < 9; k++) {
    if (s.ions) for (const [n, z, col] of s.ions) parts.push({ n, z, col, x: Math.random(), y: Math.random(), dead: false });
    else if (s.mol) parts.push({ n: s.mol[0], z: 0, col: s.mol[1], x: Math.random(), y: Math.random(), dead: false });
  }
}
makeParts();
const isElec = () => (state.mode === 'cucl2' ? true : !!SOLS[state.sol].ions);

const cv = $('scene'), ctx = cv.getContext('2d');
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  const c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, hidden = lesson.answer !== 'show' && !state.guess;
  c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, H);
  const bx0 = W * 0.18, bx1 = W * 0.82, by0 = H * 0.3, by1 = H * 0.92;
  const cuc = state.mode === 'cucl2';
  c.fillStyle = cuc ? `rgba(80,170,210,${Math.max(0.08, 0.35 - state.q * 0.00002)})` : 'rgba(31,122,209,0.1)'; c.fillRect(bx0, by0 + 20, bx1 - bx0, by1 - by0 - 20);
  c.strokeStyle = '#1f2933'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(bx0, by0); c.lineTo(bx0, by1); c.lineTo(bx1, by1); c.lineTo(bx1, by0); c.stroke();
  // 電極
  const ex0 = W * 0.3, ex1 = W * 0.7;
  c.fillStyle = '#3a3a3a'; c.fillRect(ex0 - 6, by0 - 30, 12, by1 - by0 - 10); c.fillRect(ex1 - 6, by0 - 30, 12, by1 - by0 - 10);
  if (cuc && state.q > 0) { c.fillStyle = '#c87533'; const th = Math.min(6, state.q / 200); c.fillRect(ex0 - 6 - th, by0 + 20, 12 + 2 * th, by1 - by0 - 30); }
  c.fillStyle = '#1f2933'; c.font = `700 14px ${FONT}`; c.textAlign = 'center';
  c.fillText('−極（陰極）', ex0, by0 - 40); c.fillText('＋極（陽極）', ex1, by0 - 40);
  // 回路と豆電球（LED）
  const on = state.pow && isElec();
  c.strokeStyle = '#5b6672'; c.lineWidth = 2; c.beginPath(); c.moveTo(ex0, by0 - 30); c.lineTo(ex0, H * 0.06); c.lineTo(ex1, H * 0.06); c.lineTo(ex1, by0 - 30); c.stroke();
  c.fillStyle = on ? '#ffe14d' : '#eee'; c.beginPath(); c.arc(W * 0.42, H * 0.06, 12, 0, Math.PI * 2); c.fill(); c.stroke();
  if (on) { c.strokeStyle = 'rgba(255,200,0,0.6)'; for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; c.beginPath(); c.moveTo(W * 0.42 + Math.cos(a) * 15, H * 0.06 + Math.sin(a) * 15); c.lineTo(W * 0.42 + Math.cos(a) * 22, H * 0.06 + Math.sin(a) * 22); c.stroke(); } }
  c.fillStyle = '#1f2933'; c.fillRect(W * 0.56, H * 0.06 - 10, 3, 20); c.fillRect(W * 0.58, H * 0.06 - 6, 3, 12);
  c.font = `11px ${FONT}`; c.fillText('電源', W * 0.575, H * 0.06 + 18);
  // つぶ
  if (state.ions) parts.forEach((p) => {
    if (p.dead) return;
    const x = bx0 + 14 + p.x * (bx1 - bx0 - 28), y = by0 + 34 + p.y * (by1 - by0 - 48);
    c.fillStyle = p.col; c.beginPath(); c.arc(x, y, p.z ? 13 : 15, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#fff'; c.font = `700 ${p.z ? 11 : 9}px ${FONT}`; c.fillText(p.n, x, y + 1);
  });
  if (cuc && state.pow && state.q > 0) { c.fillStyle = 'rgba(200,240,120,0.9)'; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(ex1 + (Math.random() - 0.5) * 16, by0 + 30 + Math.random() * (by1 - by0 - 40), 3, 0, Math.PI * 2); c.fill(); } }
  if (!hidden && state.pow) { c.fillStyle = on ? '#23885b' : '#b4471a'; c.font = `700 16px ${FONT}`; c.fillText(on ? '電流が流れる' : '電流が流れない', W / 2, H * 0.2); }
}

function update() {
  const hidden = lesson.answer !== 'show', m = state.mode, s = SOLS[state.sol];
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === m); b.disabled = lesson.lock && b.dataset.m !== m; });
  $('condCtl').hidden = m !== 'conduct'; $('cuCtl').hidden = m !== 'cucl2';
  $('solSel').value = state.sol; $('solSel').disabled = lesson.lock;
  $('powChk').checked = state.pow; $('ionChk').checked = state.ions;
  $('iR').value = state.I; $('iV').textContent = `${fmt(state.I, 1)} A`;
  const opts = m === 'conduct' ? [['yes', '流れる'], ['no', '流れない']] : [['cu', '−極に銅'], ['cl', '−極に塩素']];
  if ($('guess').dataset.m !== m) {
    $('guess').innerHTML = opts.map(([k, n]) => `<button class="btn" type="button" data-g="${k}">${n}</button>`).join('') + '<span class="result" id="guessRes"></span>';
    $('guess').dataset.m = m;
    $('guess').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
  }
  const key = m === 'conduct' ? (isElec() ? 'yes' : 'no') : 'cu';
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = state.guess ? (state.guess === key ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === key ? 'ok' : 'ng') : ''}`;
  const txt = m === 'conduct'
    ? (isElec() ? `電解質：${s.eq}。イオンが電気を運ぶので電流が流れる` : `非電解質：${s.eq}。イオンがないので電流は流れない`)
    : '陽イオンの Cu²⁺ は −極で電子を受けとって銅に、陰イオンの Cl⁻ は ＋極で電子をわたして塩素になる。水溶液の青色がうすくなる';
  $('info').innerHTML = '<b></b>';
  hideable($('info').querySelector('b'), txt, hidden && !state.guess);
  $('info').querySelector('b').style.fontSize = '0.95rem';
  if (m === 'cucl2') {
    const n = state.q / F;
    $('cuCalc').innerHTML = `流した電気の量：${fmt(state.q, 0)} C（${fmt(state.I, 1)} A で ${fmt(state.q / state.I / 60, 1)} 分）<br>−極についた銅：<b></b><br>＋極で発生した塩素：<b></b><br><small>（原子量 Cu ＝ 64。電子 2 個で銅原子 1 個）</small>`;
    const bs = $('cuCalc').querySelectorAll('b');
    hideable(bs[0], `${fmt((n / 2) * 64, 3)} g`, hidden); hideable(bs[1], `約 ${fmt((n / 2) * 24000, 1)} mL（水に少しとける・赤インクの色を消す）`, hidden);
    bs.forEach((b) => { b.style.fontSize = '1rem'; });
  }
  draw();
}
let last = performance.now();
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const field = state.pow && isElec();
  parts.forEach((p) => {
    if (p.dead) return;
    p.x += (Math.random() - 0.5) * 0.02; p.y += (Math.random() - 0.5) * 0.02;
    if (field && p.z) p.x += -Math.sign(p.z) * dt * 0.12;
    p.x = Math.max(0.04, Math.min(0.96, p.x)); p.y = Math.max(0, Math.min(1, p.y));
    // 塩化銅：電極に着いたイオンは銅・塩素になる
    if (state.mode === 'cucl2' && field && ((p.z > 0 && p.x < 0.2) || (p.z < 0 && p.x > 0.8))) { p.dead = true; setTimeout(() => { p.dead = false; p.x = Math.random() * 0.6 + 0.2; p.y = Math.random(); }, 1500); }
  });
  if (state.mode === 'cucl2' && state.pow) state.q += state.I * dt * 60;
  if (state.mode === 'cucl2' && state.pow) update(); else draw();
  requestAnimationFrame(tick);
}
for (const [k, s] of Object.entries(SOLS)) { const o = document.createElement('option'); o.value = k; o.textContent = s.name; $('solSel').append(o); }
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.guess = null; state.q = 0; makeParts(); update(); }));
$('solSel').addEventListener('change', (e) => { state.sol = e.target.value; state.guess = null; makeParts(); update(); });
$('powChk').addEventListener('change', (e) => { state.pow = e.target.checked; update(); });
$('ionChk').addEventListener('change', (e) => { state.ions = e.target.checked; update(); });
$('iR').addEventListener('input', (e) => { state.I = Number(e.target.value); update(); });
new ResizeObserver(draw).observe(document.querySelector('.sim'));
update();
requestAnimationFrame(tick);

window.Steps.init('ions-electrolytes', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    if (v.sol && SOLS[v.sol]) state.sol = v.sol;
    if (v.ions === 'on') state.ions = true; else if (v.ions === 'off') state.ions = false;
    state.guess = null; state.q = 0; state.pow = false; makeParts();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
