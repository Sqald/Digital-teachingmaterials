'use strict';

/*
 * 回路図をかく部品（物理の電気回路の教材で共通に使う）
 *   const c = Circuit.begin(canvas);           // { ctx, W, H }（大きさと解像度を合わせて消す）
 *   Circuit.wire(c, [[x, y], [x, y], ...]);     // 導線（折れ線）
 *   Circuit.resistor(c, [x1, y1], [x2, y2], 'R₁ 10 Ω');   // 2 点の間に抵抗（まん中にジグザグ、両はしは導線）
 *   Circuit.battery(c, [x1, y1], [x2, y2], 'E₁', { plus: 'a' | 'b' });   // 電池（長い線が＋極）
 *   Circuit.capacitor(c, [x1, y1], [x2, y2], 'C₁');     // コンデンサー（2 本の平行な線）
 *   Circuit.meter(c, [x, y], 'G', needle);     // 円の計器（needle：−1〜1 の針のふれ）
 *   Circuit.flow(c, path, I, t, { color, scale });   // 導線にそって電流の点を流す（I の符号で向き、大きさで速さ）
 *   Circuit.arrowOn(c, [x1, y1], [x2, y2], I, label);  // 電流の向きの矢印（I が負なら逆向き）
 */
(function () {
  const INK = '#1f2933';
  function begin(canvas) {
    const r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, r.width * dpr); canvas.height = Math.max(1, r.height * dpr);
    const ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, r.width, r.height);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    return { ctx, W: r.width, H: r.height };
  }
  function wire(c, pts, opts = {}) {
    const { ctx } = c; ctx.strokeStyle = opts.color || INK; ctx.lineWidth = opts.width || 2.5;
    ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
  }
  function frame(a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return { L, ux: dx / L, uy: dy / L, nx: -dy / L, ny: dx / L }; }
  function label(c, text, x, y, opts = {}) {
    if (!text) return; const { ctx } = c;
    ctx.font = `${opts.bold === false ? '' : '700 '}${opts.size || 13}px ${(window.Plot && Plot.FONT) || 'sans-serif'}`;
    ctx.fillStyle = opts.color || INK; ctx.textAlign = opts.align || 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y); ctx.textBaseline = 'alphabetic';
  }
  function resistor(c, a, b, text, opts = {}) {
    const { ctx } = c, f = frame(a, b), body = Math.min(46, f.L * 0.6), s = (f.L - body) / 2, n = 6, amp = opts.amp || 7;
    const p0 = [a[0] + f.ux * s, a[1] + f.uy * s], p1 = [b[0] - f.ux * s, b[1] - f.uy * s];
    wire(c, [a, p0]); wire(c, [p1, b]);
    ctx.strokeStyle = opts.color || INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(...p0);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, sg = i % 2 ? -1 : 1; ctx.lineTo(p0[0] + f.ux * body * t + f.nx * amp * sg, p0[1] + f.uy * body * t + f.ny * amp * sg); }
    ctx.lineTo(...p1); ctx.stroke();
    const side = opts.side || 1, off = opts.offset || 20;
    label(c, text, (a[0] + b[0]) / 2 + f.nx * off * side, (a[1] + b[1]) / 2 + f.ny * off * side, { color: opts.labelColor, size: opts.size, align: opts.align });
  }
  function battery(c, a, b, text, opts = {}) {
    const { ctx } = c, f = frame(a, b), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], g = 5;
    const plusNearA = opts.plus !== 'b';
    const pLong = [m[0] - f.ux * g * (plusNearA ? 1 : -1), m[1] - f.uy * g * (plusNearA ? 1 : -1)], pShort = [m[0] + f.ux * g * (plusNearA ? 1 : -1), m[1] + f.uy * g * (plusNearA ? 1 : -1)];
    wire(c, [a, plusNearA ? pLong : pShort]); wire(c, [plusNearA ? pShort : pLong, b]);
    ctx.strokeStyle = opts.color || INK;
    ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(pLong[0] + f.nx * 15, pLong[1] + f.ny * 15); ctx.lineTo(pLong[0] - f.nx * 15, pLong[1] - f.ny * 15); ctx.stroke();
    ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(pShort[0] + f.nx * 8, pShort[1] + f.ny * 8); ctx.lineTo(pShort[0] - f.nx * 8, pShort[1] - f.ny * 8); ctx.stroke();
    const side = opts.side || 1;
    label(c, '＋', pLong[0] - f.ux * 9 + f.nx * 20 * side, pLong[1] - f.uy * 9 + f.ny * 20 * side, { size: 11, color: '#d0402b' });
    label(c, text, m[0] + f.nx * (opts.offset || 34) * side, m[1] + f.ny * (opts.offset || 34) * side, { color: opts.labelColor, size: opts.size });
  }
  function capacitor(c, a, b, text, opts = {}) {
    const { ctx } = c, f = frame(a, b), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], g = 6, w = opts.plate || 16;
    const p1 = [m[0] - f.ux * g, m[1] - f.uy * g], p2 = [m[0] + f.ux * g, m[1] + f.uy * g];
    wire(c, [a, p1]); wire(c, [p2, b]);
    ctx.strokeStyle = opts.color || INK; ctx.lineWidth = 3;
    for (const p of [p1, p2]) { ctx.beginPath(); ctx.moveTo(p[0] + f.nx * w, p[1] + f.ny * w); ctx.lineTo(p[0] - f.nx * w, p[1] - f.ny * w); ctx.stroke(); }
    const side = opts.side || 1;
    label(c, text, m[0] + f.nx * (opts.offset || 32) * side, m[1] + f.ny * (opts.offset || 32) * side, { color: opts.labelColor, size: opts.size });
  }
  function meter(c, p, letter, needle = 0, opts = {}) {
    const { ctx } = c, r = opts.r || 16;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7); ctx.fill(); ctx.stroke();
    if (opts.showNeedle !== false) { const a = -Math.PI / 2 + Math.max(-1, Math.min(1, needle)) * 1.1; ctx.strokeStyle = '#d0402b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p[0], p[1] + r * 0.5); ctx.lineTo(p[0] + Math.cos(a) * r * 0.85, p[1] + r * 0.5 + Math.sin(a) * r * 0.85); ctx.stroke(); }
    label(c, letter, p[0], p[1] + (opts.showNeedle === false ? 0 : -r * 0.15), { size: 12 });
  }
  // path に沿って、間かく gap で点を流す。I の符号で向き、|I| × scale ［px/s］で速さ
  function flow(c, path, I, t, opts = {}) {
    if (!I || !isFinite(I)) return;
    const { ctx } = c, gap = opts.gap || 22, segs = []; let total = 0;
    for (let i = 1; i < path.length; i++) { const L = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]); segs.push([path[i - 1], path[i], total, L]); total += L; }
    const off = (((I * (opts.scale || 40) * t) % gap) + gap) % gap;
    ctx.fillStyle = opts.color || 'rgba(31,122,209,0.85)';
    for (let d = off; d < total; d += gap) { const s = segs.find((q) => d >= q[2] && d <= q[2] + q[3]); if (!s) continue; const u = (d - s[2]) / (s[3] || 1); ctx.beginPath(); ctx.arc(s[0][0] + (s[1][0] - s[0][0]) * u, s[0][1] + (s[1][1] - s[0][1]) * u, opts.r || 3, 0, 7); ctx.fill(); }
  }
  function arrowOn(c, a, b, I, text, opts = {}) {
    const { ctx } = c; let [p, q] = I >= 0 ? [a, b] : [b, a]; const f = frame(p, q), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], L = 14;
    const tip = [m[0] + f.ux * L / 2, m[1] + f.uy * L / 2];
    ctx.fillStyle = opts.color || '#d0402b';
    ctx.beginPath(); ctx.moveTo(...tip); ctx.lineTo(tip[0] - f.ux * L + f.nx * 6, tip[1] - f.uy * L + f.ny * 6); ctx.lineTo(tip[0] - f.ux * L - f.nx * 6, tip[1] - f.uy * L - f.ny * 6); ctx.closePath(); ctx.fill();
    const fa = frame(a, b), side = opts.side || 1;
    label(c, text, m[0] + fa.nx * 16 * side, m[1] + fa.ny * 16 * side, { color: opts.color || '#d0402b', size: 12, align: opts.align });
    void q;
  }
  window.Circuit = { begin, wire, resistor, battery, capacitor, meter, flow, arrowOn, label };
})();
