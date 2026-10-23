'use strict';

/*
 * 密度と浮き沈み（中1 理科 第1分野 (2) 身のまわりの物質）
 * 密度〔g/cm³〕＝ 質量〔g〕÷ 体積〔cm³〕。物質によって決まっているので、物質を見分ける手がかりになる。
 * 液体より密度が小さい物体は浮き、大きい物体は沈む。浮いた物体は（物体の密度÷液体の密度）の割合だけ沈む。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const SUBS = {
  fe: { name: '鉄', rho: 7.87, color: '#6b7682' },
  cu: { name: '銅', rho: 8.96, color: '#c27a3a' },
  al: { name: 'アルミニウム', rho: 2.70, color: '#b8c2cc' },
  wood: { name: '木（スギ）', rho: 0.40, color: '#d8b07a' },
  ice: { name: '氷', rho: 0.92, color: '#d9f0ff' },
  pp: { name: 'ポリプロピレン', rho: 0.90, color: '#f3f0e6' },
  ps: { name: 'ポリスチレン', rho: 1.05, color: '#ffffff' },
  pet: { name: 'ポリエチレンテレフタラート（PET）', rho: 1.38, color: '#e3f2e9' },
  xA: { name: 'なぞの物質 A', rho: 2.70, color: '#9fb0bf', unknown: true },
  xB: { name: 'なぞの物質 B', rho: 1.05, color: '#f7f7f7', unknown: true },
  xC: { name: 'なぞの物質 C', rho: 0.90, color: '#efe9da', unknown: true },
};
const LIQS = {
  water: { name: '水', rho: 1.00, color: 'rgba(80,160,230,0.25)' },
  salt: { name: 'こい食塩水', rho: 1.20, color: 'rgba(120,180,220,0.32)' },
  oil: { name: 'サラダ油', rho: 0.91, color: 'rgba(230,200,80,0.35)' },
  eth: { name: 'エタノール', rho: 0.79, color: 'rgba(200,220,240,0.3)' },
};

const state = { sub: 'al', vol: 20, liq: 'water', drop: 0, dropping: false, guess: null, records: [] };
const lesson = { answer: 'show', graph: 'show', table: 'show' };

const plane = new Plane($('plane'), { xmin: 0, xmax: 16, ymin: -0.6, ymax: 10 });
const graph = new Plane($('graph'), { equal: false, xmin: 0, xmax: 42, ymin: 0, ymax: 380, xStep: 10, yStep: 50, xLabel: '体積〔cm³〕', yLabel: '質量〔g〕', pad: { l: 44, r: 12, t: 22, b: 28 } });

const sub = () => SUBS[state.sub];
const liq = () => LIQS[state.liq];
const mass = () => sub().rho * state.vol;
const floats = () => sub().rho < liq().rho;
const side = () => 0.5 + Math.cbrt(state.vol) * 0.42; // 立方体の1辺（図の上の長さ）

function block(x, y, s, color) {
  plane.rect(x - s / 2, y, x + s / 2, y + s, { fill: color, stroke: COLORS.ink, width: 2 });
  // 立体に見えるように上の面
  plane.poly([[x - s / 2, y + s], [x - s / 2 + s * 0.3, y + s * 1.25], [x + s / 2 + s * 0.3, y + s * 1.25], [x + s / 2, y + s]], { close: true, fill: color, color: COLORS.ink, width: 1.5 });
  plane.poly([[x + s / 2, y], [x + s / 2 + s * 0.3, y + s * 0.25], [x + s / 2 + s * 0.3, y + s * 1.25], [x + s / 2, y + s]], { close: true, fill: 'rgba(0,0,0,0.12)', color: COLORS.ink, width: 1.5 });
}

function draw() {
  plane.begin();
  const s = side();
  // 電子てんびん
  plane.rect(0.4, 0, 4.6, 1.1, { fill: '#e8ebef', stroke: COLORS.ink, width: 2 });
  plane.rect(0.9, 1.1, 4.1, 1.35, { fill: '#cfd5dc', stroke: COLORS.ink, width: 1.5 });
  plane.rect(1.4, 0.2, 3.6, 0.85, { fill: '#203a2f', stroke: COLORS.ink, width: 1 });
  plane.text(`${fmt(mass(), 1)} g`, 2.5, 0.52, { align: 'center', bold: true, size: 15, color: '#5cf2a0', bg: false });
  block(2.5, 1.35, s, sub().color);
  plane.text('電子てんびん', 2.5, 0, { dy: 14, align: 'center', size: 12, color: COLORS.soft });
  // メスシリンダー（50 mL の水に沈めて体積をはかる）
  const cx = 7.2, cw = 1.8, cy0 = 0.3, cH = 8; // 100 mL を 8 目もりに
  const lvl = (ml) => cy0 + (ml / 100) * cH;
  plane.rect(cx - cw / 2, cy0, cx + cw / 2, lvl(50 + state.vol), { fill: 'rgba(80,160,230,0.25)' });
  plane.poly([[cx - cw / 2, cy0 + cH + 0.4], [cx - cw / 2, cy0], [cx + cw / 2, cy0], [cx + cw / 2, cy0 + cH + 0.4]], { color: COLORS.ink, width: 2 });
  plane.rect(cx - cw / 2 - 0.4, 0, cx + cw / 2 + 0.4, cy0, { fill: '#cfd5dc', stroke: COLORS.ink, width: 1.5 });
  for (let ml = 10; ml <= 100; ml += 10) {
    plane.segment(cx - cw / 2, lvl(ml), cx - cw / 2 + 0.35, lvl(ml), { color: COLORS.ink, width: 1 });
    if (ml % 20 === 0) plane.text(`${ml}`, cx - cw / 2, lvl(ml), { dx: -4, align: 'right', size: 11, color: COLORS.soft, bg: false });
  }
  const sc = Math.min(s, cw - 0.3);
  plane.rect(cx - sc / 2, cy0 + 0.05, cx + sc / 2, cy0 + 0.05 + sc, { fill: sub().color, stroke: COLORS.ink, width: 1.5 });
  plane.segment(cx - cw / 2, lvl(50), cx + cw / 2, lvl(50), { color: COLORS.soft, width: 1.2, dash: [3, 3] });
  plane.text('50 mL', cx + cw / 2, lvl(50), { dx: 4, size: 11, color: COLORS.soft });
  plane.text(`${50 + state.vol} mL`, cx + cw / 2, lvl(50 + state.vol), { dx: 4, size: 12, bold: true, color: COLORS.main });
  plane.text('メスシリンダー', cx, 0, { dy: 14, align: 'center', size: 12, color: COLORS.soft });
  // ビーカー
  const bx1 = 10, bx2 = 15.4, by0 = 0, surf = 4.6, btop = 6.2;
  plane.rect(bx1, by0, bx2, surf, { fill: liq().color });
  plane.poly([[bx1, btop], [bx1, by0], [bx2, by0], [bx2, btop]], { color: COLORS.ink, width: 2.5 });
  plane.segment(bx1, surf, bx2, surf, { color: '#3b82c4', width: 1.5 });
  plane.text(liq().name, (bx1 + bx2) / 2, by0, { dy: 14, align: 'center', size: 12, color: COLORS.soft });
  // 物体：はじめはビーカーの上、入れると浮く・沈む位置へ
  const start = btop + 1.2;
  const end = floats() ? surf - s * (sub().rho / liq().rho) : by0 + 0.05;
  const t = state.drop;
  // ちょっと行きすぎてもどる動き
  const ease = t < 1 ? 1 - Math.cos(t * Math.PI * 2.5) * Math.exp(-4 * t) * (1 - t) : 1;
  const y = start + (end - start) * Math.min(1.15, ease);
  block((bx1 + bx2) / 2, Math.max(by0 + 0.05, y), s, sub().color);
  if (t >= 1) {
    const word = floats() ? '浮いた！' : '沈んだ';
    plane.text(word, (bx1 + bx2) / 2, btop + 0.4, { align: 'center', bold: true, size: 18, color: floats() ? COLORS.main : COLORS.red });
  }
}

function drawGraph() {
  const ymax = Math.max(100, ...state.records.map((r) => r.m), mass()) * 1.1;
  graph.setView({ ymax, yStep: ymax > 300 ? 50 : ymax > 150 ? 25 : 10 });
  graph.begin();
  graph.grid();
  graph.axes();
  if (lesson.graph === 'show') {
    const seen = new Set();
    for (const r of state.records) {
      const s = SUBS[r.sub];
      if (!seen.has(r.sub) && lesson.answer === 'show') {
        graph.func((x) => s.rho * x, { color: s.color === '#ffffff' || s.color === '#f7f7f7' ? '#9aa5b1' : s.color, width: 1.5, dash: [5, 4] });
        seen.add(r.sub);
      }
      graph.point(r.v, r.m, { r: 5, color: s.color === '#ffffff' || s.color === '#f7f7f7' ? '#9aa5b1' : s.color, ring: COLORS.ink });
    }
    graph.point(state.vol, mass(), { r: 6, color: COLORS.red });
  }
}

function drawAll() { draw(); drawGraph(); }
const redraw = redrawer(drawAll);

function update() {
  $('subSel').value = state.sub;
  $('liqSel').value = state.liq;
  $('volRange').value = state.vol;
  $('volVal').textContent = `${state.vol} cm³`;
  const hidden = lesson.answer !== 'show';
  $('readout').innerHTML = `質量 ${fmt(mass(), 1)} g　体積 ${state.vol} cm³<br>密度 ＝ ${fmt(mass(), 1)} ÷ ${state.vol} ＝ <b></b><br>${liq().name}の密度：${fmt(liq().rho, 2)} g/cm³`;
  hideable($('readout').querySelector('b'), `${fmt(sub().rho, 2)} g/cm³`, hidden);
  // 予想
  document.querySelectorAll('#guess button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.g === state.guess)));
  const gr = $('guessResult');
  gr.className = 'result';
  gr.textContent = '';
  if (state.guess && state.drop >= 1) {
    const ok = (state.guess === 'float') === floats();
    gr.textContent = ok ? '予想どおり！' : '予想とちがった';
    gr.classList.add(ok ? 'ok' : 'ng');
  } else if (state.guess) {
    gr.textContent = '液体に入れて確かめよう';
  }
  $('graphStage').classList.toggle('covered', lesson.graph === 'hide');
  $('tableBox').hidden = lesson.table === 'hide';
  const t = $('table');
  t.innerHTML = '<tr><th>物質</th><th>密度</th></tr>';
  const rows = [...Object.values(SUBS).filter((s) => !s.unknown), ...Object.values(LIQS).map((l) => ({ ...l, liquid: true, src: l }))].sort((a, b) => b.rho - a.rho);
  for (const s of rows) {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${s.name}${s.liquid ? '（液体）' : ''}</td><td>${fmt(s.rho, 2)}</td>`;
    if (s === sub() || s.src === liq()) tr.querySelectorAll('td').forEach((td) => td.classList.add('now'));
    t.append(tr);
  }
  $('dropBtn').textContent = state.drop > 0 ? 'もう一度入れる' : '液体に入れる';
  redraw();
}

// ---------- 操作 ----------

for (const [id, s] of Object.entries(SUBS)) {
  const o = document.createElement('option');
  o.value = id;
  o.textContent = s.name;
  $('subSel').append(o);
}
for (const [id, l] of Object.entries(LIQS)) {
  const o = document.createElement('option');
  o.value = id;
  o.textContent = l.name;
  $('liqSel').append(o);
}
$('subSel').addEventListener('change', (e) => { state.sub = e.target.value; state.drop = 0; state.guess = null; update(); });
$('liqSel').addEventListener('change', (e) => { state.liq = e.target.value; state.drop = 0; state.guess = null; update(); });
$('volRange').addEventListener('input', (e) => { state.vol = Number(e.target.value); state.drop = 0; update(); });
document.querySelectorAll('#guess button').forEach((b) => b.addEventListener('click', () => { state.guess = b.dataset.g; update(); }));
$('recordBtn').addEventListener('click', () => {
  if (!state.records.some((r) => r.sub === state.sub && r.v === state.vol)) state.records.push({ sub: state.sub, v: state.vol, m: mass() });
  update();
});
$('clearBtn').addEventListener('click', () => { state.records = []; update(); });
$('dropBtn').addEventListener('click', () => {
  const start = performance.now();
  const step = (now) => {
    state.drop = Math.min(1, (now - start) / 1300);
    redraw();
    if (state.drop < 1) requestAnimationFrame(step);
    else update();
  };
  state.drop = 0;
  requestAnimationFrame(step);
});

new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('density', (v, { entered }) => {
  if (entered) {
    if (v.sub && SUBS[v.sub]) state.sub = v.sub;
    if (v.liq && LIQS[v.liq]) state.liq = v.liq;
    if (v.reset) state.records = [];
    state.drop = 0;
    state.guess = null;
  }
  $('subSel').disabled = !!v.lock;
  $('liqSel').disabled = !!v.lock;
  lesson.answer = v.answer;
  lesson.graph = v.graph;
  lesson.table = v.table;
  update();
});
