'use strict';

/*
 * 名前を消しても個人がわかる（情報Ⅰ (1)）。すべて架空の名簿（種から作る）。k-匿名性を計算する。
 */
const { $, seg, range, rng, esc, num } = window.Kit;
const CLUB = ['サッカー', '吹奏楽', '美術', 'テニス', '帰宅', '情報'];
const REASON = ['かぜ', 'けが', '定期健診', '虫歯', '花粉症', 'アレルギー', '頭痛'];
const R = rng(17), rows = Array.from({ length: 40 }, (_, i) => ({ id: i, zip: `${R.pick(['156', '157', '168'])}-00${R.pick(['41', '42', '43', '52', '53'])}`, age: 15 + R.int(4), sex: R() < 0.5 ? '男' : '女', club: R.pick(CLUB), reason: R.pick(REASON) }));
const target = { id: 99, zip: '157-0042', age: 16, sex: '男', club: '美術', reason: '花粉症' }; rows[11] = target;
const state = { mode: 'attack', known: { age: false, sex: false, zip: false, club: false }, zip: 7, ageW: 1, sex: true, club: true, goal: 3 };
const lesson = {};
const KEYS = [['age', `年齢は ${target.age} 才`], ['sex', `性別は${target.sex}性`], ['zip', `住所の郵便番号は ${target.zip}`], ['club', `部活は${target.club}部`]];
const gen = (r) => { const z = r.zip.replace('-', ''), kept = state.zip >= 7 ? r.zip : `${z.slice(0, state.zip)}${'*'.repeat(7 - state.zip)}`, a = state.ageW <= 1 ? String(r.age) : `${Math.floor(r.age / state.ageW) * state.ageW}〜${Math.floor(r.age / state.ageW) * state.ageW + state.ageW - 1}`; return { zip: kept, age: a, sex: state.sex ? r.sex : '*', club: state.club ? r.club : '*' }; };
const keyOf = (g) => `${g.zip}|${g.age}|${g.sex}|${g.club}`;
function classes() { const m = new Map(); rows.forEach((r) => { const k = keyOf(gen(r)); m.set(k, (m.get(k) || 0) + 1); }); return m; }
function update() {
  $('attackBox').hidden = state.mode !== 'attack'; $('protectBox').hidden = state.mode !== 'protect';
  if (state.mode === 'attack') {
    const K = state.known, hits = rows.filter((r) => (!K.age || r.age === target.age) && (!K.sex || r.sex === target.sex) && (!K.zip || r.zip === target.zip) && (!K.club || r.club === target.club));
    $('tbl').innerHTML = `<tr><th>名前</th><th>郵便番号</th><th>年齢</th><th>性別</th><th>部活</th><th>通院の理由</th></tr>${rows.map((r) => { const h = hits.includes(r), any = Object.values(K).some(Boolean); return `<tr class="${h && any ? 'on' : any ? 'off' : ''}"><td>■■■</td><td>${r.zip}</td><td>${r.age}</td><td>${r.sex}</td><td>${r.club}</td><td>${h && hits.length === 1 ? `<b style="color:#b4471a">${r.reason}</b>` : r.reason}</td></tr>`; }).join('')}`;
    $('hit').textContent = `${hits.length} 人`; $('kv').textContent = `当てはまる人 ${hits.length} 人`;
    $('reveal').innerHTML = hits.length === 1 ? `<span class="pill warn">1 人にしぼれた！</span> 名前がなくても、はるとが「${esc(target.reason)}」で通院したとわかってしまう。` : '知っていることにチェックを入れよう。';
    $('msg').textContent = 'この表は「名前を消した」通院の記録です（架空）。公開しても大丈夫？';
  } else {
    const c = classes(), k = Math.min(...c.values()), single = [...c.values()].filter((v) => v === 1).length;
    $('zipR').value = state.zip; $('zipV').textContent = `${state.zip} 桁`; $('ageR').value = state.ageW; $('ageV').textContent = state.ageW === 1 ? '1 才ごと' : `${state.ageW} 才ごと`; $('sexChk').checked = state.sex; $('clubChk').checked = state.club; $('goalR').value = state.goal; $('goalV').textContent = `k ≧ ${state.goal}`;
    $('k2').textContent = `${k}`; $('k2').className = `v ${k >= state.goal ? 'good' : 'bad'}`; $('single').textContent = `${single} 組`; $('kv').textContent = `k ＝ ${k}（同じ組み合わせが必ず ${k} 人以上）`;
    const util = (state.zip / 7) * 0.4 + (1 / state.ageW) * 0.3 + (state.sex ? 0.15 : 0) + (state.club ? 0.15 : 0); $('util').textContent = `${Math.round(util * 100)}%`;
    const list = rows.map((r) => ({ r, g: gen(r) })).sort((a, b) => keyOf(a.g).localeCompare(keyOf(b.g)));
    $('tbl').innerHTML = `<tr><th>郵便番号</th><th>年齢</th><th>性別</th><th>部活</th><th>同じ組の人数</th></tr>${list.map(({ g }) => { const n = c.get(keyOf(g)); return `<tr><td>${g.zip}</td><td>${g.age}</td><td>${g.sex}</td><td>${g.club}</td><td class="num ${n >= state.goal ? 'good' : 'bad'}">${n}</td></tr>`; }).join('')}`;
    $('msg').innerHTML = k >= state.goal ? `<span class="pill ok">目標達成</span> どの人も ${k} 人以上の中にかくれている。情報はどのくらい残った？` : `郵便番号や年齢をぼかして、全部の組を ${state.goal} 人以上にしよう。`;
  }
}
function renderKnow() { $('know').innerHTML = KEYS.map(([k, t]) => `<label class="check"><input type="checkbox" data-k="${k}" ${state.known[k] ? 'checked' : ''} aria-label="${esc(t)}">${esc(t)}</label>`).join(''); $('know').querySelectorAll('input').forEach((i) => i.addEventListener('change', (e) => { state.known[e.target.dataset.k] = e.target.checked; update(); })); }
const setMode = seg('modeSeg', (v) => { state.mode = v; update(); });
range('zipR', (v) => { state.zip = Math.round(v); update(); }); range('ageR', (v) => { state.ageW = Math.round(v); update(); }); range('goalR', (v) => { state.goal = Math.round(v); update(); });
$('sexChk').addEventListener('change', (e) => { state.sex = e.target.checked; update(); }); $('clubChk').addEventListener('change', (e) => { state.club = e.target.checked; update(); });
renderKnow(); update();
window.Steps.init('k-anonymity', (v, { entered }) => {
  if (entered) { if (v.mode) { state.mode = v.mode; setMode(v.mode); } if (v.clear) { state.known = { age: false, sex: false, zip: false, club: false }; renderKnow(); } if (num(v.goal)) state.goal = num(v.goal); update(); }
});
