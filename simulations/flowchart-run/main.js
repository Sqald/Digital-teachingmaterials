'use strict';

/*
 * フローチャートを動かす（情報Ⅰ (3)）
 * DNCL のプログラムを読み、文の木からフローチャートを自動でかく。実行中の行にあたる図形を光らせる。
 */
const { $, canvas, range, num, esc, loop } = window.Kit;
const { parse, Session, show } = window.DNCL;
const { redrawer, COLORS, FONT } = window.Plot;
const EX = {
  seq: 'a = 3\nb = 4\nc = a * a + b * b\n表示する(c)',
  branch: 'ten = 72\nもし ten >= 80 ならば:\n  hyouka = "A"\nそうでなくもし ten >= 60 ならば:\n  hyouka = "B"\nそうでなければ:\n  hyouka = "C"\n表示する(hyouka)',
  loop: 'goukei = 0\ni を 1 から 4 まで 1 ずつ増やしながら,繰り返す:\n  goukei = goukei + i\n表示する(goukei)',
  nest: 'i を 1 から 6 まで 1 ずつ増やしながら,繰り返す:\n  もし i % 3 == 0 ならば:\n    表示する("Fizz")\n  そうでなければ:\n    表示する(i)',
  gcd: 'a = 48\nb = 18\nb != 0 の間,繰り返す:\n  r = a % b\n  a = b\n  b = r\n表示する("最大公約数 ", a)',
};
const state = { src: EX.branch, ast: [], sess: null, sp: 3, layout: null, guess: null };
const cv = $('cv');
const BW = 150, BH = 34, GX = 34, GY = 26;
const short = (s) => (s.length > 18 ? `${s.slice(0, 17)}…` : s);
function textOf(s) { return s.text || s.condText || ''; }
// 大きさを計算する
function measure(list) {
  let w = BW, h = 0; const items = [];
  for (const s of list) {
    if (s.k === 'func') continue;
    let it;
    if (s.k === 'if') {
      const bs = s.branches, first = bs[0];
      const rest = bs.length > 1 ? [{ k: 'if', branches: bs.slice(1), elseBody: s.elseBody, line: bs[1].line, condText: bs[1].condText, elseLine: s.elseLine }] : s.elseBody || [];
      const yes = measure(first.body), no = measure(rest);
      it = { type: 'if', s: first, line: first.line, yes, no, w: yes.w + no.w + GX, h: BH * 1.3 + GY + Math.max(yes.h, no.h) + GY };
    } else if (s.k === 'while' || s.k === 'for') {
      const body = measure(s.body);
      it = { type: 'loop', s, line: s.line, body, w: body.w + 70, h: BH * 1.3 + GY + body.h + GY };
    } else it = { type: s.k === 'print' ? 'io' : 'box', s, line: s.line, w: BW, h: BH };
    items.push(it); w = Math.max(w, it.w); h += it.h + GY;
  }
  return { items, w, h: Math.max(0, h - GY) };
}
function draw() {
  const { ctx, W, H } = canvas(cv);
  const m = measure(state.ast), total = m.h + 2 * (BH + GY) , k = Math.min(1.25, (H - 10) / total, (W - 10) / (m.w + 60));
  ctx.save(); ctx.translate(W / 2, 5); ctx.scale(k, k);
  const line = state.sess ? state.sess.line : null;
  const arrow = (x1, y1, x2, y2, c = COLORS.soft) => { ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); const a = Math.atan2(y2 - y1, x2 - x1); ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - 7 * Math.cos(a - 0.4), y2 - 7 * Math.sin(a - 0.4)); ctx.lineTo(x2 - 7 * Math.cos(a + 0.4), y2 - 7 * Math.sin(a + 0.4)); ctx.fill(); };
  const seg = (x1, y1, x2, y2) => { ctx.strokeStyle = COLORS.soft; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
  const label = (x, y, t, on, c = COLORS.ink) => { ctx.fillStyle = on ? '#fff' : c; ctx.font = `12px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(short(t), x, y); };
  const shape = (type, x, y, w, h, on, t) => {
    ctx.fillStyle = on ? COLORS.main : type === 'dia' ? '#fdeee6' : type === 'io' ? '#e7f5ee' : type === 'term' ? '#eef1f4' : '#fff';
    ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 1.2; ctx.beginPath();
    if (type === 'dia') { ctx.moveTo(x, y); ctx.lineTo(x + w / 2, y + h / 2); ctx.lineTo(x, y + h); ctx.lineTo(x - w / 2, y + h / 2); ctx.closePath(); }
    else if (type === 'io') { ctx.moveTo(x - w / 2 + 12, y); ctx.lineTo(x + w / 2 + 6, y); ctx.lineTo(x + w / 2 - 12, y + h); ctx.lineTo(x - w / 2 - 6, y + h); ctx.closePath(); }
    else if (type === 'term') ctx.roundRect(x - w / 2, y, w, h, h / 2);
    else ctx.rect(x - w / 2, y, w, h);
    ctx.fill(); ctx.stroke(); label(x, y + h / 2, t, on);
  };
  const place = (m2, x, y0) => {
    let y = y0, outX = x;
    m2.items.forEach((it, i) => {
      const on = it.line === line;
      if (it.type === 'box' || it.type === 'io') { shape(it.type === 'io' ? 'io' : 'box', x, y, BW, BH, on, textOf(it.s)); y += BH; }
      else if (it.type === 'if') {
        const dh = BH * 1.3; shape('dia', x, y, BW + 30, dh, on, `${it.s.condText || ''} ?`);
        const lx = x - (it.no.w + GX) / 2 - (it.yes.w - it.no.w) / 4 + 0, yesX = x - (it.no.w + GX + it.yes.w) / 4 - 0, noX = x + (it.yes.w + GX + it.no.w) / 4;
        const by = y + dh + GY, bottom = y + it.h - GY + 0;
        seg(x - (BW + 30) / 2, y + dh / 2, yesX, y + dh / 2); arrow(yesX, y + dh / 2, yesX, by);
        seg(x + (BW + 30) / 2, y + dh / 2, noX, y + dh / 2);
        ctx.fillStyle = COLORS.second; ctx.font = `700 11px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('はい', x - (BW + 30) / 2 - 12, y + dh / 2 - 8); ctx.fillStyle = COLORS.red; ctx.fillText('いいえ', x + (BW + 30) / 2 + 16, y + dh / 2 - 8);
        const ye = place(it.yes, yesX, by);
        let ne = by;
        if (it.no.items.length) { arrow(noX, y + dh / 2, noX, by); ne = place(it.no, noX, by); } else seg(noX, y + dh / 2, noX, bottom);
        seg(yesX, ye, yesX, bottom); seg(noX, Math.max(ne, it.no.items.length ? ne : bottom), noX, bottom); seg(yesX, bottom, noX, bottom);
        seg(x, bottom, x, y + it.h);
        y += it.h;
      } else {
        const dh = BH * 1.3, s = it.s, txt = s.k === 'for' ? `${s.name}: ${s.text.replace(/^.*? を /, '').replace(/ずつ.*$/, '')}` : `${s.condText} ?`;
        shape('dia', x, y, BW + 30, dh, on, txt);
        const by = y + dh + GY, e = place(it.body, x, by);
        arrow(x, y + dh, x, by);
        ctx.fillStyle = COLORS.second; ctx.font = `700 11px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('はい', x + 18, y + dh + 12);
        const lx = x - it.w / 2 + 6, rx = x + it.w / 2 - 6, midY = y + dh / 2;
        seg(x, e, x, e + GY * 0.45); seg(x, e + GY * 0.45, lx, e + GY * 0.45); seg(lx, e + GY * 0.45, lx, midY); arrow(lx, midY, x - (BW + 30) / 2, midY, COLORS.warm);
        seg(x + (BW + 30) / 2, midY, rx, midY); seg(rx, midY, rx, y + it.h - 4); seg(rx, y + it.h - 4, x, y + it.h - 4); seg(x, y + it.h - 4, x, y + it.h);
        ctx.fillStyle = COLORS.red; ctx.fillText('いいえ', rx - 18, midY - 8);
        y += it.h;
      }
      if (i < m2.items.length - 1) { arrow(x, y, x, y + GY); y += GY; }
    });
    return y;
  };
  const x = 0; let y = 0;
  shape('term', x, y, 96, BH * 0.8, false, 'はじめ'); arrow(x, y + BH * 0.8, x, y + BH * 0.8 + GY); y += BH * 0.8 + GY;
  y = place(m, x, y);
  arrow(x, y, x, y + GY); shape('term', x, y + GY, 96, BH * 0.8, state.sess && state.sess.done, 'おわり');
  ctx.restore();
}
const redraw = redrawer(draw);
const looper = loop((() => { let acc = 0; return (dt) => { acc += dt; if (acc > 1000 / state.sp) { acc = 0; state.sess?.step(); update(); if (state.sess?.done) { $('playBtn').textContent = '▶ 自動'; return false; } } return true; }; })());
function reset() {
  looper.stop(); $('playBtn').textContent = '▶ 自動';
  try { state.ast = parse(state.src); state.sess = new Session(state.src); $('msg').textContent = ''; }
  catch (e) { state.sess = null; $('msg').innerHTML = `<span class="pill warn">${e.line || '?'} 行目</span> ${esc(e.message)}`; }
  update();
}
function update() {
  $('spR').value = state.sp; $('spV').textContent = `${state.sp}手/秒`;
  if (document.activeElement !== $('ed')) $('ed').value = state.src;
  const s = state.sess;
  if (s) {
    if (s.error) $('msg').innerHTML = `<span class="pill warn">エラー</span> ${esc(s.error.message)}`;
    else if (s.done) $('msg').innerHTML = '<span class="pill ok">おわり</span>';
    else $('msg').textContent = `${s.line} 行目をこれから実行します`;
    const v = Object.entries(s.frames[0].vars);
    $('varBox').innerHTML = v.length ? `<table class="dt"><tr>${v.map(([k]) => `<th class="mono">${esc(k)}</th>`).join('')}</tr><tr>${v.map(([, x]) => `<td class="mono">${esc(show(x))}</td>`).join('')}</tr></table>` : '<div class="note" style="padding:6px 8px">変数はまだありません</div>';
    $('out').textContent = s.output.join('\n');
  }
  redraw();
}
function guess(yes) {
  const s = state.sess; if (!s || s.done) return;
  const before = s.line; s.step();
  const after = s.line;
  // 次の行がすぐ下（中身）なら「はい」とみなす
  const taken = after !== null && after === before + 1;
  $('guessRes').textContent = taken === yes ? '○ 予想どおり' : '× ちがう道を通った';
  $('guessRes').className = `result ${taken === yes ? 'ok' : 'ng'}`;
  update();
}
$('stepBtn').addEventListener('click', () => { if (!state.sess || state.sess.done) reset(); else { state.sess.step(); update(); } });
$('playBtn').addEventListener('click', () => { if (looper.running) { looper.stop(); $('playBtn').textContent = '▶ 自動'; } else { if (!state.sess || state.sess.done) reset(); looper.start(); $('playBtn').textContent = '⏸ 止める'; } });
$('resetBtn').addEventListener('click', reset);
$('exSel').addEventListener('change', (e) => { state.src = EX[e.target.value]; reset(); });
$('ed').addEventListener('input', (e) => { state.src = e.target.value; reset(); });
$('yesBtn').addEventListener('click', () => guess(true));
$('noBtn').addEventListener('click', () => guess(false));
range('spR', (v) => { state.sp = Math.round(v); update(); });
new ResizeObserver(redraw).observe(cv);
$('exSel').value = 'branch'; reset();
window.Steps.init('flowchart-run', (v, { entered }) => {
  if (entered) { if (v.ex && EX[v.ex]) { state.src = EX[v.ex]; $('exSel').value = v.ex; } if (v.code) state.src = String(v.code); reset(); }
});
