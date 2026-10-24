'use strict';

/*
 * 発電の方法とエネルギーの効率（中3 理1-(7) 科学技術と人間）
 * 火力・水力・原子力・太陽光・風力・地熱で、もとのエネルギーが何に変わって電気になるか、変換効率（めやす）と、
 * 失われるエネルギー（おもに熱）を流れの図で見る。つくる電気の量を無段階で変えると、必要なもとのエネルギーと CO₂ の量を計算する。
 * 電源の組み合わせ（％）を変えると、1 kWh あたりの CO₂ が変わる。
 */

const { hideable, fmt, FONT } = window.Plot;
const $ = (id) => document.getElementById(id);
const SRC = {
  coal: { name: '火力（石炭）', chain: ['化学エネルギー', '熱エネルギー', '運動エネルギー（タービン）', '電気エネルギー'], eff: 0.4, co2: 943, col: '#5b5b5b', note: '燃料を燃やす。発電量を調整しやすいが CO₂ が多い' },
  lng: { name: '火力（天然ガス）', chain: ['化学エネルギー', '熱エネルギー', '運動エネルギー（タービン）', '電気エネルギー'], eff: 0.55, co2: 474, col: '#8a8a8a', note: 'ガスタービンと蒸気タービンを組み合わせると効率が高い' },
  hydro: { name: '水力', chain: ['位置エネルギー（ダムの水）', '運動エネルギー（水車）', '電気エネルギー'], eff: 0.8, co2: 11, col: '#1f7ad1', note: '効率が高く CO₂ が少ないが、ダムをつくれる場所が限られる' },
  nuc: { name: '原子力', chain: ['核エネルギー（ウラン）', '熱エネルギー', '運動エネルギー（タービン）', '電気エネルギー'], eff: 0.33, co2: 19, col: '#8a4fd1', note: 'CO₂ は少ないが、放射性廃棄物の処理や安全の課題がある' },
  solar: { name: '太陽光', chain: ['光エネルギー', '電気エネルギー（光電池）'], eff: 0.2, co2: 38, col: '#e2b04a', note: '燃料がいらないが、天気や時間で発電量が変わる' },
  wind: { name: '風力', chain: ['運動エネルギー（風）', '運動エネルギー（風車）', '電気エネルギー'], eff: 0.35, co2: 26, col: '#23885b', note: '燃料がいらないが、風の強さで発電量が変わる' },
  geo: { name: '地熱', chain: ['熱エネルギー（地下の熱）', '運動エネルギー（タービン）', '電気エネルギー'], eff: 0.15, co2: 13, col: '#d0402b', note: '火山の多い日本に向いている。安定して発電できる' },
};
const KEYS = Object.keys(SRC);
const state = { src: 'coal', E: 10, mix: { coal: 30, lng: 35, hydro: 8, nuc: 6, solar: 10, wind: 2, geo: 1 } };
const lesson = { answer: 'show', lock: false };

const cv = $('flow'), ctx = cv.getContext('2d');
function drawFlow() {
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  cv.width = r.width * dpr; cv.height = r.height * dpr;
  const c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, s = SRC[state.src], hidden = lesson.answer !== 'show';
  c.clearRect(0, 0, W, H);
  // サンキー図：左に もとのエネルギー 100、右上に電気、右下に失われるエネルギー
  const x0 = W * 0.08, x1 = W * 0.55, x2 = W * 0.92, top = H * 0.12, Ht = H * 0.7;
  const he = Ht * s.eff, hl = Ht - he;
  c.fillStyle = `${s.col}cc`; c.fillRect(x0, top, x1 - x0, Ht);
  c.beginPath(); c.moveTo(x1, top); c.bezierCurveTo((x1 + x2) / 2, top, (x1 + x2) / 2, top - 4, x2, top - 4); c.lineTo(x2, top - 4 + he); c.bezierCurveTo((x1 + x2) / 2, top - 4 + he, (x1 + x2) / 2, top + he, x1, top + he); c.fillStyle = '#f2d23a'; c.fill();
  c.beginPath(); c.moveTo(x1, top + he); c.bezierCurveTo((x1 + x2) / 2, top + he, (x1 + x2) / 2, top + he + 24, x2, top + he + 24); c.lineTo(x2, top + Ht + 24); c.bezierCurveTo((x1 + x2) / 2, top + Ht + 24, (x1 + x2) / 2, top + Ht, x1, top + Ht); c.fillStyle = 'rgba(208,64,43,0.35)'; c.fill();
  c.fillStyle = '#fff'; c.font = `700 14px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(s.chain[0], (x0 + x1) / 2, top + Ht / 2 - 10); c.fillText('100', (x0 + x1) / 2, top + Ht / 2 + 12);
  c.fillStyle = '#1f2933'; c.textAlign = 'right';
  c.fillText(hidden ? '電気 ？' : `電気 ${fmt(s.eff * 100, 0)}`, x2 - 6, top - 4 + Math.max(10, he / 2));
  c.fillText(hidden ? '失われる（おもに熱）？' : `失われる（おもに熱）${fmt((1 - s.eff) * 100, 0)}`, x2 - 6, top + he + 24 + Math.max(10, hl / 2));
}

function update() {
  const s = SRC[state.src], hidden = lesson.answer !== 'show';
  $('srcSeg').innerHTML = KEYS.map((k) => `<button type="button" data-k="${k}" class="${k === state.src ? 'active' : ''}">${SRC[k].name}</button>`).join('');
  $('srcSeg').querySelectorAll('button').forEach((b) => { b.disabled = lesson.lock && b.dataset.k !== state.src; b.addEventListener('click', () => { state.src = b.dataset.k; update(); }); });
  $('chain').innerHTML = s.chain.map((x) => `<span>${x}</span>`).join('<i>→</i>');
  $('tbl').innerHTML = '<tr><th>発電</th><th>効率（めやす）</th><th>CO₂（g/kWh）</th><th>とくちょう</th></tr>' + KEYS.map((k) => `<tr class="${k === state.src ? 'cur' : ''}"><th>${SRC[k].name}</th><td></td><td></td><td style="text-align:left">${SRC[k].note}</td></tr>`).join('');
  [...$('tbl').rows].slice(1).forEach((tr, i) => { const x = SRC[KEYS[i]]; hideable(tr.cells[1], `約 ${fmt(x.eff * 100, 0)}%`, hidden); hideable(tr.cells[2], fmt(x.co2, 0), hidden); });
  $('eR').value = state.E; $('eV').textContent = `${state.E} kWh`;
  const kJ = state.E * 3600;
  $('calc').innerHTML = `${state.E} kWh ＝ ${fmt(kJ, 0)} kJ の電気を${s.name}でつくるには<br>もとのエネルギー：<b></b><br>失われるエネルギー：<b></b><br>CO₂：<b></b>`;
  const bs = $('calc').querySelectorAll('b');
  hideable(bs[0], `${fmt(kJ / s.eff, 0)} kJ`, hidden); hideable(bs[1], `${fmt(kJ / s.eff - kJ, 0)} kJ`, hidden); hideable(bs[2], `約 ${fmt((s.co2 * state.E) / 1000, 2)} kg`, hidden);
  bs.forEach((b) => { b.style.fontSize = '1rem'; });
  if (!$('mix').dataset.done) {
    $('mix').innerHTML = KEYS.map((k) => `<div class="slider"><span class="name" style="color:${SRC[k].col}">${SRC[k].name.replace('火力（', '').replace('）', '')}</span><input type="range" id="m-${k}" min="0" max="100" step="1" aria-label="${SRC[k].name}の割合"><span class="val" id="mv-${k}"></span></div>`).join('');
    KEYS.forEach((k) => $(`m-${k}`).addEventListener('input', (e) => { state.mix[k] = Number(e.target.value); update(); }));
    $('mix').dataset.done = '1';
  }
  const tot = KEYS.reduce((a, k) => a + state.mix[k], 0) || 1;
  KEYS.forEach((k) => { $(`m-${k}`).value = state.mix[k]; $(`mv-${k}`).textContent = `${fmt((state.mix[k] / tot) * 100, 0)}%`; $(`m-${k}`).disabled = lesson.lock; });
  const avg = KEYS.reduce((a, k) => a + (state.mix[k] / tot) * SRC[k].co2, 0);
  const ren = ((state.mix.hydro + state.mix.solar + state.mix.wind + state.mix.geo) / tot) * 100;
  $('mixOut').innerHTML = `1 kWh あたりの CO₂：<b></b><br>再生可能エネルギーの割合：${fmt(ren, 0)}%`;
  hideable($('mixOut').querySelector('b'), `約 ${fmt(avg, 0)} g`, hidden);
  drawFlow();
}
$('eR').addEventListener('input', (e) => { state.E = Number(e.target.value); update(); });
new ResizeObserver(drawFlow).observe(document.querySelector('.sim'));
update();

window.Steps.init('energy-resources', (v, { entered }) => {
  if (entered && v.src && SRC[v.src]) state.src = v.src;
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
