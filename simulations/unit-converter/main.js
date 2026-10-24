'use strict';

/*
 * 単位の換算と有効数字（小5〜高校・計算ツール）
 * 値と単位を選ぶと、ほかの単位での値を求める。換算のしかた（1 □ ＝ ○ △ だから × ○）も見せる。
 * 有効数字のけた数を決めて丸めたり、「a × 10ⁿ」の形で表したりできる。
 */

const { hideable, fmt } = window.Plot;
const $ = (id) => document.getElementById(id);

// 単位：[id, 表示, 基本の単位でいくつか]（温度だけは式で換算）
const CATS = {
  len: { name: '長さ', units: [['km', 'km', 1e3], ['m', 'm', 1], ['cm', 'cm', 1e-2], ['mm', 'mm', 1e-3], ['um', 'μm', 1e-6], ['nm', 'nm', 1e-9], ['au', '天文単位 au', 1.495978707e11], ['ly', '光年', 9.4607e15]] },
  area: { name: '面積', units: [['km2', 'km²', 1e6], ['ha', 'ha', 1e4], ['a', 'a（アール）', 1e2], ['m2', 'm²', 1], ['cm2', 'cm²', 1e-4], ['mm2', 'mm²', 1e-6]] },
  vol: { name: '体積・かさ', units: [['m3', 'm³', 1], ['kL', 'kL', 1], ['L', 'L', 1e-3], ['dL', 'dL', 1e-4], ['mL', 'mL', 1e-6], ['cm3', 'cm³', 1e-6], ['mm3', 'mm³', 1e-9]] },
  mass: { name: '重さ（質量）', units: [['t', 't', 1e3], ['kg', 'kg', 1], ['g', 'g', 1e-3], ['mg', 'mg', 1e-6], ['ug', 'μg', 1e-9]] },
  time: { name: '時間', units: [['yr', '年（365.25 日）', 31557600], ['day', '日', 86400], ['h', '時間', 3600], ['min', '分', 60], ['s', '秒', 1], ['msec', 'ミリ秒', 1e-3]] },
  speed: { name: '速さ', units: [['kms', 'km/s', 1e3], ['ms', 'm/s', 1], ['kmh', 'km/h（時速）', 1 / 3.6], ['mmin', 'm/分（分速）', 1 / 60], ['cms', 'cm/s', 1e-2]] },
  dens: { name: '密度', units: [['gcm3', 'g/cm³', 1e3], ['kgm3', 'kg/m³', 1], ['gL', 'g/L', 1], ['kgL', 'kg/L', 1e3]] },
  force: { name: '力', units: [['kN', 'kN', 1e3], ['N', 'N', 1], ['kgw', 'kgw（kg 重）', 9.80665], ['gw', 'gw（g 重）', 9.80665e-3]] },
  pres: { name: '圧力', units: [['MPa', 'MPa', 1e6], ['atm', '気圧 atm', 101325], ['bar', 'bar', 1e5], ['kPa', 'kPa', 1e3], ['hPa', 'hPa', 1e2], ['mmHg', 'mmHg', 133.322], ['Pa', 'Pa（N/m²）', 1]] },
  energy: { name: 'エネルギー・熱量', units: [['kWh', 'kWh', 3.6e6], ['Wh', 'Wh', 3600], ['kcal', 'kcal', 4184], ['kJ', 'kJ', 1e3], ['cal', 'cal', 4.184], ['J', 'J', 1], ['eV', 'eV', 1.602176634e-19]] },
  temp: { name: '温度', units: [['C', '℃（セルシウス温度）', 0], ['K', 'K（絶対温度）', 0], ['F', '℉（カ氏温度）', 0]] },
};
const TEMP = {
  toK: { C: (x) => x + 273.15, K: (x) => x, F: (x) => ((x - 32) * 5) / 9 + 273.15 },
  fromK: { C: (k) => k - 273.15, K: (k) => k, F: (k) => ((k - 273.15) * 9) / 5 + 32 },
  how: { C: 'セルシウス温度 ＋ 273.15 ＝ 絶対温度', F: '℃ ＝ (℉ − 32) × 5/9', K: '' },
};

const state = { cat: 'len', from: 'km', to: 'm', src: '2.5', sig: 3, sigOn: false, sci: false };
const lesson = { answer: 'show', catLock: false, unitLock: false };

const cat = () => CATS[state.cat];
const unit = (id) => cat().units.find((u) => u[0] === id);
const convert = (x, from, to) => {
  if (state.cat === 'temp') return TEMP.fromK[to](TEMP.toK[from](x));
  return (x * unit(from)[2]) / unit(to)[2];
};

// ---------- 数の書き方 ----------
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const sup = (n) => String(n).split('').map((c) => SUP[c] ?? c).join('');
function sci(x, digits) {
  if (x === 0) return '0';
  const e = Math.floor(Math.log10(Math.abs(x)));
  let m = x / 10 ** e;
  let mm = digits ? Number(m.toPrecision(digits)) : Number(m.toPrecision(10));
  let ee = e;
  if (Math.abs(mm) >= 10) { mm /= 10; ee += 1; }
  const mt = digits ? mm.toFixed(Math.max(0, digits - 1)) : String(mm);
  return `${mt.replace('-', '−')} × 10${sup(ee)}`;
}
function show(x) {
  if (!Number.isFinite(x)) return '（計算できません）';
  const digits = state.sigOn ? state.sig : 0;
  const a = Math.abs(x);
  if (state.sci || (a !== 0 && (a >= 1e9 || a < 1e-4))) return sci(x, digits);
  if (digits) {
    // 有効数字 n けた（0.00123 や 12300 のような数も）
    const p = Number(x.toPrecision(digits));
    const e = a === 0 ? 0 : Math.floor(Math.log10(a));
    const dec = Math.max(0, digits - 1 - e);
    if (e >= digits) return `${sci(x, digits)}`; // 12300 の 3 けたは 1.23 × 10⁴ と書く
    return p.toFixed(dec).replace('-', '−');
  }
  return fmt(Number(x.toPrecision(10)), 10);
}
const plain = (x) => {
  if (!Number.isFinite(x)) return '—';
  const a = Math.abs(x);
  if (a !== 0 && (a >= 1e9 || a < 1e-4)) return sci(x, 6);
  return fmt(Number(x.toPrecision(10)), 10);
};

// ---------- 表示 ----------
function buildCats() {
  $('catSeg').innerHTML = Object.entries(CATS).map(([k, c]) => `<button type="button" data-cat="${k}">${c.name}</button>`).join('');
  document.querySelectorAll('#catSeg button').forEach((b) => b.addEventListener('click', () => setCat(b.dataset.cat)));
}
function setCat(k) {
  state.cat = k;
  const u = cat().units;
  if (!unit(state.from)) state.from = u[0][0];
  if (!unit(state.to)) state.to = (u[1] || u[0])[0];
  fillUnits();
  update();
}
function fillUnits() {
  for (const id of ['fromSel', 'toSel']) {
    $(id).innerHTML = cat().units.map(([k, label]) => `<option value="${k}">${label}</option>`).join('');
  }
}

function update() {
  document.querySelectorAll('#catSeg button').forEach((b) => { b.classList.toggle('active', b.dataset.cat === state.cat); b.disabled = lesson.catLock && b.dataset.cat !== state.cat; });
  $('fromSel').value = state.from;
  $('toSel').value = state.to;
  $('fromSel').disabled = lesson.unitLock;
  $('toSel').disabled = lesson.unitLock;
  if (document.activeElement !== $('valIn')) $('valIn').value = state.src;
  $('sigChk').checked = state.sigOn;
  $('sciChk').checked = state.sci;
  $('sigRange').value = state.sig;
  $('sigRange').disabled = !state.sigOn;
  $('sigVal').textContent = `${state.sig} けた`;

  const hidden = lesson.answer !== 'show';
  const r = Expr.compile(state.src, []);
  const x = r.error ? NaN : r.fn({});
  $('err').textContent = r.error ? `値を読めません：${r.error}` : '';
  const y = convert(x, state.from, state.to);
  const uf = unit(state.from), ut = unit(state.to);
  hideable($('out'), Number.isFinite(x) ? `${show(y)} <small>${ut[1]}</small>` : '—', hidden);

  // 換算のしかた
  let how;
  if (!Number.isFinite(x)) how = '';
  else if (state.cat === 'temp') {
    how = `${TEMP.how[state.from] || TEMP.how[state.to] || ''}<br>${plain(x)} ${uf[1]} ＝ <b class="y"></b>`;
  } else {
    const k = uf[2] / ut[2];
    how = `1 ${uf[1]} ＝ <b class="k"></b> ${ut[1]} なので、${plain(x)} ${uf[1]} ＝ ${plain(x)} × <b class="k"></b> ${ut[1]} ＝ <b class="y"></b>`;
    $('how').innerHTML = how;
    $('how').querySelectorAll('b.k').forEach((b) => hideable(b, plain(k), hidden));
  }
  if (state.cat === 'temp' || !Number.isFinite(x)) $('how').innerHTML = how;
  const hb = $('how').querySelector('b.y') || $('how').querySelector('b');
  if (hb) hideable(hb, `${show(y)} ${ut[1]}`, hidden);

  // 有効数字のメモ
  $('sigNote').innerHTML = state.sigOn
    ? `有効数字 ${state.sig} けた：<b></b><br><span class="note">計算に使った値のうち、いちばんけた数の少ないものにそろえるのが目安です。</span>`
    : '丸めずに表示しています（10 けたまで）。';
  if (state.sigOn) hideable($('sigNote').querySelector('b'), Number.isFinite(y) ? show(y) : '—', hidden);

  // いろいろな単位で
  $('table').innerHTML = cat().units.map(([k, label]) => `<tr class="${k === state.from ? 'from' : ''}"><td>${label}</td><td>${k === state.from ? (Number.isFinite(x) ? plain(x) : '—') : '<b></b>'}</td></tr>`).join('');
  const others = cat().units.filter(([k]) => k !== state.from);
  [...$('table').querySelectorAll('b')].forEach((b, i) => hideable(b, Number.isFinite(x) ? show(convert(x, state.from, others[i][0])) : '—', hidden));

  // 接頭語のはしご（長さ・体積・質量のとき）
  const ladder = { len: ['km', 'm', 'cm', 'mm', 'um', 'nm'], vol: ['kL', 'L', 'dL', 'mL'], mass: ['t', 'kg', 'g', 'mg', 'ug'], area: ['km2', 'ha', 'a', 'm2', 'cm2'], pres: ['MPa', 'kPa', 'hPa', 'Pa'], energy: ['kJ', 'J'] }[state.cat];
  $('ladder').innerHTML = ladder ? ladder.map((k) => `<span class="${k === state.from || k === state.to ? 'on' : ''}">${unit(k)[1].split('（')[0]}</span>`).join('<span style="background:none">→</span>') : '<span>この量では使いません</span>';
}

// ---------- 操作 ----------
buildCats();
fillUnits();
$('valIn').addEventListener('input', (e) => { state.src = e.target.value; update(); });
$('fromSel').addEventListener('change', (e) => { state.from = e.target.value; update(); });
$('toSel').addEventListener('change', (e) => { state.to = e.target.value; update(); });
$('sigChk').addEventListener('change', (e) => { state.sigOn = e.target.checked; update(); });
$('sciChk').addEventListener('change', (e) => { state.sci = e.target.checked; update(); });
$('sigRange').addEventListener('input', (e) => { state.sig = Number(e.target.value); update(); });
update();

// ---------- 授業の流れ ----------
window.Steps.init('unit-converter', (v, { entered }) => {
  if (entered) {
    if (v.cat && CATS[v.cat]) state.cat = v.cat;
    fillUnits();
    const u = cat().units;
    state.from = v.from && unit(v.from) ? v.from : (unit(state.from) ? state.from : u[0][0]);
    state.to = v.to && unit(v.to) ? v.to : (unit(state.to) ? state.to : (u[1] || u[0])[0]);
    if (v.val !== null && v.val !== '' && Number.isFinite(Number(v.val))) state.src = String(v.val);
    const s = Number(v.sig);
    if (v.sig !== null && v.sig !== '' && Number.isFinite(s) && s >= 1) { state.sigOn = true; state.sig = Math.min(8, Math.round(s)); }
  }
  lesson.catLock = !!v.catLock;
  lesson.unitLock = !!v.unitLock;
  lesson.answer = v.answer;
  update();
});
