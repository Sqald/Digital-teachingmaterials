'use strict';

/*
 * 通信を守る 3 点セット。ブラウザの WebCrypto で本当に計算する。
 *  ① 暗号化：本文を AES-CTR で暗号化し、その鍵を B さんの公開鍵（RSA-OAEP 2048 ビット）で包む（ハイブリッド暗号）。
 *  ② MAC：A と B だけが持つ共通鍵 K で HMAC-SHA256 を作る。
 *  ③ デジタル署名：A さんの秘密鍵で ECDSA（P-256・SHA-256）の署名を作り、A さんの公開鍵で確かめる。
 * MAC と署名は、通信路を流れるもの全体（包んだ鍵・カウンター・本文）に対して作る。
 * 改ざん検知のない暗号（AES-CTR）を使うのは「暗号化だけでは書きかえに気づけない」ことを見せるため。実際の HTTPS などは改ざん検知つきの方式（AES-GCM など）を使う。
 */
const { $, esc, seg } = window.Kit;
const S = crypto.subtle, te = new TextEncoder(), td = new TextDecoder();
const DEF = { msg: 'A より：B さんに 1000 円はらいます', tamper: 'A より：B さんに 9000 円はらいます', fake: 'A より：B さん、ゲームのパスワードを教えて' };
const state = { msg: DEF.msg, enc: true, mac: false, sig: false, atk: 'none', tamper: DEF.tamper, fake: DEF.fake };
const lesson = { answer: 'show' };
const ATK = [['read', '盗み見る'], ['tamper', '書きかえる'], ['fake', 'なりすます'], ['deny', '送ってないと言いはる']];
const TECH = [['enc', '① 暗号化'], ['mac', '② MAC'], ['sig', '③ 署名']];
let K = null;

const hex = (buf, n = 28) => { const h = [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join(''); return h.length > n ? `${h.slice(0, n)}…（${new Uint8Array(buf).length} バイト）` : h; };
const cat = (...parts) => { const arrs = parts.filter(Boolean).map((p) => new Uint8Array(p)), out = new Uint8Array(arrs.reduce((s, a) => s + a.length, 0)); let o = 0; arrs.forEach((a) => { out.set(a, o); o += a.length; }); return out; };

async function setup() {
  const B = await S.generateKey({ name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['encrypt', 'decrypt']);
  const A = await S.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const E = await S.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const mac = await S.generateKey({ name: 'HMAC', hash: 'SHA-256' }, true, ['sign', 'verify']);
  const macE = await S.generateKey({ name: 'HMAC', hash: 'SHA-256' }, true, ['sign', 'verify']);
  // A さんと E さんの本文用の鍵（毎回作り直すと表示がちらつくので 1 回だけ作る）
  const sess = async () => { const k = await S.generateKey({ name: 'AES-CTR', length: 128 }, true, ['encrypt', 'decrypt']), ctr = crypto.getRandomValues(new Uint8Array(16)), wrapped = await S.encrypt({ name: 'RSA-OAEP' }, B.publicKey, await S.exportKey('raw', k)); return { k, ctr, wrapped }; };
  return { B, A, E, mac, macE, sA: await sess(), sE: await sess() };
}

// 送る人（A か、なりすました E）がパケットを作る
async function send(text, o, who) {
  const s = who === 'A' ? K.sA : K.sE, pkt = { wrapped: null, ctr: null, body: null, tag: null, sig: null };
  if (o.enc) { pkt.wrapped = s.wrapped; pkt.ctr = s.ctr; pkt.body = await S.encrypt({ name: 'AES-CTR', counter: s.ctr, length: 64 }, s.k, te.encode(text)); }
  else pkt.body = te.encode(text).buffer;
  const data = cat(pkt.wrapped, pkt.ctr, pkt.body);
  if (o.mac) pkt.tag = await S.sign('HMAC', who === 'A' ? K.mac : K.macE, data); // E は K を知らないので、自分の鍵で作るしかない
  if (o.sig) pkt.sig = await S.sign({ name: 'ECDSA', hash: 'SHA-256' }, who === 'A' ? K.A.privateKey : K.E.privateKey, data);
  return pkt;
}

// B さんが受け取って確かめる
async function receive(pkt, o) {
  const data = cat(pkt.wrapped, pkt.ctr, pkt.body), r = { checks: [] };
  if (o.mac) { const mine = await S.sign('HMAC', K.mac, data), ok = await S.verify('HMAC', K.mac, pkt.tag, data); r.checks.push({ name: 'MAC', ok, detail: `自分で計算した MAC：${hex(mine, 20)}<br>届いた MAC：${hex(pkt.tag, 20)}` }); }
  if (o.sig) { const ok = await S.verify({ name: 'ECDSA', hash: 'SHA-256' }, K.A.publicKey, pkt.sig, data); r.checks.push({ name: '署名', ok, detail: 'A さんの公開鍵で署名を確かめた' }); }
  try {
    if (o.enc) { const raw = await S.decrypt({ name: 'RSA-OAEP' }, K.B.privateKey, pkt.wrapped), k = await S.importKey('raw', raw, 'AES-CTR', false, ['decrypt']); r.text = td.decode(await S.decrypt({ name: 'AES-CTR', counter: pkt.ctr, length: 64 }, k, pkt.body)); }
    else r.text = td.decode(pkt.body);
  } catch { r.text = '（もどせなかった）'; }
  r.ok = r.checks.every((c) => c.ok);
  return r;
}

// ひとつの場面を最後まで本当に実行する
async function run(o, atk, msg = state.msg, tamperText = state.tamper, fakeText = state.fake) {
  const out = { o, atk, sent: await send(msg, o, 'A') };
  let pkt = out.sent;
  if (atk === 'tamper') {
    const b = new Uint8Array(pkt.body.slice(0)), p = te.encode(msg), t = te.encode(tamperText);
    if (o.enc) { const n = Math.min(b.length, p.length, t.length); for (let i = 0; i < n; i++) b[i] ^= p[i] ^ t[i]; out.lenDiff = p.length !== t.length; pkt = { ...pkt, body: b.buffer }; } // 文の形を知っていれば、読めなくても同じ所を書きかえられる
    else pkt = { ...pkt, body: t.buffer };
  }
  if (atk === 'fake') pkt = await send(fakeText, o, 'E');
  out.wire = pkt;
  out.recv = await receive(pkt, o);
  if (atk === 'read') out.prevented = o.enc;
  else if (atk === 'tamper' || atk === 'fake') out.prevented = !out.recv.ok;
  else if (atk === 'deny') out.prevented = o.sig && out.recv.ok;
  return out;
}

function fld(k, v, changed) { return `<div class="fld"><span class="k">${k}</span><span class="v ${changed ? 'changed' : ''}">${v}</span></div>`; }
function laneA(R) {
  const o = R.o, p = R.sent;
  if (R.atk === 'fake') return '<h3>A さん（送る）</h3><p class="note">A さんは何も送っていない。E さんが「A より」と名のって送る。</p>';
  let h = `<h3>A さん（送る）</h3>${fld('送る文', esc(state.msg))}`;
  if (o.enc) h += fld('① 本文を暗号化し、その鍵を「B さんの公開鍵」で包む', `包んだ鍵 ${hex(p.wrapped, 16)}`);
  if (o.mac) h += fld('② 「共通鍵 K」で MAC を作る', hex(p.tag, 20));
  if (o.sig) h += fld('③ 「A さんの秘密鍵」で署名を作る', hex(p.sig, 20));
  if (!o.enc && !o.mac && !o.sig) h += '<p class="note">何もしないで、そのまま送る。</p>';
  return h;
}
function laneE(R) {
  const o = R.o, w = R.wire, ch = R.atk === 'tamper' || R.atk === 'fake';
  let h = '<h3>通信路（E さんに全部見える）</h3>';
  h += fld(o.enc ? '本文（暗号文）' : '本文', o.enc ? hex(w.body, 28) : esc(td.decode(w.body)), ch);
  if (o.enc) h += fld('包んだ鍵', hex(w.wrapped, 16), R.atk === 'fake');
  if (o.mac) h += fld('MAC', hex(w.tag, 20), R.atk === 'fake');
  if (o.sig) h += fld('署名', hex(w.sig, 20), R.atk === 'fake');
  if (R.atk === 'read') h += o.enc ? '<p><span class="pill ok">読めない</span> 暗号文はでたらめな数の列にしか見えない。開けるのは B さんの秘密鍵だけ。</p>' : `<p><span class="pill warn">読めた</span> 「${esc(state.msg)}」</p>`;
  if (R.atk === 'tamper') h += `<p class="note">${o.enc ? '中身は読めないが、文の形（何文字目が金額か）を知っていれば、暗号文の同じ所を変えられる。' : '本文をそのまま書きかえた。'}${o.mac ? 'MAC は K を知らないので作り直せない。' : ''}${o.sig ? '署名は A さんの秘密鍵がないので作り直せない。' : ''}${R.lenDiff ? '<br>（文の長さが変わる所は書きかえられない）' : ''}</p>`;
  if (R.atk === 'fake') h += `<p class="note">E さんが自分で作った。${o.enc ? '暗号化は B さんの公開鍵でだれでもできる。' : ''}${o.mac ? 'MAC は K を知らないので、自分の鍵で作るしかない。' : ''}${o.sig ? '署名は自分（E）の秘密鍵で作るしかない。' : ''}</p>`;
  if (R.atk === 'none' || R.atk === 'deny') h += '<p class="note">E さんは何もしない。</p>';
  return h;
}
function laneB(R) {
  const r = R.recv, o = R.o;
  let body = '';
  r.checks.forEach((c) => { body += `<div class="fld"><span class="${c.ok ? 'chk-ok' : 'chk-ng'}">${c.ok ? '✓' : '✗'} ${c.name}</span><span class="k">${c.detail}</span></div>`; });
  if (o.enc) body += '<div class="fld"><span class="k">B さんの秘密鍵で鍵を取り出し、本文をもどした</span></div>';
  const tricked = (R.atk === 'tamper' || R.atk === 'fake') && r.ok;
  body += r.ok ? `${fld('読んだ文', esc(r.text), tricked)}<p>${tricked ? '<span class="pill warn">だまされた</span> B さんは気づかない。' : '<span class="pill ok">受け取った</span>'}</p>` : '<p><span class="pill warn">受け取らない</span> しるしが合わない。とちゅうで書きかえられたか、A さん以外が作った。</p>';
  return body;
}

function judgeHTML(R) {
  const o = R.o;
  const res = o.sig ? '<span class="pill ok">A さんが送った</span> 署名を A さんの公開鍵で確かめると正しい。この署名を作れるのは A さんの秘密鍵だけなので、A さんは言いのがれできない。'
    : o.mac ? '<span class="pill warn">決められない</span> MAC は正しい。でも共通鍵 K は B さんも持っているので、B さんが自分で作ることもできた。どちらが作ったか、第三者にはわからない。'
      : '<span class="pill warn">決められない</span> しるしが何もないので、だれが作った文なのかわからない。' + (o.enc ? '暗号化は B さんの公開鍵でだれでもできるので、手がかりにならない。' : '');
  return { q: '<div class="label">あとで A さんが「その文は送っていない。B さんが自分で作ったんだ」と言いだした</div><p class="note">先生（第三者）は、通信の記録と公開されている鍵だけで決められる？</p>', res };
}

function summary(R) {
  const o = R.o, on = TECH.filter(([k]) => o[k]).map(([, n]) => n).join('・') || '何も使わない';
  if (R.atk === 'none') return `${on}で送った。B さんはそのまま受け取れる。E さんが何かしたらどうなる？`;
  const name = ATK.find(([k]) => k === R.atk)[1];
  const who = { read: ['enc'], tamper: ['mac', 'sig'], fake: ['mac', 'sig'], deny: ['sig'] }[R.atk].filter((k) => o[k]).map((k) => TECH.find(([t]) => t === k)[1]).join('と');
  return R.prevented ? `<span class="pill ok">防げた</span> 「${name}」を防いだのは ${who}。` : `<span class="pill warn">防げない</span> 「${name}」は、${on === '何も使わない' ? '何も使わないと' : `${on}だけでは`}防げない。何を足せばよい？`;
}

function keysTable() {
  const rows = [['enc', '① 暗号化', 'B さんの公開鍵で閉める', 'B さんの秘密鍵で開ける', '機密性'], ['mac', '② MAC', '共通鍵 K で作る', '共通鍵 K で確かめる（A と B の 2 人が持つ）', '完全性'], ['sig', '③ 署名', 'A さんの秘密鍵で作る', 'A さんの公開鍵で確かめる（だれでも）', '真正性・完全性・否認防止']];
  $('keys').innerHTML = `<tr><th>技術</th><th>送る側</th><th>受け取る側</th><th>守るもの</th></tr>${rows.map(([k, n, a, b, g]) => `<tr class="${state[k] ? 'on' : ''}"><td>${n}</td><td style="white-space:normal">${a}</td><td style="white-space:normal">${b}</td><td style="white-space:normal">${g}</td></tr>`).join('')}`;
}

let ver = 0, matVer = 0;
async function render() {
  const my = ++ver;
  keysTable();
  const showEve = state.atk === 'tamper' || state.atk === 'fake';
  $('eveRow').style.display = showEve ? '' : 'none';
  $('eveLbl').textContent = state.atk === 'tamper' ? 'E さんが書きかえたい文' : 'E さんが A さんのふりをして送る文';
  if (showEve && document.activeElement !== $('eveIn')) $('eveIn').value = state.atk === 'tamper' ? state.tamper : state.fake;
  if (!K) { $('msg').textContent = '鍵を作っています…'; return; }
  const R = await run({ enc: state.enc, mac: state.mac, sig: state.sig }, state.atk);
  if (my !== ver) return;
  const hide = lesson.answer !== 'show';
  $('laneA').innerHTML = laneA(R); $('laneE').innerHTML = laneE(R);
  $('laneB').innerHTML = '<h3>B さん（受け取る）</h3><div id="bRes"></div>';
  window.Plot.hideable($('bRes'), laneB(R), hide);
  const J = $('judge');
  if (state.atk === 'deny') { const j = judgeHTML(R); J.style.display = 'block'; J.innerHTML = `${j.q}<div class="readout calc" id="jRes"></div>`; window.Plot.hideable($('jRes'), j.res, hide); } else J.style.display = 'none';
  $('msg').innerHTML = hide && state.atk !== 'none' ? 'B さんは気づける？ 予想してから B さんの欄の「？」をおそう。' : summary(R);
}

async function renderMatrix() {
  if (!K) return;
  const my = ++matVer, hide = lesson.answer !== 'show', res = {};
  for (const [t] of TECH) for (const [a] of ATK) res[`${t}-${a}`] = (await run({ enc: t === 'enc', mac: t === 'mac', sig: t === 'sig' }, a, DEF.msg, DEF.tamper, DEF.fake)).prevented;
  if (my !== matVer) return;
  $('mat').innerHTML = `<tr><th></th>${ATK.map(([, n]) => `<th class="mid" style="white-space:normal">${n}</th>`).join('')}</tr>${TECH.map(([t, n]) => `<tr><td>${n}</td>${ATK.map(([a]) => `<td class="mid" data-t="${t}" data-a="${a}"></td>`).join('')}</tr>`).join('')}`;
  $('mat').querySelectorAll('td[data-t]').forEach((td) => {
    const ok = res[`${td.dataset.t}-${td.dataset.a}`];
    window.Plot.hideable(td, ok ? '○' : '×', hide);
    if (!hide) td.classList.add(ok ? 'good' : 'bad');
    td.style.cursor = 'pointer';
  });
}

function syncInputs() { $('msgIn').value = state.msg; $('encChk').checked = state.enc; $('macChk').checked = state.mac; $('sigChk').checked = state.sig; }
const setAtk = seg('atkSeg', (v) => { state.atk = v; render(); });
$('msgIn').addEventListener('input', (e) => { state.msg = e.target.value; render(); });
$('eveIn').addEventListener('input', (e) => { state[state.atk === 'tamper' ? 'tamper' : 'fake'] = e.target.value; render(); });
['enc', 'mac', 'sig'].forEach((k) => $(`${k}Chk`).addEventListener('change', (e) => { state[k] = e.target.checked; render(); }));
// 表のセル：隠れているときは開くだけ、開いているときはその組み合わせを上で試す
$('mat').addEventListener('click', (e) => {
  const td = e.target.closest('td[data-t]');
  if (!td || td.classList.contains('reveal')) return;
  state.enc = td.dataset.t === 'enc'; state.mac = td.dataset.t === 'mac'; state.sig = td.dataset.t === 'sig'; state.atk = td.dataset.a;
  syncInputs(); setAtk(state.atk); render();
}, true);

syncInputs(); render();
window.Steps.init('security-trio', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    if (v.msg) state.msg = v.msg;
    ['enc', 'mac', 'sig'].forEach((k) => { if (v[k]) state[k] = v[k] === 'on'; });
    if (v.atk) { state.atk = v.atk; setAtk(v.atk); }
    syncInputs();
  }
  render(); renderMatrix();
});
setup().then((k) => { K = k; render(); renderMatrix(); }).catch(() => { $('msg').innerHTML = '<span class="pill warn">この画面では暗号の計算ができません</span> https か localhost で開いてください。'; });
