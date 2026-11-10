'use strict';

/*
 * 基礎代謝と運動のエネルギー。
 *   基礎代謝 ＝ 基礎代謝基準値（kcal/kg/日、日本人の食事摂取基準 2020 年版）× 体重
 *   活動のエネルギー ＝ 1.05 × メッツ × 時間 × 体重（身体活動のメッツ表（国立健康・栄養研究所）の値を丸めた目安）
 *   ねている時間は 0.9 メッツ。合計 ÷ 基礎代謝 を「身体活動レベル」の目安として出す。
 *   食べもののエネルギーは日本食品標準成分表をもとにした 1 つ分の目安。あまり ÷ 7,200 kcal を体の脂肪の変化の目安とする。
 */
const { $, canvas, seg, num, esc } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const BMR = { m: [[6, 44.3], [8, 40.8], [10, 37.4], [12, 31.0], [15, 27.0], [18, 23.7], [30, 22.5], [50, 21.8], [65, 21.6], [75, 21.5]], f: [[6, 41.9], [8, 38.3], [10, 34.8], [12, 29.6], [15, 25.3], [18, 22.1], [30, 21.9], [50, 20.7], [65, 20.7], [75, 20.7]] };
const ACT = { 'ねる': 0.9, 'すわって授業': 1.5, 'すわって勉強': 1.5, 'ゲーム・スマホ': 1.3, 'テレビ': 1.3, '食事': 1.5, '身じたく': 2.0, '歩く': 3.5, '自転車': 6.8, 'ゆっくり自転車': 4.0, '家事': 2.5, 'そうじ': 3.3, '体育': 5.0, 'サッカー': 7.0, 'バスケットボール': 6.5, 'テニス': 7.3, '水泳': 8.0, 'ランニング': 8.3, 'ダンス': 5.0, '吹奏楽': 2.5, '卓球': 4.0, 'なわとび': 11.8 };
const FOOD = { 'ごはん（茶わん 1 ぱい）': 234, 'おにぎり': 180, '食パン（6 枚切り 1 枚）': 149, 'みそしる': 40, '牛乳（200 mL）': 134, 'たまご焼き': 90, 'からあげ（3 個）': 280, 'ハンバーグ': 300, 'サラダ': 30, 'カレーライス': 700, 'ラーメン': 500, '給食': 830, 'ポテトチップス（1 ふくろ 60 g）': 330, 'チョコレート（板 1 枚 50 g）': 280, 'アイスクリーム': 200, 'コーラ（500 mL）': 225, 'スポーツドリンク（500 mL）': 105, 'バナナ': 86, 'りんご（1/2 個）': 70, 'ショートケーキ': 330 };
const state = { sex: 'm', age: 13, w: 45 };
const lesson = { answer: 'show' };
const cv = $('cv');
const bmrPer = () => { const t = BMR[state.sex]; let v = t[0][1]; for (const [a, x] of t) if (state.age >= a) v = x; return v; };
function parse(text, table, defUnit) {
  return text.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const m = l.match(/^(.*?)[\s　]+([\d.]+)\s*(時間|分|個|こ|つ|杯|はい|本|枚)?$/), name = (m ? m[1] : l).trim(), x = m ? Number(m[2]) * (m[3] === '分' ? 1 / 60 : 1) : defUnit;
    const key = Object.keys(table).find((k) => k === name) || Object.keys(table).find((k) => k.startsWith(name) || name.startsWith(k.replace(/（.*$/, '')));
    return { name, key, x, v: key ? table[key] : null };
  });
}
const PAL = ['#1f7ad1', '#23885b', '#8a4fd1', '#e2703a', '#d0402b', '#c99a2e', '#2a9d8f', '#7b8794', '#b5527b', '#4e79a7'];
function totals() {
  const A = parse($('actIn').value, ACT, 1), F = parse($('foodIn').value, FOOD, 1), w = state.w;
  const acts = A.filter((a) => a.v !== null).map((a) => ({ ...a, kcal: 1.05 * a.v * a.x * w })), foods = F.filter((f) => f.v !== null).map((f) => ({ ...f, kcal: f.v * f.x }));
  const hours = A.filter((a) => a.v !== null).reduce((s, a) => s + a.x, 0), out = acts.reduce((s, a) => s + a.kcal, 0), inn = foods.reduce((s, f) => s + f.kcal, 0);
  return { A, F, acts, foods, hours, out, inn, bmr: bmrPer() * w };
}
function draw() {
  const { ctx, W, H } = canvas(cv), hide = lesson.answer !== 'show', T = totals(), mx = Math.max(T.out, T.inn, 1000) * 1.08, L = 70, R = W - 12, X = (k) => L + (k / mx) * (R - L), bh = Math.min(48, H * 0.22);
  const rows = [['使う', T.acts, H * 0.18], ['食べる', T.foods, H * 0.58]];
  ctx.font = '12px sans-serif';
  rows.forEach(([name, list, y]) => {
    ctx.fillStyle = '#1f2933'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText(name, L - 8, y + bh / 2);
    let x = 0; list.forEach((it, i) => { const w2 = X(x + it.kcal) - X(x); ctx.fillStyle = PAL[i % PAL.length]; if (!(hide && name === '使う')) ctx.fillRect(X(x), y, Math.max(0, w2 - 1), bh); if (w2 > 44 && !(hide && name === '使う')) { ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.font = '10px sans-serif'; ctx.fillText(it.key.replace(/（.*$/, '').slice(0, 6), X(x) + w2 / 2, y + bh / 2); ctx.font = '12px sans-serif'; } x += it.kcal; });
    if (hide && name === '使う') { ctx.fillStyle = '#e6e9ed'; ctx.fillRect(L, y, R - L, bh); ctx.fillStyle = '#5b6672'; ctx.textAlign = 'center'; ctx.fillText('？', (L + R) / 2, y + bh / 2); }
  });
  if (!hide) { ctx.strokeStyle = '#1f2933'; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(X(T.bmr), H * 0.1); ctx.lineTo(X(T.bmr), H * 0.18 + bh + 6); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = '#1f2933'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.font = '11px sans-serif'; ctx.fillText(`基礎代謝 ${Math.round(T.bmr)}`, X(T.bmr), H * 0.1); }
  ctx.fillStyle = '#5b6672'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; const st = mx > 3000 ? 1000 : 500; for (let k = 0; k <= mx; k += st) ctx.fillText(`${k}`, X(k), H - 14);
  ctx.textAlign = 'right'; ctx.fillText('kcal', R, H - 26);
}
const redraw = redrawer(draw);

function render() {
  const hide = lesson.answer !== 'show', T = totals(), q = (s) => (hide ? '？' : s), diff = T.inn - T.out;
  $('ageR').value = state.age; $('ageV').textContent = `${state.age} 才`; $('wR').value = state.w; $('wV').textContent = `${state.w} kg`;
  $('stats').innerHTML = [['基礎代謝', q(`${Math.round(T.bmr)} kcal`)], ['1 日に使う', q(`${Math.round(T.out)} kcal`)], ['食べた', `${Math.round(T.inn)} kcal`], ['差', q(`${diff >= 0 ? '＋' : '−'}${Math.abs(Math.round(diff))} kcal`)]].map(([k, v]) => `<div class="stat"><span class="k">${k}</span><span class="v">${v}</span></div>`).join('');
  const unknown = [...T.A, ...T.F].filter((x) => x.v === null).map((x) => esc(x.name));
  $('calc').innerHTML = `${hide ? '1 日に何 kcal 使っていると思う？' : `基礎代謝 ＝ ${bmrPer()} × ${state.w} ＝ ${Math.round(T.bmr)} kcal（${state.age} 才${state.sex === 'm' ? '男子' : '女子'}の基礎代謝基準値 ${bmrPer()} kcal/kg/日）<br>${T.acts.slice(0, 4).map((a) => `${esc(a.key)}：1.05 × ${a.v} × ${a.x.toFixed(2)} 時間 × ${state.w} ＝ ${Math.round(a.kcal)}`).join('<br>')}${T.acts.length > 4 ? '<br>…' : ''}<br>使うエネルギー ÷ 基礎代謝 ＝ ${(T.out / T.bmr).toFixed(2)}（身体活動レベル）<br>この差が 1 週間続くと、体の脂肪が ${Math.abs((diff * 7) / 7200 * 1000).toFixed(0)} g ぶん${diff >= 0 ? 'ふえる' : 'へる'}計算`}${Math.abs(T.hours - 24) > 0.01 ? `<br><b>活動の合計が ${T.hours.toFixed(1)} 時間。24 時間にしよう。</b>` : ''}${unknown.length ? `<br>わからない名前：${unknown.join('、')}（ボタンの名前を使おう）` : ''}`;
  const fk = FOOD[$('exFood').value], ak = ACT[$('exAct').value], min = (fk / (1.05 * ak * state.w)) * 60;
  $('ex').innerHTML = `${esc($('exFood').value)} ${fk} kcal を、${esc($('exAct').value)}（${ak} メッツ）で使い切るには<br>${fk} ÷ (1.05 × ${ak} × ${state.w}) × 60 ＝ <b>${min.toFixed(0)} 分</b>（基礎代謝の分もふくむ）`;
  redraw();
}
function chips(box, table, area, unit) { $(box).innerHTML = Object.keys(table).map((k) => `<button class="btn" data-k="${esc(k)}">＋${esc(k.replace(/（.*$/, ''))}</button>`).join(''); $(box).addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const v = $(area).value.replace(/\s+$/, ''); $(area).value = `${v ? `${v}\n` : ''}${b.dataset.k} ${unit}`; render(); }); }
chips('actChips', ACT, 'actIn', 1); chips('foodChips', FOOD, 'foodIn', 1);
$('exFood').innerHTML = Object.keys(FOOD).map((k) => `<option>${esc(k)}</option>`).join(''); $('exAct').innerHTML = Object.keys(ACT).filter((k) => k !== 'ねる').map((k) => `<option>${esc(k)}</option>`).join('');
$('exFood').value = 'ポテトチップス（1 ふくろ 60 g）'; $('exAct').value = 'ランニング';
const DEF_ACT = 'ねる 8\n身じたく 1\n食事 1.5\nすわって授業 6\n歩く 1\nサッカー 2\nすわって勉強 1.5\nゲーム・スマホ 2\nテレビ 1', DEF_FOOD = 'ごはん（茶わん 1 ぱい） 2\n食パン（6 枚切り 1 枚） 1\n牛乳（200 mL） 1\n給食 1\nハンバーグ 1\nみそしる 1\nサラダ 1\nバナナ 1\nポテトチップス（1 ふくろ 60 g） 0.5';
$('actIn').value = DEF_ACT; $('foodIn').value = DEF_FOOD;
const setSex = seg('sexSeg', (v) => { state.sex = v; render(); });
[['age', 'ageR'], ['w', 'wR']].forEach(([k, id]) => $(id).addEventListener('input', (e) => { state[k] = Number(e.target.value); render(); }));
['actIn', 'foodIn', 'exFood', 'exAct'].forEach((id) => $(id).addEventListener(id.startsWith('ex') ? 'change' : 'input', render));
new ResizeObserver(redraw).observe(cv);
render();
window.Steps.init('bmr-energy', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    if (v.sex === 'm' || v.sex === 'f') { state.sex = v.sex; setSex(v.sex); }
    ['age', 'w'].forEach((k) => { if (num(v[k]) !== null) state[k] = num(v[k]); });
    if (v.day === 'default') { $('actIn').value = DEF_ACT; $('foodIn').value = DEF_FOOD; }
    if (v.day === 'rest') { $('actIn').value = 'ねる 10\n食事 1.5\nゲーム・スマホ 6\nテレビ 4\n身じたく 1\nすわって勉強 1.5'; }
    if (v.day === 'clear') { $('actIn').value = ''; $('foodIn').value = ''; }
  }
  render();
});
