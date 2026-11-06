'use strict';

/*
 * 情報の教材で共通に使う小さな部品（docs/ROADMAP.md フェーズ3）
 *   Kit.$ / Kit.esc      … 要素をさがす・HTML に入れる文字を安全にする
 *   Kit.canvas(cv)       … 画面の大きさに合わせて canvas を用意し、{ ctx, W, H } を返す
 *   Kit.rng(seed)        … 種を決めると同じ列が出る乱数（クラス全員で同じ結果を見られる）
 *   Kit.range(id, fn, f) … スライダーと右の数値をつなぐ
 *   Kit.seg(id, fn)      … 切りかえボタン（.seg の data-v）をつなぐ。戻り値の関数で選び直せる
 *   Kit.chart(ctx, box, opt) … 折れ線・点の簡単なグラフ（軸と目もりつき）
 *   Kit.loop(fn)         … 再生・停止つきのくり返し（requestAnimationFrame）
 *   Kit.num(x)           … ステップの設定（number）が入っているときだけ数にする
 *   Kit.big(n)           … 大きな数を「兆」「億」「万」で読みやすくする
 *   Kit.duration(sec)    … 秒を「○年」「○日」などに直す
 */
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const FONT = (window.Plot && window.Plot.FONT) || 'sans-serif';

  function canvas(cv) {
    const ctx = cv.getContext('2d');
    const r = cv.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    cv.width = Math.max(1, Math.round(r.width * dpr));
    cv.height = Math.max(1, Math.round(r.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, r.width, r.height);
    return { ctx, W: r.width, H: r.height };
  }

  // mulberry32：種から同じ列を出す乱数（0 以上 1 未満）
  function rng(seed) {
    let a = (Number(seed) || 0) >>> 0;
    const f = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    f.int = (n) => Math.floor(f() * n);
    f.normal = () => Math.sqrt(-2 * Math.log(1 - f())) * Math.cos(2 * Math.PI * f());
    f.pick = (arr) => arr[Math.floor(f() * arr.length)];
    f.shuffle = (arr) => { const out = arr.slice(); for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out; };
    return f;
  }

  function range(id, fn) {
    const el = $(id);
    el.addEventListener('input', () => fn(Number(el.value)));
    return el;
  }

  function seg(id, fn) {
    const box = $(id);
    const set = (v, fire) => {
      box.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.v === String(v)));
      if (fire) fn(v);
    };
    box.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      set(b.dataset.v, true);
    });
    return (v) => set(v, false);
  }

  /*
   * 折れ線グラフ。opt = { x: [min, max], y: [min, max], xLabel, yLabel, series: [{ data: [[x, y], …], color, width, dash, dots }],
   *                      xTicks, yTicks, xFmt, yFmt, log: y を対数目もりにする }
   */
  function chart(ctx, box, opt) {
    const pad = { l: opt.padL ?? 52, r: 14, t: opt.yLabel ? 24 : 12, b: 38 };
    const x0 = box.x + pad.l, x1 = box.x + box.w - pad.r, y0 = box.y + box.h - pad.b, y1 = box.y + pad.t;
    const [xa, xb] = opt.x, [ya, yb] = opt.y;
    const ty = opt.log ? (v) => Math.log10(Math.max(v, 1e-12)) : (v) => v;
    const X = (v) => x0 + ((v - xa) / (xb - xa || 1)) * (x1 - x0);
    const Y = (v) => y0 - ((ty(v) - ty(ya)) / (ty(yb) - ty(ya) || 1)) * (y0 - y1);
    const P = window.Plot;
    const xStep = opt.xTicks ?? P.niceStep(xb - xa, 6);
    const yStep = opt.yTicks ?? P.niceStep(yb - ya, 5);
    ctx.save();
    ctx.lineWidth = 1;
    ctx.font = `11px ${FONT}`;
    ctx.fillStyle = '#5b6672';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let v = Math.ceil(xa / xStep) * xStep; v <= xb + 1e-9; v += xStep) {
      ctx.strokeStyle = '#e6e9ed';
      ctx.beginPath(); ctx.moveTo(X(v), y0); ctx.lineTo(X(v), y1); ctx.stroke();
      ctx.fillText((opt.xFmt || ((t) => P.fmt(t, 2)))(v), X(v), y0 + 4);
    }
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    if (opt.log) {
      for (let e = Math.ceil(Math.log10(ya)); e <= Math.log10(yb) + 1e-9; e += opt.logStep || 1) {
        const v = 10 ** e;
        ctx.strokeStyle = '#e6e9ed';
        ctx.beginPath(); ctx.moveTo(x0, Y(v)); ctx.lineTo(x1, Y(v)); ctx.stroke();
        ctx.fillText((opt.yFmt || ((t) => `10^${Math.log10(t)}`))(v), x0 - 5, Y(v));
      }
    } else {
      for (let v = Math.ceil(ya / yStep) * yStep; v <= yb + 1e-9; v += yStep) {
        ctx.strokeStyle = '#e6e9ed';
        ctx.beginPath(); ctx.moveTo(x0, Y(v)); ctx.lineTo(x1, Y(v)); ctx.stroke();
        ctx.fillText((opt.yFmt || ((t) => P.fmt(t, 2)))(v), x0 - 5, Y(v));
      }
    }
    ctx.strokeStyle = '#5b6672';
    ctx.beginPath(); ctx.moveTo(x0, y1); ctx.lineTo(x0, y0); ctx.lineTo(x1, y0); ctx.stroke();
    ctx.fillStyle = '#1f2933';
    ctx.font = `12px ${FONT}`;
    if (opt.xLabel) { ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillText(opt.xLabel, x1, box.y + box.h); }
    if (opt.yLabel) { ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText(opt.yLabel, box.x + 2, box.y); }
    ctx.beginPath(); ctx.rect(x0 - 1, y1 - 1, x1 - x0 + 2, y0 - y1 + 2); ctx.clip();
    for (const s of opt.series || []) {
      ctx.strokeStyle = s.color || '#1f7ad1';
      ctx.fillStyle = s.color || '#1f7ad1';
      ctx.lineWidth = s.width ?? 2.2;
      ctx.setLineDash(s.dash || []);
      if (!s.noLine) {
        ctx.beginPath();
        s.data.forEach(([a, b], i) => { if (i) ctx.lineTo(X(a), Y(b)); else ctx.moveTo(X(a), Y(b)); });
        ctx.stroke();
      }
      ctx.setLineDash([]);
      if (s.dots) for (const [a, b] of s.data) { ctx.beginPath(); ctx.arc(X(a), Y(b), s.dots, 0, 7); ctx.fill(); }
    }
    ctx.restore();
    return { X, Y, x0, x1, y0, y1 };
  }

  // fn(経過ミリ秒) を毎フレーム呼ぶ。stop() で止める
  function loop(fn) {
    let id = null, last = 0;
    const tick = (t) => { const dt = Math.max(0, Math.min(100, t - last)); last = t; if (fn(dt) === false) { id = null; return; } id = requestAnimationFrame(tick); };
    return {
      start() { if (id !== null) return; last = performance.now(); id = requestAnimationFrame(tick); },
      stop() { if (id !== null) cancelAnimationFrame(id); id = null; },
      get running() { return id !== null; },
    };
  }

  const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);

  function big(n) {
    if (!Number.isFinite(n)) return '∞';
    const a = Math.abs(n);
    const units = [[1e68, '無量大数'], [1e48, '極'], [1e44, '載'], [1e40, '正'], [1e36, '澗'], [1e32, '溝'], [1e28, '穣'], [1e24, '𥝱'], [1e20, '垓'], [1e16, '京'], [1e12, '兆'], [1e8, '億'], [1e4, '万']];
    for (const [u, name] of units) if (a >= u) return `${Number((n / u).toPrecision(3)).toLocaleString('ja-JP')} ${name}`;
    return Number(n.toPrecision(6)).toLocaleString('ja-JP');
  }

  function duration(sec) {
    if (!Number.isFinite(sec)) return '∞';
    if (sec < 0.001) return `${Number((sec * 1e6).toPrecision(3))} マイクロ秒`;
    if (sec < 1) return `${Number((sec * 1000).toPrecision(3))} ミリ秒`;
    if (sec < 60) return `${Number(sec.toPrecision(3))} 秒`;
    if (sec < 3600) return `${Number((sec / 60).toPrecision(3))} 分`;
    if (sec < 86400) return `${Number((sec / 3600).toPrecision(3))} 時間`;
    if (sec < 31557600) return `${Number((sec / 86400).toPrecision(3))} 日`;
    const y = sec / 31557600;
    return y < 1e4 ? `${Number(y.toPrecision(3))} 年` : `${big(y)} 年`;
  }

  window.Kit = { $, esc, canvas, rng, range, seg, chart, loop, num, big, duration, FONT };
})();
