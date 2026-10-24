'use strict';

/*
 * 細胞分裂と生物の成長（中3 理2-(5) 生物の成長と殖え方）
 * 体細胞分裂：① 核の中で染色体が見えるようになる（複製されている）→ ② 染色体が中央に並ぶ → ③ 両はしに分かれる
 * → ④ 中央に仕切りができる → ⑤ 2つの細胞になり、それぞれが大きくなる。分裂の前後で染色体の数は同じ。
 * 根の先端付近では細胞分裂がさかんで小さい細胞が多く、少しはなれた所では細胞が大きくなって根がのびる。
 */

const { hideable, fmt, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);
const STAGES = ['分裂前（核がある）', '染色体が見えてくる', '染色体が中央に並ぶ', '染色体が両はしに分かれる', '中央に仕切りができる', '2つの細胞になる', '細胞が大きくなる'];
const state = { mode: 'cell', p: 0, play: false, lab: true, seq: [] };
const lesson = { answer: 'show', lock: false };
const COLS = ['#d0402b', '#1f7ad1', '#23885b', '#8a4fd1'];

// 段階 p（0〜6）の細胞を (x, y) を中心に、大きさ s でかく
function drawCell(c, p, x, y, s) {
  const split = Math.max(0, Math.min(1, p - 4)), grow = Math.max(0, Math.min(1, p - 5));
  const cells = split > 0.5 ? [[-1], [1]] : [[0]];
  c.strokeStyle = '#3f6f2a'; c.lineWidth = 2; c.fillStyle = 'rgba(200,235,170,0.6)';
  if (split > 0.5) {
    for (const d of [-1, 1]) { const w = s * (0.5 + 0.5 * grow); c.fillRect(x + (d < 0 ? -w : 0), y - s * 0.6, w, s * 1.2); c.strokeRect(x + (d < 0 ? -w : 0), y - s * 0.6, w, s * 1.2); }
  } else {
    c.fillRect(x - s, y - s * 0.6, 2 * s, s * 1.2); c.strokeRect(x - s, y - s * 0.6, 2 * s, s * 1.2);
    if (p > 4) { c.strokeStyle = '#3f6f2a'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y - s * 0.6 * split * 2); c.lineTo(x, y + s * 0.6 * split * 2); c.stroke(); }
  }
  // 核・染色体
  const chrom = (cx, cy, k, len, ang, dbl) => {
    c.strokeStyle = COLS[k]; c.lineWidth = Math.max(2, s / 16); c.lineCap = 'round';
    for (const o of dbl ? [-1, 1] : [0]) { c.beginPath(); c.moveTo(cx + o * 2 - Math.cos(ang) * len, cy - Math.sin(ang) * len); c.lineTo(cx + o * 2 + Math.cos(ang) * len, cy + Math.sin(ang) * len); c.stroke(); }
  };
  if (p < 1) {
    c.fillStyle = 'rgba(138,79,209,0.25)'; c.beginPath(); c.arc(x, y, s * 0.3, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#8a4fd1'; c.lineWidth = 1.5; c.stroke();
  } else if (p < 2) {
    const u = p - 1;
    c.fillStyle = `rgba(138,79,209,${0.25 * (1 - u)})`; c.beginPath(); c.arc(x, y, s * 0.3, 0, Math.PI * 2); c.fill();
    [0, 1, 2, 3].forEach((k) => chrom(x + Math.cos(k * 1.6) * s * 0.15, y + Math.sin(k * 1.6) * s * 0.15, k, s * 0.1 * (0.5 + u), k * 0.8, true));
  } else if (p < 3) {
    const u = p - 2;
    [0, 1, 2, 3].forEach((k) => { const ty = y + (k - 1.5) * s * 0.18; const sx = x + Math.cos(k * 1.6) * s * 0.15 * (1 - u), sy = y + Math.sin(k * 1.6) * s * 0.15 * (1 - u) + (ty - y) * u; chrom(sx, sy, k, s * 0.12, k * 0.8 * (1 - u), true); });
  } else if (p < 4) {
    const u = p - 3;
    [0, 1, 2, 3].forEach((k) => { const ty = y + (k - 1.5) * s * 0.18; for (const d of [-1, 1]) chrom(x + d * s * 0.6 * u, ty, k, s * 0.12, 0, false); });
  } else {
    const sep = split > 0.5 ? s * (0.5 + 0.5 * grow) / 2 : s * 0.6;
    for (const d of [-1, 1]) {
      const cx = x + d * sep;
      if (p >= 5) { c.fillStyle = `rgba(138,79,209,${0.25 * Math.min(1, p - 5 + 0.3)})`; c.beginPath(); c.arc(cx, y, s * 0.22, 0, Math.PI * 2); c.fill(); }
      if (p < 5.6) [0, 1, 2, 3].forEach((k) => chrom(cx, y + (k - 1.5) * s * 0.14, k, s * 0.1 * (1 - Math.max(0, p - 5) / 0.6 * 0.6), 0, false));
    }
  }
}

const cv = $('scene'), ctx = cv.getContext('2d');
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  const c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height;
  c.fillStyle = '#fbfcfd'; c.fillRect(0, 0, W, H);
  if (state.mode === 'cell') {
    drawCell(c, state.p, W / 2, H * 0.48, Math.min(W * 0.22, H * 0.55));
    if (state.lab) { c.fillStyle = '#1f2933'; c.font = `700 18px ${FONT}`; c.textAlign = 'center'; c.fillText(STAGES[Math.min(6, Math.floor(state.p + 0.001))], W / 2, H * 0.92); }
  } else {
    // 根の先端：下が先端。先端に近いほど細胞が小さく、分裂中の細胞が多い
    const x0 = W * 0.3, x1 = W * 0.7;
    let y = H * 0.9;
    c.fillStyle = 'rgba(230,200,150,0.6)'; c.beginPath(); c.moveTo(x0 - 10, H * 0.9); c.quadraticCurveTo(W / 2, H * 1.02, x1 + 10, H * 0.9); c.fill();
    let row = 0;
    while (y > H * 0.04) {
      const h = 10 + Math.pow(row, 1.35) * 1.6, cols = 6;
      const w = (x1 - x0) / cols;
      for (let i = 0; i < cols; i++) {
        const dividing = row < 6 && (i * 7 + row * 3) % 5 === 0;
        c.fillStyle = row < 6 ? 'rgba(200,235,170,0.8)' : 'rgba(220,240,200,0.8)'; c.strokeStyle = '#3f6f2a'; c.lineWidth = 1;
        c.fillRect(x0 + i * w, y - h, w, h); c.strokeRect(x0 + i * w, y - h, w, h);
        c.fillStyle = dividing ? '#d0402b' : 'rgba(138,79,209,0.6)';
        if (dividing) { c.fillRect(x0 + i * w + w * 0.3, y - h * 0.6, 2, h * 0.3); c.fillRect(x0 + i * w + w * 0.6, y - h * 0.6, 2, h * 0.3); }
        else { c.beginPath(); c.arc(x0 + i * w + w / 2, y - h / 2, Math.min(w, h) * 0.18, 0, Math.PI * 2); c.fill(); }
      }
      y -= h; row++;
    }
    if (state.lab) {
      c.fillStyle = '#1f2933'; c.font = `700 13px ${FONT}`; c.textAlign = 'left';
      c.fillText('← 細胞が大きくなる所（のびる）', x1 + 14, H * 0.3);
      c.fillText('← 細胞分裂がさかんな所（小さい細胞・赤は分裂中）', x1 + 14, H * 0.8);
      c.fillText('根冠（先端を守る）', x1 + 14, H * 0.95);
    }
  }
}
function thumb(cnv, p) {
  const dpr = window.devicePixelRatio || 1; cnv.width = 84 * dpr; cnv.height = 84 * dpr;
  const c = cnv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, 84, 84); drawCell(c, p, 42, 42, 30);
}
const PICK = [0.5, 1.8, 2.9, 3.7, 4.4, 5.3];
function update() {
  const hidden = lesson.answer !== 'show';
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.m === state.mode));
  $('pRow').hidden = state.mode !== 'cell'; $('playBtn').hidden = state.mode !== 'cell';
  $('pR').value = state.p; $('pV').textContent = `${fmt(state.p, 1)}`; $('labChk').checked = state.lab;
  if (!$('order').dataset.done) {
    const shuffled = [3, 0, 5, 2, 4, 1];
    $('order').innerHTML = shuffled.map((k) => `<canvas data-k="${k}" aria-label="分裂の段階"></canvas>`).join('');
    $('order').querySelectorAll('canvas').forEach((cn) => { thumb(cn, PICK[Number(cn.dataset.k)]); cn.addEventListener('click', () => { const k = Number(cn.dataset.k); if (!state.seq.includes(k)) state.seq.push(k); update(); }); });
    $('order').dataset.done = '1';
  }
  $('order').querySelectorAll('canvas').forEach((cn) => cn.classList.toggle('used', state.seq.includes(Number(cn.dataset.k))));
  $('seq').innerHTML = state.seq.map((k, i) => `<span>${i + 1}</span>`).join(' → ');
  if (state.seq.length) { $('seq').innerHTML = ''; state.seq.forEach((k, i) => { const cn = document.createElement('canvas'); cn.style.width = '52px'; cn.style.height = '52px'; thumb(cn, PICK[k]); cn.style.width = '52px'; cn.style.height = '52px'; $('seq').append(cn); if (i < state.seq.length - 1) $('seq').append('→'); }); }
  const done = state.seq.length === 6, ok = done && state.seq.every((k, i) => k === i);
  $('res').innerHTML = done ? `<b style="color:${ok ? '#23885b' : '#b4471a'}">${ok ? '正解！' : 'ちがう所があるよ'}</b><br><span id="ans"></span>` : '<span id="ans"></span>';
  hideable($('ans'), STAGES.slice(0, 6).join(' → '), hidden && !done);
  $('info').innerHTML = `<b>分裂の前後で、1つの細胞の染色体の数は同じ</b>（この図では 4 本）。分裂の前に染色体が複製されて2本ずつになり、分かれて2つの細胞に同じものが入る。<br>生物の体は、細胞の数がふえ、1つ1つの細胞が大きくなることで成長する。`;
  draw();
}
let last = 0;
function tick(now) { if (!state.play) return; const dt = Math.min(0.05, (now - last) / 1000); last = now; state.p += dt * 0.6; if (state.p >= 6) { state.p = 6; state.play = false; $('playBtn').textContent = '▶ 再生'; } update(); if (state.play) requestAnimationFrame(tick); }
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; update(); }));
$('pR').addEventListener('input', (e) => { state.p = Number(e.target.value); update(); });
$('playBtn').addEventListener('click', () => { state.play = !state.play; $('playBtn').textContent = state.play ? '❚❚ 止める' : '▶ 再生'; if (state.play) { if (state.p >= 6) state.p = 0; last = performance.now(); requestAnimationFrame(tick); } });
$('labChk').addEventListener('change', (e) => { state.lab = e.target.checked; update(); });
$('undoBtn').addEventListener('click', () => { state.seq = []; update(); });
new ResizeObserver(draw).observe(document.querySelector('.sim'));
update();

window.Steps.init('cell-division', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    if (v.labels === 'on') state.lab = true; else if (v.labels === 'off') state.lab = false;
    state.seq = []; state.p = 0;
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
