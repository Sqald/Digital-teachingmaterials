'use strict';

/*
 * 入力フォームの使いやすさ（情報Ⅰ (2)）。同じ情報を入れる 2 つのフォームを本当に操作して、時間とやり直しの回数を記録する。入力は保存も送信もしない。
 */
const { $, seg, esc } = window.Kit;
const INFO = { name: '山田 花子', kana: 'ヤマダ ハナコ', tel: '090-1234-5678', zip: '123-4567', date: '2010 年 4 月 5 日', mail: 'hanako@example.com' };
const POINTS = ['項目の名前が入力欄の外にあって、書いている間も見える', '入力の例が書いてある', 'エラーがすぐ、入力欄のそばに出る', 'エラーのあとも、入力した内容が消えない', '全角・半角やハイフンをどちらでも受けつける', '生年月日がカレンダーや選ぶ形で入れやすい', '押しやすいボタン・順番に並んだ項目', '必要な項目だけで、何が必須かがわかる'];
const state = { ver: 'bad', running: false, t0: 0, errs: 0, log: [], picked: new Set(), kept: {} };
const norm = (s) => s.normalize('NFKC').replace(/[\s　]/g, '');
const digits = (s) => norm(s).replace(/[^0-9]/g, '');
const kata = (s) => norm(s).replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));
let tick = null;
function renderBad() {
  // 使いにくい：項目名が入力すると消える・細かい形式の決まり・送信するまでわからない・エラーで全部消える・年月日が長いプルダウン
  const y = (id, a, b, l) => `<select id="${id}" aria-label="${l}" style="font-size:.75rem"><option value="">--</option>${Array.from({ length: b - a + 1 }, (_, i) => `<option>${a + i}</option>`).join('')}</select>`;
  $('form').innerHTML = `<div style="font-size:.75rem;color:#777">※すべて正しい形式で入力してください</div>
    <div class="row" style="gap:4px;margin:6px 0"><input id="f_name" placeholder="氏名" style="width:8em;font-size:.75rem"><input id="f_kana" placeholder="フリガナ" style="width:8em;font-size:.75rem"></div>
    <div class="row" style="gap:4px;margin:6px 0"><input id="f_tel" placeholder="電話" style="width:10em;font-size:.75rem"><input id="f_zip" placeholder="郵便" style="width:6em;font-size:.75rem"></div>
    <div style="margin:6px 0;font-size:.75rem">生年月日 ${y('f_y', 1920, 2026, '年')}年 ${y('f_m', 1, 12, '月')}月 ${y('f_d', 1, 31, '日')}日</div>
    <div class="row" style="gap:4px;margin:6px 0"><input id="f_mail" placeholder="メール" style="width:14em;font-size:.75rem"></div>
    <div style="margin-top:14px;display:flex;gap:6px"><button id="clearF" style="font-size:.75rem;padding:2px 10px;background:#4a78c2;color:#fff;border:0">リセット</button><button id="sendF" style="font-size:.75rem;padding:2px 10px">送信</button></div><div id="msgF" style="color:#b00;font-size:.75rem;margin-top:8px"></div>`;
  $('clearF').addEventListener('click', () => { renderBad(); });
  $('sendF').addEventListener('click', () => {
    const v = (id) => $(id).value;
    let msg = '';
    if (v('f_name') !== '山田 花子') msg = '入力内容に誤りがあります';                 // 全角スペース・半角スペースも指定どおり（画面には書いていない）
    else if (!/^[ァ-ヶー]+[　][ァ-ヶー]+$/.test(v('f_kana'))) msg = '入力内容に誤りがあります（フリガナは全角カタカナ・間は全角スペース）';
    else if (!/^[0-9]{10,11}$/.test(v('f_tel'))) msg = '入力内容に誤りがあります（電話番号はハイフンなし）';
    else if (!/^[0-9]{3}-[0-9]{4}$/.test(v('f_zip'))) msg = '入力内容に誤りがあります（郵便番号はハイフンあり）';
    else if (v('f_y') !== '2010' || v('f_m') !== '4' || v('f_d') !== '5') msg = '入力内容に誤りがあります（生年月日）';
    else if (v('f_mail') !== INFO.mail) msg = '入力内容に誤りがあります（メール）';
    if (msg) { if (state.running) { state.errs++; update(); } renderBad(); $('msgF').textContent = msg; return; }
    finish();
  });
}
function renderGood() {
  const F = [['g_name', 'お名前', INFO.name, 'text', 'name', '例：山田 花子'], ['g_kana', 'フリガナ', INFO.kana, 'text', 'off', '例：ヤマダ ハナコ（ひらがなでも大丈夫）'], ['g_tel', '電話番号', INFO.tel, 'tel', 'tel', '例：090-1234-5678（ハイフンはあってもなくても）'], ['g_zip', '郵便番号', INFO.zip, 'text', 'postal-code', '例：123-4567'], ['g_date', '生年月日', '', 'date', 'bday', ''], ['g_mail', 'メールアドレス', INFO.mail, 'email', 'email', '例：name@example.com']];
  $('form').innerHTML = F.map(([id, l, , type, ac, ph]) => `<div style="margin-bottom:10px"><label for="${id}" style="font-weight:700">${l}</label><input class="text" id="${id}" type="${type}" autocomplete="off" aria-describedby="${id}_m" style="margin-top:3px"><div class="note" id="${id}_h">${ph}</div><div class="note" id="${id}_m" style="color:#b4471a"></div></div>`).join('') + '<button class="btn primary" id="sendG" style="width:100%;font-size:1.05rem">送信する</button>';
  const rules = { g_name: (v) => norm(v) === norm(INFO.name), g_kana: (v) => kata(v) === kata(INFO.kana), g_tel: (v) => digits(v) === digits(INFO.tel), g_zip: (v) => digits(v) === digits(INFO.zip), g_date: (v) => v === '2010-04-05', g_mail: (v) => norm(v).toLowerCase() === INFO.mail };
  const msg = { g_name: 'お名前がお題とちがいます', g_kana: 'フリガナがお題とちがいます', g_tel: '番号の数字がお題とちがいます', g_zip: '7 けたの数字を入れてください', g_date: '2010 年 4 月 5 日を選んでください', g_mail: 'メールアドレスがお題とちがいます' };
  Object.keys(rules).forEach((id) => $(id).addEventListener('blur', () => { const v = $(id).value; $(`${id}_m`).textContent = v && !rules[id](v) ? msg[id] : ''; }));
  $('sendG').addEventListener('click', () => { const bad = Object.keys(rules).filter((id) => !rules[id]($(id).value)); bad.forEach((id) => { $(`${id}_m`).textContent = msg[id]; }); if (bad.length) { if (state.running) { state.errs++; update(); } $(bad[0]).focus(); return; } finish(); });
}
function render() { if (state.ver === 'bad') renderBad(); else renderGood(); }
function finish() { const ok = state.running; if (ok) { clearInterval(tick); state.running = false; const t = (performance.now() - state.t0) / 1000; state.log.push({ v: state.ver, t, e: state.errs }); $('timer').textContent = `${t.toFixed(1)} 秒`; } $('form').innerHTML = `<div class="readout"><span class="pill ok">送信できました</span>（実際にはどこにも送っていません）</div>`; update(); }
function update() {
  $('errs').textContent = `やり直し ${state.errs} 回`;
  $('brief').innerHTML = `<b>お題：</b>次の内容を入力して送信しよう。<span class="mono" style="display:block;margin-top:4px">${esc(INFO.name)}／${esc(INFO.kana)}／${esc(INFO.tel)}／${esc(INFO.zip)}／${esc(INFO.date)}／${esc(INFO.mail)}</span>`;
  const n = { bad: '画面 A', good: '画面 B' };
  $('log').innerHTML = `<tr><th>画面</th><th class="num">時間</th><th class="num">やり直し</th></tr>${state.log.map((l) => `<tr><td>${n[l.v]}</td><td class="num">${l.t.toFixed(1)} 秒</td><td class="num">${l.e} 回</td></tr>`).join('')}`;
  const avg = (v) => { const a = state.log.filter((l) => l.v === v); return a.length ? a.reduce((s, l) => s + l.t, 0) / a.length : null; }, A = avg('bad'), B = avg('good');
  $('sum').textContent = A !== null && B !== null ? `画面 B は画面 A の ${(B / A).toFixed(2)} 倍の時間（${(A / B).toFixed(1)} 倍速い）。` : '両方の画面で入力して、くらべよう。';
}
function renderPts() { $('points').innerHTML = POINTS.map((p, i) => `<label class="check"><input type="checkbox" data-i="${i}" ${state.picked.has(i) ? 'checked' : ''} aria-label="${p}">${esc(p)}</label>`).join(''); $('points').querySelectorAll('input').forEach((c) => c.addEventListener('change', (e) => { const i = Number(e.target.dataset.i); if (e.target.checked) state.picked.add(i); else state.picked.delete(i); })); }
$('startBtn').addEventListener('click', () => { state.running = true; state.errs = 0; state.t0 = performance.now(); clearInterval(tick); tick = setInterval(() => { $('timer').textContent = `${((performance.now() - state.t0) / 1000).toFixed(1)} 秒`; }, 100); render(); update(); });
const setVer = seg('verSeg', (v) => { state.ver = v; state.running = false; clearInterval(tick); $('timer').textContent = '0.0 秒'; state.errs = 0; render(); update(); });
render(); renderPts(); update();
window.Steps.init('form-ux', (v, { entered }) => {
  if (entered && v.ver) { state.ver = v.ver; setVer(v.ver); state.running = false; clearInterval(tick); render(); update(); }
});
