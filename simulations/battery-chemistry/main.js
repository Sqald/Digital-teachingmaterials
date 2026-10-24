'use strict';

/*
 * 身のまわりの電池（中3 理1-(6) 化学変化と電池）
 * 2種類の金属を電解質の水溶液に入れると電池になる。イオンになりやすい金属が −極で、電子を出してとけていく。
 * 金属のイオンへのなりやすさの差が大きいほど電圧が大きい（値は実験のめやす）。同じ金属・非電解質では電流は流れない。
 * 燃料電池：水素と酸素が反応して水ができるときの化学エネルギーを、電気エネルギーとしてとり出す（2H₂ ＋ O₂ → 2H₂O）。
 */

const { hideable, fmt, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);
const F = 96500;
// 標準電極電位（V）。電圧は差の 0.7 倍をめやすにする
const METALS = { Mg: ['マグネシウム', -2.37, '#d9d9d9'], Al: ['アルミニウム', -1.66, '#c8ccd2'], Zn: ['亜鉛', -0.76, '#a8b3bd'], Fe: ['鉄', -0.44, '#7a7a7a'], Cu: ['銅', 0.34, '#c87533'], Ag: ['銀', 0.8, '#e8e8e8'] };
const ELEC = { salt: ['食塩水', true], lemon: ['レモン果汁', true], hcl: ['うすい塩酸', true], sugar: ['砂糖水', false], water: ['精製水', false] };
const state = { mode: 'metal', a: 'Zn', b: 'Cu', e: 'salt', n: 1, h: 1, guess: null, t: 0 };
const lesson = { answer: 'show', lock: false };
function volt() {
  if (!ELEC[state.e][1] || state.a === state.b) return 0;
  return Math.abs(METALS[state.b][1] - METALS[state.a][1]) * 0.7 * state.n;
}
const minus = () => (METALS[state.a][1] < METALS[state.b][1] ? state.a : state.b);

const cv = $('scene'), ctx = cv.getContext('2d');
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  const c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, hidden = lesson.answer !== 'show' && !state.guess;
  c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, H);
  c.font = `700 13px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  if (state.mode === 'metal') {
    const V = volt(), bx0 = W * 0.2, bx1 = W * 0.8, by0 = H * 0.45, by1 = H * 0.92;
    c.fillStyle = state.e === 'lemon' ? 'rgba(242,210,58,0.35)' : 'rgba(31,122,209,0.12)'; c.fillRect(bx0, by0 + 16, bx1 - bx0, by1 - by0 - 16);
    c.strokeStyle = '#1f2933'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(bx0, by0); c.lineTo(bx0, by1); c.lineTo(bx1, by1); c.lineTo(bx1, by0); c.stroke();
    const ex = [W * 0.34, W * 0.66];
    [state.a, state.b].forEach((k, i) => {
      c.fillStyle = METALS[k][2]; c.strokeStyle = '#5b6672'; c.fillRect(ex[i] - 10, by0 - 40, 20, by1 - by0 + 10); c.strokeRect(ex[i] - 10, by0 - 40, 20, by1 - by0 + 10);
      c.fillStyle = '#1f2933'; c.fillText(METALS[k][0], ex[i], by0 - 54);
      if (!hidden && V > 0) { c.fillStyle = k === minus() ? '#1f7ad1' : '#d0402b'; c.font = `700 16px ${FONT}`; c.fillText(k === minus() ? '−極' : '＋極', ex[i], by0 - 76); c.font = `700 13px ${FONT}`; }
    });
    // 導線・電圧計・モーター
    c.strokeStyle = '#5b6672'; c.lineWidth = 2; c.beginPath(); c.moveTo(ex[0], by0 - 40); c.lineTo(ex[0], H * 0.1); c.lineTo(ex[1], H * 0.1); c.lineTo(ex[1], by0 - 40); c.stroke();
    const mx = W * 0.5, my = H * 0.1;
    c.fillStyle = '#fff'; c.beginPath(); c.arc(mx, my, 22, 0, Math.PI * 2); c.fill(); c.stroke();
    c.save(); c.translate(mx, my); c.rotate(V > 0.5 ? state.t * V * 6 : 0); c.strokeStyle = '#e2703a'; c.lineWidth = 3; c.beginPath(); c.moveTo(-14, 0); c.lineTo(14, 0); c.moveTo(0, -14); c.lineTo(0, 14); c.stroke(); c.restore();
    c.fillStyle = '#1f2933'; c.fillText('モーター', mx, my + 34);
    c.font = `700 18px ${FONT}`; c.fillText(hidden ? '？ V' : `${fmt(V, 2)} V`, mx, H * 0.3);
    // 電子の流れ（−極から導線を通って ＋極へ）
    if (V > 0 && !hidden) {
      const from = minus() === state.a ? 0 : 1, path = [[ex[from], by0 - 40], [ex[from], H * 0.1], [ex[1 - from], H * 0.1], [ex[1 - from], by0 - 40]];
      const L = path.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - path[i][0], p[1] - path[i][1]), 0);
      c.fillStyle = '#1f7ad1';
      for (let k = 0; k < 8; k++) {
        let d = ((state.t * 60 * Math.min(2, V) + k * L / 8) % L);
        for (let i = 1; i < path.length; i++) { const seg = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); if (d <= seg) { const u = d / seg; c.beginPath(); c.arc(path[i - 1][0] + (path[i][0] - path[i - 1][0]) * u, path[i - 1][1] + (path[i][1] - path[i - 1][1]) * u, 4, 0, Math.PI * 2); c.fill(); break; } d -= seg; }
      }
      c.font = `12px ${FONT}`; c.fillStyle = '#1f7ad1'; c.fillText('● 電子の流れ', W * 0.86, H * 0.06);
      // −極の金属がイオンになってとけ出す
      const ix = ex[from];
      c.fillStyle = '#9b59b6'; for (let k = 0; k < 4; k++) { const yy = by0 + 30 + ((state.t * 20 + k * 30) % (by1 - by0 - 40)); c.beginPath(); c.arc(ix + (from ? -1 : 1) * (18 + ((state.t * 15 + k * 9) % 30)), yy, 5, 0, Math.PI * 2); c.fill(); }
      c.fillStyle = 'rgba(255,255,255,0.9)'; c.strokeStyle = '#9aa5b1'; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(ex[1 - from] + (Math.random() - 0.5) * 30, by0 + 20 + Math.random() * (by1 - by0 - 30), 3, 0, Math.PI * 2); c.fill(); c.stroke(); }
    }
    c.fillStyle = '#5b6672'; c.font = `12px ${FONT}`; c.fillText(ELEC[state.e][0], (bx0 + bx1) / 2, by1 - 12);
  } else {
    const cx = W / 2, cy = H * 0.55;
    c.fillStyle = '#eef4fa'; c.strokeStyle = '#1f2933'; c.lineWidth = 2; c.fillRect(cx - 160, cy - 80, 320, 160); c.strokeRect(cx - 160, cy - 80, 320, 160);
    c.fillStyle = '#c8ccd2'; c.fillRect(cx - 40, cy - 80, 80, 160); c.fillStyle = '#1f2933'; c.fillText('電解質の膜', cx, cy + 96);
    c.fillText('水素 H₂ →', cx - 230, cy - 40); c.fillText('← 酸素 O₂（空気）', cx + 240, cy - 40); c.fillText('水 H₂O →', cx + 230, cy + 50);
    c.fillText('−極', cx - 120, cy - 96); c.fillText('＋極', cx + 120, cy - 96);
    const rate = state.h;
    const dot = (x, y, col, t) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, 7, 0, Math.PI * 2); c.fill(); c.fillStyle = '#fff'; c.font = `700 8px ${FONT}`; c.fillText(t, x, y); c.font = `700 13px ${FONT}`; };
    for (let k = 0; k < Math.round(rate * 5); k++) { const ph = (state.t * 0.5 + k / 5) % 1; dot(cx - 160 + ph * 120, cy - 50 + (k % 3) * 40, '#f2a13a', 'H₂'); dot(cx + 160 - ph * 120, cy - 50 + ((k + 1) % 3) * 40, '#d0402b', 'O₂'); dot(cx + 40 + ph * 120, cy + 30 + (k % 2) * 20, '#1f7ad1', 'H₂O'); }
    c.strokeStyle = '#5b6672'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx - 120, cy - 80); c.lineTo(cx - 120, H * 0.1); c.lineTo(cx + 120, H * 0.1); c.lineTo(cx + 120, cy - 80); c.stroke();
    c.fillStyle = rate > 0 ? '#ffe14d' : '#eee'; c.beginPath(); c.arc(cx, H * 0.1, 14, 0, Math.PI * 2); c.fill(); c.stroke();
    if (rate > 0) { c.fillStyle = '#1f7ad1'; for (let k = 0; k < 6; k++) { const ph = (state.t * rate + k / 6) % 1; const x = cx - 120 + ph * 240; c.beginPath(); c.arc(x, H * 0.1, 4, 0, Math.PI * 2); c.fill(); } }
  }
}

function update() {
  const hidden = lesson.answer !== 'show', m = state.mode;
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.m === m); b.disabled = lesson.lock && b.dataset.m !== m; });
  $('metalCtl').hidden = m !== 'metal'; $('fuelCtl').hidden = m !== 'fuel';
  $('aSel').value = state.a; $('bSel').value = state.b; $('eSel').value = state.e;
  for (const el of [$('aSel'), $('bSel'), $('eSel'), $('nR')]) el.disabled = lesson.lock;
  $('nR').value = state.n; $('nV').textContent = `${state.n} 個`;
  $('hR').value = state.h; $('hV').textContent = `${fmt(state.h, 1)}`;
  const opts = m === 'metal' ? [['flow', 'モーターが回る'], ['none', '回らない']] : [['water', '水ができる'], ['co2', '二酸化炭素ができる']];
  if ($('guess').dataset.m !== m) {
    $('guess').innerHTML = opts.map(([k, n]) => `<button class="btn" type="button" data-g="${k}">${n}</button>`).join('') + '<span class="result" id="guessRes"></span>';
    $('guess').dataset.m = m;
    $('guess').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
  }
  const key = m === 'metal' ? (volt() > 0.5 ? 'flow' : 'none') : 'water';
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(state.guess === b.dataset.g)));
  $('guessRes').textContent = state.guess ? (state.guess === key ? '正解！' : 'ちがうよ') : '';
  $('guessRes').className = `result ${state.guess ? (state.guess === key ? 'ok' : 'ng') : ''}`;
  let txt;
  if (m === 'metal') {
    const V = volt();
    txt = !ELEC[state.e][1] ? `${ELEC[state.e][0]}は電解質ではないので、電池にならない` : state.a === state.b ? '同じ金属どうしでは電圧が生じない' : `${METALS[minus()][0]} の方がイオンになりやすく −極になる（電子を出してとける）。電圧は約 ${fmt(V, 2)} V${V <= 0.5 ? '（小さくてモーターは回らない。直列につなぐと大きくなる）' : ''}`;
  } else txt = '水素が −極で電子を出し、酸素が ＋極で電子を受けとって、水ができる。有害な物質や二酸化炭素を出さない';
  $('info').innerHTML = '<b></b>';
  hideable($('info').querySelector('b'), txt, hidden && !state.guess);
  $('info').querySelector('b').style.fontSize = '0.95rem';
  if (m === 'fuel') {
    const molH2 = state.h * 0.001; // 1 秒あたりの水素（mol）
    $('fuelCalc').innerHTML = `1 秒に水素 ${fmt(molH2 * 1000, 1)} mmol（約 ${fmt(molH2 * 24000, 1)} mL）<br>流れる電流：<b></b><br>できる水：<b></b>`;
    const bs = $('fuelCalc').querySelectorAll('b');
    hideable(bs[0], `約 ${fmt(molH2 * 2 * F, 0)} A（水素 1 個から電子 2 個）`, hidden); hideable(bs[1], `1 秒に ${fmt(molH2 * 18, 3)} g`, hidden);
  }
}
let last = performance.now();
function tick(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; state.t += dt; draw(); requestAnimationFrame(tick); }
for (const [k, [n]] of Object.entries(METALS)) for (const s of ['aSel', 'bSel']) { const o = document.createElement('option'); o.value = k; o.textContent = n; $(s).append(o); }
for (const [k, [n]] of Object.entries(ELEC)) { const o = document.createElement('option'); o.value = k; o.textContent = n; $('eSel').append(o); }
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.guess = null; update(); }));
for (const [id, k] of [['aSel', 'a'], ['bSel', 'b'], ['eSel', 'e']]) $(id).addEventListener('change', (e) => { state[k] = e.target.value; state.guess = null; update(); });
$('nR').addEventListener('input', (e) => { state.n = Number(e.target.value); update(); });
$('hR').addEventListener('input', (e) => { state.h = Number(e.target.value); update(); });
update();
requestAnimationFrame(tick);

window.Steps.init('battery-chemistry', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    if (v.pair) { const [a, b, e] = v.pair.split('-'); state.a = a; state.b = b; state.e = e; }
    state.guess = null;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
