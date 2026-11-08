'use strict';

/*
 * コンピュータの時計（UNIX 時間）。秒数から日付への変換は Date の UTC の値に時間帯の差を足して自分で表示し、32 ビット符号付き整数へのあふれも本当に計算する。夏時間は扱わない。
 */
const { $, seg, num } = window.Kit;
const TZ = [['jst', '日本（UTC+9）', 9], ['utc', '世界標準時（UTC）', 0], ['cn', '中国（UTC+8）', 8], ['in', 'インド（UTC+5:30）', 5.5], ['br', 'ブラジリア（UTC−3）', -3], ['hi', 'ハワイ（UTC−10）', -10]];
const state = { mode: 'now', t: 0, tz: 'jst', birth: '2010-04-01' };
const lesson = { answer: 'show' };
const off = () => TZ.find((z) => z[0] === state.tz)[2];
const WD = '日月火水木金土';
function fmt(t, o) { const d = new Date((t + o * 3600) * 1000); if (isNaN(d)) return '（表せない）'; const p = (n) => String(n).padStart(2, '0'); return `${d.getUTCFullYear()} 年 ${d.getUTCMonth() + 1} 月 ${d.getUTCDate()} 日（${WD[d.getUTCDay()]}）${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}`; }
const cur = () => (state.mode === 'now' ? Math.floor(Date.now() / 1000) : state.t);
const to32 = (t) => { const u = ((t % 4294967296) + 4294967296) % 4294967296; return { u, s: u >= 2147483648 ? u - 4294967296 : u }; };
function render() {
  const hide = lesson.answer !== 'show', t = cur(), o = off(), z = TZ.find((x) => x[0] === state.tz)[1];
  $('sec').textContent = t.toLocaleString();
  $('date').innerHTML = hide ? `${z}：？` : `${z}：<b>${fmt(t, o)}</b>`;
  if (document.activeElement !== $('tIn')) $('tIn').value = t;
  const { u, s } = to32(t), bits = u.toString(2).padStart(32, '0');
  $('b32').innerHTML = [...bits].map((b, i) => `<span class="${b === '1' ? 'one' : ''} ${i === 0 ? 'sign' : ''}">${b}</span>`).join('');
  $('i32').innerHTML = hide ? '32 ビットで読むと？' : s === t ? `32 ビットでも同じ ${s.toLocaleString()}。<br>あふれるまで あと ${(2147483647 - t).toLocaleString()} 秒（約 ${((2147483647 - t) / 31556952).toFixed(1)} 年）` : `<span class="pill warn">あふれた！</span> 32 ビットで読むと ${s.toLocaleString()} → ${fmt(s, o)}`;
  const d = $('dIn').value, h = $('hIn').value || '00:00:00';
  if (d) { const [Y, M, D] = d.split('-').map(Number), [hh, mm, ss] = h.split(':').map(Number), utc = Date.UTC(Y, M - 1, D, hh, mm || 0, ss || 0) / 1000 - o * 3600, days = Math.floor((Date.UTC(Y, M - 1, D) / 1000) / 86400);
    $('calc').innerHTML = hide ? '？' : `1970/1/1 から ${days.toLocaleString()} 日<br>${days.toLocaleString()} × 86,400 ＋ ${hh} × 3,600 ＋ ${mm || 0} × 60 ＋ ${ss || 0} − 時間帯 ${o} × 3,600<br>＝ <b>${utc.toLocaleString()} 秒</b>`; }
  const b = $('bIn').value;
  if (b) { const [Y, M, D] = b.split('-').map(Number), bs = Date.UTC(Y, M - 1, D) / 1000 - o * 3600, age = cur() - bs, g = Math.ceil(age / 1e8) * 1e8;
    $('born').innerHTML = age < 0 ? 'まだ生まれていない日付。' : `生まれてから <b>${age.toLocaleString()} 秒</b><br>${(g / 1e8).toFixed(0)} 億秒になるのは ${fmt(bs + g, o).replace(/（.）.*/, '')}<br>10 億秒になるのは ${fmt(bs + 1e9, o).replace(/（.）.*/, '')}（約 31.7 歳）`; }
}
const setMode = seg('modeSeg', (v) => { if (v === 'set') state.t = cur(); state.mode = v; render(); });
$('tIn').addEventListener('change', (e) => { const n = Math.floor(Number(e.target.value)); if (Number.isFinite(n)) { state.t = n; state.mode = 'set'; setMode('set'); render(); } });
$('tzSel').innerHTML = TZ.map(([k, n]) => `<option value="${k}">${n}</option>`).join('');
$('tzSel').addEventListener('change', (e) => { state.tz = e.target.value; render(); });
document.querySelectorAll('[data-jump]').forEach((b) => b.addEventListener('click', () => { state.t = Number(b.dataset.jump); state.mode = 'set'; setMode('set'); render(); }));
document.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => { if (state.mode === 'now') { state.t = cur(); state.mode = 'set'; setMode('set'); } state.t += Number(b.dataset.step); render(); }));
['dIn', 'hIn', 'bIn'].forEach((id) => $(id).addEventListener('input', render));
$('dIn').value = '2000-01-01'; $('hIn').value = '00:00:00'; $('bIn').value = state.birth;
setInterval(() => { if (state.mode === 'now') render(); }, 500);
render();
window.Steps.init('unix-time', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (num(v.t) !== null) { state.t = Math.floor(num(v.t)); state.mode = 'set'; setMode('set'); } if (v.tz) { state.tz = v.tz; $('tzSel').value = v.tz; } }
  render();
});
