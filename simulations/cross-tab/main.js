'use strict';

/*
 * クロス集計と質的データ（情報Ⅰ (4)）
 * 例のアンケート（種から作る架空のデータ）を 2 つの項目で集計する。シンプソンのパラドックスの例も入れた。
 */
const { $, canvas, seg, rng, esc } = window.Kit;
const { hideable, redrawer, COLORS, FONT } = window.Plot;
const Q = {
  grade: { name: '学年', v: ['1 年', '2 年', '3 年'] }, kind: { name: '通学', v: ['徒歩', '自転車', '電車'] }, phone: { name: 'スマホの時間', v: ['1 時間未満', '1〜3 時間', '3 時間以上'] }, sleep: { name: '寝不足を感じる', v: ['はい', 'いいえ'] }, club: { name: '部活', v: ['運動部', '文化部', 'なし'] },
};
const R = rng(42);
function makeSurvey() { const out = []; for (let i = 0; i < 240; i++) { const grade = R.pick(Q.grade.v), kind = R.pick(['徒歩', '自転車', '自転車', '電車', '電車']), club = R.pick(['運動部', '運動部', '文化部', 'なし']), u = R(), phone = u < 0.25 ? '1 時間未満' : u < 0.7 ? '1〜3 時間' : '3 時間以上', p = { '1 時間未満': 0.2, '1〜3 時間': 0.4, '3 時間以上': 0.72 }[phone] + (kind === '電車' ? 0.05 : 0); out.push({ grade, kind, phone, club, sleep: R() < p ? 'はい' : 'いいえ' }); } return out; }
const SURVEY = makeSurvey();
const SIMP = (() => { const a = []; const add = (dept, sex, pass, n) => { for (let i = 0; i < n; i++) a.push({ dept, sex, res: i < pass ? '合格' : '不合格' }); }; add('工学部', 'A 高校', 80, 100); add('工学部', 'B 高校', 18, 20); add('文学部', 'A 高校', 4, 20); add('文学部', 'B 高校', 30, 100); return a; })();
const Q2 = { sex: { name: '出身', v: ['A 高校', 'B 高校'] }, res: { name: '結果', v: ['合格', '不合格'] }, dept: { name: '学部', v: ['工学部', '文学部'] } };
const state = { ds: 'survey', row: 'phone', col: 'sleep', pct: 'n', dept: 'all', added: [] };
const lesson = { answer: 'show' };
const cv = $('cv');
const qs = () => (state.ds === 'survey' ? Q : Q2);
const rows = () => { if (state.ds === 'simpson') return SIMP.filter((x) => state.dept === 'all' || x.dept === state.dept); return SURVEY.concat(state.added); };
function table() { const q = qs(), rv = q[state.row].v, cv2 = q[state.col].v, m = rv.map(() => cv2.map(() => 0)); rows().forEach((x) => { const i = rv.indexOf(x[state.row]), j = cv2.indexOf(x[state.col]); if (i >= 0 && j >= 0) m[i][j]++; }); return { rv, cv: cv2, m, rt: m.map((r) => r.reduce((a, b) => a + b, 0)), ct: cv2.map((_, j) => m.reduce((a, r) => a + r[j], 0)), t: m.flat().reduce((a, b) => a + b, 0) }; }
function draw() {
  const { ctx, W, H } = canvas(cv), t = table(), hidden = lesson.answer !== 'show', PAL = [COLORS.main, COLORS.warm, COLORS.second, COLORS.third, '#c58a00'], rh = (H - 20) / t.rv.length;
  t.rv.forEach((name, i) => { const y = 2 + i * rh; ctx.fillStyle = COLORS.ink; ctx.font = `12px ${FONT}`; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillText(name, 76, y + rh / 2); let x = 82; const w = W - 92; t.cv.forEach((c, j) => { const f = t.rt[i] ? t.m[i][j] / t.rt[i] : 0; ctx.fillStyle = PAL[j]; if (hidden) ctx.fillStyle = '#e9edf0'; ctx.fillRect(x, y + 3, w * f, rh - 6); if (!hidden && f > 0.08) { ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(`${Math.round(f * 100)}%`, x + (w * f) / 2, y + rh / 2); } x += w * f; }); });
  let x = 82; ctx.textAlign = 'left'; ctx.font = `11px ${FONT}`; t.cv.forEach((c, j) => { ctx.fillStyle = PAL[j]; ctx.fillRect(x, H - 13, 10, 10); ctx.fillStyle = COLORS.ink; ctx.fillText(c, x + 14, H - 8); x += ctx.measureText(c).width + 30; });
}
const redraw = redrawer(draw);
function pctOf(v, t, i, j) { const denom = state.pct === 'row' ? t.rt[i] : state.pct === 'col' ? t.ct[j] : state.pct === 'all' ? t.t : null; return denom === null ? v : denom ? `${((v / denom) * 100).toFixed(1)}%` : '—'; }
function fillSel() { const q = qs(); $('rowSel').innerHTML = Object.entries(q).map(([k, v]) => `<option value="${k}" ${k === state.row ? 'selected' : ''}>${v.name}</option>`).join(''); $('colSel').innerHTML = Object.entries(q).map(([k, v]) => `<option value="${k}" ${k === state.col ? 'selected' : ''}>${v.name}</option>`).join(''); }
function update() {
  const t = table(), hidden = lesson.answer !== 'show', q = qs();
  $('dsSel').value = state.ds; fillSel();
  $('addPanel').hidden = state.ds !== 'survey'; $('filterPanel').hidden = state.ds !== 'simpson';
  $('tbl').innerHTML = `<tr><th>${q[state.row].name}＼${q[state.col].name}</th>${t.cv.map((c) => `<th class="num">${c}</th>`).join('')}<th class="num">計</th></tr>` + t.rv.map((r, i) => `<tr><th>${r}</th>${t.cv.map((_, j) => `<td class="num">${hidden && state.pct !== 'n' ? '？' : pctOf(t.m[i][j], t, i, j)}</td>`).join('')}<td class="num"><b>${t.rt[i]}</b></td></tr>`).join('') + `<tr><th>計</th>${t.ct.map((v) => `<td class="num"><b>${v}</b></td>`).join('')}<td class="num"><b>${t.t}</b></td></tr>`;
  const rd = state.pct === 'row' ? `行の割合：「${t.rv[0]}の人のうち、${t.cv[0]}は何 %」のように読む。` : state.pct === 'col' ? `列の割合：「${t.cv[0]}の人のうち、${t.rv[0]}は何 %」のように読む。` : state.pct === 'all' ? '全体の割合：全員の中でその組み合わせは何 %。' : '人数：グループの大きさがちがうと、くらべにくい。';
  $('read').textContent = rd;
  $('count').textContent = `追加した回答：${state.added.length} 人`;
  if (state.ds === 'simpson') {
    const rate = (dep, s) => { const a = SIMP.filter((x) => x.sex === s && (dep === 'all' || x.dept === dep)); return (a.filter((x) => x.res === '合格').length / a.length) * 100; };
    $('simp').innerHTML = `全体の合格率：A 高校 <b id="s1"></b>／B 高校 <b id="s2"></b><br>工学部：A ${rate('工学部', 'A 高校').toFixed(0)}%／B ${rate('工学部', 'B 高校').toFixed(0)}%<br>文学部：A ${rate('文学部', 'A 高校').toFixed(0)}%／B ${rate('文学部', 'B 高校').toFixed(0)}%<br><span class="note">どちらの学部でも B が高いのに、全体では A が高い。なぜ？（どの学部を受けた人が多い？）</span>`;
    hideable($('s1'), `${rate('all', 'A 高校').toFixed(0)}%`, hidden); hideable($('s2'), `${rate('all', 'B 高校').toFixed(0)}%`, hidden);
  }
  redraw();
}
function renderForm() { const f = $('form'); f.innerHTML = Object.entries(Q).map(([k, q]) => `<label class="note">${q.name} <select data-k="${k}" aria-label="${q.name}">${q.v.map((v) => `<option>${v}</option>`).join('')}</select></label>`).join(''); }
$('addBtn').addEventListener('click', () => { const o = {}; $('form').querySelectorAll('select').forEach((s) => { o[s.dataset.k] = s.value; }); state.added.push(o); update(); });
$('dsSel').addEventListener('change', (e) => { state.ds = e.target.value; if (state.ds === 'simpson') { state.row = 'sex'; state.col = 'res'; state.pct = 'row'; setPct('row'); } else { state.row = 'phone'; state.col = 'sleep'; } update(); });
$('rowSel').addEventListener('change', (e) => { state.row = e.target.value; update(); });
$('colSel').addEventListener('change', (e) => { state.col = e.target.value; update(); });
const setPct = seg('pctSeg', (v) => { state.pct = v; update(); });
const setDept = seg('deptSeg', (v) => { state.dept = v; update(); });
new ResizeObserver(redraw).observe(cv);
renderForm(); update();
window.Steps.init('cross-tab', (v, { entered }) => {
  if (entered) {
    if (v.ds) { state.ds = v.ds; if (v.ds === 'simpson') { state.row = 'sex'; state.col = 'res'; } else { state.row = 'phone'; state.col = 'sleep'; } }
    if (v.pct) { state.pct = v.pct; setPct(v.pct); }
    if (v.dept) { state.dept = v.dept; setDept(v.dept); }
  }
  lesson.answer = v.answer;
  update();
});
