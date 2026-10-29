'use strict';

const { hideable, COLORS, FONT, redrawer } = window.Plot;
const $ = (id) => document.getElementById(id);
const cv = $('plane'), ctx = cv.getContext('2d');
const setup = () => { const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, r.width, r.height); return [r.width, r.height]; };
const num = (v) => (v !== null && v !== '' && v !== undefined && Number.isFinite(Number(v)) ? Number(v) : null);
const slider = (id, key, state, upd, f = Number) => $(id).addEventListener('input', (e) => { state[key] = f(Number(e.target.value)); upd(); });
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const lcm = (a, b) => (a / gcd(a, b)) * b;
const fr = (n, d) => { if (d < 0) { n = -n; d = -d; } return d === 1 ? String(n) : `${n}/${d}`; };
const red = (n, d) => { const g = gcd(n, d); return [n / g, d / g]; };

/*
 * 公開鍵暗号のしくみ（小さな RSA）（情報Ⅰ (4)）
 * lock：南京錠のたとえを 5 段階で。rsa：p・q（小さい素数）から n、φ ＝ (p−1)(q−1)、e（φ とたがいに素で最小の 3 以上）、d（e·d ≡ 1 mod φ）。
 * c ＝ mᵉ mod n、m ＝ cᵈ mod n（BigInt でくり返し 2 乗法）。sign：s ＝ mᵈ mod n、確かめ sᵉ mod n。attack：n の素因数を当てると d がわかる。
 */

const PR = [3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];
const state = { mode: 'lock', p: 5, q: 11, m: 7, k: 0, guess: null, tamper: false };
const lesson = { answer: 'show', lock: false };
const modpow = (b, e, m) => { let r = 1n, x = BigInt(b) % BigInt(m), k = BigInt(e); const M = BigInt(m); while (k > 0n) { if (k & 1n) r = (r * x) % M; x = (x * x) % M; k >>= 1n; } return Number(r); };
const egcd = (a, b) => (b === 0 ? [a, 1, 0] : (() => { const [g, x, y] = egcd(b, a % b); return [g, y, x - Math.floor(a / b) * y]; })());
function keys() { const { p, q } = state, n = p * q, phi = (p - 1) * (q - 1); let e = 3; while (e < phi && egcd(e, phi)[0] !== 1) e += 2; const d = ((egcd(e, phi)[1] % phi) + phi) % phi; return { n, phi, e, d }; }
const LOCK = ['B さんが、南京錠（公開鍵）と、その鍵（秘密鍵）をつくる', 'B さんは、開いた南京錠だけを A さんに送る（だれに見られてもよい）', 'A さんは、手紙を箱に入れて南京錠をかける。かけるのに鍵はいらない', '箱を送る。とちゅうで C さんがぬすんでも、鍵がないので開けられない', 'B さんは、自分だけが持っている鍵で開けて、手紙を読む'];
function person(x, y, name, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y - 22, 13, 0, 7); ctx.fill(); ctx.beginPath(); ctx.roundRect(x - 16, y - 6, 32, 34, 8); ctx.fill(); ctx.fillStyle = '#1f2933'; ctx.font = `700 13px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(name, x, y + 46); }
function padlock(x, y, open, col = '#e8b830') { ctx.strokeStyle = '#5b6672'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y - 10 - (open ? 8 : 0), 9, Math.PI, 0); ctx.lineTo(x + 9, y - (open ? 8 : 0) - 10 + (open ? 0 : 10)); ctx.stroke(); ctx.fillStyle = col; ctx.fillRect(x - 13, y - 4, 26, 20); ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 1.5; ctx.strokeRect(x - 13, y - 4, 26, 20); }
function keyIcon(x, y) { ctx.strokeStyle = '#c58a00'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x - 8, y, 6, 0, 7); ctx.moveTo(x - 2, y); ctx.lineTo(x + 14, y); ctx.lineTo(x + 14, y + 6); ctx.moveTo(x + 9, y); ctx.lineTo(x + 9, y + 5); ctx.stroke(); }
function box(x, y, locked) { ctx.fillStyle = '#c9a26b'; ctx.fillRect(x - 24, y - 16, 48, 32); ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 1.5; ctx.strokeRect(x - 24, y - 16, 48, 32); ctx.fillStyle = '#fff'; ctx.fillRect(x - 12, y - 10, 24, 12); if (locked) padlock(x, y + 6, false); }
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), ax = W * 0.15, bx = W * 0.85, cxp = W * 0.5, py = H * 0.62;
  if (state.mode === 'lock') {
    const k = state.k; person(ax, py, 'A さん（送る）', '#1f7ad1'); person(bx, py, 'B さん（受ける）', '#2e9e5b'); if (k >= 3) person(cxp, H * 0.25, 'C さん（ぬすみ見）', '#9aa5b1');
    keyIcon(bx + 30, py - 30);
    if (k === 0) padlock(bx - 40, py - 30, true); if (k === 1) padlock(cxp, py - 10, true); if (k === 2) { box(ax + 60, py - 10, true); } if (k === 3) { box(cxp, py - 10, true); ctx.fillStyle = COLORS.red; ctx.font = `700 14px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('開かない！', cxp, H * 0.25 + 60); } if (k === 4) { box(bx - 60, py - 10, false); ctx.fillStyle = '#2e9e5b'; ctx.font = `700 14px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('開いた！', bx - 60, py - 40); }
    ctx.fillStyle = '#1f2933'; ctx.font = `700 15px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText(`${k + 1}. ${LOCK[k]}`, 12, 22); return;
  }
  const K = keys(), { n, e, d } = K, m = Math.min(state.m, n - 1);
  person(ax, py, 'A さん', '#1f7ad1'); person(bx, py, 'B さん', '#2e9e5b');
  ctx.fillStyle = '#fff8e1'; ctx.strokeStyle = '#c58a00'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(cxp - 110, 12, 220, 48, 8); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#1f2933'; ctx.font = `700 14px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(`公開鍵（みんなが見られる）n ＝ ${n}、e ＝ ${e}`, cxp, 42);
  ctx.fillStyle = '#e8f6ea'; ctx.beginPath(); ctx.roundRect(bx - 70, py + 54, 140, 30, 6); ctx.fill(); ctx.fillStyle = '#1f2933'; ctx.font = `700 13px ${FONT}`; ctx.fillText(state.mode === 'attack' && !(state.guess === state.p || state.guess === state.q) ? '秘密鍵 d ＝ ？' : `秘密鍵 d ＝ ${d}`, bx, py + 74);
  const arrow = (x1, x2, y, lab, col) => { ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke(); ctx.fillStyle = col; ctx.beginPath(); const s = Math.sign(x2 - x1); ctx.moveTo(x2, y); ctx.lineTo(x2 - 10 * s, y - 6); ctx.lineTo(x2 - 10 * s, y + 6); ctx.fill(); ctx.font = `700 14px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText(lab, (x1 + x2) / 2, y - 10); };
  if (state.mode === 'rsa' || state.mode === 'attack') { const c = modpow(m, e, n); arrow(ax + 40, bx - 40, py - 20, `暗号文 c ＝ ${hidden ? '？' : c}`, COLORS.red); ctx.fillStyle = '#1f2933'; ctx.font = `13px ${FONT}`; ctx.fillText(`m ＝ ${m}`, ax, py - 50); ctx.fillText(hidden ? 'もどすと ？' : `もどすと ${modpow(c, d, n)}`, bx, py - 50); }
  else { const s = modpow(m, d, n), mm = state.tamper ? (m + 1) % n : m, ok = modpow(s, e, n) === mm; ctx.fillStyle = '#e8f6ea'; arrow(bx - 40, ax + 40, py - 20, `文 ${mm}${state.tamper ? '（書きかえ）' : ''} と 署名 s ＝ ${hidden ? '？' : s}`, '#2e9e5b'); ctx.fillStyle = '#1f2933'; ctx.font = `13px ${FONT}`; ctx.fillText(`B さんが文 ${m} に署名`, bx, py - 50); ctx.fillText(hidden ? '確かめ：？' : `sᵉ mod n ＝ ${modpow(s, e, n)} → ${ok ? '本物' : 'にせもの！'}`, ax + 30, py - 50); }
  if (state.mode === 'attack') { const C = H * 0.25; person(cxp, C + 30, 'C さん', '#9aa5b1'); ctx.fillStyle = '#1f2933'; ctx.font = `12px ${FONT}`; ctx.fillText(`n ＝ ${n} を素因数分解できれば d がわかる`, cxp, C + 92); }
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', m = state.mode, K = keys(), { n, phi, e, d } = K;
  $('modeSel').value = m; $('modeSel').disabled = lesson.lock; $('prevBtn').hidden = $('nextBtn').hidden = m !== 'lock'; $('prevBtn').disabled = state.k <= 0; $('nextBtn').disabled = state.k >= LOCK.length - 1; $('rsaBox').hidden = m === 'lock';
  $('pSel').value = state.p; $('qSel').value = state.q; $('pSel').disabled = $('qSel').disabled = lesson.lock; $('mR').max = n - 1; state.m = Math.min(state.m, n - 1); $('mR').value = state.m; $('mV').textContent = state.m; $('atkRow').hidden = m !== 'attack'; $('tamperLbl').hidden = m !== 'sign'; $('tamperChk').checked = state.tamper;
  const cracked = state.guess === state.p || state.guess === state.q;
  $('judge').hidden = m !== 'attack'; $('judge').innerHTML = state.guess === null ? 'n をわりきる素数をさがそう' : cracked ? `<b style="color:#d0402b">${n} ＝ ${state.p} × ${state.q}。φ ＝ ${phi} がわかり、d ＝ ${d} が計算できてしまった！</b>` : `${state.guess} ではわりきれない`;
  const c = modpow(state.m, e, n);
  if (m === 'lock') $('calc').innerHTML = '公開鍵：だれでも使える南京錠（かけるだけ）<br>秘密鍵：受け取る人だけが持つ鍵（開けられる）';
  else { $('calc').innerHTML = `n ＝ ${state.p} × ${state.q} ＝ ${n}<br>φ ＝ (${state.p} − 1)(${state.q} − 1) ＝ ${phi}<br>e ＝ ${e}、d ＝ <b></b><br>${m === 'sign' ? `署名 s ＝ ${state.m}^d mod ${n} ＝ <i></i>` : `暗号 c ＝ ${state.m}^${e} mod ${n} ＝ <i></i><br>もどす m ＝ c^d mod ${n} ＝ <span></span>`}`; hideable($('calc').querySelector('b'), `${d}（${e} × ${d} ＝ ${e * d} を ${phi} でわると 1 あまる）`, (hidden || m === 'attack') && !cracked); hideable($('calc').querySelector('i'), String(m === 'sign' ? modpow(state.m, d, n) : c), hidden); if ($('calc').querySelector('span')) hideable($('calc').querySelector('span'), String(modpow(c, d, n)), hidden); }
  redraw();
}
const fillP = (sel) => { sel.innerHTML = PR.map((p) => `<option value="${p}">${p}</option>`).join(''); }; fillP($('pSel')); fillP($('qSel'));
$('pSel').addEventListener('change', (e) => { state.p = Number(e.target.value); if (state.p === state.q) state.q = PR.find((x) => x !== state.p); state.guess = null; update(); });
$('qSel').addEventListener('change', (e) => { state.q = Number(e.target.value); if (state.p === state.q) state.p = PR.find((x) => x !== state.q); state.guess = null; update(); });
slider('mR', 'm', state, update, Math.round);
$('modeSel').addEventListener('change', (e) => { state.mode = e.target.value; state.k = 0; state.guess = null; if (state.mode === 'attack' && state.p * state.q < 200) { state.p = 53; state.q = 61; } update(); });
$('nextBtn').addEventListener('click', () => { state.k = Math.min(LOCK.length - 1, state.k + 1); update(); });
$('prevBtn').addEventListener('click', () => { state.k = Math.max(0, state.k - 1); update(); });
$('pBtn').addEventListener('click', () => { const g = Math.round(Number($('pIn').value)); if (g >= 2) { state.guess = g; update(); } });
$('tamperChk').addEventListener('change', (e) => { state.tamper = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('public-key', (v, { entered }) => {
  if (entered) { if (['lock', 'rsa', 'sign', 'attack'].includes(v.mode)) state.mode = v.mode; if (PR.includes(num(v.p))) state.p = num(v.p); if (PR.includes(num(v.q)) && num(v.q) !== state.p) state.q = num(v.q); if (num(v.m) !== null) state.m = Math.round(num(v.m)); state.k = 0; state.guess = null; state.tamper = false; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
