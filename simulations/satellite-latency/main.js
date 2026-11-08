'use strict';

/*
 * 衛星と海底ケーブルの遅れ（通信）。地球を半径 6371 km の円とみて、大円距離から海底ケーブル（光ファイバー、屈折率 1.47）・静止衛星（2 地点の真ん中の上にあるとする）・低軌道衛星（衛星間をレーザーで中継）の伝搬時間を本当に計算する。
 */
const { $, canvas, loop, num } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const R = 6371, C = 299792.458, N = 1.47, GEO = 35786;
const DEST = [['osaka', '大阪', 400], ['seoul', 'ソウル', 1160], ['singapore', 'シンガポール', 5300], ['sydney', 'シドニー', 7800], ['la', 'ロサンゼルス', 8800], ['london', 'ロンドン', 9600], ['ny', 'ニューヨーク', 10850], ['saopaulo', 'サンパウロ', 18500]];
const state = { dest: 'la', det: 1.3, leo: 550, proc: 0, race: null };
const lesson = { answer: 'show' };
const cv = $('cv');
const slant = (h, th) => Math.sqrt(R * R + (R + h) ** 2 - 2 * R * (R + h) * Math.cos(th / 2));
function calc() {
  const d = DEST.find((x) => x[0] === state.dest)[2], th = d / R;
  const cable = { km: d * state.det, v: C / N, hops: 4 };
  const geoVis = Math.cos(th / 2) >= R / (R + GEO);
  const geo = { km: 2 * slant(GEO, th), v: C, hops: 2, ok: geoVis };
  const leoHops = Math.max(1, Math.ceil(((R + state.leo) * th) / 2000));
  const leo = { km: 2 * state.leo + (R + state.leo) * th, v: C, hops: leoHops + 2 };
  [cable, geo, leo].forEach((m) => { m.ms = (m.km / m.v) * 1000 + m.hops * state.proc; });
  return { d, th, cable, geo, leo };
}
function draw() {
  const { ctx, W, H } = canvas(cv), K = calc(), hide = lesson.answer !== 'show';
  const cx = W / 2, cy = H * 0.7, sc = Math.min((cy - 26) / (R + GEO), (W / 2 - 8) / (R + GEO));
  const ang0 = -Math.PI / 2 - K.th / 2, ang1 = -Math.PI / 2 + K.th / 2;
  const P = (a, h) => [cx + Math.cos(a) * (R + h) * sc, cy + Math.sin(a) * (R + h) * sc];
  // 静止軌道の円（見える所だけ）
  ctx.strokeStyle = '#e6d6f2'; ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.arc(cx, cy, (R + GEO) * sc, 0, 7); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#8e44ad'; ctx.font = '11px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
  ctx.fillStyle = '#cfe6f7'; ctx.beginPath(); ctx.arc(cx, cy, R * sc, 0, 7); ctx.fill(); ctx.strokeStyle = '#1f7ad1'; ctx.stroke();
  ctx.strokeStyle = '#d7ecd0'; ctx.beginPath(); ctx.arc(cx, cy, (R + state.leo) * sc, Math.PI, 2 * Math.PI); ctx.stroke();
  const [ax, ay] = P(ang0, 0), [bx, by] = P(ang1, 0);
  const paths = {
    cable: (t) => { const a = ang0 + (ang1 - ang0) * t; return P(a, -60); },
    geo: (t) => { const [gx, gy] = P(-Math.PI / 2, GEO); return t < 0.5 ? [ax + (gx - ax) * t * 2, ay + (gy - ay) * t * 2] : [gx + (bx - gx) * (t - 0.5) * 2, gy + (by - gy) * (t - 0.5) * 2]; },
    leo: (t) => { const up = (2 * state.leo) / (2 * state.leo + (R + state.leo) * K.th) / 2; if (t < up) { const [lx, ly] = P(ang0, state.leo); return [ax + (lx - ax) * (t / up), ay + (ly - ay) * (t / up)]; } if (t > 1 - up) { const [lx, ly] = P(ang1, state.leo); const u = (t - (1 - up)) / up; return [lx + (bx - lx) * u, ly + (by - ly) * u]; } return P(ang0 + (ang1 - ang0) * ((t - up) / (1 - 2 * up)), state.leo); },
  };
  const col = { cable: COLORS.warm, geo: '#8e44ad', leo: '#23885b' };
  Object.entries(paths).forEach(([k, f]) => { if (k === 'geo' && !K.geo.ok) return; ctx.strokeStyle = col[k]; ctx.lineWidth = k === 'cable' ? 3 : 1.6; ctx.setLineDash(k === 'cable' ? [] : [5, 4]); ctx.beginPath(); for (let i = 0; i <= 60; i++) { const [x, y] = f(i / 60); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke(); });
  ctx.setLineDash([]); ctx.lineWidth = 1;
  if (K.geo.ok) { const [gx, gy] = P(-Math.PI / 2, GEO); ctx.fillStyle = '#8e44ad'; ctx.fillRect(gx - 6, gy - 4, 12, 8); ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText('静止衛星（高さ 3 万 6 千 km）', gx, gy - 6); }
  ctx.fillStyle = COLORS.ink; ctx.font = '700 12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.textAlign = 'right'; ctx.fillText('東京', ax - 4, ay + 4); ctx.textAlign = 'left'; ctx.fillText(DEST.find((x) => x[0] === state.dest)[1], bx + 4, by + 4);
  ctx.font = '11px sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  [['cable', '海底ケーブル'], ['geo', '静止衛星'], ['leo', '低軌道衛星']].forEach(([k, n], i) => { ctx.fillStyle = col[k]; ctx.fillRect(8, 8 + i * 16, 14, 4); ctx.fillStyle = COLORS.ink; ctx.fillText(n, 26, 2 + i * 16); });
  // 競争
  if (state.race) {
    const el = performance.now() - state.race.t0, slow = state.race.slow;
    ['cable', 'geo', 'leo'].forEach((k) => { if (k === 'geo' && !K.geo.ok) return; const t = Math.min(1, el / (K[k].ms * slow)); const [x, y] = paths[k](t); ctx.fillStyle = col[k]; ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill(); if (t >= 1) { ctx.fillStyle = COLORS.ink; ctx.textAlign = 'right'; ctx.fillText(`${K[k].ms.toFixed(1)} ms`, W - 8, 2 + ['cable', 'geo', 'leo'].indexOf(k) * 16); } });
    ctx.fillStyle = '#5b6672'; ctx.textAlign = 'center'; ctx.fillText(`${(el / slow).toFixed(0)} ミリ秒（${slow} 倍ゆっくり）`, W / 2, 2);
  }
  ctx.fillStyle = '#5b6672'; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillText('地球と高さは同じ縮尺', W - 6, H - 4);
}
const redraw = redrawer(draw);
const anim = loop(() => { if (!state.race) return false; redraw(); const K = calc(), mx = Math.max(K.cable.ms, K.geo.ok ? K.geo.ms : 0, K.leo.ms); if (performance.now() - state.race.t0 > mx * state.race.slow + 800) { return false; } });
function render() {
  const hide = lesson.answer !== 'show', K = calc();
  $('detR').value = state.det; $('detV').textContent = `${state.det.toFixed(2)} 倍`; $('leoR').value = state.leo; $('leoV').textContent = `${state.leo} km`; $('procR').value = state.proc; $('procV').textContent = `${state.proc} ms`;
  const rows = [['海底ケーブル（光ファイバー）', K.cable], ['静止衛星', K.geo], ['低軌道衛星（衛星間レーザー）', K.leo]];
  const best = Math.min(...rows.filter(([, m]) => m.ok !== false).map(([, m]) => m.ms));
  $('tb').innerHTML = `<tr><th>通り道</th><th class="num">進む距離</th><th class="num">片道</th><th class="num">往復（RTT）</th></tr>${rows.map(([n, m]) => `<tr><td>${n}</td><td class="num">${Math.round(m.km).toLocaleString()} km</td><td class="num ${!hide && m.ms === best ? 'good' : ''}">${hide ? '？' : m.ok === false ? '届かない' : `${m.ms.toFixed(1)} ms`}</td><td class="num">${hide ? '？' : m.ok === false ? '—' : `${(2 * m.ms).toFixed(1)} ms`}</td></tr>`).join('')}`;
  $('calc').innerHTML = `東京〜${DEST.find((x) => x[0] === state.dest)[1]}：地表で ${K.d.toLocaleString()} km<br>ケーブル：${K.d.toLocaleString()} × ${state.det.toFixed(2)} ÷ ${Math.round(C / N).toLocaleString()} km/秒 ＝ ${hide ? '？' : `${((K.cable.km / (C / N)) * 1000).toFixed(1)} ms`}<br>静止衛星：上り下り ${Math.round(K.geo.km).toLocaleString()} km ÷ ${Math.round(C).toLocaleString()} km/秒 ＝ ${hide ? '？' : `${((K.geo.km / C) * 1000).toFixed(1)} ms`}<br>低軌道：${Math.round(K.leo.km).toLocaleString()} km ÷ ${Math.round(C).toLocaleString()} km/秒 ＝ ${hide ? '？' : `${((K.leo.km / C) * 1000).toFixed(1)} ms`}${state.proc ? `<br>＋ 中継の機器での待ち（台数 × ${state.proc} ms）` : ''}<br><span class="note">会話で「間」が気になり始めるのは往復 150〜300 ms くらいから。</span>`;
  const sp = [['月', 384400], ['火星（いちばん近いとき）', 5.46e7], ['火星（いちばん遠いとき）', 4.01e8], ['ボイジャー 1 号（2026 年ごろ）', 2.5e10]];
  $('space').innerHTML = sp.map(([n, km]) => `${n}：${Kit.big(km)} km → 片道 <b>${Kit.duration(km / C)}</b>`).join('<br>');
  redraw();
}
const Kit = window.Kit;
$('destSel').innerHTML = DEST.map(([k, n, d]) => `<option value="${k}">東京 → ${n}（${d.toLocaleString()} km）</option>`).join('');
$('destSel').addEventListener('change', (e) => { state.dest = e.target.value; state.race = null; render(); });
$('raceBtn').addEventListener('click', () => { const K = calc(), mx = Math.max(K.cable.ms, K.geo.ok ? K.geo.ms : 0, K.leo.ms); state.race = { t0: performance.now(), slow: Math.max(5, Math.round(5000 / mx)) }; anim.start(); });
$('detR').addEventListener('input', (e) => { state.det = Number(e.target.value); render(); });
$('leoR').addEventListener('input', (e) => { state.leo = Math.round(Number(e.target.value)); render(); });
$('procR').addEventListener('input', (e) => { state.proc = Number(e.target.value); render(); });
new ResizeObserver(redraw).observe(cv);
$('destSel').value = state.dest;
render();
window.Steps.init('satellite-latency', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.dest) { state.dest = v.dest; $('destSel').value = v.dest; } if (num(v.det)) state.det = num(v.det); if (num(v.leo)) state.leo = num(v.leo); if (num(v.proc) !== null) state.proc = num(v.proc); state.race = null; }
  render();
});
