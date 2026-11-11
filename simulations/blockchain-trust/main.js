'use strict';

/*
 * ブロックチェーンが信頼できるわけ。「なぜ？」を 5 つの章に分け、それぞれ 問い → 自分で試す → わけ（理由と途中の計算） の順にする。
 *   1 みんなで持つ：1 か所の台帳と、写しの台帳。写しはくらべれば気づけるが、人数の多数決はにせの参加者に負ける
 *   2 ハッシュの鎖：ハッシュ ＝ SHA-256(番号|中身|前のハッシュ|ナンス)。書いてあるハッシュ・前のハッシュとのずれを 1 つずつ直させる
 *   3 計算の重さ：先頭に 0 が d 個のハッシュだけを認める。本当にナンスを探す。必要な回数の平均 16^d と、このブラウザの速さ、ビットコインの規模
 *   4 確認を待つ：おくれ z からの追いかけっこ（1 ブロックごとに確率 q で −1、p で ＋1）。おくれ 1 から追いつく確率 a は a ＝ q ＋ p·a² の解 q/p、おくれ z からは (q/p)^z
 *   5 51% と限界：q ≧ p だと a ＝ 1。おくれの平均の変化 p − q
 */
const { $, canvas, rng, num, esc, chart, seg, duration } = window.Kit;
const { COLORS, redrawer } = window.Plot;
const { sha256, hex } = window.Crypt;
const TX = ['A → B 10 円', 'B → C 3 円', 'C → A 1 円', 'A → D 5 円'];
const RED = '#d0402b';
const state = { ch: 1, open: { 1: true, 2: true, 3: true, 4: true, 5: true }, seen: new Set([1]), q: 0.3, z: 6, d: 4, speed: null };
const r = rng(Date.now() % 100000);
const short = (h) => `${h.slice(0, 10)}…`;
const pct = (v) => (v >= 0.0001 ? `${+(v * 100).toPrecision(3)}%` : v > 0 ? v.toExponential(2) : '0%');
const isBad = (C, i) => { const c = C.check(i); return !(c.content && c.link && c.work); };

// ---------- わけの箱 ----------
function renderWhy() {
  for (let i = 1; i <= 5; i++) { const w = $(`w${i}`), open = !!state.open[i]; w.classList.toggle('closed', !open); w.querySelector('[data-open]').textContent = open ? 'わけをかくす' : 'わけを見る'; }
  [...$('road').children].forEach((li, i) => { li.className = i + 1 === state.ch ? 'now' : state.seen.has(i + 1) && state.open[i + 1] ? 'seen' : ''; });
}
document.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => { const i = Number(b.dataset.open); state.open[i] = !state.open[i]; renderWhy(); }));

// ---------- 1 みんなで持つ ----------
const c1 = { admin: false, node: false, fake: false };
const FORGED = 'A → B 1000 円';
function renderC1() {
  const line = (t, mark) => `<div class="${mark ? 'diff' : ''}">${esc(t)}</div>`;
  const a = TX.map((t, i) => (i === 0 && c1.admin ? FORGED : t));
  $('c1a').innerHTML = `<div class="ledger"><div class="who">管理者の台帳</div>${a.map((t) => line(t, false)).join('')}</div>`;
  $('c1aMsg').innerHTML = c1.admin ? '1 行目が 1000 円に変わった。でも<b>くらべる写しがない</b>ので、ほかの人には<b>書きかえられたかどうかを確かめる方法がない</b>（どこにも印を付けられない）。' : '台帳は管理者だけが持っている。ほかの人は、管理者が見せる内容を信じるしかない。';
  $('c1Admin').textContent = c1.admin ? '元にもどす' : '管理者がこっそり書きかえる';
  const fakes = c1.fake ? 10 : 0, real = 5 - (c1.node ? 1 : 0), forged = (c1.node ? 1 : 0) + fakes, majorForged = forged > real;
  const copies = Array.from({ length: 5 }, (_, k) => TX.map((t, i) => (i === 0 && c1.node && k === 2 ? FORGED : t)));
  $('c1b').innerHTML = copies.map((c, k) => `<div class="ledger"><div class="who">参加者 ${k + 1}</div>${c.map((t, i) => line(t, i === 0 && c1.node && (t === FORGED) !== majorForged)).join('')}</div>`).join('')
    + (fakes ? `<div class="ledger fake"><div class="who">にせの参加者 ×10</div>${TX.map((t, i) => line(i === 0 ? FORGED : t, i === 0 && !majorForged)).join('')}<div class="who">（悪い人が 1 人で作った）</div></div>` : '');
  let m;
  if (!c1.node && !fakes) m = '5 部の写しが全部同じ。だれでも自分の写しとくらべられる。';
  else if (!fakes) m = `1 行目をくらべると「10 円」が <b>${real} 部</b>、「1000 円」が <b>${forged} 部</b>。<b>1 部だけちがうので、すぐ気づける</b>（赤）。人数の多数決なら正しい方が残る。`;
  else m = `1 行目：「10 円」が <b>${real} 部</b>、「1000 円」が <b>${forged} 部</b>。<b>人数の多数決では、うその方が勝ってしまう！</b>（赤は少ない方）<br>にせの参加者を作るのはタダ。だから、人数で決めてはいけない。`;
  $('c1bMsg').innerHTML = m;
  $('c1Node').textContent = c1.node ? '参加者 3 を元にもどす' : '参加者 3 がこっそり書きかえる';
  $('c1Fake').textContent = c1.fake ? 'にせの参加者を消す' : 'にせの参加者を 10 人つくる';
}
$('c1Admin').addEventListener('click', () => { c1.admin = !c1.admin; renderC1(); });
$('c1Node').addEventListener('click', () => { c1.node = !c1.node; if (!c1.node) c1.fake = false; renderC1(); });
$('c1Fake').addEventListener('click', () => { c1.fake = !c1.fake; if (c1.fake) c1.node = true; renderC1(); });

// ---------- 2・3 ハッシュの鎖 ----------
const GENESIS = {};
function makeChain(root, pow) {
  const C = { blocks: [], remembered: '', busy: false, tries: 0, sec: 0, from: 0, progress: '' };
  const hashOf = (i, b) => hex(sha256(`${i}|${b.data}|${b.prev}|${b.nonce}`));
  C.hashOf = hashOf;
  C.reset = () => { // 最初の鎖は d ごとに 1 回だけほって覚えておく（同じ中身なら答えも同じ）
    const d = pow ? Math.min(state.d, 4) : 0, z = '0'.repeat(d);
    if (!GENESIS[d]) {
      const bs = [];
      TX.forEach((data, i) => {
        const b = { data, prev: i ? bs[i - 1].hash : '0'.repeat(64), nonce: 0, d };
        for (;; b.nonce++) { b.hash = hashOf(i, b); if (b.hash.startsWith(z)) break; }
        bs.push(b);
      });
      GENESIS[d] = bs;
    }
    C.blocks = GENESIS[d].map((b) => ({ ...b }));
    C.remembered = C.blocks[C.blocks.length - 1].hash; C.tries = 0; C.sec = 0;
  };
  C.check = (i) => { const b = C.blocks[i], calc = hashOf(i, b); return { calc, content: calc === b.hash, link: i === 0 || b.prev === C.blocks[i - 1].hash, work: !pow || b.hash.startsWith('0'.repeat(b.d)) }; };
  C.fixAll = () => C.blocks.forEach((b, i) => { if (i) b.prev = C.blocks[i - 1].hash; b.hash = hashOf(i, b); });
  C.mine = (cb) => { // こわれた最初のブロックから、うしろを全部ほりなおす（画面を止めないように少しずつ）
    const first = C.blocks.findIndex((_, i) => isBad(C, i));
    if (first < 0) { cb(false); return; }
    C.busy = true; C.from = first; C.tries = 0; C.sec = 0;
    let i = first, n = 0; const t0 = performance.now(), z = '0'.repeat(state.d);
    const chunk = () => {
      const end = performance.now() + 30;
      while (performance.now() < end) {
        const b = C.blocks[i]; if (i) b.prev = C.blocks[i - 1].hash; b.nonce = n; const h = hashOf(i, b); C.tries++; n++;
        if (h.startsWith(z)) { b.hash = h; b.d = state.d; i++; n = 0; if (i >= C.blocks.length) { C.busy = false; C.sec = (performance.now() - t0) / 1000; cb(false); return; } }
      }
      C.progress = `${C.tries.toLocaleString()} 回計算した… いまブロック ${i + 1} のナンスを探している（${((performance.now() - t0) / 1000).toFixed(1)} 秒）`; cb(true); setTimeout(chunk, 0);
    };
    chunk();
  };
  C.render = () => {
    root.innerHTML = C.blocks.map((b, i) => {
      const c = C.check(i), bad = !(c.content && c.link && c.work);
      return `<div class="blk ${bad ? 'bad' : ''}"><b>ブロック ${i + 1}</b><textarea class="text" rows="1" data-i="${i}" aria-label="ブロック ${i + 1} の中身">${esc(b.data)}</textarea>`
        + `<div>前のハッシュ（書いてある）：<span class="h">${short(b.prev)}</span> ${i ? (c.link ? '<span class="ok">✓ 前と一致</span>' : '<span class="ng">✕ 前のブロックとちがう</span>') : ''}</div>`
        + `<div>書いてあるハッシュ：<span class="h">${short(b.hash)}</span></div>`
        + `<div>中身から計算：<span class="h">${short(c.calc)}</span> ${c.content ? '<span class="ok">✓ 一致</span>' : '<span class="ng">✕ ちがう</span>'}</div>`
        + (pow ? `<div>ナンス ${b.nonce.toLocaleString()}・先頭の 0 が ${b.d} 個 ${c.work ? '<span class="ok">✓</span>' : '<span class="ng">✕ 足りない</span>'}</div>` : '')
        + `<div class="row" style="gap:4px">${!c.link ? `<button class="btn" data-fixprev="${i}">前のハッシュを書きなおす</button>` : ''}${!c.content ? `<button class="btn" data-rehash="${i}">ハッシュを計算しなおす</button>` : ''}</div></div>`;
    }).join('');
    root.querySelectorAll('textarea').forEach((t) => t.addEventListener('input', () => { C.blocks[Number(t.dataset.i)].data = t.value; C.onChange(Number(t.dataset.i), t.selectionStart); }));
    root.querySelectorAll('[data-fixprev]').forEach((x) => x.addEventListener('click', () => { if (C.busy) return; const i = Number(x.dataset.fixprev); C.blocks[i].prev = C.blocks[i - 1].hash; C.onChange(); }));
    root.querySelectorAll('[data-rehash]').forEach((x) => x.addEventListener('click', () => { if (C.busy) return; const i = Number(x.dataset.rehash); C.blocks[i].hash = hashOf(i, C.blocks[i]); C.onChange(); }));
  };
  C.update = (focus, pos) => { C.render(); if (focus !== undefined) { const t = root.querySelector(`textarea[data-i="${focus}"]`); if (t) { t.focus(); t.setSelectionRange(pos, pos); } } };
  return C;
}
function chainStory(C, pow) { // こわれ方の説明を 1 文ずつ
  const out = [];
  C.blocks.forEach((b, i) => {
    const c = C.check(i);
    if (!c.content) out.push(`ブロック ${i + 1}：中身から計算したハッシュ ${short(c.calc)} が、書いてある ${short(b.hash)} と<b>ちがう</b> → 中身が変えられたとわかる`);
    if (!c.link) out.push(`ブロック ${i + 1}：書いてある「前のハッシュ」${short(b.prev)} が、ブロック ${i} のハッシュ ${short(C.blocks[i - 1].hash)} と<b>ちがう</b>`);
    if (pow && c.content && !c.work) out.push(`ブロック ${i + 1}：ハッシュの先頭に 0 が ${b.d} 個ない → <b>計算をした証拠がない</b>ので認められない`);
  });
  return out;
}
const ch2 = makeChain($('chain2'), false);
ch2.onChange = (f, p) => { ch2.update(f, p); renderC2(); };
function renderC2() {
  const s = chainStory(ch2, false), last = ch2.blocks[3].hash, changed = ch2.blocks.some((b, i) => b.data !== TX[i]);
  let m;
  if (!s.length && !changed) m = '<span class="ok">全部そろっている。</span>どれかのブロックの中身を 1 文字だけ変えてみよう。';
  else if (s.length) m = `<span class="ng">${s.length} か所でずれている</span><br>${s.join('<br>')}<br>赤いブロックのボタンで 1 つずつ直してみよう。直すと、こんどはどこがずれる？`;
  else m = `<span class="ok">自分の台帳の中では、全部つじつまが合った！</span> 計算しなおすのは一瞬。<br>でも最後のハッシュは ${short(last)}。ほかの参加者が覚えている ${short(ch2.remembered)} と${last === ch2.remembered ? '同じ' : '<b class="ng">ちがう</b>'}。<br>→ ほかの人には「ちがう」ことはわかる。でも、<b>どちらの台帳が正しいか</b>は、これだけでは決められない。`;
  $('c2Msg').innerHTML = m;
}
$('c2All').addEventListener('click', () => { ch2.fixAll(); ch2.render(); renderC2(); });
$('c2Reset').addEventListener('click', () => { ch2.reset(); ch2.render(); renderC2(); });

const ch3 = makeChain($('chain3'), true);
ch3.onChange = (f, p) => { ch3.tries = 0; ch3.update(f, p); renderC3(); };
function measure() { if (state.speed) return state.speed; const t0 = performance.now(); let n = 0; while (performance.now() - t0 < 60) { hex(sha256(`0|x|y|${n}`)); n++; } state.speed = (n / 60) * 1000; return state.speed; }
function renderC3() {
  const s = chainStory(ch3, true), d = state.d, per = 16 ** d, sp = measure(), bad = ch3.blocks.findIndex((_, i) => isBad(ch3, i)), left = bad < 0 ? 0 : ch3.blocks.length - bad;
  $('dR').value = d; $('dV').textContent = `${d} 個`;
  let m;
  if (ch3.busy) m = ch3.progress;
  else if (s.length) m = `<span class="ng">${s.length} か所でずれている</span><br>${s.join('<br>')}${s.some((x) => x.includes('証拠')) ? '<br>→ つじつまを合わせても、0 がならぶまで計算しなければ認められない。「ほりなおす」を押してみよう。' : ''}`;
  else if (ch3.tries) m = `<span class="ok">ほりなおせた。</span>ブロック ${ch3.from + 1}〜${ch3.blocks.length} の ${ch3.blocks.length - ch3.from} 個のために <b>${ch3.tries.toLocaleString()} 回</b> 計算した（${ch3.sec.toFixed(2)} 秒）。<br>平均の予想は ${ch3.blocks.length - ch3.from} × 16<sup>${d}</sup> ＝ ${((ch3.blocks.length - ch3.from) * per).toLocaleString()} 回。d を 1 ふやすと 16 倍になる。`;
  else m = '<span class="ok">全部そろっている。</span>2 章と同じように中身を変えて、「つじつまを合わせる」を押してみよう。こんどは合わせられる？';
  $('c3Msg').innerHTML = m;
  $('w3body').innerHTML = `<ol>
    <li>ハッシュは中身から決まり、前もって予想する方法がない。だから先頭に 0 が ${d} 個ならぶナンスを見つけるには、<b>当たるまで計算をくり返すしかない</b>。16 進の 1 けたが 0 になる確率は 1/16 なので、平均 16<sup>${d}</sup> ＝ <b>${per.toLocaleString()} 回</b>。</li>
    <li>見つけた答えが正しいかは、<b>1 回の計算ですぐ確かめられる</b>。作るのは大変、確かめるのはかんたん。だから、だれもがほかの人のブロックを自分で確かめられる。</li>
    <li>1 か所書きかえると、そのブロックから<b>うしろを全部ほりなおす</b>必要がある（2 章のずれが、うしろへ伝わるから）。${left ? `いまは ${left} 個 × ${per.toLocaleString()} 回 ＝ 平均 <b>${(left * per).toLocaleString()} 回</b>。` : ''}このブラウザは 1 秒に約 ${Math.round(sp).toLocaleString()} 回なので、1 個あたり平均 ${(per / sp).toFixed(2)} 秒。</li>
    <li>本物のビットコインでは、世界中のコンピュータが合わせて 1 秒に約 10<sup>21</sup> 回（2025 年ごろ）計算して、やっと 10 分に 1 個できる難しさにしてある。1 個に約 6 × 10<sup>23</sup> 回。このブラウザ 1 台なら <b>${duration(6e23 / sp)}</b> かかる。しかも、ほりなおしている間にも、みんなの鎖は先へのびていく。</li>
    <li>だから、どれが正しいかは<b>「計算の量がいちばん多い（いちばん長い）鎖」</b>で決める。にせの参加者を何人作っても計算力はふえないので、1 章のように、にせの参加者でだます方法は通じない（下の表）。</li>
  </ol>→ でも、悪い人にも計算力があれば、<b>追いつく可能性</b>は 0 ではない。どれくらい？（4）`;
}
$('dR').addEventListener('input', () => { state.d = Math.round(Number($('dR').value)); renderC3(); });
$('c3All').addEventListener('click', () => { if (ch3.busy) return; ch3.fixAll(); ch3.tries = 0; ch3.render(); renderC3(); });
$('c3Mine').addEventListener('click', () => {
  if (ch3.busy) return;
  if (ch3.blocks.findIndex((_, i) => isBad(ch3, i)) < 0) { $('c3Msg').innerHTML = 'こわれたブロックはない。中身を書きかえてから押そう。'; return; }
  ch3.mine((mid) => { if (mid) { $('c3Msg').innerHTML = ch3.progress; return; } ch3.render(); renderC3(); });
});
$('c3Reset').addEventListener('click', () => { if (ch3.busy) return; ch3.reset(); ch3.render(); renderC3(); });

// ---------- 4 確認を待つ ----------
const race = { gap: 0, hist: [], honest: 0, atk: 0, done: null, mc: null };
const CAP = 30;
function newRace() { race.gap = state.z; race.hist = [state.z]; race.honest = 0; race.atk = 0; race.done = null; }
function stepRace() { if (race.done) return; if (r() < state.q) { race.gap--; race.atk++; } else { race.gap++; race.honest++; } race.hist.push(race.gap); if (race.gap <= 0) race.done = 'win'; else if (race.gap >= state.z + CAP) race.done = 'lose'; }
function trial(q, z, rr) { let g = z; for (let s = 0; g > 0 && g < z + 80 && s < 20000; s++) g += rr() < q ? -1 : 1; return g <= 0; }
const catchup = (q, z) => (q >= 1 - q ? 1 : (q / (1 - q)) ** z);
function drawWalk(cv, walks, z, hot) {
  const { ctx, W, H } = canvas(cv); if (W < 40) return;
  const all = walks.flat(), len = Math.max(20, ...walks.map((w) => w.length - 1)), ymax = Math.max(z + 4, ...all) + 1;
  const c = chart(ctx, { x: 0, y: 0, w: W, h: H }, { x: [0, len], y: [Math.min(-1, ...all), ymax], xLabel: 'できたブロックの数', yLabel: '悪い人のおくれ（差）', padL: 34, series: [] });
  ctx.save(); ctx.beginPath(); ctx.rect(c.x0, c.y1, c.x1 - c.x0, c.y0 - c.y1); ctx.clip();
  ctx.fillStyle = 'rgba(208,64,43,0.08)'; ctx.fillRect(c.x0, c.Y(0), c.x1 - c.x0, c.y0 - c.Y(0));
  ctx.strokeStyle = RED; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(c.x0, c.Y(0)); ctx.lineTo(c.x1, c.Y(0)); ctx.stroke(); ctx.setLineDash([]);
  walks.forEach((w) => { const won = w[w.length - 1] <= 0; ctx.strokeStyle = won ? RED : COLORS.main; ctx.globalAlpha = hot ? 1 : 0.5; ctx.lineWidth = hot ? 2.4 : 1.4; ctx.beginPath(); w.forEach((g, i) => (i ? ctx.lineTo(c.X(i), c.Y(g)) : ctx.moveTo(c.X(i), c.Y(g)))); ctx.stroke(); });
  if (hot && walks[0].length < 60) { ctx.fillStyle = '#1f2933'; walks[0].forEach((g, i) => { ctx.beginPath(); ctx.arc(c.X(i), c.Y(g), 2.6, 0, 7); ctx.fill(); }); }
  ctx.restore(); ctx.globalAlpha = 1; ctx.fillStyle = RED; ctx.font = '11px sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillText('0 にとどく ＝ 追いついた', c.x1 - 4, c.Y(0) - 2);
}
const redraw4 = redrawer(() => drawWalk($('cv4'), [race.hist], state.z, true));
function renderC4() {
  const q = state.q, p = 1 - q, z = state.z, a = q / p;
  $('qR4').value = q; $('qV4').textContent = `${Math.round(q * 100)}%`; $('zR').value = z; $('zV').textContent = `${z} 個`;
  $('c4Msg').innerHTML = `${race.hist.length - 1} ブロック目：みんなが ${race.honest} 個、悪い人が ${race.atk} 個 → おくれ <b>${race.gap}</b>　`
    + (race.done === 'win' ? '<span class="ng">追いついた！ 二重支払いの成功</span>' : race.done === 'lose' ? `<span class="ok">${z + CAP} 個までおくれた（ここで打ち切り。ほぼ追いつけない）</span>` : '')
    + (race.mc && race.mc.q === q && race.mc.z === z ? `<br>2000 回試すと <b>${race.mc.w} 回</b> 追いついた（${pct(race.mc.w / 2000)}）。わけの式では ${pct(catchup(q, z))}` : '');
  const ex = q >= p ? `<li>q ＝ ${q.toFixed(2)} が p ＝ ${p.toFixed(2)} 以上になっている。このときどうなるかは 5 章へ。</li>` : `
    <li>1 ブロックできるごとに、悪い人が見つける確率は計算力の割合 <b>q ＝ ${q.toFixed(2)}</b>、みんなが見つける確率は <b>p ＝ 1 − q ＝ ${p.toFixed(2)}</b>。おくれは確率 q で 1 へり、確率 p で 1 ふえる。</li>
    <li>おくれ 1 から、いつか追いつく確率を <b>a</b> とする。次のブロックを悪い人が見つければ、すぐ追いつく（確率 q）。みんなが見つけるとおくれ 2 になり、そこから追いつくには「1 つちぢめる」を 2 回しなければならない（確率 a × a）。<br>だから <b>a ＝ q ＋ p × a²</b>。</li>
    <li>これを解くと p·a² − a ＋ q ＝ 0 → (a − 1)(p·a − q) ＝ 0 → a ＝ 1 か a ＝ q/p。q が p より小さいとき、おくれは平均して広がっていくので、答えは小さい方の <b>a ＝ q/p ＝ ${q.toFixed(2)} ÷ ${p.toFixed(2)} ＝ ${a.toFixed(3)}</b>。</li>
    <li>おくれ z からは「1 つちぢめる」を z 回 → <b>(q/p)<sup>z</sup> ＝ ${a.toFixed(3)}<sup>${z}</sup> ＝ ${pct(a ** z)}</b>。</li>
    <li>確認を 1 個ふやすたびに <b>${a.toFixed(3)} 倍</b>になる（かけ算で小さくなる）。z ＝ 1, 3, 6, 10 なら ${[1, 3, 6, 10].map((k) => pct(a ** k)).join('、')}。だから「6 個待てば安心」のように、<b>待つ数で安全さを決められる</b>。</li>`;
  $('w4body').innerHTML = `<ol>${ex}</ol><span class="note">（もっとくわしく：店が待っている間に悪い人も少し進んでいることを入れると、ナカモトの論文の式になり、少し大きくなる。）</span><br>→ では、q が p より大きいと？（5）`;
  redraw4();
}
function setQ(v) { state.q = Math.max(0.01, Math.min(0.7, v)); race.mc = null; newRace(); newWalks(); renderC4(); renderC5(); }
$('qR4').addEventListener('input', () => setQ(Number($('qR4').value)));
$('zR').addEventListener('input', () => { state.z = Math.round(Number($('zR').value)); race.mc = null; newRace(); renderC4(); });
$('r4Step').addEventListener('click', () => { stepRace(); renderC4(); });
$('r4End').addEventListener('click', () => { while (!race.done) stepRace(); renderC4(); });
$('r4New').addEventListener('click', () => { newRace(); renderC4(); });
$('r4MC').addEventListener('click', () => { const rr = rng(7); let w = 0; for (let i = 0; i < 2000; i++) if (trial(state.q, state.z, rr)) w++; race.mc = { q: state.q, z: state.z, w }; renderC4(); });

// ---------- 5 51% と限界 ----------
let walks = [];
function newWalks() { walks = Array.from({ length: 30 }, () => { let g = 6; const w = [g]; for (let s = 0; s < 200 && g > 0; s++) { g += r() < state.q ? -1 : 1; w.push(g); } return w; }); }
const redraw5 = redrawer(() => drawWalk($('cv5'), walks, 6, false));
function renderC5() {
  const q = state.q, p = 1 - q, won = walks.filter((w) => w[w.length - 1] <= 0).length, drift = p - q;
  $('qR5').value = q; $('qV5').textContent = `${Math.round(q * 100)}%`;
  $('c5Msg').innerHTML = `30 回のうち <b>${won} 回</b>、200 ブロック以内に追いついた（赤）。`;
  $('w5body').innerHTML = `<ol>
    <li>1 ブロックごとのおくれの変化の平均は (＋1)×p ＋ (−1)×q ＝ p − q ＝ ${p.toFixed(2)} − ${q.toFixed(2)} ＝ <b>${drift.toFixed(2).replace("-", "−")}</b>。${drift > 0.0001 ? '正なので、おくれは平均して<b>広がっていく</b>。だから追いつくのはまれ。' : drift < -0.0001 ? '負なので、おくれは平均して<b>ちぢんでいく</b>。時間をかければ<b>いつか必ず 0 にとどく</b>。' : 'ちょうど 0。それでも、ゆらぎでいつかは 0 にとどく。'}</li>
    <li>4 章の式 a ＝ q ＋ p·a² の 2 つの答えは 1 と q/p ＝ ${(q / p).toFixed(2)}。${q >= p ? 'q/p が 1 以上なので、確率として正しいのは <b>a ＝ 1</b>（必ず追いつく）。確認をいくつ待っても 1<sup>z</sup> ＝ 1 で、<b>待っても安全にならない</b>。' : 'q/p が 1 より小さいので a ＝ q/p。q を 0.5 より大きくしてみよう。'}</li>
    <li>つまりブロックチェーンの安全は、<b>「計算力の半分より多くを、正直な参加者が持っている」</b>という前提の上にある（51% 攻撃）。参加者が少なく、計算力の合計が小さいブロックチェーンでは、実際にこの攻撃が起きたことがある。</li>
    <li>ほかにも、ブロックチェーンが<b>守らないもの</b>がある。
      <ul><li><b>中身のうそ</b>：書きこむ前の内容がうそなら、うそが正しく記録されるだけ（「本物の商品です」という記録が本当かどうかは別の話）。</li>
      <li><b>鍵の管理</b>：取引には自分だけの秘密の鍵で署名する。鍵をなくしたり盗まれたりすると、取りもどせない。</li>
      <li><b>まわりのしくみ</b>：取引所やアプリがだまされたり、こわれたりすることは防げない。</li></ul></li>
  </ol>`;
  redraw5();
}
$('qR5').addEventListener('input', () => setQ(Number($('qR5').value)));
$('r5New').addEventListener('click', () => { newWalks(); renderC5(); });

// ---------- 章の切りかえ ----------
function show(ch) {
  state.ch = ch; state.seen.add(ch);
  for (let i = 1; i <= 5; i++) $(`c${i}`).classList.toggle('on', i === ch);
  renderWhy(); redraw4(); redraw5();
}
const setCh = seg('chSeg', (v) => show(Number(v)));
new ResizeObserver(() => { redraw4(); redraw5(); }).observe(document.querySelector('main'));

ch2.reset(); ch2.render(); ch3.reset(); ch3.render(); newRace(); newWalks();
renderC1(); renderC2(); renderC3(); renderC4(); renderC5(); show(1);

window.Steps.init('blockchain-trust', (v, { entered }) => {
  if (!entered) return;
  const ch = Math.max(1, Math.min(5, Math.round(num(v.ch) ?? state.ch)));
  if (num(v.q) !== null) state.q = Math.max(0.01, Math.min(0.7, num(v.q)));
  if (num(v.z) !== null) state.z = Math.max(1, Math.min(10, Math.round(num(v.z))));
  if (num(v.d) !== null) state.d = Math.max(1, Math.min(5, Math.round(num(v.d))));
  c1.admin = !!v.admin; c1.node = !!v.node || !!v.fake; c1.fake = !!v.fake;
  ch2.reset(); ch3.reset();
  if (v.edit && v.edit !== '-') { ch2.blocks[1].data = v.edit; ch3.blocks[1].data = v.edit; }
  if (v.fix) { ch2.fixAll(); ch3.fixAll(); }
  ch2.render(); ch3.render();
  race.mc = null; newRace(); newWalks();
  const open = v.answer !== 'hide'; for (let i = 1; i <= 5; i++) state.open[i] = open;
  setCh(String(ch)); show(ch);
  renderC1(); renderC2(); renderC3(); renderC4(); renderC5();
});
