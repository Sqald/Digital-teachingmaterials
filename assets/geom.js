'use strict';

/*
 * 図形の教材で共通に使う計算と描画（plot.js の Plane の上にかく）。点は { x, y }。
 *
 *   Geom.angleAt(A, B, C)                 // ∠ABC（度、0〜180）
 *   Geom.intersect(p1, p2, q1, q2)        // 直線 p1p2 と q1q2 の交点（平行なら null）
 *   Geom.circumcenter(A, B, C) など        // 外心・内心・重心・垂心
 *   Geom.angleMark(plane, A, B, C, opts)  // ∠ABC の弧（90°なら直角のしるし）と角度
 *   Geom.vertexLabel(plane, 'A', A, center) // 頂点の名前を図形の外側にかく
 *   Geom.ticks(plane, P, Q, n)            // 等しい辺のしるし（n 本）
 */
(function () {
  const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });
  const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
  const mul = (a, k) => ({ x: a.x * k, y: a.y * k });
  const dot = (a, b) => a.x * b.x + a.y * b.y;
  const cross = (a, b) => a.x * b.y - a.y * b.x;
  const len = (a) => Math.hypot(a.x, a.y);
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const unit = (a) => { const l = len(a) || 1; return { x: a.x / l, y: a.y / l }; };
  const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  const deg = (r) => (r * 180) / Math.PI;
  const rad = (d) => (d * Math.PI) / 180;
  const dir = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  const polar = (c, r, a) => ({ x: c.x + r * Math.cos(a), y: c.y + r * Math.sin(a) });
  const rotate = (p, c, a) => {
    const d = sub(p, c);
    return { x: c.x + d.x * Math.cos(a) - d.y * Math.sin(a), y: c.y + d.x * Math.sin(a) + d.y * Math.cos(a) };
  };

  // ∠ABC（度）
  function angleAt(A, B, C) {
    const u = sub(A, B), v = sub(C, B);
    const c = dot(u, v) / ((len(u) * len(v)) || 1);
    return deg(Math.acos(Math.max(-1, Math.min(1, c))));
  }

  function intersect(p1, p2, q1, q2) {
    const r = sub(p2, p1), s = sub(q2, q1);
    const d = cross(r, s);
    if (Math.abs(d) < 1e-12) return null;
    const t = cross(sub(q1, p1), s) / d;
    return add(p1, mul(r, t));
  }

  // 点 P から直線 AB にひいた垂線の足
  function foot(P, A, B) {
    const d = sub(B, A);
    const t = dot(sub(P, A), d) / (dot(d, d) || 1);
    return add(A, mul(d, t));
  }

  // 多角形の面積（符号なし）
  function area(pts) {
    let s = 0;
    for (let i = 0; i < pts.length; i++) s += cross(pts[i], pts[(i + 1) % pts.length]);
    return Math.abs(s) / 2;
  }

  function centroid(A, B, C) { return { x: (A.x + B.x + C.x) / 3, y: (A.y + B.y + C.y) / 3 }; }
  function circumcenter(A, B, C) {
    const d = 2 * (A.x * (B.y - C.y) + B.x * (C.y - A.y) + C.x * (A.y - B.y));
    if (Math.abs(d) < 1e-12) return null;
    const a2 = dot(A, A), b2 = dot(B, B), c2 = dot(C, C);
    return {
      x: (a2 * (B.y - C.y) + b2 * (C.y - A.y) + c2 * (A.y - B.y)) / d,
      y: (a2 * (C.x - B.x) + b2 * (A.x - C.x) + c2 * (B.x - A.x)) / d,
    };
  }
  function incenter(A, B, C) {
    const a = dist(B, C), b = dist(C, A), c = dist(A, B);
    const s = a + b + c;
    return { x: (a * A.x + b * B.x + c * C.x) / s, y: (a * A.y + b * B.y + c * C.y) / s };
  }
  function orthocenter(A, B, C) {
    const O = circumcenter(A, B, C);
    if (!O) return null;
    return { x: A.x + B.x + C.x - 2 * O.x, y: A.y + B.y + C.y - 2 * O.y };
  }

  // 円と円の交点（0〜2個）
  function circleCircle(c1, r1, c2, r2) {
    const d = dist(c1, c2);
    if (d < 1e-12 || d > r1 + r2 + 1e-9 || d < Math.abs(r1 - r2) - 1e-9) return [];
    const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, r1 * r1 - a * a));
    const m = add(c1, mul(sub(c2, c1), a / d));
    const n = { x: -(c2.y - c1.y) / d, y: (c2.x - c1.x) / d };
    return h < 1e-9 ? [m] : [add(m, mul(n, h)), sub(m, mul(n, h))];
  }

  // 半直線（P から向き a）と円の交点（P から近い順）
  function rayCircle(P, a, c, r) {
    const d = { x: Math.cos(a), y: Math.sin(a) };
    const f = sub(P, c);
    const b = dot(f, d), q = dot(f, f) - r * r;
    const D = b * b - q;
    if (D < -1e-12) return [];
    const s = Math.sqrt(Math.max(0, D));
    return [-b - s, -b + s].filter((t, i, arr) => t > 1e-9 && (i === 0 || Math.abs(t - arr[0]) > 1e-9)).map((t) => add(P, mul(d, t)));
  }

  /*
   * ∠ABC のしるし。opts: { r（px）, color, fill, label, size, right（直角のしるしを使う：既定 true）, width }
   * 小さい方の角（0〜180°）にかく。
   */
  function angleMark(plane, A, B, C, opts = {}) {
    const { ctx } = plane;
    const rpx = opts.r || 26;
    const a1 = Math.atan2(A.y - B.y, A.x - B.x);
    let diff = Math.atan2(C.y - B.y, C.x - B.x) - a1;
    while (diff > Math.PI) diff -= 2 * Math.PI;
    while (diff < -Math.PI) diff += 2 * Math.PI;
    const color = opts.color || '#1f2933';
    const X = plane.X(B.x), Y = plane.Y(B.y);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = opts.width || 2;
    const isRight = opts.right !== false && Math.abs(Math.abs(deg(diff)) - 90) < 0.5;
    if (isRight) {
      const s = rpx * 0.6;
      const u = { x: Math.cos(a1), y: -Math.sin(a1) };
      const v = { x: Math.cos(a1 + diff), y: -Math.sin(a1 + diff) };
      ctx.beginPath();
      ctx.moveTo(X + u.x * s, Y + u.y * s);
      ctx.lineTo(X + (u.x + v.x) * s, Y + (u.y + v.y) * s);
      ctx.lineTo(X + v.x * s, Y + v.y * s);
      if (opts.fill) { ctx.lineTo(X, Y); ctx.closePath(); ctx.fillStyle = opts.fill; ctx.fill(); }
      ctx.stroke();
    } else {
      ctx.beginPath();
      if (opts.fill) ctx.moveTo(X, Y);
      ctx.arc(X, Y, rpx, -a1, -(a1 + diff), diff > 0);
      if (opts.fill) { ctx.closePath(); ctx.fillStyle = opts.fill; ctx.fill(); }
      if (opts.fill) {
        ctx.beginPath();
        ctx.arc(X, Y, rpx, -a1, -(a1 + diff), diff > 0);
      }
      ctx.stroke();
      if (opts.double) {
        ctx.beginPath();
        ctx.arc(X, Y, rpx - 5, -a1, -(a1 + diff), diff > 0);
        ctx.stroke();
      }
    }
    ctx.restore();
    if (opts.label) {
      const m = a1 + diff / 2;
      const lr = rpx + (opts.labelGap ?? 14);
      plane.text(opts.label, B.x, B.y, {
        dx: Math.cos(m) * lr, dy: -Math.sin(m) * lr,
        align: 'center', color: opts.labelColor || color, bold: true, size: opts.size || 14,
      });
    }
  }

  // 頂点の名前を、図形の中心 center から見て外側にかく
  function vertexLabel(plane, name, P, center, opts = {}) {
    const a = center ? Math.atan2(P.y - center.y, P.x - center.x) : Math.PI / 4;
    const g = opts.gap || 16;
    plane.text(name, P.x, P.y, { dx: Math.cos(a) * g, dy: -Math.sin(a) * g, align: 'center', bold: true, size: opts.size || 16, color: opts.color });
  }

  // 等しい辺のしるし（辺のまん中に短い線を n 本）
  function ticks(plane, P, Q, n = 1, opts = {}) {
    const { ctx } = plane;
    const X1 = plane.X(P.x), Y1 = plane.Y(P.y), X2 = plane.X(Q.x), Y2 = plane.Y(Q.y);
    const L = Math.hypot(X2 - X1, Y2 - Y1) || 1;
    const ux = (X2 - X1) / L, uy = (Y2 - Y1) / L;
    const nx = -uy, ny = ux;
    const mx = (X1 + X2) / 2, my = (Y1 + Y2) / 2;
    ctx.save();
    ctx.strokeStyle = opts.color || '#1f2933';
    ctx.lineWidth = opts.width || 2;
    for (let i = 0; i < n; i++) {
      const o = (i - (n - 1) / 2) * 5;
      ctx.beginPath();
      ctx.moveTo(mx + ux * o + nx * 7, my + uy * o + ny * 7);
      ctx.lineTo(mx + ux * o - nx * 7, my + uy * o - ny * 7);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 辺の長さなどを辺の外側にかく（center から遠い側）
  function edgeLabel(plane, str, P, Q, center, opts = {}) {
    const M = mid(P, Q);
    let n = unit({ x: -(Q.y - P.y), y: Q.x - P.x });
    if (center && dot(n, sub(M, center)) < 0) n = mul(n, -1);
    const g = opts.gap || 16;
    plane.text(str, M.x, M.y, { dx: n.x * g, dy: -n.y * g, align: 'center', bold: !!opts.bold, size: opts.size || 14, color: opts.color });
  }

  window.Geom = {
    add, sub, mul, dot, cross, len, dist, unit, mid, lerp, deg, rad, dir, polar, rotate,
    angleAt, intersect, foot, area, centroid, circumcenter, incenter, orthocenter,
    circleCircle, rayCircle, angleMark, vertexLabel, ticks, edgeLabel,
  };
})();
