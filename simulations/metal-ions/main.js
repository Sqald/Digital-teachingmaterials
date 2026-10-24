'use strict';

/*
 * 金属のイオンへのなりやすさ（中3 理1-(6) 化学変化と電池）
 * マグネシウム・亜鉛・銅（・銀）の金属片を、それぞれの金属のイオンをふくむ水溶液に入れる（マイクロスケール実験）。
 * 金属よりイオンになりやすい金属の片を入れると、片がとけてイオンになり、水溶液中のイオンが金属になって出てくる。
 * 結果の表から、イオンへのなりやすさの順（Mg ＞ Zn ＞ Cu ＞ Ag）を決める。予想を ○・× でつけてから答え合わせできる。
 */

const { hideable, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);
const M = {
  Mg: { name: 'マグネシウム', sol: '硫酸マグネシウム', ion: 'Mg²⁺', r: 4, col: '#d9d9d9', solCol: 'rgba(240,240,240,0.6)', dep: '#2b2b2b' },
  Zn: { name: '亜鉛', sol: '硫酸亜鉛', ion: 'Zn²⁺', r: 3, col: '#a8b3bd', solCol: 'rgba(240,240,240,0.6)', dep: '#3a3a3a' },
  Cu: { name: '銅', sol: '硫酸銅', ion: 'Cu²⁺', r: 2, col: '#c87533', solCol: 'rgba(60,150,220,0.45)', dep: '#8a4a1f' },
  Ag: { name: '銀', sol: '硝酸銀', ion: 'Ag⁺', r: 1, col: '#e8e8e8', solCol: 'rgba(240,240,240,0.6)', dep: '#9aa5b1' },
};
const state = { ag: false, pred: {}, checked: false, sel: 'Zn-Cu', predMode: true, t: 0 };
const lesson = { answer: 'show', lock: false };
const keys = () => (state.ag ? ['Mg', 'Zn', 'Cu', 'Ag'] : ['Mg', 'Zn', 'Cu']);
const reacts = (metal, solM) => M[metal].r > M[solM].r;

function update() {
  const hidden = lesson.answer !== 'show' && !state.checked;
  const K = keys();
  $('agChk').checked = state.ag; $('agChk').disabled = lesson.lock; $('predChk').checked = state.predMode;
  $('grid').innerHTML = `<tr><th>金属片 ＼ 水溶液</th>${K.map((s) => `<th>${M[s].sol}<br><small>${M[s].ion}</small></th>`).join('')}</tr>` +
    K.map((m) => `<tr><th>${M[m].name}</th>${K.map((s) => {
      if (m === s) return '<td class="same"></td>';
      const id = `${m}-${s}`, p = state.pred[id], real = reacts(m, s);
      let body = '';
      if (!hidden) body = `<span class="mk ${real ? 'ok' : 'ng'}">${real ? '○' : '×'}</span><br><small>${real ? `${M[s].name}が出る` : '変化なし'}</small>`;
      if (p !== undefined) body = `<span class="mk" style="color:#e2703a">${p ? '○' : '×'}</span>${hidden ? '<br><small>予想</small>' : (p === real ? ' <small class="ok">あたり</small>' : ' <small class="ng">はずれ</small>')}` + (hidden ? '' : `<br>${body}`);
      return `<td data-id="${id}" class="${state.sel === id ? 'sel' : ''}">${body}</td>`;
    }).join('')}</tr>`).join('');
  $('grid').querySelectorAll('td[data-id]').forEach((td) => td.addEventListener('click', () => {
    const id = td.dataset.id;
    if (state.predMode && !state.checked) { const p = state.pred[id]; state.pred[id] = p === undefined ? true : p ? false : undefined; if (state.pred[id] === undefined) delete state.pred[id]; }
    state.sel = id; state.t = 0; update();
  }));
  const [m, s] = state.sel.split('-');
  const real = reacts(m, s);
  $('detail').innerHTML = `<b style="color:inherit;font-size:1rem">${M[m].name}片 ＋ ${M[s].sol}水溶液</b><br><span id="d1"></span>`;
  hideable($('d1'), real ? `${M[m].name}は${M[s].name}よりイオンになりやすい。<br>${M[m].name}が電子を出して ${M[m].ion} になってとけ、${M[s].ion} が電子を受けとって${M[s].name}になって片の表面に出てくる。<br>${m} → ${M[m].ion} ＋ ${M[m].ion.includes('²') ? '2' : ''}e⁻、${M[s].ion} ＋ ${M[s].ion.includes('²') ? '2' : ''}e⁻ → ${s}` : `${M[m].name}は${M[s].name}よりイオンになりにくいので、変化しない`, hidden);
  const order = K.slice().sort((a, b) => M[b].r - M[a].r);
  $('rank').innerHTML = hidden ? '<span>？</span>' : order.map((k) => `<span>${M[k].name}（${k}）</span>`).join('＞');
}

const cv = $('scene'), ctx = cv.getContext('2d');
function draw() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  const c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, [m, s] = state.sel.split('-'), hidden = lesson.answer !== 'show' && !state.checked;
  const real = reacts(m, s) && !hidden, p = Math.min(1, state.t / 6);
  c.clearRect(0, 0, W, H);
  const cx = W * 0.3, cy = H * 0.55, R = Math.min(W * 0.18, H * 0.38);
  // くぼみ（上から見た図）
  let solCol = M[s].solCol;
  if (real && s === 'Cu') solCol = `rgba(60,150,220,${0.45 * (1 - p * 0.8)})`;
  c.fillStyle = solCol; c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#9aa5b1'; c.lineWidth = 3; c.stroke();
  c.save(); c.translate(cx, cy); c.rotate(-0.4);
  c.fillStyle = M[m].col; c.fillRect(-R * 0.6, -R * 0.18, R * 1.2, R * 0.36); c.strokeStyle = '#5b6672'; c.lineWidth = 1; c.strokeRect(-R * 0.6, -R * 0.18, R * 1.2, R * 0.36);
  if (real) { c.fillStyle = M[s].dep; for (let k = 0; k < 40 * p; k++) { const x = -R * 0.6 + ((k * 37) % 100) / 100 * R * 1.2, y = -R * 0.18 + ((k * 53) % 100) / 100 * R * 0.36; c.beginPath(); c.arc(x, y, 2 + (k % 3), 0, Math.PI * 2); c.fill(); } if (s === 'Ag') { c.strokeStyle = '#bfc6cc'; c.lineWidth = 1.5; for (let k = 0; k < 10 * p; k++) { c.beginPath(); c.moveTo(R * 0.6 - k * 8, -R * 0.18); c.lineTo(R * 0.6 - k * 8 + 6, -R * 0.18 - 12 - (k % 3) * 6); c.stroke(); } } }
  c.restore();
  c.fillStyle = '#1f2933'; c.font = `700 13px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(`${M[m].name}片 ／ ${M[s].sol}水溶液`, cx, cy + R + 18);
  // 原子・イオンのモデル
  const mx = W * 0.72;
  c.fillText('原子・イオンのモデル', mx, H * 0.12);
  if (hidden) { c.fillStyle = '#5b6672'; c.fillText('（結果を見ると表示）', mx, H * 0.5); return; }
  const atom = (x, y, col, t, ion) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, 14, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#1f2933'; c.lineWidth = 1; c.stroke(); c.fillStyle = ion ? '#fff' : '#1f2933'; c.font = `700 10px ${FONT}`; c.fillText(t, x, y); };
  if (real) {
    const k = (state.t % 3) / 3;
    atom(mx - 70, H * 0.4, M[m].col, m, false); c.fillStyle = '#1f2933'; c.font = `700 14px ${FONT}`; c.fillText('→', mx - 35, H * 0.4); atom(mx, H * 0.4, '#9b59b6', M[m].ion, true);
    atom(mx - 70, H * 0.72, '#1f8fbf', M[s].ion, true); c.fillStyle = '#1f2933'; c.fillText('→', mx - 35, H * 0.72); atom(mx, H * 0.72, M[s].col, s, false);
    c.fillStyle = '#1f7ad1'; c.beginPath(); c.arc(mx + 50, H * 0.4 + (H * 0.32) * k, 5, 0, Math.PI * 2); c.fill(); c.font = `11px ${FONT}`; c.fillText('e⁻', mx + 64, H * 0.56);
  } else { c.fillStyle = '#5b6672'; c.fillText('電子のやりとりは起こらない', mx, H * 0.5); }
}
let last = performance.now();
function tick(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; state.t += dt; draw(); requestAnimationFrame(tick); }
$('agChk').addEventListener('change', (e) => { state.ag = e.target.checked; if (!state.ag && state.sel.includes('Ag')) state.sel = 'Zn-Cu'; update(); });
$('predChk').addEventListener('change', (e) => { state.predMode = e.target.checked; update(); });
$('checkBtn').addEventListener('click', () => { state.checked = true; update(); });
$('clearBtn').addEventListener('click', () => { state.pred = {}; state.checked = false; update(); });
update();
requestAnimationFrame(tick);

window.Steps.init('metal-ions', (v, { entered }) => {
  if (entered) {
    if (v.ag === 'on') state.ag = true; else if (v.ag === 'off') { state.ag = false; if (state.sel.includes('Ag')) state.sel = 'Zn-Cu'; }
    if (v.clear) { state.pred = {}; state.checked = false; }
  }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
