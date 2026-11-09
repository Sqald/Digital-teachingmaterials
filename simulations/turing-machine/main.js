'use strict';

/*
 * チューリングマシン。表（状態・読む記号 → 書く記号・動く向き L/R/N・次の状態）を文字で書き、テープの上で 1 歩ずつ本当に動かす。合う行がなければ止まる。1 万歩をこえたら「止まらないかもしれない」と表示する。歩みは全部記録して、もどれる。
 */
const { $, loop, esc, num } = window.Kit;
const PRE = {
  inc: ['2 進数に 1 を足す', '1011', `右へ 0 → 0 R 右へ\n右へ 1 → 1 R 右へ\n右へ _ → _ L たす\nたす 1 → 0 L たす\nたす 0 → 1 L おわり\nたす _ → 1 L おわり`],
  add: ['1 の数でたし算', '111+11', `進む 1 → 1 R 進む\n進む + → 1 R 進む\n進む _ → _ L けす\nけす 1 → _ L おわり`],
  pal: ['回文か調べる（a と b）', 'abba', `はじめ a → _ R aを覚えた\nはじめ b → _ R bを覚えた\nはじめ _ → _ N はい\naを覚えた a → a R aを覚えた\naを覚えた b → b R aを覚えた\naを覚えた _ → _ L aか見る\nbを覚えた a → a R bを覚えた\nbを覚えた b → b R bを覚えた\nbを覚えた _ → _ L bか見る\naか見る a → _ L もどる\naか見る b → b N いいえ\naか見る _ → _ N はい\nbか見る b → _ L もどる\nbか見る a → a N いいえ\nbか見る _ → _ N はい\nもどる a → a L もどる\nもどる b → b L もどる\nもどる _ → _ R はじめ`],
  bb: ['ビジービーバー（2 状態）', '', `A _ → 1 R B\nA 1 → 1 L B\nB _ → 1 L A\nB 1 → 1 R おわり`],
  loop: ['止まらない機械', '1', `右 1 → 1 R 右\n右 _ → _ R 右`],
};
const state = { rules: [], text: '', tape0: '1011', hist: [], sp: 8, err: '' };
const lesson = { answer: 'show' };
function parse(txt) { const R = []; const errs = []; txt.split('\n').forEach((l, i) => { const s = l.trim(); if (!s || s.startsWith('#')) return; const m = s.match(/^(\S+)\s+(\S)\s*(?:→|->)\s*(\S)\s+([LRN])\s+(\S+)$/i); if (!m) { errs.push(`${i + 1} 行目の形がちがう`); return; } R.push({ st: m[1], rd: m[2], wr: m[3], mv: m[4].toUpperCase(), nx: m[5] }); }); return { R, errs }; }
function reset() { const t = new Map(); [...state.tape0].forEach((c, i) => { if (c !== '_') t.set(i, c); }); state.hist = [{ tape: t, pos: 0, st: state.rules[0]?.st ?? '', n: 0, halt: false, rule: -1 }]; }
const cur = () => state.hist[state.hist.length - 1];
function step() { const c = cur(); if (c.halt) return false; const rd = c.tape.get(c.pos) ?? '_', k = state.rules.findIndex((r) => r.st === c.st && r.rd === rd); if (k < 0) { state.hist.push({ ...c, halt: true, rule: -1 }); return false; } const r = state.rules[k], t = new Map(c.tape); if (r.wr === '_') t.delete(c.pos); else t.set(c.pos, r.wr); state.hist.push({ tape: t, pos: c.pos + (r.mv === 'R' ? 1 : r.mv === 'L' ? -1 : 0), st: r.nx, n: c.n + 1, halt: false, rule: k }); if (state.hist.length > 3000) state.hist.splice(1, 1); return true; }
const tapeStr = (t) => { const ks = [...t.keys()]; if (!ks.length) return '（空）'; let s = ''; for (let i = Math.min(...ks); i <= Math.max(...ks); i++) s += t.get(i) ?? '_'; return s; };
function render() {
  const c = cur(), hide = lesson.answer !== 'show', W = 21;
  $('tape').innerHTML = Array.from({ length: W }, (_, i) => { const p = c.pos - 10 + i, v = c.tape.get(p) ?? '_'; return `<span class="${p === c.pos ? 'head' : ''} ${v === '_' ? 'blank' : ''}">${esc(v)}</span>`; }).join('');
  const rd = c.tape.get(c.pos) ?? '_', nk = state.rules.findIndex((r) => r.st === c.st && r.rd === rd);
  $('now').innerHTML = c.halt ? `<b>止まった</b>（状態「${esc(c.st)}」で「${esc(rd)}」を読む行がない）` : c.n >= 10000 ? '<b>1 万歩をこえた。止まらないかもしれない…</b>' : `状態「<b>${esc(c.st)}</b>」、読んだ記号「<b>${esc(rd)}</b>」${nk < 0 ? ' → 合う行がないので次で止まる' : ''}`;
  $('rules').innerHTML = `<tr><th>状態</th><th>読む</th><th>書く</th><th>動く</th><th>次</th></tr>${state.rules.map((r, i) => `<tr class="${i === nk && !c.halt ? 'now' : ''}"><td>${esc(r.st)}</td><td>${esc(r.rd)}</td><td>${esc(r.wr)}</td><td>${r.mv === 'R' ? '右' : r.mv === 'L' ? '左' : 'そのまま'}</td><td>${esc(r.nx)}</td></tr>`).join('')}`;
  $('sN').textContent = `${c.n} 歩`; $('sT').textContent = hide && !c.halt ? '？' : tapeStr(c.tape);
  if (document.activeElement !== $('tIn')) $('tIn').value = state.tape0; if (document.activeElement !== $('rIn')) $('rIn').value = state.text;
  $('rErr').innerHTML = state.err ? `<span class="pill warn">エラー</span> ${esc(state.err)}` : '書き方：状態 読む → 書く 動く(L・R・N) 次の状態　空のマスは _';
  $('spR').value = state.sp; $('spV').textContent = `${state.sp} 歩／秒`;
}
let acc = 0;
const anim = loop((dt) => { acc += (dt / 1000) * state.sp; let go = true; while (acc >= 1 && go) { acc -= 1; go = step() && cur().n < 10000; } render(); if (!go) { $('runBtn').textContent = '動かす'; return false; } });
function setRules(txt) { const { R, errs } = parse(txt); state.text = txt; state.err = errs.join('、'); state.rules = R; anim.stop(); $('runBtn').textContent = '動かす'; reset(); render(); }
function usePre(k) { const [, t, r] = PRE[k]; state.tape0 = t; setRules(r); }
$('pre').innerHTML = Object.entries(PRE).map(([k, v]) => `<button class="btn" data-k="${k}">${v[0]}</button>`).join('');
$('pre').addEventListener('click', (e) => { const b = e.target.closest('[data-k]'); if (b) usePre(b.dataset.k); });
$('loadBtn').addEventListener('click', () => { state.tape0 = $('tIn').value.replace(/\s/g, ''); anim.stop(); $('runBtn').textContent = '動かす'; reset(); render(); });
$('rBtn').addEventListener('click', () => setRules($('rIn').value));
$('stepBtn').addEventListener('click', () => { anim.stop(); $('runBtn').textContent = '動かす'; step(); render(); });
$('backBtn').addEventListener('click', () => { anim.stop(); $('runBtn').textContent = '動かす'; if (state.hist.length > 1) state.hist.pop(); render(); });
$('runBtn').addEventListener('click', () => { if (anim.running) { anim.stop(); $('runBtn').textContent = '動かす'; } else { if (cur().halt) reset(); anim.start(); $('runBtn').textContent = '止める'; } });
$('endBtn').addEventListener('click', () => { anim.stop(); $('runBtn').textContent = '動かす'; while (step() && cur().n < 10000); render(); });
$('spR').addEventListener('input', (e) => { state.sp = Math.round(Number(e.target.value)); render(); });
usePre('inc');
window.Steps.init('turing-machine', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.pre && PRE[v.pre]) usePre(v.pre); if (v.tape !== undefined && v.tape !== '') { state.tape0 = v.tape; reset(); } if (v.run) while (step() && cur().n < 10000); }
  render();
});
