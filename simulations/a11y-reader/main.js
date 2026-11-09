'use strict';

/*
 * 画面読み上げで見るウェブ（アクセシビリティ）。架空のお知らせページのモデルから、読み上げソフトに聞こえる順番の文を作り、直す項目ごとに変える。コントラスト比は WCAG の相対輝度の式で本当に計算する。声は使える端末では speechSynthesis で読む。
 */
const { $, seg, esc } = window.Kit;
const state = { mode: 'all', fix: { head: false, alt: false, link: false, btn: false, color: false }, now: -1 };
const lesson = { answer: 'show' };
function model() {
  const F = state.fix;
  return [
    { t: F.head ? 'h1' : 'text', s: '南中学校　図書委員会のお知らせ', cls: 'hd' },
    { t: F.head ? 'h2' : 'text', s: '新しい本が入りました', cls: 'h2' },
    { t: 'img', s: F.alt ? '宇宙の図鑑と料理の本の表紙の写真' : '' },
    { t: 'text', s: '今月は 30 冊の本が入りました。', faint: !F.color },
    { t: 'link', s: F.link ? '新しい本の一覧を見る' : 'ここ' },
    { t: F.head ? 'h2' : 'text', s: '返す日を守りましょう', cls: 'h2' },
    { t: 'text', s: '本は 2 週間以内に返してください。', faint: !F.color },
    { t: 'link', s: F.link ? '貸し出しのきまりを読む' : 'ここ' },
    { t: 'button', s: F.btn ? '検索' : '' },
  ];
}
const say = (e) => (e.t === 'h1' ? `見出し レベル 1、${e.s}` : e.t === 'h2' ? `見出し レベル 2、${e.s}` : e.t === 'img' ? (e.s ? `画像、${e.s}` : '画像') : e.t === 'link' ? `リンク、${e.s}` : e.t === 'button' ? (e.s ? `ボタン、${e.s}` : 'ボタン') : e.s);
const lum = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
function render() {
  const hide = lesson.answer !== 'show', M = model(), fg = state.fix.color ? '#3b4652' : '#b0b6bd';
  $('mock').innerHTML = M.map((e, i) => { const now = i === state.now ? 'now' : ''; if (e.t === 'img') return `<div class="${now}"><span class="pic"></span></div>`; if (e.t === 'link') return `<div class="${now}"><span class="lnk">${esc(e.s)}</span></div>`; if (e.t === 'button') return `<div class="${now}"><button class="btn" tabindex="-1">🔍</button></div>`; return `<div class="${e.cls || ''} ${now}" style="${e.faint !== undefined ? `color:${fg}` : ''}">${esc(e.s)}</div>`; }).join('');
  const list = M.map((e, i) => [i, e]).filter(([, e]) => state.mode === 'all' || (state.mode === 'head' ? /^h/.test(e.t) : e.t === 'link' || e.t === 'button'));
  $('speech').innerHTML = hide ? '<div>どう聞こえると思う？ 予想してから開こう。</div>' : list.length ? list.map(([i, e]) => `<div class="${i === state.now ? 'now' : ''}">${esc(say(e))}</div>`).join('') : `<div>${state.mode === 'head' ? '見出しが 1 つもない' : 'なし'}</div>`;
  const P = [!state.fix.head && '見出しがない', !state.fix.alt && '画像の説明がない', !state.fix.link && 'リンクが「ここ」だけ', !state.fix.btn && 'ボタンに名前がない', !state.fix.color && 'コントラストが低い'].filter(Boolean);
  const r = ratio(fg, '#ffffff');
  $('sP').textContent = hide ? '？' : `${P.length} 個`; $('sP').className = `v ${hide ? '' : P.length ? 'bad' : 'good'}`; $('sC').textContent = hide ? '？' : `${r.toFixed(2)} : 1`;
  $('calc').innerHTML = hide ? '' : `${P.length ? `残っている問題：${P.join('、')}<br>` : '問題なし！<br>'}コントラスト比 ＝ (明るい方の輝度 ＋ 0.05) ÷ (暗い方の輝度 ＋ 0.05)<br>文字 ${fg} と背景 #ffffff → ${r.toFixed(2)}（4.5 以上がめやす）`;
}
let spk = null;
function speak() { const M = model(), list = M.map((e, i) => [i, e]).filter(([, e]) => state.mode === 'all' || (state.mode === 'head' ? /^h/.test(e.t) : e.t === 'link' || e.t === 'button')); if (!('speechSynthesis' in window)) { $('calc').innerHTML += '<br>この端末では声で読めない。'; return; } speechSynthesis.cancel(); list.forEach(([i, e]) => { const u = new SpeechSynthesisUtterance(say(e)); u.lang = 'ja-JP'; u.rate = 1.1; u.onstart = () => { state.now = i; render(); }; speechSynthesis.speak(u); }); }
$('speakBtn').addEventListener('click', speak);
$('stopBtn').addEventListener('click', () => { if ('speechSynthesis' in window) speechSynthesis.cancel(); state.now = -1; render(); });
document.querySelectorAll('[data-fix]').forEach((c) => c.addEventListener('change', () => { state.fix[c.dataset.fix] = c.checked; render(); }));
const setMode = seg('modeSeg', (v) => { state.mode = v; render(); });
render();
window.Steps.init('a11y-reader', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.mode) { state.mode = v.mode; setMode(v.mode); } if (v.fix === 'none' || v.fix === 'all') { Object.keys(state.fix).forEach((k) => { state.fix[k] = v.fix === 'all'; }); document.querySelectorAll('[data-fix]').forEach((c) => { c.checked = v.fix === 'all'; }); } }
  render();
});
