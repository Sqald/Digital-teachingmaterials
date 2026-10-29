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
 * 文字コードと文字化け（情報Ⅰ (2)）
 * 送る側：文字列を UTF-8（TextEncoder）／Shift_JIS（TextDecoder で全 2 バイトを読んでつくった逆引き表）／ASCII でバイト列にする。
 * 読む側：そのバイト列を TextDecoder（ASCII は 128 以上を「?」にする）で読む。
 */

const state = { text: 'Aあ漢', enc: 'utf-8', dec: 'shift_jis', bits: false };
const lesson = { answer: 'show', lock: false };
const SJ = (() => { const m = new Map(); let d; try { d = new TextDecoder('shift_jis'); } catch (e) { return m; } for (let b = 0x20; b <= 0x7e; b++) m.set(String.fromCharCode(b), [b]); for (let b = 0xa1; b <= 0xdf; b++) m.set(d.decode(new Uint8Array([b])), [b]); for (const [s0, s1] of [[0x81, 0x9f], [0xe0, 0xef]]) for (let h = s0; h <= s1; h++) for (let l = 0x40; l <= 0xfc; l++) { if (l === 0x7f) continue; const c = d.decode(new Uint8Array([h, l])); if (c.length === 1 && c !== '�' && !m.has(c)) m.set(c, [h, l]); } return m; })();
const CC = ['rgba(208,64,43,0.35)', 'rgba(31,122,209,0.3)', 'rgba(46,158,91,0.3)', 'rgba(232,184,48,0.45)', 'rgba(124,77,184,0.3)', 'rgba(22,160,133,0.3)'];
function encodeChars() { const out = []; for (const ch of state.text) { let b; if (state.enc === 'utf-8') b = [...new TextEncoder().encode(ch)]; else if (state.enc === 'shift_jis') b = SJ.get(ch) || [0x3f]; else b = ch.codePointAt(0) < 128 ? [ch.codePointAt(0)] : [0x3f]; out.push({ ch, b, ok: !(b.length === 1 && b[0] === 0x3f && ch !== '?') }); } return out; }
function decode(bytes) { if (state.dec === 'ascii') return bytes.map((x) => (x < 128 ? String.fromCharCode(x) : '?')).join(''); try { return new TextDecoder(state.dec).decode(new Uint8Array(bytes)); } catch (e) { return '（この読み方はブラウザが対応していません）'; } }
const hx = (x) => x.toString(16).toUpperCase().padStart(2, '0');
function draw() {
  const hidden = lesson.answer !== 'show', [W, H] = setup(), E = encodeChars(), bytes = E.flatMap((e) => e.b), bw = Math.min(state.bits ? 92 : 46, (W - 20) / Math.max(1, bytes.length)), x0 = (W - bw * bytes.length) / 2;
  let k = 0; ctx.textAlign = 'center';
  E.forEach((e, i) => { const x = x0 + k * bw, w = e.b.length * bw; ctx.fillStyle = CC[i % CC.length]; ctx.fillRect(x + 1, 20, w - 2, 46); ctx.fillStyle = '#1f2933'; ctx.font = `700 26px ${FONT}`; ctx.fillText(e.ch, x + w / 2, 54); ctx.font = `10px ${FONT}`; ctx.fillStyle = '#5b6672'; ctx.fillText(`U+${e.ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`, x + w / 2, 80);
    e.b.forEach((b, j) => { const bx = x + j * bw; ctx.fillStyle = e.ok ? CC[i % CC.length] : 'rgba(154,165,177,0.4)'; ctx.fillRect(bx + 2, 96, bw - 4, 44); ctx.strokeStyle = '#1f2933'; ctx.lineWidth = 1; ctx.strokeRect(bx + 2, 96, bw - 4, 44); ctx.fillStyle = '#1f2933'; ctx.font = `700 ${state.bits ? 11 : 16}px ui-monospace, monospace`; ctx.fillText(state.bits ? b.toString(2).padStart(8, '0') : hx(b), bx + bw / 2, 124); }); k += e.b.length; });
  ctx.fillStyle = '#5b6672'; ctx.font = `12px ${FONT}`; ctx.textAlign = 'left'; ctx.fillText(`送る側（${state.enc.toUpperCase()}）：${bytes.length} バイト`, 10, 160);
  const y = H - 40; ctx.fillStyle = '#1f2933'; ctx.font = `700 13px ${FONT}`; ctx.fillText(`読む側（${state.dec.toUpperCase()}）で読むと：`, 10, y - 30); ctx.font = `700 28px ${FONT}`; ctx.fillText(hidden ? '？' : decode(bytes), 10, y + 4);
  ctx.strokeStyle = '#9aa5b1'; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(W / 2, 145); ctx.lineTo(W / 2, y - 48); ctx.stroke(); ctx.setLineDash([]);
}
const redraw = redrawer(draw);
function update() {
  const hidden = lesson.answer !== 'show', E = encodeChars(), bytes = E.flatMap((e) => e.b), out = decode(bytes), same = out === state.text;
  $('encSel').value = state.enc; $('decSel').value = state.dec; $('bitChk').checked = state.bits; if (document.activeElement !== $('txtIn')) $('txtIn').value = state.text; $('txtIn').disabled = $('encSel').disabled = lesson.lock;
  $('calc').innerHTML = `${E.map((e) => `${e.ch}：${e.b.map(hx).join(' ')}${e.ok ? '' : '（この文字コードにない）'}`).join('<br>')}<br>読みとった文字：<b></b>`;
  hideable($('calc').querySelector('b'), same ? `${out}（正しく読めた）` : `${out}（文字化け！）`, hidden);
  redraw();
}
$('txtIn').addEventListener('input', (e) => { state.text = [...e.target.value].slice(0, 12).join(''); update(); });
$('encSel').addEventListener('change', (e) => { state.enc = e.target.value; update(); });
$('decSel').addEventListener('change', (e) => { state.dec = e.target.value; update(); });
$('bitChk').addEventListener('change', (e) => { state.bits = e.target.checked; update(); });
new ResizeObserver(redraw).observe(document.querySelector('.sim'));
update();

window.Steps.init('char-code', (v, { entered }) => {
  if (entered) { if (v.text) state.text = [...String(v.text)].slice(0, 12).join(''); for (const [k, s] of [['enc', 'enc'], ['dec', 'dec']]) if (['utf-8', 'shift_jis', 'ascii'].includes(v[k])) state[s] = v[k]; if (v.bits !== undefined && v.bits !== null) state.bits = !!v.bits; }
  lesson.lock = !!v.lock;
  lesson.answer = v.answer;
  update();
});
