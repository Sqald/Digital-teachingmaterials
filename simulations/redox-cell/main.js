'use strict';

/*
 * 酸化還元・イオン化傾向と電池（化学基礎 (3) 酸化還元反応／化学 (2) 電池）
 * イオン化傾向の大きい金属は電子を失って陽イオンになりやすい（酸化されやすい）。
 * 金属 M をイオン化傾向の小さい金属のイオン N⁺ をふくむ水溶液に入れると、M が溶けて N が析出する。
 * 2つの金属を電解液に入れて導線でつなぐと電池になる。イオン化傾向の大きい方が負極（電子を出す・酸化）、
 * 小さい方が正極（電子を受けとる・還元）。起電力の目安は標準電極電位の差（ここでは 1 mol/L・25 ℃ の値）。
 */

const { Plane, hideable, COLORS, fmt, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);

const LADDER = ['Li', 'K', 'Ca', 'Na', 'Mg', 'Al', 'Zn', 'Fe', 'Ni', 'Sn', 'Pb', 'H₂', 'Cu', 'Hg', 'Ag', 'Pt', 'Au'];
const M = {
  Mg: { name: 'マグネシウム', E: -2.37, z: 2, color: '#c9ced3' },
  Al: { name: 'アルミニウム', E: -1.66, z: 3, color: '#d9dde1' },
  Zn: { name: '亜鉛', E: -0.76, z: 2, color: '#aeb6bd' },
  Fe: { name: '鉄', E: -0.44, z: 2, color: '#7d848a' },
  Ni: { name: 'ニッケル', E: -0.26, z: 2, color: '#9ea39a' },
  Sn: { name: 'スズ', E: -0.14, z: 2, color: '#c4c4bc' },
  Pb: { name: '鉛', E: -0.13, z: 2, color: '#6f7480' },
  H: { name: '水素（H⁺：塩酸）', E: 0, z: 1, color: '#fff' },
  Cu: { name: '銅', E: 0.34, z: 2, color: '#c8814a' },
  Ag: { name: '銀', E: 0.8, z: 1, color: '#e3e6e9' },
};
const ION_COLOR = { Cu: 'rgba(60,140,230,0.35)', Ni: 'rgba(80,190,120,0.3)', Fe: 'rgba(170,200,120,0.25)' };
const METALS = ['Mg', 'Al', 'Zn', 'Fe', 'Ni', 'Sn', 'Pb', 'Cu', 'Ag'];
const IONS = ['Cu', 'Ag', 'Zn', 'Fe', 'Pb', 'H'];
const sup = (z) => ({ 1: '⁺', 2: '²⁺', 3: '³⁺' }[z]);
const ion = (k) => (k === 'H' ? 'H⁺' : `${k}${sup(M[k].z)}`);
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const co = (n) => (n === 1 ? '' : String(n));

const state = { mode: 'dip', metal: 'Zn', ion: 'Cu', m1: 'Zn', m2: 'Cu', p: 0, playing: false };
const lesson = { answer: 'show' };
const scene = new Plane($('scene'), { equal: false, xmin: 0, xmax: 16, ymin: 0, ymax: 9, pad: { l: 0, r: 0, t: 0, b: 0 } });

function dipReaction() {
  const a = state.metal, b = state.ion;
  if (a === b) return { ok: false, eq: '同じ金属なので変化しない' };
  if (!(M[a].E < M[b].E)) return { ok: false, eq: `${a} は ${ion(b)} よりイオン化傾向が小さいので、反応しない` };
  const za = M[a].z, zb = M[b].z;
  if (b === 'H') {
    // aM ＋ 2zH⁺ → aMᶻ⁺ ＋ zH₂（係数をそろえる）
    let ca = 2, cH = 2 * za, cH2 = za;
    const g = gcd(gcd(ca, cH), cH2); ca /= g; cH /= g; cH2 /= g;
    return { ok: true, eq: `${co(ca)}${a} ＋ ${co(cH)}H⁺ → ${co(ca)}${ion(a)} ＋ ${co(cH2)}H₂`, ox: `${a} → ${ion(a)} ＋ ${za}e⁻`, red: `2H⁺ ＋ 2e⁻ → H₂` };
  }
  const l = (za * zb) / gcd(za, zb), ca = l / za, cb = l / zb;
  return { ok: true, eq: `${co(ca)}${a} ＋ ${co(cb)}${ion(b)} → ${co(ca)}${ion(a)} ＋ ${co(cb)}${b}`, ox: `${a} → ${ion(a)} ＋ ${za}e⁻`, red: `${ion(b)} ＋ ${zb}e⁻ → ${b}` };
}

function drawDip() {
  scene.begin();
  const r = dipReaction(), p = state.p, show = lesson.answer === 'show';
  const sol = state.ion === 'H' ? 'rgba(220,235,250,0.5)' : ION_COLOR[state.ion] || 'rgba(225,235,245,0.5)';
  // ビーカー
  scene.rect(4.5, 0.8, 11.5, 0.8 + 5.5, { fill: sol });
  if (r.ok && show && ION_COLOR[state.ion]) scene.rect(4.5, 0.8, 11.5, 6.3, { fill: `rgba(255,255,255,${0.6 * p})` });
  scene.poly([[4.4, 7], [4.4, 0.7], [11.6, 0.7], [11.6, 7]], { color: COLORS.ink, width: 2.5 });
  scene.text(`${ion(state.ion)} をふくむ水溶液`, 8, 0.7, { dy: 14, align: 'center', size: 13, bold: true });
  // 金属板
  const w = 1.2 * (1 - (r.ok && show ? p * 0.25 : 0));
  scene.rect(8 - w / 2, 1.6, 8 + w / 2, 8.4, { fill: M[state.metal].color, stroke: COLORS.ink, width: 1.5 });
  scene.text(state.metal, 8, 7.6, { align: 'center', size: 16, bold: true, bg: false });
  if (r.ok && show && p > 0) {
    if (state.ion === 'H') {
      for (let i = 0; i < 18; i++) {
        const y = 1.8 + ((i * 0.37 + p * 6) % 4.4), x = 8 + (i % 2 ? 1 : -1) * (w / 2 + 0.25 + (i % 3) * 0.12);
        scene.circle(x, y, 5, { px: true, color: '#7aa6d6', width: 1.5 });
      }
    } else {
      // 析出した金属（板の表面）
      const n = Math.round(p * 60);
      for (let i = 0; i < n; i++) {
        const y = 1.7 + ((i * 0.61803) % 1) * 4.4, side = i % 2 ? 1 : -1;
        scene.circle(8 + side * (w / 2 + 0.12 + ((i * 0.37) % 0.25)), y, 4, { px: true, fill: M[state.ion].color, color: COLORS.ink, width: 0.5 });
      }
    }
    // 電子のやりとりの図
    scene.text(`${state.metal} が電子を失い ${ion(state.metal)} になって溶け出す`, 0.3, 8.6, { size: 13, bold: true, color: COLORS.main });
  }
}

function drawCell() {
  scene.begin();
  const a = state.m1, b = state.m2, show = lesson.answer === 'show';
  const [neg, pos] = M[a].E < M[b].E ? [a, b] : [b, a];
  const emf = Math.abs(M[a].E - M[b].E);
  for (const [x0, k] of [[1, a], [9, b]]) {
    scene.rect(x0, 0.6, x0 + 6, 4.8, { fill: ION_COLOR[k] || 'rgba(225,235,245,0.6)' });
    scene.poly([[x0 - 0.1, 5.4], [x0 - 0.1, 0.5], [x0 + 6.1, 0.5], [x0 + 6.1, 5.4]], { color: COLORS.ink, width: 2.5 });
    scene.rect(x0 + 2.4, 1.2, x0 + 3.6, 6.6, { fill: M[k].color, stroke: COLORS.ink, width: 1.5 });
    scene.text(k, x0 + 3, 6, { align: 'center', size: 15, bold: true, bg: false });
    scene.text(`${ion(k)} の水溶液`, x0 + 3, 0.5, { dy: 12, align: 'center', size: 12 });
    if (show && a !== b) scene.text(k === neg ? '負極（−）' : '正極（＋）', x0 + 3, 6.6, { dy: -14, align: 'center', size: 14, bold: true, color: k === neg ? COLORS.main : COLORS.red });
  }
  // 塩橋
  scene.poly([[6.4, 3.8], [6.4, 6], [9.6, 6], [9.6, 3.8]], { color: '#c9b79c', width: 10 });
  scene.text('塩橋', 8, 6, { dy: -12, align: 'center', size: 12, color: COLORS.soft });
  // 導線と電圧計
  scene.poly([[4, 6.6], [4, 8.2], [14, 8.2], [14, 6.6]], { color: COLORS.ink, width: 2 });
  scene.circle(9, 8.2, 18, { px: true, fill: '#fff', color: COLORS.ink, width: 2 });
  scene.text(show && a !== b ? `${fmt(emf, 2)}V` : 'V', 9, 8.2, { align: 'center', size: 12, bold: true, bg: false });
  // 電子の流れ
  if (a !== b && state.playing && show) {
    const xn = neg === a ? 4 : 14, xp = neg === a ? 14 : 4;
    for (let i = 0; i < 8; i++) {
      const f = (i / 8 + state.p * 3) % 1;
      const path = [[xn, 6.6], [xn, 8.2], [xp, 8.2], [xp, 6.6]];
      const L = [1.6, 10, 1.6], tot = 13.2;
      let d = f * tot, x = 0, y = 0;
      for (let s = 0; s < 3; s++) {
        if (d <= L[s] || s === 2) { const t = Math.min(1, d / L[s]); x = path[s][0] + (path[s + 1][0] - path[s][0]) * t; y = path[s][1] + (path[s + 1][1] - path[s][1]) * t; break; }
        d -= L[s];
      }
      scene.circle(x, y, 4.5, { px: true, fill: COLORS.warm });
    }
    scene.text('電子 e⁻ の流れ →', 9, 8.2, { dy: -24, align: 'center', size: 12, bold: true, color: COLORS.warm });
  }
}

function draw() { if (state.mode === 'dip') drawDip(); else drawCell(); }
const redraw = redrawer(draw);

function buildPick() {
  const opt = (list, f) => list.map((k) => `<option value="${k}">${f(k)}</option>`).join('');
  $('pick').innerHTML = state.mode === 'dip'
    ? `<span>金属板</span><select id="metalSel">${opt(METALS, (k) => `${k}（${M[k].name}）`)}</select><span>水溶液</span><select id="ionSel">${opt(IONS, (k) => (k === 'H' ? 'H⁺（塩酸）' : `${ion(k)}（${M[k].name}イオン）`))}</select>`
    : `<span>左の金属</span><select id="m1Sel">${opt(METALS, (k) => `${k}（${M[k].name}）`)}</select><span>右の金属</span><select id="m2Sel">${opt(METALS, (k) => `${k}（${M[k].name}）`)}</select>`;
  for (const [id, k] of [['metalSel', 'metal'], ['ionSel', 'ion'], ['m1Sel', 'm1'], ['m2Sel', 'm2']]) {
    const el = $(id);
    if (el) el.addEventListener('change', (e) => { state[k] = e.target.value; state.p = 0; state.playing = false; update(); });
  }
}

function update() {
  const s = state, hidden = lesson.answer !== 'show';
  document.querySelectorAll('#modeSeg button').forEach((b) => b.classList.toggle('active', b.dataset.m === s.mode));
  for (const [id, k] of [['metalSel', 'metal'], ['ionSel', 'ion'], ['m1Sel', 'm1'], ['m2Sel', 'm2']]) {
    const el = $(id);
    if (el) { el.value = s[k]; el.disabled = !!lesson.lock; }
  }
  const sel = s.mode === 'dip' ? [s.metal, s.ion === 'H' ? 'H₂' : s.ion] : [s.m1, s.m2];
  $('ladder').innerHTML = LADDER.map((k, i) => `<span class="${k === sel[0] ? 'on' : k === sel[1] ? 'on2' : ''}">${k}</span>${i < LADDER.length - 1 ? '<span class="arrow">＞</span>' : ''}`).join('');
  $('playBtn').textContent = s.playing ? '❚❚ 止める' : s.mode === 'dip' ? '▶ 入れてしばらく待つ' : '▶ 導線をつなぐ';
  if (s.mode === 'dip') {
    const r = dipReaction();
    $('eq').innerHTML = '<span></span>';
    hideable($('eq').querySelector('span'), r.eq, hidden);
    $('readout').innerHTML = `反応する？：<b></b>${r.ok ? '<br>酸化（電子を失う）：<b></b><br>還元（電子を受けとる）：<b></b>' : ''}`;
    const bs = $('readout').querySelectorAll('b');
    hideable(bs[0], r.ok ? `する（${s.metal} の方がイオン化傾向が大きい）` : 'しない', hidden);
    if (r.ok) { hideable(bs[1], r.ox, hidden); hideable(bs[2], r.red, hidden); }
    $('hint').textContent = 'イオン化傾向の表で、金属板と水溶液の金属（イオン）の位置をくらべよう。左にある方が陽イオンになる。';
  } else {
    const [neg, pos] = M[s.m1].E < M[s.m2].E ? [s.m1, s.m2] : [s.m2, s.m1];
    $('eq').innerHTML = s.m1 === s.m2 ? '同じ金属では電池にならない' : '<span></span><span></span>';
    if (s.m1 !== s.m2) {
      const [x, y] = $('eq').querySelectorAll('span');
      hideable(x, `負極：${neg} → ${ion(neg)} ＋ ${M[neg].z}e⁻`, hidden);
      hideable(y, `正極：${ion(pos)} ＋ ${M[pos].z}e⁻ → ${pos}`, hidden);
    }
    $('readout').innerHTML = s.m1 === s.m2 ? '' : `負極になるのは：<b></b><br>起電力の目安：<b></b>`;
    const bs = $('readout').querySelectorAll('b');
    if (bs.length) {
      hideable(bs[0], `${neg}（イオン化傾向が大きい方）`, hidden);
      hideable(bs[1], `${fmt(Math.abs(M[s.m1].E - M[s.m2].E), 2)} V（イオン化傾向の差が大きいほど大きい）`, hidden);
    }
    $('hint').textContent = 'Zn と Cu ではダニエル電池になる。金属の組み合わせを変えて、どちらが負極になるか・起電力の大きさをくらべよう。';
  }
  redraw();
}

// ---------- 操作 ----------
let last = 0;
function loop(now) {
  if (!state.playing) return;
  state.p = state.mode === 'dip' ? Math.min(1, state.p + Math.max(0, Math.min(0.05, (now - last) / 1000)) / 6) : state.p + Math.max(0, Math.min(0.05, (now - last) / 1000)) * 0.1;
  last = now;
  if (state.mode === 'dip' && state.p >= 1) state.playing = false;
  redraw();
  if (!state.playing) update();
  if (state.playing) requestAnimationFrame(loop);
}
$('playBtn').addEventListener('click', () => {
  if (state.mode === 'dip' && state.p >= 1) state.p = 0;
  state.playing = !state.playing;
  last = performance.now();
  if (state.playing) requestAnimationFrame(loop);
  update();
});
$('resetBtn').addEventListener('click', () => { state.p = 0; state.playing = false; update(); });
document.querySelectorAll('#modeSeg button').forEach((b) => b.addEventListener('click', () => { state.mode = b.dataset.m; state.p = 0; state.playing = false; buildPick(); update(); }));
buildPick();
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('redox-cell', (v, { entered }) => {
  if (entered) {
    if (v.mode) state.mode = v.mode;
    for (const k of ['metal', 'm1', 'm2']) if (v[k] && M[v[k]]) state[k] = v[k];
    if (v.ion && M[v.ion]) state.ion = v.ion;
    state.p = 0;
    state.playing = false;
    buildPick();
  }
  document.querySelectorAll('#modeSeg button').forEach((b) => { b.disabled = !!v.modeLock && b.dataset.m !== state.mode; });
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
