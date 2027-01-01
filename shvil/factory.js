/* The coach's screens for hundreds of clients: who needs him this morning, the clients table with group work, one client at a glance, and the rules of the autopilot.
   The rules themselves are in pilot.js. Works only with a server that has the autopilot (it sends R). With any other server the app stays as it was. */
(function () {
const $ = i => document.getElementById(i), esc = t => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';'), now = () => Date.now(), { diff, isDone, FEEL, ago } = L;
const DN = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'], COL = { g: 'במסלול', y: 'מחכה לך', r: 'עצור', n: 'לא מתאמן' }, many = (n, a, b) => n == 1 ? a : n + ' ' + b, day = t => new Date(t).getDate() + '.' + (new Date(t).getMonth() + 1), SENT = 'שלחת לו הודעה';
let APP = null, X = {}, mem = new Map(), R = {}, undoS = null, G = null, y0 = 0;
const U = { lvl: 'all', col: 'all', q: '', sort: 'state', sel: new Set(), all: {} };
const S = () => APP.S(), K = () => APP.K(), on = () => !!APP && !!K()?.R && !!K().S, by = id => S().C.find(c => c.id == id);

/* one pass over everybody before a screen is drawn. Who did not change since the last pass is not counted again. */
function calc() {
  R = { ...P.RULES, ...K().R, off: !K().R.on }; const hour = Math.floor(now() / 36e5), s = S(), rule = JSON.stringify(R) + hour + s.lib.length, next = new Map(); X = {};
  for (const c of s.C) { const key = rule + JSON.stringify(c), m = mem.get(c.id), v = m?.key == key ? m : { key, d: P.decide(c, now(), s.lib, R), n: P.numbers(c, now()) }; next.set(c.id, v); X[c.id] = v; } mem = next;
}
const told = c => (c.log || []).some(l => l.by == 'coach' && l.why == SENT && diff(now(), l.at) < 3), waits = c => 'yr'.includes(X[c.id].d.col) && !(X[c.id].d.key == 'quiet' && told(c)), here = c => X[c.id].d.col != 'n', lvl = c => c.prog ? M.LV[c.prog.lvl] : 'תבנית';

/* ---------- undo: takes back only what he did, never a report that came in the meantime ---------- */
const keep = l => undoS = { b: l.map(c => L.copy(c)), a: null };
function done(t) { undoS.a = undoS.b.map(b => L.copy(by(b.id))); APP.toast(t); $('toast').firstChild?.insertAdjacentHTML('beforeend', '<button data-a="fUndo">לבטל</button>'); }
function undo() {
  const o = undoS; undoS = null; $('toast').innerHTML = ''; if (!o?.a) return; let late = 0;
  o.b.forEach((b, i) => {
    const a = o.a[i], c = by(b.id), J = x => JSON.stringify(x ?? null); if (!c) return;
    if (a.weeks.length > b.weeks.length) { if (c.weeks.length != a.weeks.length || c.weeks.at(-1).w.some(x => x.st != 'open')) { late++; return; } c.weeks.pop(); c.weeks.at(-1).w.forEach((x, j) => { const p = b.weeks.at(-1).w[j]; if (p && p.st == 'open' && x.st == 'miss' && !x.at) x.st = 'open'; }); }
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (!['weeks', 'log', 'id'].includes(k) && J(a[k]) != J(b[k])) c[k] = b[k] ?? null; P.note(c, now(), 'coach', 'ביטלת את הפעולה האחרונה');
  }); APP.toast(late ? `בוטל, חוץ מ-${late} שכבר דיווחו על השבוע החדש` : 'בוטל');
}

/* ---------- morning ---------- */
const nm = (c, t) => `<button class="name pic" data-a="fOpen" data-id="${c.id}">${APP.av(c.id, c.name, c.pic)}<b>${esc(c.name)}<span>${esc(t)}</span></b></button>`, b = (a, c, t, k = '', v = '') => `<button class="${k}" data-a="${a}" data-id="${c.id}" data-v="${v}">${t}</button>`;
const GR = { fresh: 'לקוחות חדשים', back: 'חוזרים אחרי עצירה', hard: 'היה להם קשה מדי', jump: 'קפיצה גדולה מדי', few: 'התאמנו פחות מפעמיים', quiet: 'שקטים', level: 'מוכנים לעלות רמה', draft: 'התחלת לשנות להם', tpl: 'מתאמנים לפי תבנית', off: 'הטייס כבוי אצלם' }, EASY = ['few', 'hard', 'jump', 'back', 'off'], ALL = ['few', 'level', 'off'];
function acts(c) {
  const d = X[c.id].d; if (d.act == 'free') return b('fWa', c, 'הודעה') + b('fFreeQ', c, 'לשחרר', 'dk'); if (d.key == 'quiet') return b('fWa', c, 'הודעה', 'dk') + (d.act == 'ok' ? b('fOk', c, 'לשלוח שבוע') : '');
  if (d.act == 'first') return b('fOpen', c, 'לראות ולאשר', 'dk'); if (d.act == 'open') return b('fPlan', c, 'לראות ולאשר', 'dk'); if (d.act == 'ok') return (EASY.includes(d.key) ? b('fEase', c, 'להקל') : '') + b('fOk', c, 'לאשר', 'dk'); return '';
}
function morning() {
  calc(); const C = S().C.filter(c => c.mode != 'end'), red = C.filter(c => X[c.id].d.col == 'r'), yel = C.filter(c => X[c.id].d.col == 'y' && waits(c)), n = red.length + yel.length, rest = C.filter(c => !here(c)).length, sent = C.flatMap(c => (c.log || []).filter(l => l.by == 'auto' && diff(now(), l.at) == 0).map(l => ({ c, l }))), risk = C.filter(c => X[c.id].n.risk == 2 && !waits(c) && !told(c));
  const act = C.filter(c => here(c) && !c.fresh), r4 = act.map(c => X[c.id].n.r4).filter(v => v != null), wk = act.reduce((s, c) => s + L.all(c).slice(-9).filter(o => isDone(o.x) && diff(now(), o.x.at) <= 7).reduce((m, o) => m + o.x.mins, 0), 0);
  const news = act.filter(c => !waits(c)).flatMap(c => L.reports(c).filter(o => !o.x.seen && diff(now(), o.x.at) < 2).map(o => ({ ...o, c }))).sort((p, q) => q.x.at - p.x.at), cut = (k, l, m = 5) => U.all[k] ? l : l.slice(0, m), rest5 = (k, l, m = 5) => l.length > m && !U.all[k] ? `<button class="txt end" data-a="fMore" data-v="${k}">עוד ${l.length - m}</button>` : '';
  const grp = k => { const l = yel.filter(c => X[c.id].d.key == k); return l.length ? `<section class="grp"><header><h3>${GR[k]} (${l.length})</h3>${ALL.includes(k) && l.length > 1 ? `<button data-a="fOkAll" data-v="${k}">לאשר את כולם</button>` : ''}</header><div class="list">${cut(k, l).map(c => `<div class="item">${nm(c, X[c.id].d.why)}<div class="acts">${acts(c)}</div></div>`).join('')}</div>${rest5(k, l)}</section>` : ''; };
  return `<header class="head"><div class="wrap fw"><p>יום ${DN[new Date(now()).getDay()]}, ${day(now())}</p><h1>${n ? `${many(n, 'אחד צריך', 'צריכים')} אותך היום` : 'הכל מטופל. אף אחד לא מחכה לך'}</h1>
  <div class="ftrail">${C.map(c => `<button class="${X[c.id].d.col == 'y' && !waits(c) ? 'g' : X[c.id].d.col}" data-a="fOpen" data-id="${c.id}" tabindex="-1" title="${esc(c.name)}: ${esc(X[c.id].d.why)}" aria-label="${esc(c.name)}"></button>`).join('')}</div>
  <p class="keyd"><span><i style="background:#5f927a"></i><b>${C.length - n - rest}</b> במסלול</span><span><i style="background:var(--gold)"></i><b>${yel.length}</b> מחכים לך</span><span><i style="background:#ef7a64"></i><b>${red.length}</b> עצורים</span><span><i style="border:2px solid #5f7f71"></i><b>${rest}</b> בהפסקה</span></p></div></header>
  <div class="wrap fw">${APP.top()}<div class="cols"><div class="col" style="gap:30px">${red.length ? `<section class="grp"><h2>עצורים. רק אתה משחרר</h2><div class="list">${red.map(c => `<div class="item red">${nm(c, X[c.id].d.why + (told(c) ? '. כתבת לו' : ''))}<div class="acts">${acts(c)}</div></div>`).join('')}</div></section>` : ''}${yel.length ? '<h2>מחכים ללחיצה שלך</h2>' + Object.keys(GR).map(grp).join('') : ''}${n ? '' : `<p class="say2">${R.off ? 'סיימת להיום.' : 'סיימת להיום. הטייס ממשיך לבד.'}</p>`}</div>
  <div class="col" style="gap:30px"><section class="col"><h2>${R.off ? 'הטייס כבוי' : `הטייס שלח הלילה ${many(sent.length, 'שבוע אחד', 'שבועות')}`}</h2>${R.off ? '<p class="soft">כל שבוע מחכה לאישור שלך.</p>' : ''}${sent.length ? `<details><summary>למי, ולמה</summary><div class="list">${sent.map(({ c, l }) => `<div class="item">${nm(c, l.why)}</div>`).join('')}</div></details>` : ''}<button class="end" data-a="fRules">חוקי הטייס</button></section>
  ${risk.length ? `<section class="col"><h2>עוד רגע נעלמים (${risk.length})</h2><p class="soft">עוד לא עצורים, אבל הסימנים שם.</p><div class="list">${cut('risk', risk).map(c => `<div class="item">${nm(c, X[c.id].n.sig.join('. '))}<div class="acts">${b('fWa', c, 'הודעה')}</div></div>`).join('')}</div>${rest5('risk', risk)}</section>` : ''}
  ${news.length ? `<section class="col"><h2>דיווחים חדשים (${news.length})</h2><div class="list">${cut('news', news).map(o => `<div class="item">${nm(o.c, isDone(o.x) ? `${FEEL[o.x.feel].e} ${FEEL[o.x.feel].t}, ${o.x.mins} דקות. ${ago(diff(now(), o.x.at))}${o.x.note ? `. "${o.x.note}"` : ''}` : `לא יצא לו האימון. ${ago(diff(now(), o.x.at))}`)}<div class="acts"><button data-a="cheer" data-id="${o.c.id}" data-w="${o.wi}" data-i="${o.i}">${isDone(o.x) ? 'לפרגן' : 'הודעה'}</button></div></div>`).join('')}</div>${rest5('news', news)}</section>` : ''}
  ${r4.length ? `<section class="col"><h2>כולם ביחד</h2><div class="fourth half"><div><b class="num">${Math.round(r4.reduce((a, v) => a + v, 0) / r4.length)}%</b><span>מהאימונים בוצעו בחודש האחרון</span></div><div><b class="num">${Math.round(wk / 60).toLocaleString('en')}</b><span>שעות אימון בשבוע האחרון</span></div></div></section>` : ''}</div></div></div>`;
}

/* ---------- clients ---------- */
const RK = ['', 'בינוני', 'גבוה'], ORD = { r: 0, y: 1, g: 2, n: 3 };
function listed() {
  const q = U.q.trim(), n = c => X[c.id].n, s = { state: (a, c) => ORD[X[a.id].d.col] - ORD[X[c.id].d.col], risk: (a, c) => n(c).risk - n(a).risk || (n(a).r4 ?? 100) - (n(c).r4 ?? 100), rate: (a, c) => (n(a).r4 ?? 101) - (n(c).r4 ?? 101), long: (a, c) => n(c).long - n(a).long, old: (a, c) => c.weeks.length - a.weeks.length, name: () => 0 }[U.sort];
  return S().C.filter(c => (U.lvl == 'all' || (c.prog ? c.prog.lvl : 'tpl') == U.lvl) && (U.col == 'end' ? c.mode == 'end' : U.col == 'all' ? q || c.mode != 'end' : c.mode != 'end' && (U.col == 'risk' ? n(c).risk == 2 : X[c.id].d.col == U.col)) && c.name.includes(q)).sort((a, c) => s(a, c) || a.name.localeCompare(c.name, 'he'));
}
const spark = n => { const v = n.mins.slice(-8), t = Math.max(60, ...v); return `<div class="spark2" aria-hidden="true">${v.map(m => `<i style="height:${Math.round(m / t * 30)}px"></i>`).join('')}</div>`; };
const rowsH = l => l.map(c => { const { d, n } = X[c.id], o = U.sel.has(c.id); return `<tr class="${o ? 'on' : ''}" data-a="fOpen" data-id="${c.id}"><td data-a="fNo"><label><input type="checkbox" data-c="${c.id}" ${o ? 'checked' : ''} aria-label="לסמן את ${esc(c.name)}"></label></td><td><button class="name" data-a="fOpen" data-id="${c.id}">${esc(c.name)}</button></td><td><span class="pill ${d.col}">${COL[d.col]}</span></td><td>${lvl(c)}</td><td class="num ${n.r4 != null && n.r4 < 50 ? 'low' : ''}">${n.r4 == null ? '' : n.r4 + '%'}</td><td class="fm">${spark(n)}</td><td class="fm num">${n.long || ''}</td><td class="fm ${n.risk == 2 ? 'low' : ''}">${RK[n.risk]}</td><td class="fm">${esc(d.why)}</td></tr>`; }).join('') || '<tr><td colspan="9">אין לקוחות כאלה.</td></tr>';
function clients() {
  calc(); for (const id of U.sel) if (!X[id]) U.sel.delete(id); const o = (v, l) => Object.entries(l).map(([k, t]) => `<option value="${k}" ${v == k ? 'selected' : ''}>${t}</option>`).join('');
  return `<header class="head"><div class="wrap fw"><h1>הלקוחות שלי</h1><p>מסננים, מסמנים, ומשנים לכולם בפעולה אחת.</p></div></header><div class="wrap fw" style="gap:16px"><button class="go" data-a="add">לקוח חדש</button><div class="filters"><label>חיפוש<input id="f-q" type="search" value="${esc(U.q)}" autocomplete="off"></label><label>רמה<select id="f-lvl">${o(U.lvl, { all: 'כל הרמות', ...M.LV, tpl: 'לפי תבנית' })}</select></label><label>מצב<select id="f-col">${o(U.col, { all: 'כולם', ...COL, risk: 'בסיכון לנשירה', end: 'סיימו' })}</select></label><label>סדר<select id="f-sort">${o(U.sort, { state: 'מי שצריך אותי', risk: 'סיכון לנשירה', rate: 'ביצוע נמוך', long: 'ריצה ארוכה', old: 'הוותיקים', name: 'א-ב' })}</select></label></div>
  <p class="soft" id="f-n"></p><table class="ft"><thead><tr><th><input type="checkbox" id="f-all" aria-label="לסמן את כל מי שברשימה"></th><th>שם</th><th>מצב</th><th>רמה</th><th>ביצוע</th><th class="fm">8 שבועות</th><th class="fm">הכי ארוך, דק'</th><th class="fm">סיכון</th><th class="fm">למה</th></tr></thead><tbody id="f-tb"></tbody></table></div>`;
}
function fill() { if (!$('f-tb')) return bar(); const l = listed(); $('f-tb').innerHTML = rowsH(l); $('f-n').textContent = `${many(l.length, 'לקוח אחד', 'לקוחות')} ברשימה. ביצוע = כמה מהאימונים נעשו ב-4 השבועות האחרונים.`; every(l); bar(); }
const every = l => $('f-all').checked = l.length > 0 && l.every(c => U.sel.has(c.id));
function bar() {
  let e = $('f-bar'); if (!e) { e = document.createElement('div'); e.id = 'f-bar'; document.body.append(e); } const n = U.sel.size, o = n && !!$('f-tb'); e.hidden = !o; document.body.classList.toggle('fup', !!o);
  e.innerHTML = o ? `<b role="status">${many(n, 'לקוח אחד מסומן', 'מסומנים')}</b><button data-a="fG" data-v="ease">שבוע קל</button><button data-a="fG" data-v="swap">להחליף</button><button data-a="fG" data-v="rest">חופש</button><button data-a="fG" data-v="pilot">טייס</button><button data-a="fNone">לנקות</button>` : '';
}

/* ---------- one client at a glance ---------- */
function bars(c, n) {
  const v = n.mins.slice(-16), pl = n.plan.slice(-16), N = v.length, W = 520, H = 190, top = Math.max(60, ...pl, ...v), w = (W - 20) / Math.max(N, 6), y = m => 158 - m / top * 130, x = i => W - 10 - (i + 1) * w, first = c.weeks.length - N;
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="דקות אימון בשבוע: ${v.join(', ')}">${v.map((m, i) => `<rect x="${x(i) + 3}" y="${y(pl[i])}" width="${w - 6}" height="${158 - y(pl[i])}" fill="none" stroke="#b5ad99" stroke-dasharray="3 3"/><rect x="${x(i) + 3}" y="${y(m)}" width="${w - 6}" height="${158 - y(m)}" fill="${i == N - 1 ? '#dcc284' : '#2f7d54'}"/>${i == N - 1 || i % Math.ceil(N / 8) == 0 ? `<text x="${x(i) + w / 2}" y="176">${first + i + 1}</text>` : ''}${m ? `<text x="${x(i) + w / 2}" y="${Math.min(y(m), y(pl[i])) - 5}">${m}</text>` : ''}`).join('')}<path d="M8 158H${W - 8}" stroke="#c8bc9c"/></svg>`;
}
const wkL = k => `<ul>${k.w.map(x => `<li><b>${esc(x.t)}</b>, ${x.m} דק'${x.st == 'done' ? ` ${FEEL[x.feel]?.e || ''}` : x.st == 'miss' ? ' <span class="soft">לא יצא</span>' : ''}</li>`).join('')}</ul>`, TS = { 'test-min': 'דקות ברצף', 'test-km': 'ק"מ באותו זמן', 'test-time': 'דקות באותו מרחק' };
function look(c) {
  const { d, n } = X[c.id], k = L.cur(c), nx = c.prog && !c.fresh && !c.draft && d.col != 'n' && d.act != 'free' ? d.o || P.next(c, now(), S().lib) : null, tk = n.tests.at(-1)?.k, ts = n.tests.filter(t => t.k == tk), auto = !!c.auto;
  return `<div class="cols"><div class="col" style="gap:30px"><section class="say2"><p><span class="pill ${d.col}">${COL[d.col]}</span></p><h2>${esc(d.why)}</h2>${d.key == 'word' ? '<p>מילה כזאת עוצרת תמיד, גם אם הוא סימן שהיה טוב. לפני שמשחררים: לדבר איתו, ולשלוח לרופא.</p>' : ''}${d.col == 'g' ? `<p class="soft">${d.act == 'send' ? 'השבוע הבא יוצא הלילה לבד.' : !c.prog ? 'כשיסיים את השבוע, הבא יחכה לאישור שלך.' : auto && !R.off ? 'כשיסיים את השבוע, הטייס יחליט לפי מה שקרה.' : 'כשיסיים את השבוע, הבא יחכה לאישור שלך.'}</p>` : ''}${c.plan && (c.plan.ease || c.plan.swap) ? `<p><b>ביקשת לשבוע הבא:</b> ${esc([c.plan.ease && 'שבוע קל', c.plan.swap?.to].filter(Boolean).join(', '))}</p>` : ''}<div class="row">${d.act == 'first' ? b('fFirst', c, 'לאשר את השבוע הראשון', 'dk') : acts(c)}</div></section>
  <section class="col"><h2>דקות אימון בשבוע</h2>${bars(c, n)}<p class="soft">המסגרת המקווקוות היא התוכנית. הזהב הוא השבוע הנוכחי.</p></section>
  <section class="vs"><div><h3>${c.fresh ? 'השבוע הראשון' : 'השבוע'}</h3>${wkL(k)}</div>${nx ? `<div><h3>השבוע הבא</h3>${wkL(nx.week)}</div>` : ''}</section></div>
  <div class="col" style="gap:30px"><section class="fourth half"><div><b class="num">${n.r4 == null ? '-' : n.r4 + '%'}</b><span>ביצוע בחודש${n.before != null ? `. לפני זה ${n.before}%` : ''}</span></div><div><b class="num">${n.long || '-'}</b><span>דקות, הריצה הארוכה${n.line.length > 4 && n.long ? `. לפני חודש ${n.line.at(-5)}` : ''}</span></div><div><b>${L.reports(c).length ? ago(diff(now(), L.reports(c)[0].x.at)) : '-'}</b><span>דיווח אחרון</span></div><div><b>${['נמוך', 'בינוני', 'גבוה'][n.risk]}</b><span>סיכון לנשירה${n.sig.length ? ': ' + esc(n.sig.join(', ')) : ''}</span></div></section>
  ${n.feel.length ? `<section class="col tight"><h3>איך הרגיש</h3><p class="feels">${n.feel.map(f => FEEL[f].e).join(' ')}</p><p class="soft">האחרון ראשון</p></section>` : ''}${ts.length ? `<section class="col tight"><h3>טסטים, ${TS[tk] || ''}</h3><p class="num" style="font-size:20px">${ts.slice(-5).map(t => t.v).join(' ← ')}</p></section>` : ''}
  ${c.mode == 'end' ? '' : `<section class="sw"><div><b>טייס אוטומטי</b><p class="soft">${!c.prog ? 'עובד רק עם תוכנית לפי השיטה. היום הוא לפי תבנית' : !auto ? 'כל שבוע מחכה לאישור שלך' : R.off ? 'דולק אצלו, אבל הטייס של כולם כבוי' : 'השבוע הבא יוצא לבד כשהכל תקין'}</p></div><button role="switch" aria-checked="${auto}" aria-label="טייס אוטומטי" data-a="fAuto" data-id="${c.id}"></button></section>`}
  <section class="col tight"><h3>מי החליט, ולמה</h3><div class="logl">${[...(c.log || [])].reverse().slice(0, 7).map(l => `<div><span class="num">${day(l.at)}</span><span><b>${l.by == 'auto' ? 'הטייס' : 'אתה'}.</b> ${esc(l.why)}</span></div>`).join('') || '<p class="soft">עוד אין החלטות.</p>'}</div></section></div></div>`;
}

/* ---------- rules ---------- */
function rules() {
  calc(); const s = (id, l, u) => `<select id="f-r-${id}" aria-label="${u}" class="inl">${[...new Set([...l, R[id]])].sort((a, c) => a - c).map(v => `<option ${R[id] == v ? 'selected' : ''}>${v}</option>`).join('')}</select>`, C = S().C;
  return `<header class="head"><div class="wrap fw"><button class="end" data-a="fHome">חזרה</button><h1>חוקי הטייס</h1><p>חוקים ברורים, בלי ניחושים. אתה משנה, וזה עובד מיד.</p></div></header><div class="wrap fw"><div class="cols"><div class="col" style="gap:28px">
  <section class="lamp"><i style="background:var(--ok)"></i><div class="col tight"><h2>יוצא לבד</h2><p>עשה לפחות ${R.min} אימונים, לא היה קשה מדי, ולא כאב. השבוע הבא יוצא באותו לילה.</p></div></section>
  <section class="lamp"><i style="background:var(--part)"></i><div class="col"><h2>מחכה ללחיצה שלך</h2><ul class="col"><li>לקוח חדש, השבוע הראשון</li><li>השבוע הראשון אחרי עצירה</li><li>פחות מ-${R.min} אימונים בשבוע</li><li>"קשה מדי" לפחות ${s('hard', [1, 2, 3], 'כמה פעמים קשה מדי')} פעמים בשבוע</li><li>${s('quiet', [3, 4, 5, 7], 'ימים בלי דיווח')} ימים בלי דיווח</li><li>הריצה הארוכה הבאה גדולה ביותר מ-${s('jump', [10, 20, 30], 'אחוז קפיצה')}% ממה שרץ בפועל בחודש האחרון</li><li>עלייה לרמת "רץ" או "מתקדם"</li></ul></div></section>
  <section class="lamp"><i style="background:var(--red)"></i><div class="col"><h2>נעצר. רק אתה משחרר</h2><ul class="col"><li>דיווח על כאב</li><li>כתב מילה מסוכנת: חזה, סחרחורת, קוצר נשימה, נקע, נפיחות ועוד. גם אם סימן שהיה טוב</li><li>${s('stop', [10, 14, 21], 'ימים עד עצירה')} ימים בלי סימן חיים</li></ul></div></section></div>
  <div class="col" style="gap:28px"><section class="say2"><div class="sw"><div><h3>הטייס של כולם</h3><p class="soft">${R.off ? 'כבוי. כל שבוע מחכה לך' : 'פועל'}</p></div><button role="switch" aria-checked="${!R.off}" aria-label="הטייס של כולם" data-a="fMaster"></button></div></section><section class="col tight"><h3>לפי החוקים האלה, עכשיו</h3><div class="fourth half"><div><b class="num">${C.filter(waits).length}</b><span>מחכים לך או עצורים</span></div><div><b class="num">${C.filter(c => X[c.id].d.col == 'g').length}</b><span>במסלול</span></div></div></section></div></div></div>`;
}
/* a rule is kept on the server, and the screen shows it only once it is there */
const setR = (o, t) => K().setRules(o).then(() => { APP.render(); APP.toast(t || 'נשמר'); }, () => { APP.render(); APP.toast('לא נשמר. תבדוק אינטרנט ותנסה שוב.'); });

/* ---------- actions. return 1 = the page behind does not need redrawing ---------- */
const XB = '<button class="txt" data-a="x">לסגור</button>', go0 = o => { Object.assign(APP.U, o); scrollTo(0, 0); };
const text = c => ({ pain: `היי ${c.name}, ראיתי שכאב לך באימון. איפה כואב, ומתי זה התחיל? לא רצים עד שנדבר.`, word: `היי ${c.name}, קראתי מה שכתבת. עוצרים לרגע. תתקשר אליי היום, ולא רצים עד שרופא אומר שזה בסדר.` })[X[c.id].d.key] || `היי ${c.name}, לא שמעתי ממך כמה ימים. הכל טוב? פספסת? לא קרה כלום, פשוט ממשיכים לאימון הבא.`;
/* decided again at the moment of the tap: a report may have come in since the screen was drawn */
const fit = c => { const d = P.decide(c, now(), S().lib, R); X[c.id] = { ...X[c.id], d }; return d.act == 'ok' ? d : null; }, moved = () => APP.toast('משהו השתנה אצלו בינתיים. זה המצב העדכני.');
/* what a group change would do, before it is done. The stopped ones and the new ones are never touched. */
function group(v) {
  const l = S().C.filter(c => U.sel.has(c.id)), hit = l.filter(c => c.prog && (v == 'pilot' ? c.mode != 'end' : !['r', 'n'].includes(X[c.id].d.col) && !c.fresh && !(c.draft && v != 'rest'))), to = G?.to || 'ריצה קלה', from = G?.from || 'hard'; G = { v, to, from };
  const can = v != 'swap' ? hit : hit.filter(c => { const o = P.next(c, now(), S().lib); return P.swap(L.copy(o.week), { from, to }, o.prog, S().lib) > 0; }), out = l.length - can.length; G.ids = can.map(c => c.id);
  const T = { ease: ['שבוע קל לכולם', 'השבוע הבא שלהם יהיה קל יותר. אחר כך ממשיכים מאותה נקודה.'], swap: ['להחליף אימון לכולם', 'בשבוע הבא, לפי הרמה והזמן של כל אחד.'], rest: ['שבוע חופש לכולם', 'השבוע הבא מתחיל 7 ימים מאוחר יותר. אף אחד לא ייחשב כנעלם.'], pilot: ['טייס אוטומטי', 'להדליק או לכבות לכל המסומנים.'] }[v], sel = (id, v, o) => `<select id="${id}">${o.map(([k, t]) => `<option value="${k}" ${k == v ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
  APP.show(`<h2>${T[0]}</h2><p>${T[1]}</p>${v == 'swap' ? `<div class="pair"><label>במקום${sel('f-from', from, [['hard', 'אימון האיכות'], ['str', 'חוסן'], ['long', 'הארוך'], ['walk', 'ריצה והליכה']])}</label><label>לשים${sel('f-to', to, ['חוסן', 'ריצה קלה', 'עליות', 'טמפו', 'קצב משתנה', 'אינטרוולים'].map(t => [t, t]))}</label></div>` : ''}<p style="font-size:20px"><b>ישתנה ל-${can.length}.</b>${out ? ` ${out == 1 ? 'אחד לא ישתנה' : out + ' לא ישתנו'}: ${v == 'pilot' ? 'סיימו, או מתאמנים לפי תבנית' : 'עצורים, בהפסקה, חדשים, לפי תבנית, או שכבר התחלת לשנות להם' + (v == 'swap' ? ', או שזה לא מתאים לרמה או לשבוע שלהם' : '')}.` : ''}</p>${v == 'pilot' ? `<div class="row eq"><button data-a="fGo" data-v="1" class="dk" ${can.length ? '' : 'disabled'}>להדליק</button><button data-a="fGo" data-v="0" ${can.length ? '' : 'disabled'}>לכבות</button></div>` : `<button class="go" data-a="fGo" ${can.length ? '' : 'disabled'}>לבצע</button>`}${XB}`);
}
const A = {
  fNo: () => 1, fOpen(e) { y0 = scrollY; go0({ open: e.dataset.id, dtab: 'look' }); }, fPlan(e) { y0 = scrollY; go0({ open: e.dataset.id, dtab: 'plan' }); }, fMore(e) { U.all[e.dataset.v] = 1; }, fRules() { go0({ tab: 'rules', open: null }); }, fHome() { go0({ tab: 'today' }); },
  fOk(e) { const c = by(e.dataset.id), d = fit(c); if (!d) return moved(); keep([c]); P.send(c, d.o, now(), 'coach', 'אישרת. ' + d.why); done(`השבוע של ${c.name} יצא`); },
  fEase(e) { const c = by(e.dataset.id), d = fit(c); if (!d) return moved(); keep([c]); P.send(c, P.next(c, now(), S().lib, true), now(), 'coach', 'הקלת. ' + d.why); done(`שבוע קל יותר יצא ל${c.name}`); },
  fFirst(e) { const c = by(e.dataset.id); keep([c]); c.fresh = false; P.note(c, now(), 'coach', 'אישרת את השבוע הראשון'); done(`${c.name} יוצא לדרך`); },
  fOkAll(e) { const l = S().C.filter(c => X[c.id]?.d.key == e.dataset.v && waits(c) && fit(c)?.key == e.dataset.v); keep(l); l.forEach(c => P.send(c, X[c.id].d.o, now(), 'coach', 'אישרת. ' + X[c.id].d.why)); done(many(l.length, 'שבוע אחד יצא', 'שבועות יצאו')); },
  fFreeQ(e) { const c = by(e.dataset.id); fit(c); const d = X[c.id].d; APP.show(`<h2>לשחרר את ${esc(c.name)}?</h2><p>${esc(d.why)}.</p>${d.key == 'long' ? '' : '<p>רק אחרי שדיברת איתו, וזה עבר.</p>'}${c.prog ? `<button class="go" data-a="fFree" data-id="${c.id}" data-v="soft">להחזיר בעדינות, שבוע קל</button>${d.key == 'word' ? '' : `<button data-a="fFree" data-id="${c.id}" data-v="same">להמשיך כרגיל</button>`}` : `<button class="go" data-a="fFree" data-id="${c.id}" data-v="tpl">לשחרר. השבוע שלו ממשיך</button>`}${XB}`); return 1; },
  fFree(e) { const c = by(e.dataset.id), v = e.dataset.v; keep([c]); if (v == 'tpl') { c.paused = false; c.ok = c.resumed = now(); P.note(c, now(), 'coach', 'שחררת אותו'); } else { c.draft = null; P.free(c, v, now(), S().lib); } APP.D.close(); done(`${c.name} חזר לשביל`); },
  fWa(e) { const c = by(e.dataset.id); fit(c); APP.msg(text(c), c); return 1; },
  fAuto(e) { const c = by(e.dataset.id); if (!c.prog) { APP.toast('קודם בונים לו תוכנית לפי השיטה, בלשונית תוכנית.'); return 1; } keep([c]); c.auto = !c.auto; P.note(c, now(), 'coach', c.auto ? 'הדלקת את הטייס' : 'כיבית את הטייס'); done(c.auto ? 'הטייס דולק אצלו' : 'הטייס כבוי אצלו'); },
  fMaster() { if (!R.off) { setR({ on: false }, 'הטייס כבוי. כל שבוע מחכה לך'); return 1; } const n = S().C.filter(c => c.auto && !c.mode).length; APP.show(`<h2>להדליק את הטייס?</h2><p>מהלילה, שבוע חדש יוצא לבד למי שהכל תקין אצלו, ורק למי שהטייס דולק אצלו. כרגע זה דולק אצל ${n ? many(n, 'לקוח אחד', 'לקוחות') : 'אף אחד. אפשר לסמן לקוחות בטבלה ולהדליק להם'}.</p><button class="go" data-a="fMasterOn">להדליק</button>${XB}`); return 1; },
  fMasterOn() { APP.D.close(); setR({ on: true }, 'הטייס פועל'); return 1; }, fNone() { U.sel.clear(); fill(); return 1; }, fG(e) { group(e.dataset.v); return 1; }, fUndo() { undo(); },
  fGo(e) { const v = G.v, l = G.ids.map(by).filter(Boolean), w = e.dataset.v == '1'; keep(l); l.forEach(c => { if (v == 'pilot') c.auto = w; else if (v == 'rest') c.rest = L.add(Math.max(L.nextStart(c, now()), c.rest || 0), 7); else c.plan = { ...(c.plan || {}), ...(v == 'ease' ? { ease: true } : { swap: { from: G.from, to: G.to } }) }; P.note(c, now(), 'coach', { ease: 'ביקשת שבוע קל', swap: `ביקשת ${G.to} בשבוע הבא`, rest: 'נתת שבוע חופש', pilot: w ? 'הדלקת את הטייס' : 'כיבית את הטייס' }[v]); }); U.sel.clear(); APP.D.close(); done(`בוצע ל-${l.length}`); }
};
document.addEventListener('input', e => { if (e.target.id == 'f-q') { U.q = e.target.value; fill(); } });
document.addEventListener('change', e => {
  const t = e.target, i = t.id; if (t.dataset.c) { t.checked ? U.sel.add(t.dataset.c) : U.sel.delete(t.dataset.c); t.closest('tr').classList.toggle('on', t.checked); every(listed()); bar(); } else if (i == 'f-all') { listed().forEach(c => t.checked ? U.sel.add(c.id) : U.sel.delete(c.id)); fill(); }
  else if (['f-lvl', 'f-col', 'f-sort'].includes(i)) { U[i.slice(2)] = t.value; fill(); } else if (i == 'f-from' || i == 'f-to') { G[i.slice(2)] = t.value; group('swap'); } else if (i.startsWith('f-r-')) { t.blur(); setR({ [i.slice(4)]: +t.value }); }
});

window.FACTORY = {
  on, U, calc, look: c => { calc(); return look(c); }, view: tab => (y0 = 0, {  today: morning, table: clients, rules })[tab]?.(), fill,
  /* the next week he sees in the plan is the one the pilot would send, with what he asked for the group */
  next: c => ({ ...P.next(c, now(), S().lib), tw: c.tw }), waiting: c => !!X[c.id] && ['y', 'r'].includes(X[c.id].d.col),
  /* he approved from the plan tab, or wrote to a client: kept like every other decision */
  sent(c) { Object.assign(c, { plan: null, back: false, rest: null }); P.note(c, now(), 'coach', 'אישרת את השבוע, מתוך התוכנית'); }, wrote(c) { if (!told(c)) P.note(c, now(), 'coach', SENT); },
  born: (c, run) => Object.assign(c, { fresh: true, auto: !!c.prog, run0: run || 0 }),
  back() { const y = y0; y0 = 0; if (y) setTimeout(() => scrollTo(0, y), 0); }, clear() { U.sel.clear(); mem.clear(); undoS = null; },
  init(app, acts) { APP = app; Object.assign(acts, A); }
};
})();
