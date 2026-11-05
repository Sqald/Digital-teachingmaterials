'use strict';

/*
 * HTML と CSS を書いて表示する（情報Ⅰ (2)(4)）。sandbox の iframe に表示するので、スクリプトは動かない。
 * DOMParser で読みとって構造を見せ、よくあるまちがいをチェックする。
 */
const { $, esc, num } = window.Kit;
const EX = {
  start: `<!doctype html>\n<html lang="ja">\n<head>\n  <meta charset="utf-8">\n  <title>わたしのページ</title>\n</head>\n<body>\n  <h1>自己紹介</h1>\n  <p>好きなものを書こう。</p>\n  <ul>\n    <li>音楽</li>\n    <li>ゲーム</li>\n  </ul>\n</body>\n</html>`,
  css: `<!doctype html>\n<html lang="ja">\n<head>\n  <meta charset="utf-8">\n  <title>色と配置</title>\n  <style>\n    body { font-family: sans-serif; background: #f5f3ee; }\n    h1 { color: #1f7ad1; border-bottom: 4px solid #e2703a; }\n    .box { background: #fff; padding: 16px; border-radius: 10px; }\n    .red { color: #d0402b; font-weight: bold; }\n  </style>\n</head>\n<body>\n  <h1>文化祭のお知らせ</h1>\n  <div class="box">\n    <p>11 月 3 日に開きます。<span class="red">入場は無料</span>です。</p>\n  </div>\n</body>\n</html>`,
  table: `<!doctype html>\n<html lang="ja">\n<head><meta charset="utf-8"><title>時間割</title></head>\n<body>\n  <h1>時間割</h1>\n  <table border="1">\n    <tr><th>時間</th><th>月</th><th>火</th></tr>\n    <tr><td>1</td><td>数学</td><td>情報</td></tr>\n    <tr><td>2</td><td>英語</td><td>理科</td></tr>\n  </table>\n  <p><a href="https://www.mext.go.jp/">文部科学省のページ</a></p>\n</body>\n</html>`,
  broken: `<html>\n<body>\n  <h3>はじめの見出し\n  <p>とじていない段落\n  <img src="neko.png">\n  <b><i>重なりがおかしい</b></i>\n  <a>リンク先がない</a>\n</body>\n</html>`,
};
const TASKS = [
  { q: 'h1 の見出しに自分の名前（ニックネームでよい）を書こう。', ok: (d) => d.querySelector('h1') && d.querySelector('h1').textContent.trim().length > 0 && d.querySelector('h1').textContent.trim() !== '自己紹介' },
  { q: '好きなものを ul と li で 3 つ以上並べよう。', ok: (d) => d.querySelectorAll('ul li').length >= 3 },
  { q: 'リンク（a 要素）を 1 つ入れよう。href も書く。', ok: (d) => !!d.querySelector('a[href]') },
  { q: '画像（img 要素）を 1 つ入れて、alt に説明を書こう。', ok: (d) => !!d.querySelector('img[alt]:not([alt=""])') },
  { q: 'style の中に CSS を書いて、h1 の色を変えよう。', ok: (d) => [...d.querySelectorAll('style')].some((s) => /h1\s*\{[^}]*color/.test(s.textContent)) },
  { q: '3 行 3 列の表（table）を作ろう。', ok: (d) => d.querySelectorAll('tr').length >= 3 && d.querySelectorAll('tr:first-child > *').length >= 3 },
];
const state = { ex: 'start', src: EX.start, task: 0 };
function lint(src, d) {
  const out = [];
  const VOID = new Set(['br', 'img', 'meta', 'link', 'hr', 'input', 'source', 'area', 'base', 'col', 'wbr']), OPTIONAL = new Set(['li', 'p', 'td', 'th', 'tr', 'html', 'body', 'head', 'option', 'thead', 'tbody']);
  const clean = src.replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<!--[\s\S]*?-->/g, ''), st = [], re = /<\/?([a-zA-Z][a-zA-Z0-9]*)[^>]*>/g; let m, line;
  const lineOf = (i) => clean.slice(0, i).split('\n').length;
  while ((m = re.exec(clean))) { const tag = m[1].toLowerCase(); if (VOID.has(tag) || m[0].endsWith('/>')) continue; if (m[0][1] === '/') { const idx = st.map((x) => x.tag).lastIndexOf(tag); if (idx < 0) out.push(['warn', `${lineOf(m.index)} 行目：</${tag}> に対応する開始タグがない`]); else { st.slice(idx + 1).filter((x) => !OPTIONAL.has(x.tag)).forEach((x) => out.push(['warn', `${lineOf(x.i)} 行目：<${x.tag}> を閉じる前に </${tag}> が来ている（閉じ忘れか、重なりがおかしい）`])); st.length = idx; } } else st.push({ tag, i: m.index }); }
  st.filter((x) => !OPTIONAL.has(x.tag)).forEach((x) => out.push(['warn', `${lineOf(x.i)} 行目：<${x.tag}> が閉じていない`]));
  if (!/<!doctype html>/i.test(src)) out.push(['info', '先頭に <!doctype html> を書こう']);
  if (!d.querySelector('meta[charset]')) out.push(['warn', 'meta charset がない（文字化けの原因になる）']);
  if (!d.querySelector('title')) out.push(['info', 'title がない（タブや検索結果に出る名前）']);
  d.querySelectorAll('img').forEach((i) => { if (!i.hasAttribute('alt')) out.push(['warn', `img（${i.getAttribute('src') || ''}）に alt がない`]); });
  d.querySelectorAll('a').forEach((a) => { if (!a.hasAttribute('href')) out.push(['warn', `a「${a.textContent.trim()}」に href がない`]); });
  let last = 0; d.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach((h) => { const n = Number(h.tagName[1]); if (n > last + 1) out.push(['info', last ? `見出しが h${last} から h${n} へ飛んでいる（順番に使おう）` : `はじめの見出しが h${n} になっている（h1 から使おう）`]); last = n; });
  return out;
}
const treeOf = (n, dep = 0) => { let t = ''; for (const c of n.children) { if (['SCRIPT', 'STYLE', 'META', 'LINK'].includes(c.tagName)) continue; t += `${'  '.repeat(dep)}${c.tagName.toLowerCase()}${c.children.length ? '' : `：${c.textContent.trim().slice(0, 20)}`}\n${treeOf(c, dep + 1)}`; } return t; };
let timer = null;
function render() {
  const d = new DOMParser().parseFromString(state.src, 'text/html');
  $('view').srcdoc = state.src;
  const l = lint(state.src, d);
  $('lint').innerHTML = l.length ? l.map(([k, t]) => `<div><span class="pill ${k === 'warn' ? 'warn' : ''}">${k === 'warn' ? '注意' : 'ヒント'}</span> <span class="note">${esc(t)}</span></div>`).join('') : '<span class="pill ok">まちがいは見つかりません</span>';
  $('tree').textContent = treeOf(d.documentElement);
  const t = TASKS[state.task % TASKS.length]; $('task').innerHTML = `<b>お題 ${state.task % TASKS.length + 1}：</b>${esc(t.q)}`; $('taskRes').innerHTML = t.ok(d) ? '<span class="pill ok">できた！</span>' : '';
}
$('src').addEventListener('input', (e) => { state.src = e.target.value.slice(0, 50000); clearTimeout(timer); timer = setTimeout(render, 200); });
$('src').addEventListener('keydown', (e) => { if (e.key === 'Tab') { e.preventDefault(); const t = e.target, s = t.selectionStart; t.value = `${t.value.slice(0, s)}  ${t.value.slice(t.selectionEnd)}`; t.selectionStart = t.selectionEnd = s + 2; t.dispatchEvent(new Event('input')); } });
const load = (k) => { state.ex = k; state.src = EX[k]; $('src').value = state.src; $('exSel').value = k; render(); };
$('exSel').addEventListener('change', (e) => load(e.target.value));
$('resetBtn').addEventListener('click', () => load(state.ex));
$('taskNext').addEventListener('click', () => { state.task++; render(); });
load('start');
window.Steps.init('html-playground', (v, { entered }) => {
  if (entered) { if (v.ex) load(v.ex); if (v.code) { state.src = String(v.code); $('src').value = state.src; } if (num(v.task)) state.task = num(v.task) - 1; render(); }
});
