'use strict';

/*
 * 著作権とクリエイティブ・コモンズ（情報Ⅰ (1)）。日本の著作権法の一般的な考え方にもとづく場面の問題。個別の判断は事情で変わるので、考える材料として使う。
 */
const { $, seg, esc, num } = window.Kit;
const Q = [
  { s: '好きな歌の CD を、自分のスマホに入れて通学中に聞く。', a: 'ok', r: ['私的使用のための複製'], w: '自分や家庭内で使うための複製は認められている（第 30 条）。ただしコピーガードを外す複製は別。' },
  { s: '好きな歌を SNS に自分で歌って動画を投稿する。', a: 'cond', r: ['公衆送信権', '演奏権'], w: '公開は「私的使用」ではない。投稿サービスが音楽の管理団体と契約している曲なら投稿できることが多い（CD の音源そのものを流すのは別で、許可が必要）。サービスの規約を確かめる。' },
  { s: 'インターネットの違法アップロードと知りながら、漫画をダウンロードする。', a: 'ng', r: ['複製権'], w: '違法にアップロードされたものと知りながらのダウンロードは、音楽・映像だけでなく、著作物全般で違法（第 30 条、軽微なものなどの例外あり）。' },
  { s: '先生が授業で使うために、本の一部をコピーして、クラスの人数分配る。', a: 'cond', r: ['学校の授業での複製（第 35 条）'], w: '授業に必要な範囲で認められる。ただし、ドリルを丸ごと配るなど、権利者の利益を不当に害する場合はだめ。' },
  { s: 'レポートに、本の文章を「」で区別し、書名と著者を書いて 2 行だけ使う。', a: 'cond', r: ['引用（第 32 条）'], w: '自分の文が主で、引用部分が必要な範囲、区別と出所の明示があれば引用できる。' },
  { s: 'Web の記事をコピーして、少しだけ言葉を変え、自分のレポートとして出す。', a: 'ng', r: ['複製権', '翻案権', '氏名表示権'], w: '言葉を少し変えても、もとの表現が残っていれば著作権の問題になる。出典を書かなければ剽窃（ひょうせつ）でもある。' },
  { s: '文化祭で、入場無料・出演料なしで、人気の曲をバンドで演奏する。', a: 'ok', r: ['営利を目的としない上演（第 38 条）'], w: '営利が目的でなく、観客から料金をとらず、演奏者に報酬がなければ認められる。' },
  { s: '文化祭の演奏を動画にして、学校の Web サイトで誰でも見られるように公開する。', a: 'ng', r: ['公衆送信権', '肖像権'], w: '第 38 条は公開の配信までは認めていない。曲の利用の手続きが必要で、映っている人の許可も考える。' },
  { s: '友だちの写真を、本人に聞かずに SNS に投稿する。', a: 'ng', r: ['肖像権'], w: '著作権ではなく肖像権・プライバシーの問題。本人の許可をとる。' },
  { s: '自分で撮った東京タワーの写真を、自分の Web ページに使う。', a: 'ok', r: ['自分の著作物'], w: '自分の写真の著作権は自分にある。屋外に常設された建築物は、写真にとって利用できることが多い（第 46 条）。' },
  { s: '「CC BY」と表示された画像を、作者の名前を書いて文化祭のポスターに使う。', a: 'cond', r: ['CC ライセンス'], w: 'CC BY は名前を表示すれば使える。改変や営利利用も可。' },
  { s: '夏目漱石の小説の文章を、そのまま自分のサイトに全文のせる。', a: 'ok', r: ['保護期間の満了'], w: '夏目漱石は 1916 年に亡くなり、保護期間が終わっている（パブリックドメイン）。ただし新しい現代語訳や注は別の著作物なので注意。' },
];
const LABEL = { ok: 'たいてい問題ない', cond: '条件を守れば OK', ng: '許可が必要・だめ' };
const state = { i: 0, ok: 0, done: false, nc: false, mod: 'any', rights: new Set() };
function render() {
  const q = Q[state.i]; $('prog').textContent = `${Math.min(state.i + 1, Q.length)} / ${Q.length}`; $('score').textContent = `正解 ${state.ok}`;
  $('next').hidden = !state.done; $('why').hidden = !state.done;
  document.querySelectorAll('[data-a]').forEach((b) => { b.disabled = state.done || !q; });
  if (!q) { $('scene').innerHTML = `おわり！ <b>${state.ok} / ${Q.length}</b> 問正解`; $('why').hidden = true; $('next').hidden = true; return; }
  $('scene').textContent = q.s;
  $('rights').innerHTML = [...state.rights].map((r) => `<span class="pill">${esc(r)}</span>`).join('') || '<span class="note">答えると、関係する権利がここにたまります。</span>';
}
function renderCC() {
  const c = ['BY', state.nc ? 'NC' : null, state.mod === 'sa' ? 'SA' : state.mod === 'nd' ? 'ND' : null].filter(Boolean).join('-'); $('ccName').textContent = `CC ${c}`; $('nc').checked = state.nc;
  const U = [['授業で配る（名前を書いて）', true], ['文化祭のチラシに使う（無料）', true], ['お金をとるイベントのポスターに使う', !state.nc], ['切りぬいて色を変えて使う', state.mod !== 'nd'], ['改変したものを、ふつうの著作権で販売する', !state.nc && state.mod === 'any'], ['名前を書かずに使う', false]];
  $('ccTbl').innerHTML = `<tr><th>こんな使い方</th><th>できる？</th></tr>${U.map(([t, ok]) => `<tr><td style="white-space:normal">${esc(t)}</td><td class="${ok ? 'good' : 'bad'}">${ok ? '○' : '×'}</td></tr>`).join('')}`;
}
document.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => { const q = Q[state.i]; if (!q || state.done) return; const ok = b.dataset.a === q.a; if (ok) state.ok++; state.done = true; q.r.forEach((r) => state.rights.add(r)); $('why').innerHTML = `${ok ? '<span class="pill ok">正解</span>' : `<span class="pill warn">答えは「${LABEL[q.a]}」</span>`} ${esc(q.w)}`; render(); }));
$('next').addEventListener('click', () => { state.i++; state.done = false; render(); });
$('restart').addEventListener('click', () => { state.i = 0; state.ok = 0; state.done = false; state.rights.clear(); render(); });
$('nc').addEventListener('change', (e) => { state.nc = e.target.checked; renderCC(); });
const setMod = seg('modSeg', (v) => { state.mod = v; renderCC(); });
render(); renderCC();
window.Steps.init('copyright-check', (v, { entered }) => {
  if (entered) { if (num(v.q)) { state.i = num(v.q) - 1; state.done = false; render(); } if (v.mod) { state.mod = v.mod; setMod(v.mod); } state.nc = !!v.nc; renderCC(); }
});
