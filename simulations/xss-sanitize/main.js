'use strict';

/*
 * XSS とエスケープ（基本情報 セキュリティ）。sandbox の iframe の中で、書きこみを本当に HTML として表示する。allow-same-origin を付けないので親ページには触れない。
 * 「盗む」は postMessage で親に架空の Cookie を送るだけ。CSP は nonce で掲示板自身のスクリプトだけを許可する。
 */
const { $, seg, esc } = window.Kit;
const EX = {
  plain: '明日の部活は 4 時からです',
  bold: '<b>明日</b>は<u>休み</u>です',
  script: '<script>盗む()<\/script>',
  img: '<img src=x onerror="盗む()">',
  math: '5 < 7 & 3 > 2 です',
};
const state = { mode: 'raw', posts: ['こんにちは。掲示板です'], n: 0, last: '', msgs: [] };
const fr = $('fr');
const CHECK = '<!-- 掲示板 -->';
function page() {
  const body = state.posts.map((p) => `<div class="post">${state.mode === 'esc' ? esc(p) : p}</div>`).join('\n');
  const nonce = 'n0nc3x';
  const csp = state.mode === 'csp' ? `<meta http-equiv="Content-Security-Policy" content="script-src 'nonce-${nonce}'">` : '';
  // 掲示板自身のスクリプト。架空の Cookie を「攻撃者」へ送る関数を用意しておく
  const lib = `<script nonce="${nonce}">const 盗む = () => parent.postMessage({ stolen: 'sid=f3a9c1（架空の Cookie）' }, '*');<\/script>`;
  return `<!doctype html><html><head><meta charset="utf-8">${csp}${lib}<style>body{font:15px sans-serif;margin:8px}.post{border-bottom:1px solid #ddd;padding:6px 2px}img{max-width:40px}</style></head><body>${body}</body></html>`;
}
function render() {
  fr.srcdoc = page();
  const shown = state.posts.map((p) => `<div class="post">${state.mode === 'esc' ? esc(p) : p}</div>`).join('\n');
  $('src').textContent = `${state.mode === 'csp' ? "<meta … Content-Security-Policy: script-src 'nonce-…'>\n" : ''}${shown}`;
  $('sN').textContent = `${state.n} 回`;
  $('alarm').innerHTML = state.n ? `<span class="pill warn">届いた！</span> ${esc(state.last)}` : 'まだ何も届いていない。';
  $('alarmPanel').style.background = state.n ? '#fdeee6' : '';
}
window.addEventListener('message', (e) => { if (e.source !== fr.contentWindow || !e.data || !e.data.stolen) return; state.n++; state.last = e.data.stolen; $('sN').textContent = `${state.n} 回`; $('alarm').innerHTML = `<span class="pill warn">届いた！</span> ${esc(state.last)}`; $('alarmPanel').style.background = '#fdeee6'; });
const setMode = seg('modeSeg', (v) => { state.mode = v; state.n = 0; render(); });
const setEx = (k) => { $('inp').value = EX[k] ?? ''; $('exSel').value = k; };
$('exSel').addEventListener('change', (e) => setEx(e.target.value));
$('postBtn').addEventListener('click', () => { const t = $('inp').value; if (!t.trim()) return; state.posts.push(t); if (state.posts.length > 8) state.posts.shift(); render(); });
$('clearBtn').addEventListener('click', () => { state.posts = []; state.n = 0; render(); });
setEx('plain'); render();
window.Steps.init('xss-sanitize', (v, { entered }) => {
  if (entered) { if (v.mode) { state.mode = v.mode; setMode(v.mode); } if (v.ex) setEx(v.ex); if (v.clear) { state.posts = []; state.n = 0; } render(); }
  $('modeSeg').querySelectorAll('button').forEach((b) => { b.disabled = !!v.modeLock && b.dataset.v !== state.mode; });
});
