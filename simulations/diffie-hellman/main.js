'use strict';

/*
 * DH 鍵交換（応用情報 セキュリティ）。BigInt で本当にべき乗剰余を計算し、盗聴者の総当たりは時間を区切って本当に実行する。現実の安全な p はこれよりずっと大きい（2048 ビット以上など）。
 */
const { $, canvas, esc, big, duration } = window.Kit;
const { redrawer } = window.Plot;
const GEN = { '23': 5n, '1000003': 2n, '2147483647': 7n, '2305843009213693951': 37n }; // 大きな数は文字列で書く（数のままだと丸められる）
const state = { p: 23n, a: '6', b: '15', mitm: false, mal: 11n, res: '' };
const lesson = { answer: 'show' };
const cv = $('cv');
function modpow(b, e, m) { let r = 1n; b %= m; while (e > 0n) { if (e & 1n) r = (r * b) % m; b = (b * b) % m; e >>= 1n; } return r; }
const g = () => GEN[String(state.p)];
const parse = (s) => { try { const t = String(s).trim(); if (!/^\d+$/.test(t)) return null; const v = BigInt(t); return v > 0n ? v : null; } catch { return null; } };
function mix(c1, c2) { return c1.map((v, i) => Math.round((v + c2[i]) / 2)); }
const css = (c) => `rgb(${c.join(',')})`;
function draw() {
  const { ctx, W, H } = canvas(cv), base = [245, 215, 110], sa = [220, 60, 60], sb = [50, 100, 220], ma = mix(base, sa), mb = mix(base, sb), shared = mix(mix(base, sa), sb), rx = Math.min(W, H) * 0.095;
  const dot = (x, y, c, t) => { ctx.fillStyle = css(c); ctx.strokeStyle = '#5b6672'; ctx.beginPath(); ctx.arc(x, y, rx, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#1f2933'; ctx.font = '10.5px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText(t, x, y + rx + 2); };
  const X = [W * 0.15, W * 0.5, W * 0.85], Y = [H * 0.14, H * 0.47, H * 0.8];
  dot(X[1], Y[0], base, '公開の色');
  dot(X[0], Y[0], sa, 'A の秘密'); dot(X[2], Y[0], sb, 'B の秘密');
  dot(X[0], Y[1], ma, 'A が混ぜた'); dot(X[2], Y[1], mb, 'B が混ぜた');
  dot(X[0], Y[2], shared, '同じ色！'); dot(X[2], Y[2], shared, '同じ色！');
  ctx.fillStyle = '#5b6672'; ctx.font = '11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('混ぜた色を交換 ⇄', X[1], Y[1]);
}
const redraw = redrawer(draw);
function update() {
  const p = state.p, G = g(), a = parse(state.a), b = parse(state.b), hide = lesson.answer !== 'show';
  $('gV').textContent = G.toString();
  if (!a || !b) { $('msg').innerHTML = '<span class="pill warn">ひみつの数は 1 以上の整数にしよう</span>'; $('wire').textContent = ''; return; }
  const A = modpow(G, a, p), B = modpow(G, b, p), M = modpow(G, state.mal, p);
  state.cur = { A, B };
  const seenByA = state.mitm ? M : B, seenByB = state.mitm ? M : A, kA = modpow(seenByA, a, p), kB = modpow(seenByB, b, p);
  $('aCalc').innerHTML = `A ＝ g<sup>a</sup> mod p ＝ ${G}<sup>${a}</sup> mod ${p} ＝ <b class="mono">${A}</b>`;
  $('bCalc').innerHTML = `B ＝ g<sup>b</sup> mod p ＝ ${G}<sup>${b}</sup> mod ${p} ＝ <b class="mono">${B}</b>`;
  window.Plot.hideable($('aKey'), `もらった数<sup>a</sup> mod p<br>＝ ${seenByA}<sup>${a}</sup> mod ${p}<br>＝ <b class="mono">${kA}</b>`, hide);
  window.Plot.hideable($('bKey'), `もらった数<sup>b</sup> mod p<br>＝ ${seenByB}<sup>${b}</sup> mod ${p}<br>＝ <b class="mono">${kB}</b>`, hide);
  $('wire').innerHTML = state.mitm ? `p = ${p}、g = ${G}<br>A → なりすまし：${A}　／　なりすまし → B：${M}<br>B → なりすまし：${B}　／　なりすまし → A：${M}` : `p = ${p}、g = ${G}、A = ${A}、B = ${B}<br><span class="note">a と b は一度も通信路を流れない。</span>`;
  $('msg').innerHTML = hide ? '2 人の結果は同じになる？ 計算して確かめよう。' : state.mitm ? `<span class="pill warn">なりすまされた</span> 2 人の数はちがう（${kA} と ${kB}）。なりすましはそれぞれと別の秘密を共有して、通信を中継しながら全部読める。だから相手の確認（電子証明書）が必要。` : kA === kB ? `<span class="pill ok">同じ数になった！</span> 2 人は ${kA} を暗号の鍵に使える。` : '';
  $('crack').innerHTML = state.res || 'p が大きいと、どれくらいかかる？';
  redraw();
}
function crack() {
  const p = state.p, G = g(), A = state.cur.A, t0 = performance.now(); let x = G, n = 1n; const LIMIT = 1500; let found = null, tries = 0;
  for (;;) { tries++; if (x === A) { found = n; break; } if (n >= p - 1n) break; x = (x * G) % p; n++; if (tries % 4096 === 0 && performance.now() - t0 > LIMIT) break; }
  const sec = (performance.now() - t0) / 1000, rate = tries / Math.max(sec, 0.001), avg = Number(p) / 2;
  state.res = found !== null ? `<span class="pill warn">見つかった！</span> a ＝ ${found}（${tries.toLocaleString()} 回目、${sec.toFixed(3)} 秒）<br>g<sup>x</sup> mod p が A と同じになる x。元の a と同じとは限らないが、鍵は同じになる。` : `<span class="pill ok">時間切れ</span> ${sec.toFixed(1)} 秒で ${tries.toLocaleString()} 回試したが見つからない。<br>毎秒 ${big(rate)} 回の計算で、平均 ${big(avg)} 回かかるので<br>約 <b>${duration(avg / rate)}</b> かかる見こみ。<br><span class="note">実際の p はさらに桁ちがいに大きい（300 桁以上）。</span>`;
  update();
}
$('pSel').addEventListener('change', (e) => { state.p = BigInt(e.target.value); state.res = ''; update(); });
$('aIn').addEventListener('input', (e) => { state.a = e.target.value; state.res = ''; update(); });
$('bIn').addEventListener('input', (e) => { state.b = e.target.value; state.res = ''; update(); });
$('mitmChk').addEventListener('change', (e) => { state.mitm = e.target.checked; update(); });
$('crackBtn').addEventListener('click', crack);
new ResizeObserver(redraw).observe(cv);
$('aIn').value = state.a; $('bIn').value = state.b; update();
window.Steps.init('diffie-hellman', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.p) { state.p = BigInt(v.p); $('pSel').value = v.p; } if (v.a) { state.a = v.a; $('aIn').value = v.a; } if (v.b) { state.b = v.b; $('bIn').value = v.b; } if (v.mitm) { state.mitm = v.mitm === 'on'; $('mitmChk').checked = state.mitm; } state.res = ''; }
  update();
});
