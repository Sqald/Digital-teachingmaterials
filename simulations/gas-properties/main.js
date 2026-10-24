'use strict';

/*
 * 気体の発生と性質・集め方（中1 理1-(2) 身のまわりの物質）
 * 酸素・二酸化炭素・水素・アンモニアの発生方法と性質を調べ、水へのとけやすさと空気とくらべた重さから集め方を選ぶ。
 * 集め方を選んで気体を発生させると、集まる・にげる・水にとける ようすが見える。最後に性質を調べる実験をする。
 */

const { hideable, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);
const GASES = {
  O2: { name: '酸素', make: '二酸化マンガン ＋ うすい過酸化水素水（オキシドール）', sol: 0, rel: 1.1, color: '色もにおいもない', test: '火のついた線香を入れると、線香が激しく燃える（ものを燃やすはたらき）', col: '#7fc8ff' },
  CO2: { name: '二酸化炭素', make: '石灰石 ＋ うすい塩酸', sol: 1, rel: 1.53, color: '色もにおいもない', test: '石灰水に通すと、石灰水が白くにごる', col: '#c4c4c4' },
  H2: { name: '水素', make: '亜鉛（または鉄・マグネシウム） ＋ うすい塩酸', sol: 0, rel: 0.07, color: '色もにおいもない', test: 'マッチの火を近づけると、ポンと音を立てて燃え、水ができる', col: '#ffe08a' },
  NH3: { name: 'アンモニア', make: '塩化アンモニウム ＋ 水酸化カルシウム（加熱）', sol: 2, rel: 0.6, color: '色はないが、鼻をさすようなにおい（刺激臭）', test: '水でぬらした赤色リトマス紙が青くなる。水溶液にフェノールフタレイン液を入れると赤くなる（アルカリ性）', col: '#c9b6ff' },
};
const SOL = ['とけにくい', '少しとける', '非常にとけやすい'];
const state = { gas: 'O2', meth: 'water', run: false, p: 0, tested: false };
const lesson = { answer: 'show', lock: false };

function outcome(gk, m) {
  const g = GASES[gk];
  if (m === 'water') return g.sol === 2 ? ['×', '水にとけてしまい、集められない'] : g.sol === 1 ? ['○', '少し水にとけるが集められる（下方置換法でもよい）'] : ['◎', 'よく集まる（まじりけのない気体を集められる）'];
  if (m === 'up') return g.rel < 1 ? (g.sol === 2 ? ['◎', '空気より軽いので上にたまる'] : ['○', '集まるが、空気がまざりやすい（水上置換法がよい）']) : ['×', '空気より重いので、下からにげてしまう'];
  return g.rel > 1 ? (g.sol === 0 ? ['○', '集まるが、空気がまざりやすい（水上置換法がよい）'] : ['◎', '空気より重いので下にたまる']) : ['×', '空気より軽いので、上からにげてしまう'];
}
const best = (gk) => (GASES[gk].sol === 2 ? (GASES[gk].rel < 1 ? 'up' : 'down') : 'water');

const cv = $('scene'), ctx = cv.getContext('2d');
let parts = [];
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  const c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, g = GASES[state.gas], [mark] = outcome(state.gas, state.meth);
  c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, H);
  c.strokeStyle = '#1f2933'; c.lineWidth = 2.5; c.font = `700 13px ${FONT}`; c.textAlign = 'center';
  // 発生装置（三角フラスコ）
  const fx = W * 0.2, fy = H * 0.75;
  c.fillStyle = 'rgba(200,220,240,0.5)'; c.beginPath(); c.moveTo(fx - 14, fy - 110); c.lineTo(fx - 14, fy - 70); c.lineTo(fx - 60, fy); c.lineTo(fx + 60, fy); c.lineTo(fx + 14, fy - 70); c.lineTo(fx + 14, fy - 110); c.stroke();
  c.fillStyle = 'rgba(31,122,209,0.18)'; c.beginPath(); c.moveTo(fx - 44, fy - 24); c.lineTo(fx - 60, fy); c.lineTo(fx + 60, fy); c.lineTo(fx + 44, fy - 24); c.fill();
  if (state.gas === 'NH3') { c.fillStyle = '#ff9a3c'; c.beginPath(); c.moveTo(fx, fy + 40); c.quadraticCurveTo(fx - 20, fy + 20, fx, fy + 6); c.quadraticCurveTo(fx + 20, fy + 20, fx, fy + 40); c.fill(); }
  c.fillStyle = '#1f2933'; c.fillText(g.name, fx, fy + 20 + (state.gas === 'NH3' ? 30 : 0));
  // 集める容器
  const cx = W * 0.68, top = H * 0.18, bot = H * 0.62, bw = 60;
  let tubeEnd;
  if (state.meth === 'water') {
    c.fillStyle = 'rgba(31,122,209,0.2)'; c.fillRect(cx - 120, H * 0.55, 240, H * 0.33); c.strokeRect(cx - 120, H * 0.45, 240, H * 0.43);
    const fill = mark === '×' ? 0 : state.p;
    c.fillStyle = 'rgba(31,122,209,0.35)'; c.fillRect(cx - bw / 2, top + (bot - top) * fill, bw, (bot - top) * (1 - fill) + H * 0.1);
    c.fillStyle = `${g.col}66`; c.fillRect(cx - bw / 2, top, bw, (bot - top) * fill);
    c.strokeRect(cx - bw / 2, top, bw, bot - top + H * 0.1);
    tubeEnd = [cx, bot + H * 0.08];
  } else if (state.meth === 'up') {
    c.strokeRect(cx - bw / 2, top, bw, bot - top);
    c.clearRect(cx - bw / 2 + 2, bot - 2, bw - 4, 6);
    tubeEnd = [cx, top + 14];
  } else {
    c.strokeRect(cx - bw / 2, top, bw, bot - top);
    c.clearRect(cx - bw / 2 + 2, top - 3, bw - 4, 6);
    tubeEnd = [cx, bot - 14];
  }
  // 管
  c.strokeStyle = '#5b6672'; c.lineWidth = 5; c.beginPath(); c.moveTo(fx, fy - 110); c.lineTo(fx, fy - 140); c.lineTo(cx - 90, fy - 140);
  if (state.meth === 'water') { c.lineTo(cx - 90, tubeEnd[1]); c.lineTo(tubeEnd[0], tubeEnd[1]); } else { c.lineTo(cx - 90, H * 0.08); c.lineTo(tubeEnd[0], H * 0.08); c.lineTo(tubeEnd[0], tubeEnd[1]); }
  c.stroke();
  // 気体のつぶ
  c.fillStyle = g.col; c.strokeStyle = '#1f2933'; c.lineWidth = 1;
  for (const q of parts) { c.beginPath(); c.arc(q.x * W, q.y * H, 4, 0, Math.PI * 2); c.fill(); c.stroke(); }
  if (state.p >= 1 || (!state.run && state.p > 0)) {
    c.font = `700 22px ${FONT}`; c.fillStyle = mark === '×' ? '#b4471a' : '#23885b';
    if (lesson.answer === 'show' || state.p >= 1) c.fillText(mark === '×' ? '集まらない…' : '集まった！', cx, H * 0.95);
  }
}

function update() {
  const g = GASES[state.gas], hidden = lesson.answer !== 'show', [mark, why] = outcome(state.gas, state.meth);
  $('gasSel').value = state.gas; $('gasSel').disabled = lesson.lock;
  document.querySelectorAll('#methSeg button').forEach((b) => b.classList.toggle('active', b.dataset.k === state.meth));
  $('make').innerHTML = `<b style="font-size:1rem;color:inherit">${g.name}</b> の発生：${g.make}`;
  const rows = [['色・におい', g.color], ['水へのとけ方', SOL[g.sol]], ['空気とくらべて', `${g.rel < 1 ? '軽い' : '重い'}（空気を 1 とすると約 ${g.rel}）`], ['確かめ方', g.test], ['適した集め方', { water: '水上置換法', up: '上方置換法', down: '下方置換法' }[best(state.gas)] + (state.gas === 'CO2' ? '（下方置換法でもよい）' : '')]];
  $('props').innerHTML = rows.map(([k]) => `<tr><th>${k}</th><td></td></tr>`).join('');
  [...$('props').querySelectorAll('td')].forEach((td, i) => hideable(td, rows[i][1], hidden && i >= 1 && !(i === 3 && state.tested)));
  $('result').innerHTML = state.p >= 1 ? `<b style="color:${mark === '×' ? '#b4471a' : '#23885b'}">${mark} ${why}</b>` : '';
  $('testBtn').disabled = !(state.p >= 1 && mark !== '×');
  draw();
}
let last = 0;
function tick(now) {
  if (!state.run) return;
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const [mark] = outcome(state.gas, state.meth), g = GASES[state.gas];
  state.p = Math.min(1, state.p + dt * 0.25);
  // つぶを出す
  if (Math.random() < 0.6) parts.push({ x: 0.68 + (Math.random() - 0.5) * 0.02, y: state.meth === 'water' ? 0.68 : state.meth === 'up' ? 0.22 : 0.58, vx: (Math.random() - 0.5) * 0.04, vy: 0, life: 4 });
  for (const q of parts) {
    let ay = 0;
    if (state.meth === 'water') ay = mark === '×' ? 0 : -0.25;
    else ay = g.rel < 1 ? -0.12 : 0.12;
    q.vy += ay * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt;
    // 容器の中にとどまる
    const inside = Math.abs(q.x - 0.68) < 0.04;
    if (mark !== '×' && inside) { if (state.meth === 'up' || state.meth === 'water') { if (q.y < 0.2) { q.y = 0.2 + Math.random() * 0.02; q.vy = 0; } } else if (q.y > 0.6) { q.y = 0.6 - Math.random() * 0.02; q.vy = 0; } }
    if (mark === '×' && state.meth === 'water') q.life -= dt * 3;
  }
  parts = parts.filter((q) => q.life > 0 && q.y > -0.05 && q.y < 1.05).slice(-160);
  if (state.p >= 1) state.run = false;
  update();
  if (state.run) requestAnimationFrame(tick);
}
const reset = () => { state.run = false; state.p = 0; state.tested = false; parts = []; };
for (const [k, g] of Object.entries(GASES)) { const o = document.createElement('option'); o.value = k; o.textContent = g.name; $('gasSel').append(o); }
$('gasSel').addEventListener('change', (e) => { state.gas = e.target.value; reset(); update(); });
document.querySelectorAll('#methSeg button').forEach((b) => b.addEventListener('click', () => { state.meth = b.dataset.k; reset(); update(); }));
$('goBtn').addEventListener('click', () => { reset(); state.run = true; last = performance.now(); requestAnimationFrame(tick); });
$('testBtn').addEventListener('click', () => { state.tested = true; update(); $('result').innerHTML += `<br>🔍 ${GASES[state.gas].test}`; });
new ResizeObserver(draw).observe(document.querySelector('.sim'));
update();

window.Steps.init('gas-properties', (v, { entered }) => {
  if (entered) { if (v.gas && GASES[v.gas]) state.gas = v.gas; reset(); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
