'use strict';

/*
 * 光の教材で共通に使う計算と描画（plot.js の Plane の上にかく）
 *
 *   const d2 = Optics.reflect(d, n);            // 反射した光の向き（d・n は単位ベクトル）
 *   const r = Optics.refract(d, n, 1, 1.33);    // 屈折した光の向き（全反射なら null）
 *   Optics.rayEnd(plane, p, d)                  // 点 p から向き d の光が画面のはしに着く点
 *   Optics.angleArc(plane, c, a1, a2, { label }) // 角度の弧（a1→a2、ラジアン）
 *   Optics.trace(polygon, p, d, n)              // 多角形（プリズム）の中を進む光の道すじ
 */
(function () {
  const add = (a, b) => ({ x: a.x + b.x, y: a.y + b.y });
  const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y });
  const mul = (a, k) => ({ x: a.x * k, y: a.y * k });
  const dot = (a, b) => a.x * b.x + a.y * b.y;
  const len = (a) => Math.hypot(a.x, a.y);
  const unit = (a) => { const l = len(a) || 1; return { x: a.x / l, y: a.y / l }; };
  const deg = (r) => (r * 180) / Math.PI;
  const rad = (d) => (d * Math.PI) / 180;
  const fromAngle = (a) => ({ x: Math.cos(a), y: Math.sin(a) });

  // 反射：d − 2(d・n)n
  function reflect(d, n) {
    return sub(d, mul(n, 2 * dot(d, n)));
  }

  // 屈折（スネルの法則）。n は境界の法線（どちら向きでもよい）。全反射なら null
  function refract(d, n, n1, n2) {
    let nn = n;
    let cos = -dot(d, nn);
    if (cos < 0) { nn = mul(n, -1); cos = -cos; }
    const eta = n1 / n2;
    const k = 1 - eta * eta * (1 - cos * cos);
    if (k < 0) return null;
    return unit(add(mul(d, eta), mul(nn, eta * cos - Math.sqrt(k))));
  }

  // 点 p から向き d に進んだ光が、表示範囲のはしに着く点
  function rayEnd(plane, p, d) {
    const r = plane.r;
    let t = Infinity;
    if (d.x > 1e-12) t = Math.min(t, (r.xmax - p.x) / d.x);
    if (d.x < -1e-12) t = Math.min(t, (r.xmin - p.x) / d.x);
    if (d.y > 1e-12) t = Math.min(t, (r.ymax - p.y) / d.y);
    if (d.y < -1e-12) t = Math.min(t, (r.ymin - p.y) / d.y);
    if (!Number.isFinite(t)) t = 0;
    return add(p, mul(d, Math.max(0, t)));
  }

  // 線分 a-b と、点 p から向き d の半直線の交点（なければ null）
  function hitSegment(p, d, a, b) {
    const e = sub(b, a);
    const den = d.x * e.y - d.y * e.x;
    if (Math.abs(den) < 1e-12) return null;
    const w = sub(a, p);
    const t = (w.x * e.y - w.y * e.x) / den;
    const s = (w.x * d.y - w.y * d.x) / den;
    if (t < 1e-9 || s < -1e-9 || s > 1 + 1e-9) return null;
    return { t, s, point: add(p, mul(d, t)) };
  }

  // 多角形（反時計回りの頂点）の中を通る光の道すじ。外から入って、出るまでの点の列と、出たあとの向き
  function trace(poly, p, d, nInside, maxBounce = 6) {
    const pts = [p];
    let pos = p;
    let dir = d;
    let inside = false;
    for (let k = 0; k < maxBounce + 2; k++) {
      let best = null;
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i];
        const b = poly[(i + 1) % poly.length];
        const h = hitSegment(pos, dir, a, b);
        if (h && (!best || h.t < best.t)) best = { ...h, a, b };
      }
      if (!best) return { pts, dir, out: !inside };
      pts.push(best.point);
      const n = unit({ x: best.b.y - best.a.y, y: -(best.b.x - best.a.x) }); // 外向きの法線
      const n1 = inside ? nInside : 1;
      const n2 = inside ? 1 : nInside;
      const r = refract(dir, n, n1, n2);
      pos = best.point;
      if (r) { dir = r; inside = !inside; } else dir = reflect(dir, n);
      if (!inside) return { pts, dir, out: true };
    }
    return { pts, dir, out: false };
  }

  // 角度の弧と、その数値
  function angleArc(plane, c, a1, a2, opts = {}) {
    const { ctx } = plane;
    const rpx = opts.r || 34;
    let s = a1;
    let e = a2;
    // 小さい方の角をかく
    let diff = e - s;
    while (diff > Math.PI) diff -= 2 * Math.PI;
    while (diff < -Math.PI) diff += 2 * Math.PI;
    e = s + diff;
    ctx.save();
    ctx.strokeStyle = opts.color || '#1f2933';
    ctx.lineWidth = opts.width || 2;
    ctx.beginPath();
    // 画面の y は下向きなので角度の符号を反対にする
    ctx.arc(plane.X(c.x), plane.Y(c.y), rpx, -s, -e, diff > 0);
    ctx.stroke();
    ctx.restore();
    if (opts.label) {
      const m = s + diff / 2;
      const lr = rpx + (opts.labelGap || 16);
      plane.text(opts.label, c.x, c.y, {
        dx: Math.cos(m) * lr, dy: -Math.sin(m) * lr,
        align: 'center', color: opts.color || '#1f2933', bold: true, size: opts.size || 14,
      });
    }
  }

  // 鏡（うら側に斜線）
  function mirror(plane, a, b, opts = {}) {
    const { ctx } = plane;
    const d = unit(sub(b, a));
    const back = opts.back || { x: d.y, y: -d.x }; // うら側の向き
    const L = len(sub(b, a));
    const step = 0.35;
    plane.segment(a.x, a.y, b.x, b.y, { color: opts.color || '#5d7891', width: 6 });
    ctx.save();
    for (let t = 0.1; t < L; t += step) {
      const p = add(a, mul(d, t));
      const q = add(p, add(mul(back, 0.3), mul(d, -0.2)));
      plane.segment(p.x, p.y, q.x, q.y, { color: '#8fa3b5', width: 1.3 });
    }
    ctx.restore();
  }

  window.Optics = {
    add, sub, mul, dot, len, unit, deg, rad, fromAngle,
    reflect, refract, rayEnd, hitSegment, trace, angleArc, mirror,
  };
})();
