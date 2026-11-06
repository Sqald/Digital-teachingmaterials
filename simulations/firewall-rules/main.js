'use strict';

/*
 * ファイアウォールのルールを書く（基本情報 セキュリティ）。生徒が書いたルールを上から順に本当に評価して、課題の「正解の判定」と比べる。アドレスは説明用。
 */
const { $, seg, esc } = window.Kit;
const { toInt, parseCidr, inNet } = window.Net;
const MIS = {
  web: { name: '課題 1：Web サーバを公開する', text: 'だれからでも HTTPS（443）と HTTP（80）を見られる。管理用の SSH（22）は社内（10.0.0.0/8）からだけ。ほかは全部止める。',
    packets: [['203.0.113.5', 443, 'tcp', 1, 'Web を見る人'], ['198.51.100.9', 80, 'tcp', 1, 'Web を見る人'], ['10.1.2.3', 22, 'tcp', 1, '社内の管理者'], ['203.0.113.5', 22, 'tcp', 0, '外から SSH を試す人'], ['198.51.100.9', 3306, 'tcp', 0, 'データベースをねらう人'], ['203.0.113.77', 23, 'tcp', 0, '古い Telnet'], ['10.1.2.3', 3389, 'tcp', 0, '社内でも使わないポート'], ['203.0.113.5', 53, 'udp', 0, '関係ない UDP']],
    ans: [['allow', 'any', '443', 'tcp'], ['allow', 'any', '80', 'tcp'], ['allow', '10.0.0.0/8', '22', 'tcp']] },
  block: { name: '課題 2：あやしい相手だけ止める', text: '198.51.100.0/24 は攻撃が多いので、Web も含めて全部止める。それ以外の人は Web（443）を見られる。順番に注意！',
    packets: [['198.51.100.9', 443, 'tcp', 0, 'あやしい相手'], ['203.0.113.5', 443, 'tcp', 1, 'ふつうの人'], ['198.51.100.200', 22, 'tcp', 0, 'あやしい相手'], ['192.0.2.8', 443, 'tcp', 1, 'ふつうの人'], ['192.0.2.8', 22, 'tcp', 0, '外から SSH']],
    ans: [['deny', '198.51.100.0/24', 'any', 'any'], ['allow', 'any', '443', 'tcp']] },
  dns: { name: '課題 3：DNS サーバ', text: 'DNS は UDP の 53 番（大きな応答は TCP の 53 番）を使う。社内（10.0.0.0/8）からは両方通す。外からは全部止める。',
    packets: [['10.0.0.5', 53, 'udp', 1, '社内の問い合わせ'], ['10.0.0.5', 53, 'tcp', 1, '社内の大きな応答'], ['203.0.113.5', 53, 'udp', 0, '外からの問い合わせ'], ['10.0.0.5', 80, 'tcp', 0, '関係ないポート']],
    ans: [['allow', '10.0.0.0/8', '53', 'udp'], ['allow', '10.0.0.0/8', '53', 'tcp']] },
};
const state = { mis: 'web', rules: [], def: 'deny', tSrc: '203.0.113.5', tPort: '443', tProto: 'tcp' };
const lesson = { answer: 'show' };
function match(r, ip, port, proto) {
  if (r.proto !== 'any' && r.proto !== proto) return false;
  if (r.port !== 'any' && Number(r.port) !== port) return false;
  if (r.src !== 'any') { const c = parseCidr(r.src); if (!c || !inNet(toInt(ip), c.ip, c.p)) return false; }
  return true;
}
function decide(ip, port, proto) { for (let i = 0; i < state.rules.length; i++) if (match(state.rules[i], ip, port, proto)) return { act: state.rules[i].act, line: i + 1 }; return { act: state.def, line: null }; }
const valid = (r) => (r.src === 'any' || parseCidr(r.src)) && (r.port === 'any' || (/^\d+$/.test(r.port) && Number(r.port) <= 65535));
function render() {
  const M = MIS[state.mis], hide = lesson.answer !== 'show';
  $('misSel').value = state.mis; $('mission').textContent = M.text;
  $('rules').innerHTML = `<tr><th>#</th><th>動作</th><th>送信元</th><th>ポート</th><th>プロトコル</th><th></th></tr>${state.rules.map((r, i) => `<tr><td>${i + 1}</td><td class="${r.act === 'allow' ? 'good' : 'bad'}">${r.act === 'allow' ? '通す' : '止める'}</td><td class="mono">${esc(r.src)}</td><td class="mono">${esc(r.port)}</td><td>${r.proto === 'any' ? '全部' : r.proto.toUpperCase()}</td><td style="white-space:nowrap"><button class="btn" data-up="${i}" aria-label="上へ" ${i === 0 ? 'disabled' : ''}>↑</button> <button class="btn" data-dn="${i}" aria-label="下へ" ${i === state.rules.length - 1 ? 'disabled' : ''}>↓</button> <button class="btn" data-rm="${i}" aria-label="消す">✕</button></td></tr>`).join('')}<tr class="off"><td></td><td colspan="5">どれにも合わない → ${state.def === 'allow' ? '通す' : '止める'}</td></tr>`;
  $('rules').querySelectorAll('[data-up]').forEach((b) => b.addEventListener('click', () => { const i = Number(b.dataset.up); [state.rules[i - 1], state.rules[i]] = [state.rules[i], state.rules[i - 1]]; render(); }));
  $('rules').querySelectorAll('[data-dn]').forEach((b) => b.addEventListener('click', () => { const i = Number(b.dataset.dn); [state.rules[i + 1], state.rules[i]] = [state.rules[i], state.rules[i + 1]]; render(); }));
  $('rules').querySelectorAll('[data-rm]').forEach((b) => b.addEventListener('click', () => { state.rules.splice(Number(b.dataset.rm), 1); render(); }));
  let ok = 0, fn = 0, fp = 0;
  const rows = M.packets.map(([ip, port, proto, want, who]) => { const d = decide(ip, port, proto), pass = d.act === 'allow', right = pass === !!want; if (right) ok++; else if (pass) fn++; else fp++; return `<tr><td>${who}</td><td class="mono">${ip}</td><td class="mono">${port}/${proto}</td><td>${want ? '通したい' : '止めたい'}</td><td class="${hide ? '' : right ? 'good' : 'bad'}">${hide ? '？' : `${pass ? '通した' : '止めた'}（${d.line ? `${d.line} 行目` : '最後の決まり'}）`}</td></tr>`; });
  $('packets').innerHTML = `<tr><th>だれ</th><th>送信元</th><th>ポート</th><th>ねらい</th><th>結果</th></tr>${rows.join('')}`;
  $('sOk').textContent = hide ? '？' : `${ok} ／ ${M.packets.length}`; $('sFn').textContent = hide ? '？' : `${fn} 件`; $('sFp').textContent = hide ? '？' : `${fp} 件`;
  $('verdict').innerHTML = hide ? '結果を予想してから開こう。' : ok === M.packets.length ? '<span class="pill ok">完ぺき！</span> 通すものだけが通っている。' : fn ? '<span class="pill warn">危険</span> 止めるはずの通信が通っている。' : 'ルールが足りないか、順番がちがう。正しい人が使えなくなっている。';
  const tp = Number(state.tPort), ok2 = toInt(state.tSrc) !== null && Number.isInteger(tp) && tp >= 0 && tp <= 65535;
  if (ok2) { const d = decide(state.tSrc, tp, state.tProto); $('tRes').innerHTML = `${d.act === 'allow' ? '<span class="pill ok">通す</span>' : '<span class="pill warn">止める</span>'} ${d.line ? `${d.line} 行目に合った` : 'どの行にも合わなかった'}`; } else $('tRes').textContent = '送信元は IP アドレス、ポートは 0〜65535 で書こう';
}
function load(k) { state.mis = k; state.rules = []; state.def = 'deny'; setDef('deny'); }
function fillAns() { state.rules = MIS[state.mis].ans.map(([act, src, port, proto]) => ({ act, src, port, proto })); }
$('misSel').innerHTML = Object.entries(MIS).map(([k, m]) => `<option value="${k}">${m.name}</option>`).join('');
$('misSel').addEventListener('change', (e) => { load(e.target.value); render(); });
const setDef = seg('defSeg', (v) => { state.def = v; render(); });
$('addBtn').addEventListener('click', () => { const r = { act: $('aAct').value, src: $('aSrc').value.trim() || 'any', port: $('aPort').value.trim() || 'any', proto: $('aProto').value }; if (!valid(r)) { $('addMsg').textContent = '送信元は any か 10.0.0.0/8 のように、ポートは any か番号で書こう。'; return; } $('addMsg').textContent = ''; state.rules.push(r); $('aSrc').value = ''; $('aPort').value = ''; render(); });
$('ansBtn').addEventListener('click', () => { fillAns(); render(); });
$('clearBtn').addEventListener('click', () => { state.rules = []; render(); });
['tSrc', 'tPort'].forEach((id) => $(id).addEventListener('input', (e) => { state[id] = e.target.value.trim(); render(); }));
$('tProto').addEventListener('change', (e) => { state.tProto = e.target.value; render(); });
$('tSrc').value = state.tSrc; $('tPort').value = state.tPort;
load('web'); render();
window.Steps.init('firewall-rules', (v, { entered }) => {
  lesson.answer = v.answer;
  if (entered) { if (v.mis) load(v.mis); if (v.start === 'ans') fillAns(); if (v.start === 'swap') { fillAns(); state.rules.reverse(); } if (v.def) { state.def = v.def; setDef(v.def); } }
  $('ansBtn').disabled = !!v.ansLock;
  render();
});
