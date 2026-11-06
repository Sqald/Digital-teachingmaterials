'use strict';

/*
 * ブロックチェーンをほる（応用情報 セキュリティ）。assets/cryptokit.js の SHA-256 で本当にナンスを探す。少しずつ計算して画面を止めない。追いつく確率は Nakamoto の計算の簡単な形（1 回の競争）を使う。
 */
const { $, range, esc, big, num } = window.Kit;
const { sha256, hex } = window.Crypt;
const START = ['A → B に 10 円', 'B → C に 3 円', 'C → A に 1 円'];
const state = { blocks: [], d: 3, mining: false, last: '—', q: 25, z: 6, peers: [] };
const lesson = {};
const hashOf = (i, data, prev, nonce) => hex(sha256(`${i}|${data}|${prev}|${nonce}`));
const zeros = () => '0'.repeat(state.d);
const prevOf = (i) => (i === 0 ? '0'.repeat(64) : state.blocks[i - 1].hash);
function recompute() { state.blocks.forEach((b, i) => { b.prev = prevOf(i); b.hash = hashOf(i, b.data, b.prev, b.nonce); b.ok = b.d !== undefined && b.hash.startsWith('0'.repeat(b.d)); }); }
const allOk = () => state.blocks.every((b) => b.ok);
function mineSync(i, limit = 400000) { const b = state.blocks[i], z = zeros(); let n = 0, tries = 0; const p = prevOf(i); for (; tries < limit; n++, tries++) { const h = hashOf(i, b.data, p, n); if (h.startsWith(z)) { b.nonce = n; b.d = state.d; b.prev = p; b.hash = h; b.ok = true; return tries + 1; } } return null; }
// 画面を止めないように少しずつ
function mine(i, done) {
  const b = state.blocks[i], z = zeros(), p = prevOf(i), t0 = performance.now(); let n = 0; state.mining = true; render();
  const chunk = () => { const end = performance.now() + 25; while (performance.now() < end) { for (let k = 0; k < 500; k++) { const h = hashOf(i, b.data, p, n); if (h.startsWith(z)) { b.nonce = n; b.d = state.d; recompute(); state.mining = false; state.last = `${(n + 1).toLocaleString()} 回 ${((performance.now() - t0) / 1000).toFixed(2)} 秒`; if (done) done(); else render(); return; } n++; } } state.last = `${n.toLocaleString()} 回…`; $('sLast').textContent = state.last; setTimeout(chunk, 0); };
  chunk();
}
function mineAll() { const bad = state.blocks.findIndex((b) => !b.ok); if (bad < 0) { render(); return; } mine(bad, mineAll); }
// はじめのブロックは待たせないように難しさ 4 までで作る。ブロックは作ったときの難しさで確かめる
function load() { const keep = state.d; state.d = Math.min(keep, 4); state.blocks = START.map((data) => ({ data, nonce: 0 })); state.blocks.forEach((b, i) => { recompute(); mineSync(i, 3000000); recompute(); }); state.d = keep; state.peers = state.blocks.map((b) => b.hash); }
const short = (h) => `${h.slice(0, 14)}…`;
function render() {
  recompute();
  $('chain').innerHTML = state.blocks.map((b, i) => `<div class="panel" style="box-shadow:none;background:${b.ok ? '#eef8f2' : '#fdeee6'};gap:4px"><div class="label">ブロック ${i + 1} ${b.ok ? '✓' : '✕ こわれた'}</div><textarea class="text" rows="2" data-d="${i}" aria-label="ブロック ${i + 1} の内容">${esc(b.data)}</textarea><div class="note mono">前：${short(b.prev)}</div><div class="note">ナンス：<span class="mono">${b.nonce.toLocaleString()}</span></div><div class="note mono" style="color:${b.ok ? '#23885b' : '#b4471a'};overflow-wrap:anywhere" data-h="${i}">${b.hash}</div><button class="btn" data-m="${i}" ${b.ok || state.mining ? 'disabled' : ''}>ほる（ナンスを探す）</button></div>`).join('');
  $('chain').querySelectorAll('[data-d]').forEach((t) => t.addEventListener('input', () => { const i = Number(t.dataset.d); state.blocks[i].data = t.value; recompute(); paint(); }));
  $('chain').querySelectorAll('[data-m]').forEach((x) => x.addEventListener('click', () => mine(Number(x.dataset.m))));
  paint();
}
// 入力中にフォーカスが消えないように、文字以外だけ描きなおす
function paint() {
  state.blocks.forEach((b, i) => { const box = $('chain').children[i]; if (!box) return; box.style.background = b.ok ? '#eef8f2' : '#fdeee6'; box.querySelector('.label').textContent = `ブロック ${i + 1} ${b.ok ? '✓' : '✕ こわれた'}`; const n = box.querySelectorAll('.note'); n[0].textContent = `前：${short(b.prev)}`; n[1].innerHTML = `ナンス：<span class="mono">${b.nonce.toLocaleString()}</span>`; n[2].textContent = b.hash; n[2].style.color = b.ok ? '#23885b' : '#b4471a'; box.querySelector('button').disabled = b.ok || state.mining; });
  const bad = state.blocks.filter((b) => !b.ok).length;
  $('msg').innerHTML = state.mining ? '採掘中…（本当に計算している）' : bad ? `<span class="pill warn">${bad} 個こわれている</span> 書きかえたブロックと、その後ろが全部つながらない。` : '<span class="pill ok">全部正しい</span> ブロックの内容を 1 文字変えてみよう。';
  $('dR').value = state.d; $('dV').textContent = `${state.d} 個`;
  const avg = 16 ** state.d; $('calc').innerHTML = `先頭に 0 が ${state.d} 個並ぶ確率 ＝ 1 / 16<sup>${state.d}</sup><br>平均 <b>${avg.toLocaleString()}</b> 回の計算が必要`;
  $('sLast').textContent = state.last;
  const rows = state.blocks.map((b, i) => { const w = state.peers[i], same = w === b.hash; return `<tr><td>${i + 1}</td><td class="mono">${w ? short(w) : '—'}</td><td class="${same ? 'good' : 'bad'}">${same ? '一致' : 'ちがう'}</td></tr>`; }).join('');
  $('peers').innerHTML = `<tr><th>#</th><th>みんなの値</th><th>自分と</th></tr>${rows}`;
  const q = state.q / 100, p = 1 - q, z = state.z, chance = q >= p ? 1 : (q / p) ** z; $('qR').value = state.q; $('qV').textContent = `${state.q}%`; $('zR').value = z; $('zV').textContent = `${z} 個`;
  $('race').innerHTML = `追いつく確率 ≒ (${state.q} ÷ ${100 - state.q})<sup>${z}</sup> ＝ <b>${chance < 0.0001 ? chance.toExponential(2) : `${(chance * 100).toFixed(2)}%`}</b><br>${chance < 0.01 ? 'ほぼ無理。これが「たくさんのブロックが後ろに続くほど安全」の理由。' : '十分ありえる。'}`;
}
range('dR', (v) => { state.d = Math.round(v); recompute(); render(); });
range('qR', (v) => { state.q = Math.round(v); paint(); });
range('zR', (v) => { state.z = Math.round(v); paint(); });
$('addBtn').addEventListener('click', () => { const t = $('newIn').value.trim() || `新しい取引 ${state.blocks.length + 1}`; if (state.blocks.length >= 6) { $('msg').textContent = 'ブロックは 6 個までにしよう'; return; } state.blocks.push({ data: t, nonce: 0 }); $('newIn').value = ''; recompute(); mine(state.blocks.length - 1, () => { state.peers[state.blocks.length - 1] = state.blocks[state.blocks.length - 1].hash; render(); }); });
$('mineAllBtn').addEventListener('click', mineAll);
$('resetBtn').addEventListener('click', () => { load(); render(); });
(function measure() { const t0 = performance.now(); let n = 0; while (performance.now() - t0 < 25) { hashOf(0, 'x', 'y', n); n++; } $('sSpeed').textContent = `${Math.round((n / 25) * 1000).toLocaleString()} 回/秒`; })();
load(); render();
window.Steps.init('blockchain', (v, { entered }) => {
  if (entered) { if (num(v.d) !== null) state.d = Math.max(1, Math.min(5, Math.round(num(v.d)))); load(); if (v.tamper) { state.blocks[1].data = v.tamper; } if (num(v.q) !== null) state.q = num(v.q); if (num(v.z) !== null) state.z = num(v.z); render(); }
});
