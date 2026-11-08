'use strict';

/*
 * 写真にかくれた情報（Exif）。JPEG のマーカーをたどって APP1（Exif）を本当に読み、TIFF の IFD からタグを取り出す。見本の写真は canvas で描いた JPEG に、自分で組み立てた Exif を入れて作る。
 */
const { $, esc } = window.Kit;
const NAMES = { 0x010f: 'カメラのメーカー', 0x0110: 'カメラの機種', 0x0112: '向き', 0x0131: 'ソフトウェア', 0x0132: '更新した日時', 0x013b: '撮影者', 0x8298: '著作権', 0x9003: '撮影した日時', 0x9004: 'デジタル化した日時', 0x829a: 'シャッター速度（秒）', 0x829d: 'F 値', 0x8827: 'ISO 感度', 0x920a: 'レンズの焦点距離（mm）', 0xa002: '画像の幅', 0xa003: '画像の高さ', 0xa434: 'レンズの機種' };
const GPSN = { 0: 'GPS の版', 1: '緯度の北・南', 2: '緯度（度・分・秒）', 3: '経度の東・西', 4: '経度（度・分・秒）', 5: '高度の基準', 6: '高度（m）', 7: 'GPS の時刻', 29: 'GPS の日付' };
const state = { bytes: null, name: '', parsed: null, cleaned: null };
const lesson = { answer: 'show' };
// ---- Exif を組み立てる（リトルエンディアン）----
function buildTiff() {
  const ifd0 = [[0x010f, 2, 'DTM Camera'], [0x0110, 2, 'Kyozai Phone 1'], [0x0112, 3, [1]], [0x0131, 2, 'Kyozai Camera App'], [0x0132, 2, '2026:10:12 05:31:07'], [0x8769, 4, [0]], [0x8825, 4, [0]]];
  const exif = [[0x829a, 5, [[1, 250]]], [0x829d, 5, [[18, 10]]], [0x8827, 3, [100]], [0x9003, 2, '2026:10:12 05:31:07'], [0x920a, 5, [[52, 10]]]];
  const gps = [[0, 1, [2, 3, 0, 0]], [1, 2, 'N'], [2, 5, [[35, 1], [21, 1], [3828, 100]]], [3, 2, 'E'], [4, 5, [[138, 1], [43, 1], [3912, 100]]], [5, 1, [0]], [6, 5, [[3776, 1]]]];
  const SZ = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8 };
  const cnt = (t, v) => (t === 2 ? v.length + 1 : v.length);
  const size = (list) => 2 + 12 * list.length + 4 + list.reduce((a, [, t, v]) => { const n = SZ[t] * cnt(t, v); return a + (n > 4 ? n + (n % 2) : 0); }, 0);
  const o0 = 8, oE = o0 + size(ifd0), oG = oE + size(exif), total = oG + size(gps);
  ifd0[5][2] = [oE]; ifd0[6][2] = [oG];
  const buf = new ArrayBuffer(total), dv = new DataView(buf); let p = 0;
  dv.setUint8(0, 0x49); dv.setUint8(1, 0x49); dv.setUint16(2, 42, true); dv.setUint32(4, 8, true);
  function write(list, at) {
    dv.setUint16(at, list.length, true); let data = at + 2 + 12 * list.length + 4;
    list.forEach(([tag, t, v], i) => {
      const e = at + 2 + 12 * i, n = cnt(t, v), bytes = SZ[t] * n;
      dv.setUint16(e, tag, true); dv.setUint16(e + 2, t, true); dv.setUint32(e + 4, n, true);
      let w = bytes > 4 ? data : e + 8; if (bytes > 4) { dv.setUint32(e + 8, data, true); data += bytes + (bytes % 2); }
      if (t === 2) { [...v].forEach((c) => dv.setUint8(w++, c.charCodeAt(0))); dv.setUint8(w, 0); }
      else v.forEach((x) => { if (t === 1) dv.setUint8(w, x); if (t === 3) dv.setUint16(w, x, true); if (t === 4) dv.setUint32(w, x, true); if (t === 5) { dv.setUint32(w, x[0], true); dv.setUint32(w + 4, x[1], true); } w += SZ[t]; });
    });
    dv.setUint32(at + 2 + 12 * list.length, 0, true);
  }
  write(ifd0, o0); write(exif, oE); write(gps, oG); p = total;
  return new Uint8Array(buf, 0, p);
}
function withExif(jpg, tiff) {
  const head = [0xff, 0xe1, 0, 0, 0x45, 0x78, 0x69, 0x66, 0, 0], len = 2 + 6 + tiff.length;
  head[2] = len >> 8; head[3] = len & 255;
  const out = new Uint8Array(jpg.length + head.length + tiff.length);
  out.set(jpg.slice(0, 2)); out.set(head, 2); out.set(tiff, 2 + head.length); out.set(jpg.slice(2), 2 + head.length + tiff.length);
  return out;
}
// ---- 読む ----
function parse(b) {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) return { err: 'JPEG ではない（iPhone の HEIC などは、JPEG に変えてから開こう）' };
  let i = 2; const segs = [];
  while (i + 4 <= b.length && b[i] === 0xff) {
    const m = b[i + 1]; if (m === 0xd9 || m === 0xda) break;
    const len = (b[i + 2] << 8) | b[i + 3]; segs.push({ m, at: i, len });
    if (m === 0xe1 && b[i + 4] === 0x45 && b[i + 5] === 0x78 && b[i + 6] === 0x69 && b[i + 7] === 0x66) return { segs, ...readTiff(b, i + 10, i + 2 + len), app1: { at: i, len } };
    i += 2 + len;
  }
  return { segs, tags: [], gps: [] };
}
function readTiff(b, t0, end) {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength), le = b[t0] === 0x49, u16 = (o) => dv.getUint16(t0 + o, le), u32 = (o) => dv.getUint32(t0 + o, le), s32 = (o) => dv.getInt32(t0 + o, le);
  const SZ = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 };
  function ifd(off, seen = new Set()) {
    const out = []; if (!off || seen.has(off) || t0 + off + 2 > end) return out; seen.add(off);
    const n = u16(off);
    for (let k = 0; k < n && k < 300; k++) {
      const e = off + 2 + 12 * k; if (t0 + e + 12 > end) break;
      const tag = u16(e), type = u16(e + 2), cnt = u32(e + 4), sz = (SZ[type] || 1) * cnt, vo = sz > 4 ? u32(e + 8) : e + 8;
      if (t0 + vo + Math.min(sz, 4096) > end) continue;
      let val;
      if (type === 2) val = Array.from({ length: Math.min(cnt, 200) }, (_, j) => b[t0 + vo + j]).filter((c) => c).map((c) => String.fromCharCode(c)).join('').trim();
      else if (type === 3) val = Array.from({ length: Math.min(cnt, 20) }, (_, j) => u16(vo + 2 * j));
      else if (type === 4 || type === 9) val = Array.from({ length: Math.min(cnt, 20) }, (_, j) => (type === 4 ? u32 : s32)(vo + 4 * j));
      else if (type === 5 || type === 10) val = Array.from({ length: Math.min(cnt, 20) }, (_, j) => [(type === 5 ? u32 : s32)(vo + 8 * j), (type === 5 ? u32 : s32)(vo + 8 * j + 4)]);
      else val = Array.from({ length: Math.min(cnt, 16) }, (_, j) => b[t0 + vo + j]);
      out.push({ tag, type, val });
    }
    return out;
  }
  const i0 = ifd(u32(4)), ex = i0.find((x) => x.tag === 0x8769), gp = i0.find((x) => x.tag === 0x8825);
  const tags = [...i0.filter((x) => x.tag !== 0x8769 && x.tag !== 0x8825), ...(ex ? ifd(ex.val[0]) : [])];
  return { tags, gps: gp ? ifd(gp.val[0]) : [], le };
}
const rat = (r) => (r[1] ? r[0] / r[1] : 0);
const show = (x) => (x.type === 2 ? x.val : x.type === 5 || x.type === 10 ? x.val.map((r) => (r[1] === 1 ? r[0] : `${r[0]}/${r[1]}（${Number(rat(r).toFixed(4))}）`)).join('・') : Array.isArray(x.val) ? x.val.join(' ') : String(x.val));
function dms(g, tv, tr) { const v = g.find((x) => x.tag === tv), r = g.find((x) => x.tag === tr); if (!v || v.val.length < 3) return null; const [d, m, s] = v.val.map(rat), sign = r && /[SW]/.test(r.val) ? -1 : 1; return { d, m, s, dec: sign * (d + m / 60 + s / 3600), ref: r ? r.val : '' }; }
function load(bytes, name) {
  state.bytes = bytes; state.name = name; state.parsed = parse(bytes); state.cleaned = null;
  const url = URL.createObjectURL(new Blob([bytes], { type: 'image/jpeg' })); $('img').src = url; $('dlBtn').hidden = true;
  render();
}
function render() {
  const hide = lesson.answer !== 'show', P = state.parsed, b = state.bytes;
  if (!b) return;
  const hx = Array.from(b.slice(0, 40), (x) => x.toString(16).toUpperCase().padStart(2, '0'));
  $('hex').innerHTML = hx.map((h, i) => (P.app1 && i >= P.app1.at + 4 && i < P.app1.at + 8 ? `<b>${h}</b>` : h)).join(' ') + ' …';
  $('sSize').textContent = `${(b.length / 1024).toFixed(1)} KB`;
  if (P.err) { $('tags').innerHTML = ''; $('sTags').textContent = '—'; $('sGps').textContent = '—'; $('calc').textContent = P.err; return; }
  const all = [...P.tags, ...P.gps];
  $('sTags').textContent = hide ? '？' : `${all.length} 個`;
  const la = dms(P.gps, 2, 1), lo = dms(P.gps, 4, 3);
  $('sGps').textContent = hide ? '？' : la && lo ? 'あり' : 'なし';
  $('sGps').className = `v ${hide ? '' : la && lo ? 'bad' : 'good'}`;
  $('tags').innerHTML = hide ? '<tr><td>どんな情報がかくれていると思う？ 予想してから開こう。</td></tr>' : all.length ? `<tr><th>項目</th><th>値</th></tr>${P.tags.map((x) => `<tr><td>${NAMES[x.tag] || `その他（番号 0x${x.tag.toString(16)}）`}</td><td class="mono">${esc(show(x))}</td></tr>`).join('')}${P.gps.map((x) => `<tr class="gps"><td>${GPSN[x.tag] || `GPS のその他（${x.tag}）`}</td><td class="mono">${esc(show(x))}</td></tr>`).join('')}` : '<tr><td>Exif の情報は入っていない。</td></tr>';
  $('calc').innerHTML = hide ? '' : la && lo ? `緯度 ＝ ${la.d} ＋ ${la.m} ÷ 60 ＋ ${Number(la.s.toFixed(2))} ÷ 3600 ＝ <b>${la.dec.toFixed(5)}°</b>（${la.ref}）<br>経度 ＝ ${lo.d} ＋ ${lo.m} ÷ 60 ＋ ${Number(lo.s.toFixed(2))} ÷ 3600 ＝ <b>${lo.dec.toFixed(5)}°</b>（${lo.ref}）<br>地図アプリにこの数を入れると、撮った場所が数 m 〜数十 m の精度でわかる。${state.name === '見本' ? '<br>見本の写真は…富士山の山頂（剣ヶ峰の近く）！' : ''}` : P.app1 ? '位置情報は入っていない。' : 'Exif がない（消されているか、もともと記録していない）。';
}
// 情報を消す：APP1〜APP15 と COM を取りのぞく
function strip(b) {
  const out = [0xff, 0xd8]; let i = 2;
  while (i + 4 <= b.length && b[i] === 0xff) {
    const m = b[i + 1]; if (m === 0xda) break;
    const len = (b[i + 2] << 8) | b[i + 3];
    if (!((m >= 0xe1 && m <= 0xef) || m === 0xfe)) for (let k = i; k < i + 2 + len; k++) out.push(b[k]);
    i += 2 + len;
  }
  const rest = b.slice(i), o = new Uint8Array(out.length + rest.length); o.set(out); o.set(rest, out.length); return o;
}
function sample() {
  const c = document.createElement('canvas'); c.width = 480; c.height = 320; const g = c.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, 320); sky.addColorStop(0, '#2b4c7e'); sky.addColorStop(0.55, '#f6a96b'); sky.addColorStop(1, '#ffe2a8'); g.fillStyle = sky; g.fillRect(0, 0, 480, 320);
  g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(300, 205, 34, 0, 7); g.fill();
  g.fillStyle = '#f7f7f7'; for (let k = 0; k < 7; k++) { g.beginPath(); g.ellipse(40 + k * 70, 240 + (k % 2) * 8, 70, 18, 0, 0, 7); g.fill(); }
  g.fillStyle = '#5a4a42'; g.beginPath(); g.moveTo(0, 320); g.lineTo(0, 268); g.lineTo(120, 252); g.lineTo(200, 270); g.lineTo(480, 262); g.lineTo(480, 320); g.fill();
  g.fillStyle = '#fff'; g.font = '700 18px sans-serif'; g.fillText('ご来光', 20, 36);
  c.toBlob(async (bl) => { const jpg = new Uint8Array(await bl.arrayBuffer()); load(withExif(jpg, buildTiff()), '見本'); }, 'image/jpeg', 0.85);
}
$('sampleBtn').addEventListener('click', sample);
$('fileIn').addEventListener('change', async (e) => { const f = e.target.files[0]; if (!f) return; load(new Uint8Array(await f.arrayBuffer()), f.name); });
$('stripBtn').addEventListener('click', () => { if (!state.bytes) return; const c = strip(state.bytes); const before = state.bytes.length; load(c, state.name === '見本' ? '見本（消した後）' : `${state.name}（消した後）`); const dl = $('dlBtn'); dl.href = URL.createObjectURL(new Blob([c], { type: 'image/jpeg' })); dl.hidden = false; $('calc').innerHTML += `<br>${before.toLocaleString()} → ${c.length.toLocaleString()} バイト（${(before - c.length).toLocaleString()} バイト減った）`; });
sample();
window.Steps.init('photo-exif', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered && v.reset) sample();
  render();
});
