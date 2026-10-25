'use strict';

/*
 * モンティ・ホール問題（数A (2) 確率・条件付き確率）
 * n 枚のドア。最初に当たりを選ぶ確率 1/n → そのままで当たる確率 1/n。
 * 最初がはずれ（確率 (n − 1)/n）なら、司会者が残りのはずれを開けるので、変えると必ず当たる → 変えて当たる確率 (n − 1)/n。
 */

const { hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { n: 3, car: 0, pick: null, opened: [], left: null, final: null, phase: 'pick', rec: { stay: [0, 0], sw: [0, 0] } };
const lesson = { answer: 'show', lock: false };
function newGame() { state.car = Math.floor(Math.random() * state.n); state.pick = null; state.opened = []; state.left = null; state.final = null; state.phase = 'pick'; }
function choose(i) {
  if (state.phase !== 'pick') return;
  state.pick = i;
  // 司会者：選ばれたドアと、もう 1 つ（当たりか、当たりを選んでいたら適当な 1 つ）を残して開ける
  const others = [...Array(state.n).keys()].filter((k) => k !== i);
  state.left = i === state.car ? others[Math.floor(Math.random() * others.length)] : state.car;
  state.opened = others.filter((k) => k !== state.left);
  state.phase = 'decide';
}
function decide(sw) {
  if (state.phase !== 'decide') return;
  state.final = sw ? state.left : state.pick;
  const win = state.final === state.car, k = sw ? 'sw' : 'stay';
  state.rec[k][0] += win ? 1 : 0; state.rec[k][1]++;
  state.phase = 'done';
}
function auto(times) {
  for (const sw of [false, true]) for (let t = 0; t < times; t++) { newGame(); choose(Math.floor(Math.random() * state.n)); decide(sw); }
  newGame();
}
function drawBars() {
  const c = $('bars'), r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  c.width = Math.max(1, r.width * dpr); c.height = Math.max(1, r.height * dpr);
  const x = c.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, hidden = lesson.answer !== 'show';
  x.clearRect(0, 0, W, H);
  const items = [['そのまま', state.rec.stay, 1 / state.n, COLORS.main], ['変える', state.rec.sw, (state.n - 1) / state.n, COLORS.red]];
  items.forEach(([name, [w, t], th, col], i) => {
    const y = 30 + i * 80, bw = W - 140, rate = t ? w / t : 0;
    x.fillStyle = '#eef1f4'; x.fillRect(110, y, bw, 34);
    x.fillStyle = col; x.fillRect(110, y, bw * rate, 34);
    if (!hidden) { x.strokeStyle = '#1f2933'; x.setLineDash([4, 3]); x.beginPath(); x.moveTo(110 + bw * th, y - 6); x.lineTo(110 + bw * th, y + 40); x.stroke(); x.setLineDash([]); }
    x.fillStyle = '#1f2933'; x.font = `700 14px ${Plot.FONT}`; x.textAlign = 'right'; x.fillText(name, 100, y + 22);
    x.textAlign = 'left'; x.font = `13px ${Plot.FONT}`; x.fillText(t ? `${w} / ${t} 回 当たり（${fmt(rate * 100, 1)}％）` : 'まだ記録なし', 116, y + 54);
  });
}
function update() {
  const hidden = lesson.answer !== 'show', n = state.n;
  $('nR').value = n; $('nV').textContent = n; $('nR').disabled = lesson.lock;
  $('doors').innerHTML = [...Array(n).keys()].map((i) => {
    const open = state.opened.includes(i) || state.phase === 'done';
    return `<div class="door${n > 5 ? ' small' : ''}${open ? ' open' : ''}${(state.phase === 'done' ? state.final : state.pick) === i ? ' pick' : ''}" data-i="${i}">${open ? (i === state.car ? '🚗' : '🐐') : i + 1}</div>`;
  }).join('');
  $('doors').querySelectorAll('.door').forEach((d) => d.addEventListener('click', () => { choose(Number(d.dataset.i)); update(); }));
  $('msg').textContent = state.phase === 'pick' ? 'ドアを 1 つ選んでください' : state.phase === 'decide' ? `司会者がはずれのドアを開けました。${state.pick + 1} 番のままにしますか？ ${state.left + 1} 番に変えますか？` : state.final === state.car ? '🎉 当たり！' : '残念、はずれ…';
  $('stayBtn').disabled = $('switchBtn').disabled = state.phase !== 'decide';
  $('calc').innerHTML = `ドア ${n} 枚のとき<br>そのままで当たる確率：<b></b><br>変えて当たる確率：<span></span><br><small>最初にはずれを選ぶ確率は (n − 1)/n。そのとき残ったドアは必ず当たり。</small>`;
  hideable($('calc').querySelector('b'), `1/${n} ＝ ${fmt(100 / n, 1)}％`, hidden);
  hideable($('calc').querySelector('span'), `${n - 1}/${n} ＝ ${fmt((100 * (n - 1)) / n, 1)}％`, hidden);
  drawBars();
}
$('stayBtn').addEventListener('click', () => { decide(false); update(); });
$('switchBtn').addEventListener('click', () => { decide(true); update(); });
$('againBtn').addEventListener('click', () => { newGame(); update(); });
document.querySelectorAll('[data-auto]').forEach((b) => b.addEventListener('click', () => { auto(Number(b.dataset.auto)); update(); }));
$('clearBtn').addEventListener('click', () => { state.rec = { stay: [0, 0], sw: [0, 0] }; update(); });
$('nR').addEventListener('input', (e) => { state.n = Number(e.target.value); state.rec = { stay: [0, 0], sw: [0, 0] }; newGame(); update(); });
new ResizeObserver(drawBars).observe(document.querySelector('.sim'));
newGame(); update();

window.Steps.init('monty-hall', (v, { entered }) => {
  if (entered) {
    const n = Number(v.doors);
    if (v.doors !== null && v.doors !== '' && Number.isFinite(n)) state.n = Math.max(3, Math.min(10, Math.round(n)));
    if (v.reset !== false) state.rec = { stay: [0, 0], sw: [0, 0] };
    newGame();
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
