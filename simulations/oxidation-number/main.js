'use strict';

/*
 * 酸化数と酸化還元（化学基礎 (3) 酸化還元反応）
 * 反応ごとに物質と原子の酸化数を持つ。左辺と右辺で同じ元素の酸化数をくらべて、増えた・減ったを色分けする。
 * 計算機：化学式を読み、決まった酸化数（H ＋1、O −2、アルカリ金属 ＋1 など）から、残り 1 種類の元素の酸化数を求める。
 */

const { hideable, fmt } = window.Plot;
const $ = (id) => document.getElementById(id);
// [表示, [[元素, 酸化数], …]]、'→' で左右を分ける
const RX = [
  { n: '銅の酸化 2Cu ＋ O₂ → 2CuO', s: [['2Cu', [['Cu', 0]]], ['O₂', [['O', 0]]], '→', ['2CuO', [['Cu', 2], ['O', -2]]]] },
  { n: '酸化銅の還元 CuO ＋ H₂ → Cu ＋ H₂O', s: [['CuO', [['Cu', 2], ['O', -2]]], ['H₂', [['H', 0]]], '→', ['Cu', [['Cu', 0]]], ['H₂O', [['H', 1], ['O', -2]]]] },
  { n: '亜鉛と塩酸 Zn ＋ 2HCl → ZnCl₂ ＋ H₂', s: [['Zn', [['Zn', 0]]], ['2HCl', [['H', 1], ['Cl', -1]]], '→', ['ZnCl₂', [['Zn', 2], ['Cl', -1]]], ['H₂', [['H', 0]]]] },
  { n: 'ヨウ化カリウムと塩素 2KI ＋ Cl₂ → 2KCl ＋ I₂', s: [['2KI', [['K', 1], ['I', -1]]], ['Cl₂', [['Cl', 0]]], '→', ['2KCl', [['K', 1], ['Cl', -1]]], ['I₂', [['I', 0]]]] },
  { n: '鉄の製錬 Fe₂O₃ ＋ 3CO → 2Fe ＋ 3CO₂', s: [['Fe₂O₃', [['Fe', 3], ['O', -2]]], ['3CO', [['C', 2], ['O', -2]]], '→', ['2Fe', [['Fe', 0]]], ['3CO₂', [['C', 4], ['O', -2]]]] },
  { n: '二酸化硫黄と硫化水素 SO₂ ＋ 2H₂S → 3S ＋ 2H₂O', s: [['SO₂', [['S', 4], ['O', -2]]], ['2H₂S', [['H', 1], ['S', -2]]], '→', ['3S', [['S', 0]]], ['2H₂O', [['H', 1], ['O', -2]]]] },
  { n: '過マンガン酸イオンと過酸化水素 2MnO₄⁻ ＋ 5H₂O₂ ＋ 6H⁺ → 2Mn²⁺ ＋ 5O₂ ＋ 8H₂O', s: [['2MnO₄⁻', [['Mn', 7], ['O', -2]]], ['5H₂O₂', [['H', 1], ['O', -1]]], ['6H⁺', [['H', 1]]], '→', ['2Mn²⁺', [['Mn', 2]]], ['5O₂', [['O', 0]]], ['8H₂O', [['H', 1], ['O', -2]]]] },
  { n: '中和（くらべる用）NaOH ＋ HCl → NaCl ＋ H₂O', s: [['NaOH', [['Na', 1], ['O', -2], ['H', 1]]], ['HCl', [['H', 1], ['Cl', -1]]], '→', ['NaCl', [['Na', 1], ['Cl', -1]]], ['H₂O', [['H', 1], ['O', -2]]]] },
];
const state = { rx: 0, formula: 'KMnO4' };
const lesson = { answer: 'show', lock: false };
$('rxSel').innerHTML = RX.map((r, i) => `<option value="${i}">${r.n}</option>`).join('');
const sgn = (v) => (v > 0 ? `＋${v}` : v < 0 ? `−${-v}` : '0');
function analyze(R) {
  const k = R.s.indexOf('→'), L = R.s.slice(0, k), Rr = R.s.slice(k + 1), map = (side) => { const m = {}; side.forEach(([, at]) => at.forEach(([e, v]) => { (m[e] = m[e] || new Set()).add(v); })); return m; };
  const ml = map(L), mr = map(Rr), up = new Set(), down = new Set(), change = [];
  // 片方の辺にしか出てこない酸化数どうしを「変わった」とみなす
  for (const e of Object.keys(ml)) if (mr[e]) { const lo = [...ml[e]].filter((v) => !mr[e].has(v)), ro = [...mr[e]].filter((v) => !ml[e].has(v)); for (const a of lo) for (const b of ro) { if (b > a) up.add(`${e}${a}`); else down.add(`${e}${a}`); change.push([e, a, b]); } }
  const uniq = change;
  return { k, up, down, change: uniq };
}
function render() {
  const hidden = lesson.answer !== 'show', R = RX[state.rx], A = analyze(R);
  $('rxSel').value = state.rx; $('rxSel').disabled = lesson.lock;
  const rightUp = new Set(A.change.filter((c) => c[2] > c[1]).map((c) => `${c[0]}${c[2]}`)), rightDown = new Set(A.change.filter((c) => c[2] < c[1]).map((c) => `${c[0]}${c[2]}`));
  $('rx').innerHTML = R.s.map((sp, i) => {
    if (sp === '→') return '<div class="op">→</div>';
    const left = i < A.k, sep = i > 0 && R.s[i - 1] !== '→' ? '<div class="op">＋</div>' : '';
    const ox = sp[1].map(([e, v]) => { const key = `${e}${v}`, cls = hidden ? '' : left ? (A.up.has(key) ? 'up' : A.down.has(key) ? 'down' : '') : (rightUp.has(key) ? 'up' : rightDown.has(key) ? 'down' : ''); return `<span class="${cls}" data-v="${sgn(v)}">${e} ${hidden ? '？' : sgn(v)}</span>`; }).join('');
    return `${sep}<div class="sp"><div class="f">${sp[0]}</div><div class="ox">${ox}</div></div>`;
  }).join('');
  if (hidden) $('rx').querySelectorAll('.ox span').forEach((s) => { s.classList.add('reveal'); s.title = '押すと開きます'; s.onclick = () => { s.textContent = `${s.textContent.split(' ')[0]} ${s.dataset.v}`; s.classList.remove('reveal'); s.onclick = null; }; });
  const ox = A.change.filter((c) => c[2] > c[1]).map((c) => `${c[0]}（${sgn(c[1])} → ${sgn(c[2])}）`), red = A.change.filter((c) => c[2] < c[1]).map((c) => `${c[0]}（${sgn(c[1])} → ${sgn(c[2])}）`);
  const red1 = R.s.slice(0, A.k).filter((sp) => sp[1].some(([e, v]) => A.down.has(`${e}${v}`))).map((sp) => sp[0].replace(/^\d+/, '')), ox1 = R.s.slice(0, A.k).filter((sp) => sp[1].some(([e, v]) => A.up.has(`${e}${v}`))).map((sp) => sp[0].replace(/^\d+/, ''));
  $('summary').innerHTML = `酸化された原子：<b></b><br>還元された原子：<span></span><br>酸化剤・還元剤：<i></i>`;
  hideable($('summary').querySelector('b'), ox.length ? ox.join('、') : 'なし', hidden);
  hideable($('summary').querySelector('span'), red.length ? red.join('、') : 'なし', hidden);
  hideable($('summary').querySelector('i'), A.change.length ? `酸化剤（相手を酸化し、自分は還元される）${red1.join('・')}、還元剤 ${ox1.join('・')}` : '酸化数の変わる原子がない → 酸化還元反応ではない', hidden);
}
// 計算機
const FIX = { H: 1, O: -2, F: -1, Li: 1, Na: 1, K: 1, Rb: 1, Cs: 1, Mg: 2, Ca: 2, Ba: 2, Sr: 2, Zn: 2, Al: 3 };
function parse(str) {
  let s = str.replace(/\s/g, ''), charge = 0; const m = s.match(/\^?(\d*)([+-])$/);
  if (m) { charge = (m[2] === '+' ? 1 : -1) * (m[1] ? Number(m[1]) : 1); s = s.slice(0, s.length - m[0].length); }
  const cnt = {}; let i = 0;
  const group = (str2, mul) => { const re = /([A-Z][a-z]?)(\d*)|\(([^)]*)\)(\d*)/g; let t; while ((t = re.exec(str2))) { if (t[1]) cnt[t[1]] = (cnt[t[1]] || 0) + (t[2] ? Number(t[2]) : 1) * mul; else group(t[3], (t[4] ? Number(t[4]) : 1) * mul); } };
  void i; group(s, 1); return { cnt, charge };
}
function calcOx() {
  const hidden = lesson.answer !== 'show', { cnt, charge } = parse(state.formula), els = Object.keys(cnt);
  if (!els.length) { $('calc').textContent = '化学式を入力してください'; return; }
  const peroxide = /^H2O2$|^Na2O2$|^BaO2$/.test(state.formula.replace(/\s/g, ''));
  const fixed = (e) => (e === 'O' && peroxide ? -1 : FIX[e]);
  if (els.length === 1) { $('calc').innerHTML = `${els[0]} だけでできている → <b></b>`; hideable($('calc').querySelector('b'), charge ? `イオンなので ${sgn(charge / cnt[els[0]])}` : '単体なので 0', hidden); return; }
  let unk = els.filter((e) => fixed(e) === undefined);
  if (unk.length === 0) unk = [els.find((e) => e !== 'H' && e !== 'O') || els[0]];
  if (unk.length > 1) { $('calc').innerHTML = `決まった酸化数をもたない元素が 2 つ以上あります（${unk.join('・')}）。<br>この計算機では 1 つだけのときに求められます。`; return; }
  const u = unk[0], known = els.filter((e) => e !== u), sum = known.reduce((a, e) => a + fixed(e) * cnt[e], 0), x = (charge - sum) / cnt[u];
  const eq = `${cnt[u] > 1 ? cnt[u] : ''}x ${known.map((e) => `＋ (${sgn(fixed(e))}) × ${cnt[e]}`).join(' ')} ＝ ${sgn(charge)}`;
  $('calc').innerHTML = `${known.map((e) => `${e}：${sgn(fixed(e))}`).join('、')}${peroxide ? '（過酸化物の O は −1）' : ''}<br>${u} の酸化数を x とすると<br>${eq}<br>${u} の酸化数：<b></b>`;
  hideable($('calc').querySelector('b'), `x ＝ ${Number.isInteger(x) ? sgn(x) : `${fmt(x, 3)}（平均の値）`}`, hidden);
}
$('rxSel').addEventListener('change', (e) => { state.rx = Number(e.target.value); render(); });
$('fIn').addEventListener('input', (e) => { state.formula = e.target.value; calcOx(); });
render(); calcOx();

window.Steps.init('oxidation-number', (v, { entered }) => {
  if (entered) { const x = Number(v.reaction); if (v.reaction !== null && v.reaction !== '' && v.reaction !== undefined && Number.isFinite(x)) state.rx = Math.max(0, Math.min(RX.length - 1, Math.round(x))); if (v.formula) { state.formula = v.formula; $('fIn').value = v.formula; } }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  render(); calcOx();
});
