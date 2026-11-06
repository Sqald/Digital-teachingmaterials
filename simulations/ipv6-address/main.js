'use strict';

/*
 * IPv6 アドレスと省略表記（基本情報 ネットワーク）。RFC 5952 の形に変換する本物のパーサと、自動で出す練習問題。大きな数は BigInt で計算する。
 */
const { $, esc, rng, range, big, num } = window.Kit;
const state = { inp: '2001:0db8:0000:0000:0000:ff00:0042:8329', p: 64, q: '', ok: 0, ng: 0, msg: '' };
const lesson = { answer: 'show' };
let R = rng(4);
function parse(s) {
  s = s.trim().toLowerCase(); if (!s || /[^0-9a-f:]/.test(s)) return null;
  if ((s.match(/::/g) || []).length > 1 || s.includes(':::')) return null;
  const toG = (p) => (p ? p.split(':') : []); let groups;
  if (s.includes('::')) { const [a, b] = s.split('::'), A = toG(a), B = toG(b), fill = 8 - A.length - B.length; if (fill < 1) return null; groups = [...A, ...new Array(fill).fill('0'), ...B]; }
  else groups = toG(s);
  if (groups.length !== 8 || groups.some((g) => !/^[0-9a-f]{1,4}$/.test(g))) return null;
  return groups.map((g) => parseInt(g, 16));
}
function compress(g) {
  let bs = -1, bl = 0, i = 0;
  while (i < 8) { if (g[i] === 0) { let j = i; while (j < 8 && g[j] === 0) j++; if (j - i > bl) { bs = i; bl = j - i; } i = j; } else i++; }
  const hex = g.map((v) => v.toString(16));
  if (bl < 2) return hex.join(':');
  return `${hex.slice(0, bs).join(':')}::${hex.slice(bs + bl).join(':')}`;
}
const full = (g) => g.map((v) => v.toString(16).padStart(4, '0')).join(':');
function kind(g) {
  const t = g[0]; if (g.every((v) => v === 0)) return '未指定アドレス（まだ決まっていない）'; if (g.slice(0, 7).every((v) => v === 0) && g[7] === 1) return 'ループバック（自分自身。IPv4 の 127.0.0.1 と同じ）';
  if ((t & 0xffc0) === 0xfe80) return 'リンクローカル（同じ線の中だけ）'; if ((t & 0xfe00) === 0xfc00) return 'ユニークローカル（組織の中だけ。IPv4 のプライベートに近い）'; if ((t & 0xff00) === 0xff00) return 'マルチキャスト（グループあて）'; if (t === 0x2001 && g[1] === 0x0db8) return '文書用（説明に使うための予約）'; if ((t & 0xe000) === 0x2000) return 'グローバルユニキャスト（インターネットで使える）'; return 'その他';
}
function question() { const g = Array.from({ length: 8 }, () => 0), r1 = 1 + R.int(3), l1 = 1 + R.int(4); for (let i = 0; i < 8; i++) { if (i >= r1 && i < r1 + l1) continue; if (R() < 0.75) g[i] = R() < 0.5 ? R.int(256) : R.int(65536); } g[0] = 0x2001; state.q = full(g); state.qg = g; $('ans').value = ''; state.msg = ''; }
function render() {
  const g = parse(state.inp);
  if (!g) { $('groups').innerHTML = ''; $('out').innerHTML = '<span class="pill warn">読めません</span> 使える文字は 0〜9、a〜f、: だけ。8 グループ、「::」は 1 か所まで。'; }
  else {
    const c = compress(g); let bs = -1, bl = 0, i = 0; while (i < 8) { if (g[i] === 0) { let j = i; while (j < 8 && g[j] === 0) j++; if (j - i > bl) { bs = i; bl = j - i; } i = j; } else i++; }
    $('groups').innerHTML = g.map((v, k) => { const z = bl >= 2 && k >= bs && k < bs + bl; return `<div class="mono" style="text-align:center;border:1px solid var(--line);border-radius:8px;padding:6px 2px;background:${z ? '#fbd7c3' : v === 0 ? '#fff8d8' : '#fff'}"><div style="font-size:0.7rem;color:var(--ink-soft)">${k * 16}〜${k * 16 + 15}</div>${v.toString(16).padStart(4, '0')}</div>`; }).join('');
    const hide = lesson.answer !== 'show';
    window.Plot.hideable($('out'), `省略した形 ＝ <b class="mono">${esc(c)}</b><br>全部の形 ＝ <span class="mono">${full(g)}</span><br>種類：${kind(g)}`, hide);
  }
  $('qText').textContent = state.q; $('qMsg').innerHTML = state.msg || '先頭の 0 を消し、一番長い 0 のかたまりを :: にしよう。'; $('sOk').textContent = state.ok; $('sNg').textContent = state.ng;
  const p = state.p; $('pR').value = p; $('pV').textContent = `/${p}`;
  const bits = 128 - p, total = 2n ** BigInt(bits), fmtBig = (b) => (b < 10n ** 15n ? Number(b).toLocaleString() : big(Number(b)));
  $('calc').innerHTML = `/${p} の中のアドレスの数<br>＝ 2<sup>128 − ${p}</sup> ＝ 2<sup>${bits}</sup> ＝ <b>${esc(fmtBig(total))}</b> 個<br>${p <= 64 ? `/64 のネットワークが ${esc(fmtBig(2n ** BigInt(64 - p)))} 個とれる` : 'ふつうの家庭・組織は /48〜/64 をもらう'}`;
  $('cmp').innerHTML = `<tr><th></th><th>IPv4</th><th>IPv6</th></tr><tr><td>ビット</td><td class="num">32</td><td class="num">128</td></tr><tr><td>全部の数</td><td class="num">${esc(big(2 ** 32))}</td><td class="num">${esc(big(2 ** 128))}</td></tr><tr><td>人口（81 億人）で割る</td><td class="num">${(2 ** 32 / 8.1e9).toFixed(2)} 個／人</td><td class="num">${esc(big(2 ** 128 / 8.1e9))} 個／人</td></tr>`;
}
$('inp').addEventListener('input', (e) => { state.inp = e.target.value; render(); });
$('exSel').addEventListener('change', (e) => { state.inp = e.target.value; $('inp').value = e.target.value; render(); });
$('checkBtn').addEventListener('click', () => { const a = $('ans').value.trim().toLowerCase(), want = compress(state.qg), g = parse(a), same = g && g.every((v, i) => v === state.qg[i]); if (a === want) { state.ok++; state.msg = '<span class="pill ok">正解！</span>'; } else if (same) { state.ng++; state.msg = `<span class="pill warn">おしい</span> 同じアドレスを指しているが、一番短い形は <b class="mono">${want}</b>`; } else { state.ng++; state.msg = `<span class="pill warn">ちがう</span> 正しくは <b class="mono">${want}</b>`; } render(); });
$('nextBtn').addEventListener('click', () => { question(); render(); });
range('pR', (v) => { state.p = Math.round(v); render(); });
$('inp').value = state.inp; question(); render();
window.Steps.init('ipv6-address', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.inp) { state.inp = v.inp; $('inp').value = v.inp; $('exSel').value = v.inp; } if (num(v.p) !== null) state.p = Math.max(16, Math.min(128, Math.round(num(v.p)))); question(); }
  render();
});
