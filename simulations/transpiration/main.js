'use strict';

/*
 * 蒸散（中2 理2-(3) 植物の体のつくりとはたらき）
 * 葉の数・大きさが同じ枝を4本用意し、A 何もしない、B 葉の表にワセリン、C 葉の裏にワセリン、D 葉をとって切り口にワセリン。
 * 水面に油をたらして水の蒸発を防ぎ、水の減り方から蒸散量をくらべる。
 * A ＝ 表＋裏＋茎、B ＝ 裏＋茎、C ＝ 表＋茎、D ＝ 茎 なので、葉の裏からの量 ＝ A − C（または B − D）などと計算できる。
 */

const { hideable, fmt, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);
const state = { u: 0.8, l: 2.4, s: 0.2, env: 1, h: 4 };
const lesson = { answer: 'show', lock: false, hideLeaf: false };
const SET = [['A', '何もしない', 1, 1, 1], ['B', '葉の表にワセリン', 0, 1, 1], ['C', '葉の裏にワセリン', 1, 0, 1], ['D', '葉をとり、切り口にワセリン', 0, 0, 1]];
const loss = ([, , u, l, s]) => (state.u * u + state.l * l + state.s * s) * state.env * state.h;

const cv = $('scene'), ctx = cv.getContext('2d');
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  const c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height;
  c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, H);
  SET.forEach((t, i) => {
    const x = W * (0.14 + i * 0.24), top = H * 0.42, bot = H * 0.94, w = 34, cap = 30; // 30 mL まで
    const L = loss(t), level = Math.max(0, cap - L);
    const Y = (v) => bot - (v / cap) * (bot - top);
    c.fillStyle = 'rgba(31,122,209,0.25)'; c.fillRect(x - w / 2, Y(level), w, bot - Y(level));
    c.fillStyle = 'rgba(230,200,80,0.8)'; c.fillRect(x - w / 2, Y(level) - 4, w, 4);
    c.strokeStyle = '#1f2933'; c.lineWidth = 2; c.strokeRect(x - w / 2, top - 30, w, bot - top + 30);
    c.fillStyle = '#5b6672'; c.font = `10px ${FONT}`; c.textAlign = 'right';
    for (let v = 0; v <= cap; v += 5) { c.fillRect(x - w / 2, Y(v), 6, 1); if (v % 10 === 0) c.fillText(String(v), x - w / 2 - 3, Y(v)); }
    // 枝
    c.strokeStyle = '#3f7a2a'; c.lineWidth = 4; c.beginPath(); c.moveTo(x, bot - 10); c.lineTo(x, H * 0.12); c.stroke();
    if (t[2] || t[3]) {
      for (let k = 0; k < 4; k++) {
        const y = H * 0.14 + k * H * 0.06, d = k % 2 ? 1 : -1;
        c.fillStyle = '#5cae3c'; c.beginPath(); c.ellipse(x + d * 22, y, 20, 8, d * 0.35, 0, Math.PI * 2); c.fill();
        if (!t[2]) { c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 2; c.beginPath(); c.ellipse(x + d * 22, y - 2, 18, 5, d * 0.35, Math.PI, 0); c.stroke(); }
        if (!t[3]) { c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 2; c.beginPath(); c.ellipse(x + d * 22, y + 2, 18, 5, d * 0.35, 0, Math.PI); c.stroke(); }
      }
    } else { c.fillStyle = '#f5f0d8'; for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(x, H * 0.14 + k * H * 0.06, 3, 0, Math.PI * 2); c.fill(); } }
    c.fillStyle = '#1f2933'; c.font = `700 16px ${FONT}`; c.textAlign = 'center'; c.fillText(t[0], x, H * 0.06);
  });
  c.fillStyle = '#5b6672'; c.font = `11px ${FONT}`; c.textAlign = 'left'; c.fillText('白い線：ワセリンをぬった面　黄色：水面の油', 6, H - 4);
}
function update() {
  const hidden = lesson.answer !== 'show';
  for (const [k, id, u] of [['u', 'u', ' mL'], ['l', 'l', ' mL'], ['s', 's', ' mL'], ['env', 'e', ''], ['h', 'h', ' 時間']]) { $(`${id}R`).value = state[k]; $(`${id}V`).textContent = `${k === 'env' ? '×' : ''}${fmt(state[k], 2)}${u}`; }
  for (const id of ['u', 'l', 's', 'e']) $(`${id}R`).disabled = lesson.lock;
  // 表・裏の値を隠すときはスライダーの数値も隠す
  if (lesson.hideLeaf) { $('uV').textContent = '？'; $('lV').textContent = '？'; $('sV').textContent = '？'; }
  const L = SET.map(loss);
  $('tbl').innerHTML = `<tr><th></th>${SET.map((t) => `<th>${t[0]}</th>`).join('')}</tr><tr><th>条件</th>${SET.map((t) => `<td style="font-size:0.8rem">${t[1]}</td>`).join('')}</tr><tr><th>減った水</th>${L.map((v) => `<td>${fmt(v, 1)} mL</td>`).join('')}</tr><tr><th>蒸散した所</th>${SET.map((t) => `<td style="font-size:0.8rem">${[t[2] && '表', t[3] && '裏', '茎'].filter(Boolean).join('・')}</td>`).join('')}</tr>`;
  const [A, B, C, D] = L;
  $('calc').innerHTML = `葉の裏からの量 ＝ A − C ＝ <b></b><br>葉の表からの量 ＝ A − B ＝ <b></b><br>茎からの量 ＝ D ＝ ${fmt(D, 1)} mL<br>葉全体からの量 ＝ A − D ＝ <b></b><br><span id="cmp"></span>`;
  const bs = $('calc').querySelectorAll('b');
  hideable(bs[0], `${fmt(A, 1)} − ${fmt(C, 1)} ＝ ${fmt(A - C, 1)} mL`, hidden);
  hideable(bs[1], `${fmt(A, 1)} − ${fmt(B, 1)} ＝ ${fmt(A - B, 1)} mL`, hidden);
  hideable(bs[2], `${fmt(A - D, 1)} mL`, hidden);
  hideable($('cmp'), state.l > state.u ? '裏からの方が多い → 気孔は葉の裏に多い' : '表からの方が多い（気孔の数を変えた場合）', hidden);
  bs.forEach((b) => { b.style.fontSize = '1rem'; });
  draw();
}
for (const [k, id] of [['u', 'u'], ['l', 'l'], ['s', 's'], ['env', 'e'], ['h', 'h']]) $(`${id}R`).addEventListener('input', (e) => { state[k] = Number(e.target.value); update(); });
new ResizeObserver(draw).observe(document.querySelector('.sim'));
update();

window.Steps.init('transpiration', (v, { entered }) => {
  if (entered) { const h = Number(v.hours); if (v.hours !== null && v.hours !== '' && Number.isFinite(h)) state.h = Math.min(12, Math.max(0, h)); }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  lesson.hideLeaf = v.answer !== 'show';
  update();
});
