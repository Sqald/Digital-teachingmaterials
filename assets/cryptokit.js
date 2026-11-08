'use strict';

/*
 * 暗号の教材で共通の計算（docs/ROADMAP.md フェーズ4）。しくみを見せたり速く何度も計算したりするために自前で持つ。実際のシステムでは使わないこと。
 *   Crypt.aesKey(bytes16)              … AES-128 の鍵を展開する
 *   Crypt.aesEnc(key, block16) / aesDec … 16 バイトを 1 ブロック暗号化・復号する（Uint8Array を返す）
 *   Crypt.sha256(bytes | 文字列)        … SHA-256（Uint8Array を返す）
 *   Crypt.sha1(bytes | 文字列)          … SHA-1（Uint8Array を返す。ワンタイムパスワードの説明用）
 *   Crypt.hmac(hash, key, msg)          … HMAC（hash は Crypt.sha1 か Crypt.sha256、ブロック 64 バイト）
 *   Crypt.hex(bytes) / Crypt.fromHex(s) … 16 進数の文字列と行き来する
 */
(function () {
  // S-box を計算で作る（GF(2^8) の逆数＋アフィン変換）
  const S = new Uint8Array(256), IS = new Uint8Array(256);
  { let p = 1, q = 1; do { p = (p ^ (p << 1) ^ (p & 0x80 ? 0x1b : 0)) & 255; q ^= q << 1; q ^= q << 2; q ^= q << 4; q &= 255; if (q & 0x80) q ^= 0x09; const x = q ^ ((q << 1) | (q >> 7)) ^ ((q << 2) | (q >> 6)) ^ ((q << 3) | (q >> 5)) ^ ((q << 4) | (q >> 4)); S[p] = (x ^ 0x63) & 255; } while (p !== 1); S[0] = 0x63; S.forEach((v, i) => { IS[v] = i; }); }
  const xt = (a) => ((a << 1) ^ (a & 0x80 ? 0x1b : 0)) & 255;
  const mul = (a, b) => { let r = 0; while (b) { if (b & 1) r ^= a; a = xt(a); b >>= 1; } return r; };
  const M = (n) => { const t = new Uint8Array(256); for (let i = 0; i < 256; i++) t[i] = mul(i, n); return t; };
  const m2 = M(2), m3 = M(3), m9 = M(9), m11 = M(11), m13 = M(13), m14 = M(14);
  function aesKey(k) {
    const w = new Uint8Array(176); w.set(k.slice(0, 16)); let rc = 1;
    for (let i = 16; i < 176; i += 4) { let t = w.slice(i - 4, i); if (i % 16 === 0) { t = Uint8Array.of(S[t[1]] ^ rc, S[t[2]], S[t[3]], S[t[0]]); rc = xt(rc); } for (let j = 0; j < 4; j++) w[i + j] = w[i - 16 + j] ^ t[j]; }
    return w;
  }
  function aesEnc(w, b) {
    let s = new Uint8Array(16); for (let i = 0; i < 16; i++) s[i] = b[i] ^ w[i];
    for (let r = 1; r <= 10; r++) {
      const t = new Uint8Array(16);
      for (let c = 0; c < 4; c++) { const a0 = S[s[c * 4]], a1 = S[s[(c * 4 + 5) % 16]], a2 = S[s[(c * 4 + 10) % 16]], a3 = S[s[(c * 4 + 15) % 16]]; if (r < 10) { t[c * 4] = m2[a0] ^ m3[a1] ^ a2 ^ a3; t[c * 4 + 1] = a0 ^ m2[a1] ^ m3[a2] ^ a3; t[c * 4 + 2] = a0 ^ a1 ^ m2[a2] ^ m3[a3]; t[c * 4 + 3] = m3[a0] ^ a1 ^ a2 ^ m2[a3]; } else { t[c * 4] = a0; t[c * 4 + 1] = a1; t[c * 4 + 2] = a2; t[c * 4 + 3] = a3; } }
      for (let i = 0; i < 16; i++) t[i] ^= w[r * 16 + i];
      s = t;
    }
    return s;
  }
  function aesDec(w, b) {
    let s = new Uint8Array(16); for (let i = 0; i < 16; i++) s[i] = b[i] ^ w[160 + i];
    for (let r = 9; r >= 0; r--) {
      const t = new Uint8Array(16);
      for (let i = 0; i < 16; i++) t[(i + (i % 4) * 4) % 16] = IS[s[i]];
      for (let i = 0; i < 16; i++) t[i] ^= w[r * 16 + i];
      if (r > 0) { for (let c = 0; c < 4; c++) { const a = t[c * 4], d = t[c * 4 + 1], e = t[c * 4 + 2], f = t[c * 4 + 3]; t[c * 4] = m14[a] ^ m11[d] ^ m13[e] ^ m9[f]; t[c * 4 + 1] = m9[a] ^ m14[d] ^ m11[e] ^ m13[f]; t[c * 4 + 2] = m13[a] ^ m9[d] ^ m14[e] ^ m11[f]; t[c * 4 + 3] = m11[a] ^ m13[d] ^ m9[e] ^ m14[f]; } }
      s = t;
    }
    return s;
  }
  const K = []; { const isP = (n) => { for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; }; for (let n = 2; K.length < 64; n++) if (isP(n)) K.push(Math.floor((Math.cbrt(n) % 1) * 2 ** 32)); }
  function sha256(input) {
    const msg = typeof input === 'string' ? new TextEncoder().encode(input) : input, l = msg.length, n = ((l + 9 + 63) >> 6) << 6, b = new Uint8Array(n); b.set(msg); b[l] = 0x80;
    const dv = new DataView(b.buffer); dv.setUint32(n - 8, Math.floor((l * 8) / 2 ** 32)); dv.setUint32(n - 4, (l * 8) >>> 0);
    const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19], W = new Uint32Array(64), rr = (x, c) => (x >>> c) | (x << (32 - c));
    for (let o = 0; o < n; o += 64) {
      for (let i = 0; i < 16; i++) W[i] = dv.getUint32(o + i * 4);
      for (let i = 16; i < 64; i++) { const a = W[i - 15], c = W[i - 2]; W[i] = (W[i - 16] + (rr(a, 7) ^ rr(a, 18) ^ (a >>> 3)) + W[i - 7] + (rr(c, 17) ^ rr(c, 19) ^ (c >>> 10))) | 0; }
      let [a, d, c, e, f, g, h, j] = H;
      for (let i = 0; i < 64; i++) { const t1 = (j + (rr(f, 6) ^ rr(f, 11) ^ rr(f, 25)) + ((f & g) ^ (~f & h)) + K[i] + W[i]) | 0, t2 = ((rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & d) ^ (a & c) ^ (d & c))) | 0; j = h; h = g; g = f; f = (e + t1) | 0; e = c; c = d; d = a; a = (t1 + t2) | 0; }
      [a, d, c, e, f, g, h, j].forEach((v, i) => { H[i] = (H[i] + v) | 0; });
    }
    const out = new Uint8Array(32), od = new DataView(out.buffer); H.forEach((v, i) => od.setUint32(i * 4, v >>> 0)); return out;
  }
  const hex = (b) => [...b].map((v) => v.toString(16).padStart(2, '0')).join('');
  const fromHex = (s) => { const c = s.replace(/\s+/g, ''); const out = new Uint8Array(c.length >> 1); for (let i = 0; i < out.length; i++) out[i] = parseInt(c.substr(i * 2, 2), 16); return out; };
  function sha1(input) {
    const m = typeof input === 'string' ? new TextEncoder().encode(input) : input, L = m.length, n = (((L + 8) >> 6) + 1) << 6, b = new Uint8Array(n);
    b.set(m); b[L] = 0x80; const dv = new DataView(b.buffer); dv.setUint32(n - 4, (L * 8) >>> 0); dv.setUint32(n - 8, Math.floor((L * 8) / 4294967296));
    let h0 = 0x67452301, h1 = 0xefcdab89, h2 = 0x98badcfe, h3 = 0x10325476, h4 = 0xc3d2e1f0; const w = new Uint32Array(80);
    const rot = (x, k) => (x << k) | (x >>> (32 - k));
    for (let o = 0; o < n; o += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4);
      for (let i = 16; i < 80; i++) w[i] = rot(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
      let a = h0, bb = h1, c = h2, d = h3, e = h4;
      for (let i = 0; i < 80; i++) {
        const f = i < 20 ? (bb & c) | (~bb & d) : i < 40 ? bb ^ c ^ d : i < 60 ? (bb & c) | (bb & d) | (c & d) : bb ^ c ^ d;
        const k = i < 20 ? 0x5a827999 : i < 40 ? 0x6ed9eba1 : i < 60 ? 0x8f1bbcdc : 0xca62c1d6;
        const t = (rot(a, 5) + f + e + k + w[i]) >>> 0; e = d; d = c; c = rot(bb, 30) >>> 0; bb = a; a = t;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + bb) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0; h4 = (h4 + e) >>> 0;
    }
    const out = new Uint8Array(20), ov = new DataView(out.buffer); [h0, h1, h2, h3, h4].forEach((h, i) => ov.setUint32(i * 4, h)); return out;
  }
  function hmac(hash, key, msg) {
    const k0 = typeof key === 'string' ? new TextEncoder().encode(key) : key, m = typeof msg === 'string' ? new TextEncoder().encode(msg) : msg;
    let k = k0.length > 64 ? hash(k0) : k0; const kp = new Uint8Array(64); kp.set(k);
    const ip = new Uint8Array(64 + m.length), op = new Uint8Array(64 + (hash === sha1 ? 20 : 32));
    for (let i = 0; i < 64; i++) { ip[i] = kp[i] ^ 0x36; op[i] = kp[i] ^ 0x5c; }
    ip.set(m, 64); op.set(hash(ip), 64); return hash(op);
  }
  window.Crypt = { aesKey, aesEnc, aesDec, sha256, sha1, hmac, hex, fromHex };
})();
