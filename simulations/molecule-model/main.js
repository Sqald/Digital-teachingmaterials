'use strict';

/*
 * 原子・分子のモデルと化学反応式（中2 理科 第1分野 (4) 化学変化と原子・分子）
 * 化学変化の前後で、原子の種類と数は変わらない。分子のモデルを並べて、
 * 左右の原子の数が等しくなるように係数を決める。
 */

const { COLORS, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);

const ATOMS = {
  H: { name: '水素', color: '#ffffff', r: 13 },
  O: { name: '酸素', color: '#e0503a', r: 17 },
  C: { name: '炭素', color: '#3d4852', r: 17, text: '#fff' },
  Cu: { name: '銅', color: '#d18a4a', r: 19 },
  Fe: { name: '鉄', color: '#8a96a3', r: 19 },
  S: { name: '硫黄', color: '#f2d23a', r: 18 },
  Ag: { name: '銀', color: '#d9dee3', r: 19 },
  Mg: { name: 'マグネシウム', color: '#b7d6a8', r: 18 },
  Cl: { name: '塩素', color: '#9ed46a', r: 18 },
  N: { name: '窒素', color: '#7aa8e0', r: 16 },
};

// 物質：式の表示と、モデルの原子の並び（はじめが中心）
const SP = {
  H2: { f: 'H<sub>2</sub>', atoms: ['H', 'H'] },
  O2: { f: 'O<sub>2</sub>', atoms: ['O', 'O'] },
  H2O: { f: 'H<sub>2</sub>O', atoms: ['O', 'H', 'H'] },
  C: { f: 'C', atoms: ['C'] },
  CO2: { f: 'CO<sub>2</sub>', atoms: ['C', 'O', 'O'], linear: true },
  Fe: { f: 'Fe', atoms: ['Fe'] },
  S: { f: 'S', atoms: ['S'] },
  FeS: { f: 'FeS', atoms: ['Fe', 'S'] },
  Ag2O: { f: 'Ag<sub>2</sub>O', atoms: ['O', 'Ag', 'Ag'], solid: true },
  Ag: { f: 'Ag', atoms: ['Ag'] },
  CuO: { f: 'CuO', atoms: ['Cu', 'O'], solid: true },
  Cu: { f: 'Cu', atoms: ['Cu'] },
  Mg: { f: 'Mg', atoms: ['Mg'] },
  MgO: { f: 'MgO', atoms: ['Mg', 'O'], solid: true },
  CuCl2: { f: 'CuCl<sub>2</sub>', atoms: ['Cu', 'Cl', 'Cl'] },
  Cl2: { f: 'Cl<sub>2</sub>', atoms: ['Cl', 'Cl'] },
  N2: { f: 'N<sub>2</sub>', atoms: ['N', 'N'] },
  NH3: { f: 'NH<sub>3</sub>', atoms: ['N', 'H', 'H', 'H'] },
};

const REACTIONS = {
  water: { name: '水素の燃焼（水の生成）', L: ['H2', 'O2'], R: ['H2O'], ans: [2, 1, 2], desc: '水素と酸素が結びついて水ができる。' },
  electrolysis: { name: '水の電気分解', L: ['H2O'], R: ['H2', 'O2'], ans: [2, 2, 1], desc: '水に電流を流すと、水素と酸素に分かれる。' },
  carbon: { name: '炭素の燃焼', L: ['C', 'O2'], R: ['CO2'], ans: [1, 1, 1], desc: '炭素が酸素と結びついて二酸化炭素ができる。' },
  ironS: { name: '鉄と硫黄の反応', L: ['Fe', 'S'], R: ['FeS'], ans: [1, 1, 1], desc: '鉄と硫黄が結びついて硫化鉄ができる。' },
  silver: { name: '酸化銀の熱分解', L: ['Ag2O'], R: ['Ag', 'O2'], ans: [2, 4, 1], desc: '酸化銀を加熱すると、銀と酸素に分かれる。' },
  mg: { name: 'マグネシウムの燃焼', L: ['Mg', 'O2'], R: ['MgO'], ans: [2, 1, 2], desc: 'マグネシウムが酸素と結びついて酸化マグネシウムができる。' },
  cuOx: { name: '銅の酸化', L: ['Cu', 'O2'], R: ['CuO'], ans: [2, 1, 2], desc: '銅を加熱すると酸素と結びついて酸化銅ができる。' },
  reduction: { name: '酸化銅の還元（炭素）', L: ['CuO', 'C'], R: ['Cu', 'CO2'], ans: [2, 1, 2, 1], desc: '酸化銅と炭素を加熱すると、酸化銅は酸素をうばわれて銅になる。' },
  cucl2: { name: '塩化銅の電気分解', L: ['CuCl2'], R: ['Cu', 'Cl2'], ans: [1, 1, 1], desc: '塩化銅水溶液に電流を流すと、銅と塩素に分かれる。' },
  ammonia: { name: 'アンモニアの合成', L: ['N2', 'H2'], R: ['NH3'], ans: [1, 3, 2], desc: '窒素と水素からアンモニアができる。' },
};

const state = { rx: 'water', k: [1, 1, 1] };
const lesson = { lock: false, answerBtn: true };

const rx = () => REACTIONS[state.rx];
const species = () => [...rx().L, ...rx().R];

function counts(side) {
  const r = rx();
  const list = side === 'L' ? r.L : r.R;
  const off = side === 'L' ? 0 : r.L.length;
  const c = {};
  list.forEach((sp, i) => SP[sp].atoms.forEach((a) => { c[a] = (c[a] || 0) + state.k[off + i]; }));
  return c;
}
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
function balanced() {
  const L = counts('L'), R = counts('R');
  const keys = new Set([...Object.keys(L), ...Object.keys(R)]);
  return [...keys].every((a) => L[a] === R[a]);
}

// ---------- モデルをかく ----------
function drawAtom(ctx, a, x, y, scale) {
  const A = ATOMS[a];
  const r = A.r * scale;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = A.color;
  ctx.fill();
  ctx.strokeStyle = COLORS.ink;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = A.text || COLORS.ink;
  ctx.font = `bold ${Math.round(12 * scale + 2)}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(a, x, y + 0.5);
}
function drawMolecule(ctx, sp, x, y, scale) {
  const d = SP[sp];
  const atoms = d.atoms;
  if (atoms.length === 1) { drawAtom(ctx, atoms[0], x, y, scale); return; }
  const c = atoms[0];
  const rc = ATOMS[c].r * scale;
  const pos = [];
  const others = atoms.slice(1);
  if (atoms.length === 2) {
    const r2 = ATOMS[atoms[1]].r * scale;
    pos.push([atoms[0], x - r2 * 0.75, y], [atoms[1], x + rc * 0.75, y]);
  } else if (d.linear) {
    pos.push([others[0], x - rc * 1.45, y], [c, x, y], [others[1], x + rc * 1.45, y]);
  } else {
    // 中心のまわりに（下側に広げる）
    others.forEach((a, i) => {
      const n = others.length;
      const ang = Math.PI / 2 + (i - (n - 1) / 2) * (n === 2 ? 1.85 : 1.3);
      const rr = rc + ATOMS[a].r * scale * 0.55;
      pos.push([a, x + Math.cos(ang) * rr, y + Math.sin(ang) * rr * 0.9]);
    });
    pos.push([c, x, y - rc * 0.2]);
  }
  for (const [a, px, py] of pos) drawAtom(ctx, a, px, py, scale);
}

function draw() {
  const c = $('mol');
  const rect = c.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  c.width = Math.round(rect.width * dpr);
  c.height = Math.round(rect.height * dpr);
  const ctx = c.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, rect.width, rect.height);
  const sps = species();
  const nL = rx().L.length;
  const colW = rect.width / (sps.length + 0.6);
  const maxK = Math.max(...state.k);
  const scale = Math.min(1.5, (rect.height - 40) / (maxK * 52), colW / 110);
  // 左右の背景
  ctx.fillStyle = 'rgba(31,122,209,0.06)';
  ctx.fillRect(0, 0, colW * (nL + 0.3), rect.height);
  ctx.fillStyle = 'rgba(226,112,58,0.06)';
  ctx.fillRect(colW * (nL + 0.3), 0, rect.width, rect.height);
  ctx.fillStyle = COLORS.soft;
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('反応の前', 8, 6);
  ctx.fillText('反応の後', colW * (nL + 0.3) + 8, 6);
  const xOf = (i) => colW * (i + 0.5 + (i >= nL ? 0.6 : 0));
  sps.forEach((sp, i) => {
    const x = xOf(i);
    const k = state.k[i];
    const step = Math.min(52 * scale, (rect.height - 40) / Math.max(1, k));
    const y0 = rect.height / 2 - ((k - 1) * step) / 2 + 8;
    for (let j = 0; j < k; j++) drawMolecule(ctx, sp, x, y0 + j * step, scale);
    // ＋ と →
    ctx.fillStyle = COLORS.soft;
    ctx.font = `bold 22px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (i < sps.length - 1) {
      ctx.fillText(i === nL - 1 ? '→' : '＋', (x + xOf(i + 1)) / 2, rect.height / 2 + 8);
    }
  });
}

// ---------- 表示 ----------
function update() {
  const r = rx();
  $('rxSel').value = state.rx;
  $('desc').textContent = r.desc;
  const term = (sp, k) => `${k === 1 ? '' : k}${SP[sp].f}`;
  const nL = r.L.length;
  $('eq').innerHTML = `${r.L.map((sp, i) => term(sp, state.k[i])).join(' ＋ ')} → ${r.R.map((sp, i) => term(sp, state.k[nL + i])).join(' ＋ ')}`;
  // 係数のボタン
  const box = $('coef');
  box.innerHTML = '';
  species().forEach((sp, i) => {
    if (i === nL) { const o = document.createElement('span'); o.className = 'op'; o.textContent = '→'; box.append(o); }
    else if (i > 0) { const o = document.createElement('span'); o.className = 'op'; o.textContent = '＋'; box.append(o); }
    const el = document.createElement('span');
    el.className = 'sp';
    el.innerHTML = `<button type="button" aria-label="減らす">−</button><b>${state.k[i]}</b><button type="button" aria-label="増やす">＋</button><span>${SP[sp].f}</span>`;
    const [minus, plus] = el.querySelectorAll('button');
    minus.disabled = lesson.lock || state.k[i] <= 1;
    plus.disabled = lesson.lock || state.k[i] >= 6;
    minus.addEventListener('click', () => { state.k[i] = Math.max(1, state.k[i] - 1); update(); });
    plus.addEventListener('click', () => { state.k[i] = Math.min(6, state.k[i] + 1); update(); });
    box.append(el);
  });
  // 原子の数
  const L = counts('L'), R = counts('R');
  const keys = [...new Set([...Object.keys(L), ...Object.keys(R)])];
  const t = $('table');
  t.innerHTML = '<tr><th>原子</th><th>前</th><th>後</th><th></th></tr>';
  for (const a of keys) {
    const ok = L[a] === R[a];
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${a}（${ATOMS[a].name}）</td><td>${L[a] || 0}</td><td>${R[a] || 0}</td><td class="${ok ? 'ok' : 'ng'}">${ok ? '○' : '×'}</td>`;
    t.append(tr);
  }
  const bal = balanced();
  const g = state.k.reduce((a, b) => gcd(a, b));
  $('status').innerHTML = bal
    ? (g > 1 ? 'つり合っています。でも係数はもっと小さい整数にできます（全部 ' + g + ' でわれる）。' : '<b style="color:#23885b">原子の数がつり合いました！</b>　化学反応式の完成です。')
    : '左右で数がちがう原子があります。';
  $('answerBtn').hidden = !lesson.answerBtn;
  // 凡例
  $('legend').innerHTML = keys.map((a) => `<span><span style="display:inline-block;width:14px;height:14px;border-radius:50%;background:${ATOMS[a].color};border:1px solid #1f2933;vertical-align:middle;margin-right:4px"></span>${a}：${ATOMS[a].name}</span>`).join('');
  draw();
}

// ---------- 操作 ----------
for (const [id, r] of Object.entries(REACTIONS)) {
  const o = document.createElement('option');
  o.value = id;
  o.textContent = r.name;
  $('rxSel').append(o);
}
function setRx(id, coef) {
  state.rx = id;
  const n = REACTIONS[id].L.length + REACTIONS[id].R.length;
  state.k = coef === 'answer' ? [...REACTIONS[id].ans] : Array(n).fill(1);
}
$('rxSel').addEventListener('change', (e) => { setRx(e.target.value); update(); });
$('answerBtn').addEventListener('click', () => { state.k = [...rx().ans]; update(); });

setRx('water');
new ResizeObserver(draw).observe($('mol'));
update();

// ---------- 授業の流れ ----------
window.Steps.init('molecule-model', (v, { entered }) => {
  if (entered) {
    if (v.rx && REACTIONS[v.rx]) setRx(v.rx, v.coef);
    else if (v.coef === 'answer') state.k = [...rx().ans];
    else if (v.coef === 'one') state.k = state.k.map(() => 1);
  }
  $('rxSel').disabled = !!v.rxLock;
  lesson.lock = v.coef === 'answer' && !!v.rxLock;
  lesson.answerBtn = v.answerBtn !== false;
  update();
});
