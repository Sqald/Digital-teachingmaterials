'use strict';

/*
 * モールス信号を打つ（通信）。押した長さを本当に測って短点・長点と区切りを判定する。送るときは国際モールス符号の時間のきまりどおりに音と光を出す。
 */
const { $, canvas, esc, seg, num, loop, rng } = window.Kit;
const { redrawer, COLORS } = window.Plot;
const CODE = { A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..', 0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.', '.': '.-.-.-', ',': '--..--', '?': '..--..', '/': '-..-.', '@': '.--.-.' };
const DEC = Object.fromEntries(Object.entries(CODE).map(([k, v]) => [v, k]));
const WORDS = ['SOS', 'CAT', 'DOG', 'HELLO', 'JAPAN', 'TOKYO', 'EARTH', 'MUSIC', 'TEA', 'SUN', 'MOON', 'STAR', '73'];
const state = { mode: 'key', unit: 120, auto: true, sound: true, presses: [], down: null, send: 'SOS', play: null, quiz: '', qShown: false };
const lesson = { answer: 'show' };
const cv = $('cv');
const sym = (s) => s.replace(/[・･]/g, '.').replace(/[－ー−_‐]/g, '-');
function toCode(text) {
  const bad = new Set();
  const words = text.toUpperCase().trim().split(/\s+/).filter(Boolean).map((w) => [...w].map((c) => { if (CODE[c]) return CODE[c]; bad.add(c); return null; }).filter(Boolean));
  return { words: words.filter((w) => w.length), bad: [...bad] };
}
function fromCode(s) {
  return sym(s).trim().split(/\s*\/\s*|\s{3,}/).map((w) => w.trim().split(/\s+/).filter(Boolean).map((c) => DEC[c] || '□').join('')).join(' ');
}
// 送る時間の並び：[音あり?, 単位数, 何の記号]
function timeline(words) {
  const seq = [];
  words.forEach((w, wi) => { if (wi) seq.push([0, 7, 'word']); w.forEach((c, ci) => { if (ci) seq.push([0, 3, 'letter']); [...c].forEach((s, si) => { if (si) seq.push([0, 1, 'sym']); seq.push([1, s === '.' ? 1 : 3, s]); }); }); });
  return seq;
}
const units = (seq) => seq.reduce((a, s) => a + s[1], 0);
// 押した記録を読む
function decode() {
  const ps = state.presses;
  if (!ps.length) return { sym: '', text: '', th: 2 * state.unit, u: state.unit };
  const d = ps.map((p) => p.t1 - p.t0);
  let th = 2 * state.unit;
  const mn = Math.min(...d), mx = Math.max(...d);
  if (state.auto && mx / mn >= 2) th = Math.sqrt(mn * mx);
  const dots = d.filter((x) => x < th);
  const u = state.auto && dots.length ? dots.reduce((a, b) => a + b, 0) / dots.length : state.auto && mx / mn >= 2 ? th / 2 : state.unit;
  let s = '';
  ps.forEach((p, i) => { if (i) { const g = p.t0 - ps[i - 1].t1; if (g >= 5 * u) s += ' / '; else if (g >= 2 * u) s += ' '; } s += d[i] < th ? '.' : '-'; });
  return { sym: s, text: fromCode(s), th, u };
}
// 音
let AC = null, osc = null;
function ac() { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume?.(); return AC; } catch { return null; } }
function toneOn() { if (!state.sound) return; const a = ac(); if (!a) return; toneOff(); const o = a.createOscillator(), g = a.createGain(); o.frequency.value = 650; g.gain.value = 0.15; o.connect(g).connect(a.destination); o.start(); osc = o; }
function toneOff() { try { osc?.stop(); } catch { /* 止まっている */ } osc = null; }
// 再生（音は先に予約し、光は時計に合わせて動かす）
let srcNodes = [];
function stopPlay() { srcNodes.forEach((o) => { try { o.stop(); } catch { /* 止まっている */ } }); srcNodes = []; state.play = null; anim.stop(); lampSet(false); redraw(); }
function playSeq(seq) {
  stopPlay();
  const u = state.unit / 1000;
  if (state.sound) { const a = ac(); if (a) { let t = a.currentTime + 0.05; seq.forEach(([on, n]) => { if (on) { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = 650; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.15, t + 0.005); g.gain.setValueAtTime(0.15, t + n * u - 0.005); g.gain.linearRampToValueAtTime(0, t + n * u); o.connect(g).connect(a.destination); o.start(t); o.stop(t + n * u + 0.01); srcNodes.push(o); } t += n * u; }); } }
  state.play = { seq, t0: performance.now() + 50 };
  anim.start();
}
function lampSet(on) { $('lamp').classList.toggle('on', on); $('qLamp').classList.toggle('on', on); }
const anim = loop(() => {
  if (state.down) { redraw(); return; }
  if (!state.play) return false;
  const el = (performance.now() - state.play.t0) / state.unit; let acc = 0, on = false;
  for (const [o, n] of state.play.seq) { if (el >= acc && el < acc + n) { on = !!o; break; } acc += n; }
  lampSet(on); redraw();
  if (el > units(state.play.seq)) { state.play = null; lampSet(false); redraw(); return false; }
});
function draw() {
  const { ctx, W, H } = canvas(cv), y = H * 0.38, h = H * 0.3;
  ctx.font = '12px sans-serif'; ctx.textBaseline = 'top';
  if (state.mode === 'key') {
    const ps = state.presses.slice(), now = performance.now();
    if (state.down) ps.push({ t0: state.down, t1: now, live: true });
    if (!ps.length) { ctx.fillStyle = COLORS.sub || '#5b6672'; ctx.textAlign = 'center'; ctx.fillText('押した長さがここに出る', W / 2, H / 2 - 6); return; }
    const end = Math.max(now, ps[ps.length - 1].t1), span = Math.max(3000, Math.min(12000, end - ps[0].t0 + 300)), t0 = end - span, X = (t) => 8 + ((t - t0) / span) * (W - 16);
    const D = decode();
    ps.forEach((p) => { if (p.t1 < t0) return; const dash = p.t1 - p.t0 >= D.th; ctx.fillStyle = p.live ? '#ffb800' : dash ? COLORS.warm : COLORS.main; ctx.fillRect(Math.max(8, X(p.t0)), y, Math.max(2, X(p.t1) - Math.max(8, X(p.t0))), h); if (!p.live) { ctx.fillStyle = COLORS.ink; ctx.textAlign = 'center'; ctx.fillText(`${Math.round(p.t1 - p.t0)}`, (X(p.t0) + X(p.t1)) / 2, y + h + 4); } });
    ctx.fillStyle = COLORS.ink; ctx.textAlign = 'left'; ctx.fillText(`青＝・　赤＝－　（数字は押したミリ秒。${Math.round(D.th)} ミリ秒より長いと －）`, 8, 6);
    return;
  }
  const seq = state.mode === 'send' ? timeline(toCode(state.send).words) : timeline(toCode(state.quiz).words);
  const tot = units(seq);
  if (!tot) return;
  const X = (u) => 8 + (u / tot) * (W - 16);
  let acc = 0;
  seq.forEach(([on, n, k]) => { if (on) { ctx.fillStyle = k === '.' ? COLORS.main : COLORS.warm; ctx.fillRect(X(acc), y, Math.max(1.5, X(acc + n) - X(acc) - 0.5), h); } acc += n; });
  ctx.strokeStyle = '#c4ccd4'; for (let u = 0; u <= tot && tot <= 200; u++) { ctx.beginPath(); ctx.moveTo(X(u), y + h + 2); ctx.lineTo(X(u), y + h + 6); ctx.stroke(); }
  if (state.play) { const el = (performance.now() - state.play.t0) / state.unit; ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X(Math.max(0, el)), y - 10); ctx.lineTo(X(Math.max(0, el)), y + h + 10); ctx.stroke(); ctx.lineWidth = 1; }
  ctx.fillStyle = COLORS.ink; ctx.textAlign = 'left'; ctx.fillText(`全部で ${tot} 単位（目もり 1 つが 1 単位）`, 8, 6);
}
const redraw = redrawer(draw);
function render() {
  const hide = lesson.answer !== 'show';
  ['key', 'send', 'quiz'].forEach((m) => { $(`${m}Box`).hidden = state.mode !== m; });
  $('uR').value = state.unit; $('uV').textContent = `${state.unit} ms`;
  $('wpm').textContent = `1 分間に約 ${Math.round(1200 / state.unit)} 語（PARIS を 1 語として、1 語＝ 50 単位）`;
  $('autoC').checked = state.auto; $('soundC').checked = state.sound;
  const D = decode();
  $('keySym').textContent = D.sym || '（まだ打っていない）';
  $('keyText').textContent = D.text;
  const C = toCode(state.send);
  $('sendSym').textContent = C.words.map((w) => w.join(' ')).join(' / ') + (C.bad.length ? `　（送れない文字：${C.bad.join(' ')}）` : '');
  const sym2 = $('symIn').value;
  $('symOut').textContent = sym2.trim() ? (hide ? '？' : fromCode(sym2)) : '';
  // 時間の計算
  if (state.mode === 'key') {
    const ps = state.presses;
    $('calc').innerHTML = ps.length ? `押した回数 ${ps.length} 回<br>・と － の境目 ＝ ${Math.round(D.th)} ミリ秒<br>1 単位を ${Math.round(D.u)} ミリ秒とみて<br>間が ${Math.round(2 * D.u)} ミリ秒以上 → 文字の区切り<br>間が ${Math.round(5 * D.u)} ミリ秒以上 → 単語の区切り` : '押すと、長さから ・ か － かを決める。';
  } else {
    const words = state.mode === 'send' ? C.words : toCode(state.quiz).words, seq = timeline(words), n = units(seq);
    const nd = seq.filter((s) => s[2] === '.').length, nh = seq.filter((s) => s[2] === '-').length, ns = seq.filter((s) => s[2] === 'sym').length, nl = seq.filter((s) => s[2] === 'letter').length, nw = seq.filter((s) => s[2] === 'word').length;
    $('calc').innerHTML = n ? `・ ${nd} 個 × 1 ＋ － ${nh} 個 × 3<br>＋ 記号の間 ${ns} × 1 ＋ 文字の間 ${nl} × 3 ＋ 単語の間 ${nw} × 7<br>＝ <b>${n} 単位</b><br>時間 ＝ ${n} × ${state.unit} ミリ秒 ＝ <b>${(n * state.unit / 1000).toFixed(2)} 秒</b>` : '送る文を書こう。';
  }
  $('qOut').innerHTML = !state.quiz ? '「問題を出す」を押すと、英語の単語が流れる。' : state.qShown ? `答え：<b>${state.quiz}</b>　${toCode(state.quiz).words.map((w) => w.join(' ')).join(' / ')}` : '聞き取れたら答えを書いて「答え合わせ」。';
  $('tbl').innerHTML = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,?/@'].map((k) => [k, CODE[k]]).map(([k, v]) => `<span><b>${esc(k)}</b> <span class="mono">${v.replace(/\./g, '・').replace(/-/g, '－')}</span></span>`).join('');
  redraw();
}
function down() { if (state.down) return; state.down = performance.now(); $('key').classList.add('on'); toneOn(); anim.start(); }
function up() { if (!state.down) return; const t1 = performance.now(); if (t1 - state.down > 10) state.presses.push({ t0: state.down, t1 }); state.down = null; $('key').classList.remove('on'); toneOff(); render(); }
const key = $('key');
key.addEventListener('pointerdown', (e) => { e.preventDefault(); key.setPointerCapture?.(e.pointerId); down(); });
['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => key.addEventListener(t, up));
document.addEventListener('keydown', (e) => { if (e.code !== 'Space' || e.repeat || state.mode !== 'key' || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) return; e.preventDefault(); down(); });
document.addEventListener('keyup', (e) => { if (e.code === 'Space') up(); });
$('clearBtn').addEventListener('click', () => { state.presses = []; render(); });
$('bsBtn').addEventListener('click', () => { state.presses.pop(); render(); });
const setMode = seg('modeSeg', (v) => { state.mode = v; stopPlay(); render(); });
$('sendIn').addEventListener('input', (e) => { state.send = e.target.value; stopPlay(); render(); });
$('playBtn').addEventListener('click', () => playSeq(timeline(toCode(state.send).words)));
$('stopBtn').addEventListener('click', stopPlay);
let R = rng(Date.now() % 100000);
$('qNew').addEventListener('click', () => { let w; do { w = R.pick(WORDS); } while (w === state.quiz); state.quiz = w; state.qShown = false; $('qIn').value = ''; render(); playSeq(timeline(toCode(w).words)); });
$('qPlay').addEventListener('click', () => { if (!state.quiz) { $('qNew').click(); return; } playSeq(timeline(toCode(state.quiz).words)); });
$('qCheck').addEventListener('click', () => { if (!state.quiz) return; const g = $('qIn').value.trim().toUpperCase(); $('qOut').innerHTML = g === state.quiz ? `<span class="pill ok">正解！</span> ${state.quiz}` : `<span class="pill warn">ちがうみたい</span> もう一度聞いてみよう。${g ? `「${esc(g)}」は ${toCode(g).words.map((w) => w.join(' ')).join(' / ')}` : ''}`; });
$('qShow').addEventListener('click', () => { if (!state.quiz) return; state.qShown = true; render(); });
$('symIn').addEventListener('input', render);
$('uR').addEventListener('input', (e) => { state.unit = Math.round(Number(e.target.value)); render(); });
$('autoC').addEventListener('change', (e) => { state.auto = e.target.checked; render(); });
$('soundC').addEventListener('change', (e) => { state.sound = e.target.checked; if (!state.sound) toneOff(); render(); });
new ResizeObserver(redraw).observe(cv);
$('sendIn').value = state.send; $('symIn').value = '... --- ...';
render();
window.Steps.init('morse-code', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) {
    if (v.mode) { state.mode = v.mode; setMode(v.mode); stopPlay(); }
    if (num(v.unit)) state.unit = num(v.unit);
    if (v.auto) state.auto = v.auto === 'on';
    if (v.text) { state.send = v.text; $('sendIn').value = v.text; }
    if (v.sym) $('symIn').value = v.sym;
    if (v.clear) state.presses = [];
  }
  $('tblPanel').hidden = !!v.tableHide;
  render();
});
