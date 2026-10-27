'use strict';

/*
 * 光の波長と色（光の教材で共通に使う）
 *   Color.wavelength(nm)        → [r, g, b]（0〜255）。単色光の見た目のめやす
 *   Color.css(nm, a)            → 'rgba(…)'
 *   Color.spectrum(spec, opts)  → { rgb: [r, g, b], Y }。spec(nm) は 380〜720 nm の強さ（白色光を 1 とする割合）
 *       opts.normalize：true なら一番明るい成分を 255 にそろえる（色だけを見る）。false なら明るさも出す（白 ＝ 1 で 255）
 *   等色関数は CIE 1931 の近似式（Wyman ほか 2013）、sRGB に直す。
 */
(function () {
  function wavelength(nm) {
    let r = 0, g = 0, b = 0;
    if (nm < 440) { r = (440 - nm) / 60; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; } else if (nm < 510) { g = 1; b = (510 - nm) / 20; } else if (nm < 580) { r = (nm - 510) / 70; g = 1; } else if (nm < 645) { r = 1; g = (645 - nm) / 65; } else r = 1;
    let f = 1; if (nm < 420) f = 0.3 + (0.7 * (nm - 380)) / 40; else if (nm > 700) f = 0.3 + (0.7 * (780 - nm)) / 80;
    return [r, g, b].map((x) => Math.round(255 * Math.max(0, Math.min(1, x * f))));
  }
  const css = (nm, a = 1) => { const [r, g, b] = wavelength(nm); return `rgba(${r},${g},${b},${a})`; };
  const gs = (x, m, s1, s2) => Math.exp(-0.5 * ((x - m) / (x < m ? s1 : s2)) ** 2);
  const cmf = (l) => [1.056 * gs(l, 599.8, 37.9, 31) + 0.362 * gs(l, 442, 16, 26.7) - 0.065 * gs(l, 501.1, 20.4, 26.2), 0.821 * gs(l, 568.8, 46.9, 40.5) + 0.286 * gs(l, 530.9, 16.3, 31.1), 1.217 * gs(l, 437, 11.8, 36) + 0.681 * gs(l, 459, 26, 13.8)];
  function xyz(spec) { let X = 0, Y = 0, Z = 0; for (let l = 380; l <= 720; l += 5) { const v = spec(l), [a, b, c] = cmf(l); X += v * a; Y += v * b; Z += v * c; } return [X, Y, Z]; }
  const W = xyz(() => 1);
  const gamma = (v) => Math.round(255 * Math.max(0, Math.min(1, v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)));
  function spectrum(spec, opts = {}) {
    const [X, Y, Z] = xyz(spec).map((v, i) => v / W[1] * (i === 1 ? 1 : 1));
    // 白（平らなスペクトル）が (1, 1, 1) になるように、白の XYZ で成分ごとにそろえる（簡単な白色点の調整）
    const xw = W[0] / W[1], zw = W[2] / W[1];
    const Xn = X / xw * 0.9505, Zn = Z / zw * 1.089;
    let rgb = [3.2406 * Xn - 1.5372 * Y - 0.4986 * Zn, -0.9689 * Xn + 1.8758 * Y + 0.0415 * Zn, 0.0557 * Xn - 0.204 * Y + 1.057 * Zn].map((v) => Math.max(0, v));
    if (opts.normalize) { const m = Math.max(...rgb, 1e-12); rgb = rgb.map((v) => v / m); }
    return { rgb: rgb.map(gamma), Y };
  }
  window.Color = { wavelength, css, spectrum };
})();
