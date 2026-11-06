'use strict';

/*
 * ネットワークの教材で共通の計算と図（docs/ROADMAP.md フェーズ4）
 *   Net.toInt('192.168.1.5') / Net.toIp(n) … IPv4 アドレスと 32 ビットの数を行き来する（読めなければ null）
 *   Net.mask(p)            … プレフィックス長 p のマスク（32 ビットの数）
 *   Net.net(ip, p)         … ネットワークアドレス
 *   Net.inNet(ip, net, p)  … ip が net/p の中にあるか
 *   Net.bits(n)            … 32 ビットの 2 進数の文字列（8 ビットごとに区切る）
 *   Net.parseCidr('10.0.0.0/8') … { ip, p }（読めなければ null）
 *   Net.box(ctx, x, y, w, h, text, opt) … 角丸の箱と文字
 *   Net.arrow(ctx, x1, y1, x2, y2, opt) … 矢印
 */
(function () {
  const FONT = (window.Plot && window.Plot.FONT) || 'sans-serif';
  function toInt(s) {
    const m = String(s).trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
    if (!m) return null;
    const p = m.slice(1).map(Number);
    if (p.some((v) => v > 255)) return null;
    return ((p[0] * 16777216) + (p[1] << 16) + (p[2] << 8) + p[3]) >>> 0;
  }
  const toIp = (n) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
  const mask = (p) => (p <= 0 ? 0 : (0xffffffff << (32 - p)) >>> 0);
  const net = (ip, p) => (ip & mask(p)) >>> 0;
  const inNet = (ip, n, p) => net(ip, p) === net(n, p);
  const bits = (n) => (n >>> 0).toString(2).padStart(32, '0').replace(/(.{8})(?=.)/g, '$1 ');
  function parseCidr(s) {
    const m = String(s).trim().match(/^([\d.]+)\/(\d{1,2})$/);
    if (!m) return null;
    const ip = toInt(m[1]), p = Number(m[2]);
    return ip === null || p > 32 ? null : { ip, p };
  }
  function box(ctx, x, y, w, h, text, o = {}) {
    ctx.fillStyle = o.fill || '#e3effb'; ctx.strokeStyle = o.stroke || '#1f7ad1'; ctx.lineWidth = o.width || 1.5;
    ctx.beginPath(); ctx.roundRect(x, y, w, h, o.r ?? 8); ctx.fill(); ctx.stroke(); ctx.lineWidth = 1;
    if (text === undefined || text === '') return;
    ctx.fillStyle = o.color || '#1f2933'; ctx.font = `${o.bold === false ? '' : '700 '}${o.size || 12}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const lines = String(text).split('\n'), lh = (o.size || 12) * 1.25;
    lines.forEach((l, i) => ctx.fillText(l, x + w / 2, y + h / 2 + (i - (lines.length - 1) / 2) * lh));
  }
  function arrow(ctx, x1, y1, x2, y2, o = {}) {
    const a = Math.atan2(y2 - y1, x2 - x1), s = o.head || 8;
    ctx.strokeStyle = ctx.fillStyle = o.color || '#5b6672'; ctx.lineWidth = o.width || 1.6; ctx.setLineDash(o.dash || []);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2 - Math.cos(a) * s * 0.7, y2 - Math.sin(a) * s * 0.7); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - Math.cos(a - 0.45) * s, y2 - Math.sin(a - 0.45) * s); ctx.lineTo(x2 - Math.cos(a + 0.45) * s, y2 - Math.sin(a + 0.45) * s); ctx.fill(); ctx.lineWidth = 1;
    if (o.label) { ctx.fillStyle = o.labelColor || o.color || '#1f2933'; ctx.font = `700 ${o.size || 11}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText(o.label, (x1 + x2) / 2, (y1 + y2) / 2 - 3); }
  }
  window.Net = { toInt, toIp, mask, net, inNet, bits, parseCidr, box, arrow };
})();
