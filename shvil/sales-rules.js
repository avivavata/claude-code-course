/* The sales rules: what happens to a lead, when to come back to him, who is next, and the numbers. No screens here. Checked in test-sales.cjs.
   One rule above all: an open lead always has a next step and a time (next). Times are in Israel, because the leads are there and Aviv is not.
   Lead = { id, name, phone, ig, mail, src, block, at, st, next: { k, at }, tries, t0, step, f0, round, a: { answers }, log: [{ at, k, ... }], won, pay, dnc } */
(function (root) {
  const ST = { new: 'חדש', try: 'מנסה להשיג', set: 'נקבעה שיחה', think: 'מתלבט', won: 'סגר', later: 'לא עכשיו', no: 'לא רלוונטי' }, OPEN = ['new', 'try', 'set', 'think', 'later'];
  const WHY = ['מחיר', 'אין זמן', 'צריך להתייעץ', 'רוצה לחשוב', 'בריאות או פציעה', 'מתאמן במקום אחר', 'לא מתאים לליווי', 'גיל לא מתאים', 'בעיית שפה', 'טלפון תקול', 'אחר'], ENDW = ['מחיר', 'אין זמן', 'השיג את המטרה', 'בריאות או פציעה', 'לא היה מרוצה', 'הפסיק לענות', 'אחר'], HOW = ['ביט', 'העברה', 'אשראי', 'מזומן'], HEAT = { 3: 'חם', 2: 'פושר', 1: 'קר' };
  const SRC = ['אינסטגרם', 'דף הנחיתה', 'וואטסאפ', 'פייסבוק', 'המלצה', 'פנייה שלי', 'אחר'];
  /* stuck = days in one stage, and then he is marked. try = days since the first call, for every call he did not answer. fu = days since the talk, when he is thinking. back = days until "not now" comes back. long = the same, for who never answered */
  const RULES = { try: [1, 2, 4, 7, 10, 14, 21, 30, 45], fu: [1, 3, 7], back: 30, long: 60, hour: 16.5, price: 350, stuck: { new: 1, try: 50, set: 10, think: 14 } };
  const MUTE = 'לא ענה', H = 36e5, DAY = 24 * H, TZ = 'Asia/Jerusalem', F = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  /* the clock of a phone is slow at this, and every number asks for the same moments again and again */
  const MEM = new Map(), il = t => { let x = MEM.get(t = +t); if (!x) { if (MEM.size > 3e4) MEM.clear(); MEM.set(t, x = ilOf(t)); } return x; };
  function ilOf(t) { const p = Object.fromEntries(F.formatToParts(t).map(x => [x.type, x.value])), day = `${p.year}-${p.month}-${p.day}`; return { day, h: +p.hour + p.minute / 60, hm: `${p.hour}:${p.minute}`, dow: new Date(day + 'T12:00:00Z').getUTCDay(), wall: Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) }; }
  const plus = (day, n) => new Date(Date.parse(day + 'T12:00:00Z') + n * DAY).toISOString().slice(0, 10), gap = (a, b) => Math.round((Date.parse(b + 'T12:00:00Z') - Date.parse(a + 'T12:00:00Z')) / DAY);
  /* the moment it is that hour in Israel, in summer and in winter */
  function at(day, h) { const want = Date.parse(day + 'T00:00:00Z') + Math.round(h * 60) * 6e4; let t = want - 2 * H; for (let i = 0; i < 2; i++) t += want - il(t).wall; return t; }
  /* nobody is called on Saturday, and on Friday only before noon */
  function slot(day, h) { const d = new Date(day + 'T12:00:00Z').getUTCDay(); return d == 6 ? at(plus(day, 1), h) : at(day, d == 5 ? Math.min(h, 11) : h); }
  const ahead = (base, n, now, R) => { const a = plus(base, n), b = plus(il(now).day, 1); return slot(a > b ? a : b, R.hour); };
  const log = (l, now, k, o) => { l.log.push({ at: now, k, ...o }); return l; }, open = l => OPEN.includes(l.st);

  function add(o, now) {
    const l = { id: o.id, name: String(o.name || '').trim(), phone: o.phone || '', ig: o.ig || '', mail: '', src: o.src || 'אחר', block: o.block || '', at: now, st: 'new', next: { k: 'call', at: now }, tries: 0, step: 0, round: 0, a: {}, log: [] }; return log(l, now, 'in');
  }
  /* the same person twice: one lead. 052-123, +97252123 and 97252123 are the same phone */
  const tel = p => { const d = String(p || '').replace(/\D/g, '').replace(/^00/, ''); return d.startsWith('972') ? d.slice(3).replace(/^0/, '') : d.replace(/^0/, ''); }, twin = (L, o) => L.find(l => tel(o.phone).length > 6 && tel(l.phone) == tel(o.phone) || o.ig && l.ig && l.ig.toLowerCase() == o.ig.toLowerCase());

  function noAnswer(l, now, R = RULES) {
    const met = l.st == 'set', think = l.st == 'think'; if (!think && (l.st == 'later' || !l.t0)) { l.tries = 0; l.t0 = il(now).day; } l.tries++; log(l, now, met ? 'noshow' : 'noans', { key: 'na' + Math.min(10, l.tries) });
    if (think) return follow(l, now, R); l.st = 'try';
    const n = R.try[l.tries - 1], i = il(now); if (n == null) { l.next = { k: 'last', at: ahead(l.t0, 0, now, R) }; return l; }
    /* again the same day, only when there is still a good hour left */
    let t = n ? 0 : i.dow == 6 ? 0 : i.dow == 5 ? (i.h <= 9 ? at(i.day, 11.5) : 0) : i.h <= R.hour - 2 ? at(i.day, R.hour) : i.h <= 17.5 ? now + 3 * H : 0;
    l.next = { k: 'call', at: t || ahead(l.t0, n, now, R) }; return l;
  }
  function meet(l, t, now) { l.st = 'set'; l.next = { k: 'meet', at: t }; return log(l, now, 'set', { for: t }); }
  /* he is thinking, and Aviv wrote or called. Nothing decided: the next one in line */
  function follow(l, now, R = RULES) { l.step++; const n = R.fu[l.step]; l.next = n == null ? { k: 'last', at: ahead(il(now).day, 1, now, R) } : { k: 'fu', at: ahead(l.f0, n, now, R) }; return l; }
  /* a message went out. Only for somebody who is thinking, or as the last one, it also moves him on */
  function sent(l, now, R = RULES, key = '') {
    log(l, now, 'msg', { key }); if (l.next?.k == 'last') return ++l.round > 1 ? close(l, now, 'no', l.st == 'think' && l.why || 'לא ענה') : wait(l, now, null, R, l.st == 'think' && l.why || 'לא ענה');
    if (l.st == 'think' && l.next.at <= now + 12 * H) return follow(l, now, R); return l;
  }
  const wait = (l, now, t, R, why) => { l.st = 'later'; l.why = why; l.step = 0; l.next = { k: 'back', at: t || slot(plus(il(now).day, why == MUTE ? R.long : R.back), R.hour) }; delete l.a.med; return log(l, now, 'later', { why }); };
  const close = (l, now, k, why) => { l.st = 'no'; l.why = why; l.next = null; delete l.a.med; return log(l, now, 'no', { why }); };
  /* how a talk ended. o = { price: he heard the price, why, at: a time they agreed on } */
  function result(l, r, now, o = {}, R = RULES) {
    log(l, now, 'talk', { r, price: !!o.price || r == 'won', why: o.why || '' }); l.tries = 0; l.t0 = null;
    if (r == 'later') return wait(l, now, o.at, R, o.why); if (r == 'no') return close(l, now, 'no', o.why);
    if (r == 'think') { l.st = 'think'; l.why = o.why; l.step = 0; l.f0 = il(now).day; l.next = { k: 'fu', at: o.at || ahead(l.f0, R.fu[0], now, R) }; return l; }
    l.st = 'won'; l.next = null; l.why = ''; l.won = { at: now, v: 2, steps: {} }; return log(l, now, 'won', { sum: R.price });
  }
  /* ---------- the statuses Aviv works with, his names and his order. They are read from what is already kept, so a status and a next step never disagree ---------- */
  const STAT = { new: 'חדש', no: 'לא רלוונטי', talk: 'שיחת המשך', won: 'סגירה', ...Object.fromEntries(Array.from({ length: 10 }, (_, i) => ['na' + (i + 1), 'אין מענה-' + (i + 1)])), phone: 'טלפון תקול', long: 'אמ-זמן ממושך', lang: 'בעיית שפה', dup: 'ליד כפול', age: 'גיל לא מתאים' }, GROUP = { new: 'חדש', na: 'אין מענה', talk: 'שיחת המשך', long: 'אמ-זמן ממושך', won: 'סגירה', no: 'לא רלוונטי' };
  const downAs = why => ['phone', 'lang', 'dup', 'age'].find(k => STAT[k] == why) || 'no', grp = s => /^na\d/.test(s) ? 'na' : ['phone', 'lang', 'dup', 'age'].includes(s) ? 'no' : s;
  function stat(l) {
    if (l.st == 'won' || l.st == 'new') return l.st; if (l.st == 'no') return downAs(l.why); if (l.st == 'later') return l.why == MUTE ? 'long' : 'talk'; if (l.st == 'set') return 'talk'; if (l.tries) return 'na' + Math.min(10, l.tries); if (l.st == 'think') return 'talk';
    for (let i = l.log.length; i--;) { const k = l.log[i].k; if (k == 'in' || k == 'open') return 'new'; if (k == 'msg' || k == 'talk') return 'talk'; } return 'new';
  }
  /* he changed it by hand, with no call. o = { at, why }. One more "no answer" is a real call, and is counted as one */
  function setStat(l, s, now, o = {}, R = RULES) {
    if (!STAT[s] || l.dnc || l.pay || stat(l) == s && s != 'talk') return l; const d = il(now).day, n = +(/^na(\d+)$/.exec(s) || [])[1] || 0; if (s == 'won') return result(l, 'won', now, {}, R);
    if (n && open(l) && n == (l.st == 'think' || l.st != 'later' && l.t0 ? l.tries : 0) + 1) return noAnswer(l, now, R); delete l.won; log(l, now, 'stat', { r: s, ...(o.why ? { why: o.why } : {}) });
    if (n) {
      l.tries = n; if (l.st == 'think') { if (l.next.at <= now) l.next = { ...l.next, at: ahead(d, 1, now, R) }; return l; }
      l.st = 'try'; l.step = 0; l.t0 = plus(d, -((n > 1 && R.try[n - 2]) || 0)); const x = R.try[n - 1]; l.next = x == null ? { k: 'last', at: ahead(d, 1, now, R) } : { k: 'call', at: ahead(l.t0, x, now, R) }; return l;
    }
    l.tries = 0; l.t0 = null; l.step = 0;
    if (s == 'new') { l.st = 'new'; l.why = ''; l.next = { k: 'call', at: now }; } else if (s == 'talk') { l.st = 'think'; l.why = o.why || (l.why == MUTE || downAs(l.why) != 'no' ? '' : l.why || ''); l.f0 = d; l.next = { k: 'fu', at: o.at || ahead(d, R.fu[0], now, R) }; } else if (s == 'long') { l.st = 'later'; l.why = MUTE; l.next = { k: 'back', at: slot(plus(d, R.long), R.hour) }; delete l.a.med; } else { l.st = 'no'; l.why = s == 'no' ? o.why || 'אחר' : STAT[s]; l.next = null; delete l.a.med; } return l;
  }
  /* every status he went through, and when */
  function moves(l) {
    const out = []; let c = 0; for (const x of l.log) {
      let s = ''; if (x.k == 'in' || x.k == 'open') { s = 'new'; c = 0; } else if (x.k == 'noans' || x.k == 'noshow') { c = +String(x.key || '').slice(2) || c + 1; s = 'na' + Math.min(10, c); } else if (x.k == 'set') s = 'talk'; else if (x.k == 'talk') { c = 0; s = x.r == 'won' ? 'won' : x.r == 'no' ? '' : 'talk'; } else if (x.k == 'stat') { s = x.r; c = +(/^na(\d+)$/.exec(s) || [])[1] || 0; } else if (x.k == 'later') { c = 0; s = x.why == MUTE ? 'long' : 'talk'; } else if (x.k == 'no') s = downAs(x.why);
      if (STAT[s] && out[out.length - 1]?.s != s) out.push({ at: x.at, s });
    } return out;
  }
  /* closing. Who closed before the longer list (no v) stays with the four steps he had */
  const STEPS = ['pay', 'date', 'doc', 'hi', 'contact', 'receipt', 'client'], OLD = ['pay', 'doc', 'hi', 'client'], stepsOf = l => l.won?.v ? STEPS : OLD, left = l => l.st == 'won' ? stepsOf(l).filter(s => !l.won.steps[s]) : [];
  function step(l, s, now, o = {}, R = RULES) { l.won.steps[s] = now; if (s == 'pay' && !l.pay) { l.pay = { start: il(now).day, price: [{ from: il(now).day, sum: o.price || o.sum || R.price }], pays: [], pause: [] }; paid(l, now, R, o); } return l; }

  /* ---------- the book of payments. pay = { start, price: [{ from, sum }], pays: [{ i, at, sum, how }], pause: [{ from, to }], end, why }
     i = the month it pays for, 0 is the first. A refund is a minus. how 'waive' = Aviv gave up on the rest. ---------- */
  function book(l, R = RULES) {
    const p = l.pay; if (!p || p.pays) return p; /* from the days there was only a count: what was written down comes in, a month with no record has no date (at 0), nothing is made up */
    const old = l.log.filter(x => x.k == 'paid'), sum = old.length ? old[old.length - 1].sum : R.price, n = p.n || 0, miss = Math.max(0, n - old.length); p.price = [{ from: p.start, sum }]; p.pays = Array.from({ length: n }, (_, i) => i < miss ? { i, at: 0, sum, how: '' } : { i, at: old[old.length - n + i].at, sum: old[old.length - n + i].sum, how: '' }); p.pause = []; delete p.n; return p;
  }
  /* month by month from the day he started. 31 falls back to the last day of a short month. A freeze pushes everything after it */
  const monthOn = (day, n) => { const [y, m, d] = day.split('-').map(Number), e = new Date(Date.UTC(y, m + n, 0)).getUTCDate(); return new Date(Date.UTC(y, m - 1 + n, Math.min(d, e), 12)).toISOString().slice(0, 10); };
  const FAR = '9999-12-31';
  function due(l, i) { const p = book(l); let d = monthOn(p.start, i); for (const z of p.pause) if (z.from <= d) { if (!z.to) return FAR; d = plus(d, gap(z.from, z.to)); } return d; }
  const priceOn = (l, day) => { const p = book(l); return (p.price.filter(x => x.from <= day).pop() || p.price[0]).sum; }, got = (l, i) => book(l).pays.filter(x => x.i == i && x.sum > 0).reduce((s, x) => s + x.sum, 0);
  const settled = (l, i) => book(l).pays.some(x => x.i == i && x.how == 'waive') || got(l, i) >= priceOn(l, due(l, i)), cur = l => { let i = 0; while (i < 600 && settled(l, i)) i++; return i; }, dueOf = l => due(l, cur(l));
  const frozen = (l, day) => book(l).pause.some(z => z.from <= day && (!z.to || z.to > day)), ended = (l, day) => !!l.pay.end && l.pay.end <= day;
  /* o = { sum, how, i }. More than one month: the rest goes to the months after it */
  function paid(l, now, R = RULES, o = {}) {
    const p = book(l, R); let i = o.i ?? cur(l), need = () => Math.max(0, priceOn(l, due(l, i)) - got(l, i)), rest = o.sum ?? need(); const sum = rest;
    for (let k = 0; rest > 0 && k < 60; k++) { const x = Math.min(rest, need()); if (x) { p.pays.push({ i, at: now, sum: x, how: o.how || '' }); rest -= x; } if (rest > 0) i++; } return log(l, now, 'paid', { sum, how: o.how || '' });
  }
  function waive(l, now, i = cur(l)) { book(l).pays.push({ i, at: now, sum: 0, how: 'waive' }); return log(l, now, 'waive'); }
  function refund(l, now, sum) { const p = book(l), last = p.pays.filter(x => x.sum > 0).pop(); p.pays.push({ i: last ? last.i : 0, at: now, sum: -Math.abs(sum), how: 'refund' }); return log(l, now, 'refund', { sum }); }
  function freeze(l, now, to) { const p = book(l), d = il(now).day; p.pause.push(to ? { from: d, to } : { from: d }); return log(l, now, 'pause', to ? { for: at(to, 9) } : {}); }
  function thaw(l, now) { const p = book(l), d = il(now).day, z = p.pause.find(z => z.from <= d && (!z.to || z.to > d)); if (z) { if (z.from == d) p.pause.splice(p.pause.indexOf(z), 1); else z.to = d; } return log(l, now, 'thaw'); }
  /* from the next month he still has to pay. What was already paid does not change */
  function reprice(l, now, sum) { const p = book(l), d0 = dueOf(l), from = d0 == FAR ? il(now).day : d0; p.price = p.price.filter(x => x.from < from); p.price.push({ from: p.price.length ? from : p.start, sum }); return log(l, now, 'price', { sum }); }
  const stop = (l, now, why = '') => { book(l); l.pay.end = il(now).day; if (why) l.pay.why = why; return log(l, now, 'end', { why }); }, owes = (l, now) => { if (!l.pay || l.pay.end) return false; const d = il(now).day; return !frozen(l, d) && dueOf(l) <= d; };
  /* one line in the report. s: late, soon (a week ahead), ok, pause, end */
  function sub(l, now) {
    const p = book(l), d = il(now).day, i = cur(l), next = due(l, i), ps = p.pays.filter(x => x.sum), total = ps.reduce((s, x) => s + x.sum, 0), end = ended(l, d); let debt = 0, from = '';
    if (!end && !frozen(l, d)) for (let k = i; k < i + 60 && due(l, k) <= d; k++) if (!settled(l, k)) { debt += priceOn(l, due(l, k)) - got(l, k); from ||= due(l, k); }
    return { l, s: end ? 'end' : frozen(l, d) ? 'pause' : debt ? 'late' : gap(d, next) <= 7 ? 'soon' : 'ok', next, debt, days: from ? gap(from, d) : 0, price: priceOn(l, d), total, months: Math.max(0, gap(p.start, end ? p.end : d)) / 30.44, part: !!got(l, i) };
  }
  /* what happened with him in one calendar month ('2027-01') */
  function cell(l, ym, now) {
    const p = book(l), d = il(now).day, a = ym + '-01', z = monthOn(a, 1); if (p.start >= z) return null; let hit = null;
    for (let i = 0; i < 600; i++) { const x = due(l, i); if (x >= z) break; if (x < a) continue; if (p.end && x >= p.end && !got(l, i)) break; hit = { i, due: x, got: got(l, i), price: priceOn(l, x), s: settled(l, i) ? 'paid' : got(l, i) ? 'part' : x <= d ? 'late' : 'next' }; if (hit.s != 'paid') break; }
    if (hit) return hit; if (p.pause.some(q => q.from < z && (!q.to || q.to > a))) return { s: 'pause' }; return p.end && p.end < z ? { s: 'end' } : null;
  }
  const payers = L => L.filter(l => l.pay), liveOn = (l, day) => l.pay && book(l).start <= day && !ended(l, day) && !frozen(l, day), mrrOn = (L, day) => L.filter(l => liveOn(l, day)).reduce((s, l) => s + priceOn(l, day), 0), cash = (l, from, to) => l.pay ? book(l).pays.filter(x => x.at >= from && x.at < to).reduce((s, x) => s + x.sum, 0) : 0;
  function subs(L, now) {
    const rows = payers(L).map(l => sub(l, now)), d = il(now).day, ym = d.slice(0, 7), on = rows.filter(r => r.s != 'end' && r.s != 'pause'), late = rows.filter(r => r.s == 'late'); let want = 0, have = 0;
    for (const { l } of rows) { const c = cell(l, ym, now); if (c?.price) { want += c.price; have += Math.min(c.got, c.price); } } const G = { late: 0, soon: 1, ok: 2, pause: 3, end: 4 };
    return { rows: rows.sort((a, b) => G[a.s] - G[b.s] || b.days - a.days || (a.next < b.next ? -1 : 1)), active: on.length, paused: rows.filter(r => r.s == 'pause').length, mrr: on.reduce((s, r) => s + r.price, 0), late: late.length, debt: late.reduce((s, r) => s + r.debt, 0), want, have };
  }
  /* he asked not to be contacted. Everything stops, for good */
  function never(l, now) { close(l, now, 'no', 'ביקש לא לפנות'); l.dnc = true; return l; }
  function reopen(l, now) { if (l.dnc) return l; l.st = 'try'; l.tries = 0; l.t0 = null; l.step = 0; l.next = { k: 'call', at: now }; return log(l, now, 'open'); }

  /* everybody who needs him today, in order. g: now or later today */
  const P = { meet: 0, new: 1, setup: 2, fu: 3, call: 4, last: 5, back: 6, pay: 7 };
  function queue(L, now) {
    const day = il(now).day, out = []; for (const l of L) {
      if (l.dnc) continue; const w = left(l); /* only the page is missing: it waits for his questionnaire, not for Aviv */ if (w.length) out.push({ l, k: 'setup', at: l.won.at, g: w.length == 1 && w[0] == 'client' ? 'hold' : 'now' }); else if (owes(l, now)) out.push({ l, k: 'pay', at: at(dueOf(l), 9), g: 'now' });
      if (!l.next || !open(l) || il(l.next.at).day > day) continue; const k = l.st == 'new' ? 'new' : l.next.k; out.push({ l, k, at: l.next.at, g: l.next.at <= now + (k == 'meet' ? H / 6 : 0) ? 'now' : 'today' });
    }
    const G = { now: 0, today: 1, hold: 2 }; return out.sort((a, b) => G[a.g] - G[b.g] || (a.g == 'now' ? P[a.k] - P[b.k] : 0) || (a.k == 'new' ? b.at - a.at : a.at - b.at));
  }
  /* day by day: who waits for him, and who pays. What is late waits today */
  function agenda(L, now, n = 14) {
    const d0 = il(now).day, out = Array.from({ length: n }, (_, i) => ({ day: plus(d0, i), L: [] })), put = (d, x) => { const i = Math.max(0, gap(d0, d)); if (i < n) out[i].L.push(x); };
    for (const l of L) { if (l.dnc) continue; if (open(l) && l.next) put(il(l.next.at).day, { l, k: l.st == 'new' ? 'new' : l.next.k, at: l.next.at }); else if (l.pay && !l.pay.end) { const d = dueOf(l); if (d != FAR && !(d <= d0 && frozen(l, d0))) put(d, { l, k: 'pay', at: at(d, 9) }); } }
    out.forEach(x => x.L.sort((a, b) => a.at - b.at)); return out;
  }
  /* meetings that need a reminder: a day before, and an hour before */
  const reminders = (L, now) => L.filter(l => !l.dnc && l.st == 'set' && l.next.at > now).flatMap(l => { const m = l.next.at, from = Math.max(...l.log.filter(x => x.k == 'set').map(x => x.at)), has = k => l.log.some(x => x.k == 'msg' && x.key == k && x.at >= from); return m - now <= 75 * 6e4 ? (has('hour') ? [] : [{ l, key: 'hour' }]) : gap(il(now).day, il(m).day) == 1 && il(now).h >= 10 ? (has('day') ? [] : [{ l, key: 'day' }]) : []; });

  const pct = (a, b) => b ? Math.round(a / b * 100) : null, avg = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length * 10) / 10 : null;
  /* from = the first moment, to = the first moment after. Rates follow the people, not the events, so they never pass 100% */
  function numbers(L, from, to, R = RULES) {
    const ALL = L, inn = x => x.at >= from && x.at < to; L = ALL.filter(l => !l.won?.x && stat(l) != 'dup'); const ev = L.flatMap(l => l.log.filter(inn).map(x => ({ ...x, l }))), of = k => ev.filter(x => x.k == k), first = (l, f) => l.log.find(f), ppl = f => L.filter(l => { const x = first(l, f); return x && inn(x); });
    const came = L.filter(inn), talked = ppl(x => x.k == 'talk'), heard = ppl(x => x.k == 'talk' && x.price), isWon = l => !!l.won, won = L.filter(l => l.won && inn(l.won)), no = of('talk').filter(x => x.r != 'won'), why = {};
    no.forEach(x => { if (x.why) why[x.why] = (why[x.why] || 0) + 1; }); const src = SRC.map(s => { const a = came.filter(l => l.src == s); return { s, n: a.length, won: a.filter(isWon).length }; }).filter(x => x.n).sort((a, b) => b.won - a.won || b.n - a.n);
    const quick = came.map(l => first(l, x => ['noans', 'talk', 'msg'].includes(x.k))).map((x, i) => x && (x.at - came[i].at) / 6e4).filter(x => x != null).sort((a, b) => a - b);
    return { leads: came.length, dials: of('noans').length + of('noshow').length + of('talk').length, talks: of('talk').length, offers: of('talk').filter(x => x.price).length, won: won.length, refused: no.filter(x => x.r != 'think').length, thinking: no.filter(x => x.r == 'think').length, noshow: of('noshow').length, set: of('set').length,
      money: ALL.reduce((s, l) => s + cash(l, from, to), 0), why: Object.entries(why).sort((a, b) => b[1] - a[1]), src,
      funnel: [came.length, came.filter(l => first(l, x => x.k == 'talk')).length, came.filter(l => first(l, x => x.k == 'talk' && x.price)).length, came.filter(isWon).length],
      close: pct(talked.filter(isWon).length, talked.length), closeOffer: pct(heard.filter(isWon).length, heard.length), talked: talked.length,
      days: avg(won.map(l => (l.won.at - l.at) / DAY)), fus: avg(won.map(l => { const t = first(l, x => x.k == 'talk'); return l.log.filter(x => x.at > t.at && x.at < l.won.at && ['msg', 'talk', 'noans'].includes(x.k)).length; })), fast: quick.length ? Math.round(quick[quick.length >> 1]) : null };
  }
  const today = now => [at(il(now).day, 0), at(plus(il(now).day, 1), 0)], month = (now, back = 0) => { const [y, m] = il(now).day.split('-').map(Number), f = k => new Date(Date.UTC(y, m - 1 - back + k, 1, 12)).toISOString().slice(0, 10); return [at(f(0), 0), at(f(1), 0)]; };
  /* ---------- lists that run the day ---------- */
  const touched = l => { for (let i = l.log.length; i--;) if (!['later', 'no', 'won', 'end'].includes(l.log[i].k)) return l.log[i].at; return l.at; };
  /* since when he is in the stage he is in */
  function stageAt(l) { let st = '', t = l.at; for (const x of l.log) { const s = x.k == 'in' ? st ? 'try' : 'new' : x.k == 'noans' || x.k == 'noshow' ? st == 'think' ? st : 'try' : x.k == 'set' ? 'set' : x.k == 'stat' ? { new: 'new', na: 'try', talk: 'think', long: 'later', no: 'no' }[grp(x.r)] || st : x.k == 'talk' ? x.r : x.k == 'open' ? 'try' : x.k == 'later' || x.k == 'no' || x.k == 'won' ? x.k : x.k == 'msg' && st == 'new' ? 'try' : st; if (s != st) { st = s; t = x.at; } } return t; }
  const inStage = (l, now) => gap(il(stageAt(l)).day, il(now).day), stuck = (l, now, R = RULES) => open(l) && !l.dnc && l.st in R.stuck && inStage(l, now) > R.stuck[l.st], overdue = (l, now) => open(l) && !l.dnc && l.st != 'new' && il(l.next.at).day < il(now).day, heard = l => l.log.some(x => x.k == 'talk' && x.price);
  const VIEWS = { new: ['לא טופלו', (l) => l.st == 'new'], late: ['באיחור', overdue], offer: ['שמעו מחיר', l => open(l) && heard(l)], stuck: ['תקועים', stuck], week: ['חוזרים השבוע', (l, now) => l.st == 'later' && l.next.at < now + 7 * DAY], hot: ['חמים', l => open(l) && l.heat == 3] };
  /* try, set, think, later: lists he saved before he had his own names */
  const isIn = (l, k) => { const s = stat(l); return k == s || k == 'na' && grp(s) == 'na' || ['try', 'set', 'think', 'later'].includes(k) && l.st == k; }, fits = (l, f, now) => (!f.st?.length || f.st.some(k => isIn(l, k))) && (!f.src?.length || f.src.includes(l.src)) && (!f.heat?.length || f.heat.includes(l.heat || 0)) && (!f.days || l.at >= now - f.days * DAY) && (!f.heard || heard(l));

  /* ---------- the professional numbers. Every number carries its people ---------- */
  const PER = { w: 'שבוע', m: 'חודש', q: 'רבעון', y: 'שנה' };
  function span(per, now, back = 0) { const d = il(now).day, [y, m] = d.split('-').map(Number), f = (Y, M) => new Date(Date.UTC(Y, M - 1, 1, 12)).toISOString().slice(0, 10); if (per == 'w') { const a = plus(d, -il(now).dow - 7 * back); return [a, plus(a, 7)]; } if (per == 'm') return [f(y, m - back), f(y, m - back + 1)]; if (per == 'q') { const q = Math.floor((m - 1) / 3) * 3 + 1 - 3 * back; return [f(y, q), f(y, q + 3)]; } return [f(y - back, 1), f(y - back + 1, 1)]; }
  /* the same number of days, one period before: half a month is never compared to a whole one */
  function spans(per, now, back = 0) { const [a, z] = span(per, now, back), d = plus(il(now).day, 1), to = z < d ? z : d, [pa, pz] = span(per, now, back + 1), n = gap(a, to), full = to == z, pt = full ? pz : plus(pa, n) < pz ? plus(pa, n) : pz; return { a, to, z, pa, pt, n, full, all: gap(a, z) }; }
  function stats(ALL, from, to) {
    const L = ALL.filter(l => !l.won?.x && stat(l) != 'dup'), inn = x => x.at >= from && x.at < to, first = (l, f) => l.log.find(f), T = x => x.k == 'talk', O = x => x.k == 'talk' && x.price, came = L.filter(inn), won = L.filter(l => l.won && inn(l.won)), isWon = l => !!l.won;
    const reach = [() => true, l => first(l, x => ['noans', 'noshow', 'talk', 'msg', 'set', 'stat', 'won'].includes(x.k)), l => first(l, x => x.k == 'set' || x.k == 'talk'), l => first(l, T), l => first(l, O), isWon], funnel = reach.map(f => came.filter(f));
    const talked = L.filter(l => { const x = first(l, T); return x && inn(x); }), offered = L.filter(l => { const x = first(l, O); return x && inn(x); }), ev = L.flatMap(l => l.log.filter(inn).map(x => ({ ...x, l }))), of = (...k) => ev.filter(x => k.includes(x.k)), dials = of('noans', 'noshow', 'talk'), talks = of('talk');
    const wait = came.map(l => { const x = first(l, x => ['noans', 'talk', 'msg', 'set'].includes(x.k)); return x && (x.at - l.at) / 6e4; }).filter(x => x != null).sort((a, b) => a - b), why = {}; of('talk', 'stat', 'no').filter(x => x.r != 'won' && x.why && x.why != MUTE).forEach(x => { const w = why[x.why] ||= { t: x.why, L: new Set() }; w.L.add(x.l); });
    const src = [...new Set(came.map(l => l.src))].map(s => { const a = came.filter(l => l.src == s); return { s, L: a, talked: a.filter(l => first(l, T)).length, won: a.filter(isWon), money: a.reduce((m, l) => m + cash(l, 0, 9e15), 0) }; }).sort((a, b) => b.won.length - a.won.length || b.money - a.money || b.L.length - a.L.length);
    const hours = [[8, 11], [11, 14], [14, 16], [16, 18], [18, 20], [20, 22]].map(([a, b]) => { const x = dials.filter(x => { const h = il(x.at).h; return h >= a && h < b; }); return { a, b, n: x.length, ok: x.filter(T).length }; });
    const pays = ALL.filter(l => cash(l, from, to)), day = il(from).day, end = il(to - 1).day, was = ALL.filter(l => l.pay && book(l).start < day && !ended(l, plus(day, -1))), gone = ALL.filter(l => l.pay?.end && l.pay.end >= day && l.pay.end <= end), lost = {}; gone.forEach(l => { const w = l.pay.why || 'לא נרשמה'; (lost[w] ||= []).push(l); });
    /* which call catches people: the first, the second... Counted again after every talk */
    const att = Array.from({ length: 10 }, (_, i) => ({ i: i + 1, n: 0, ok: 0 })); L.forEach(l => { let c = 0; for (const x of l.log) { if (T(x)) { if (inn(x)) { const a = att[Math.min(9, c)]; a.n++; a.ok++; } c = 0; } else if (x.k == 'noans' || x.k == 'noshow') { if (inn(x)) att[Math.min(9, c)].n++; c++; } else if (x.k == 'open' || x.k == 'in' || x.k == 'later') c = 0; } });
    const mv = {}; L.forEach(l => moves(l).filter(inn).forEach(x => (mv[x.s] ||= new Set()).add(l)));
    /* what moved the monthly income, client by client: together they are exactly the difference between the two ends */
    const d0 = plus(day, -1), br = { in: [], out: [], up: [], down: [], hold: [], back: [] }; payers(ALL).forEach(l => { const b = liveOn(l, d0) ? priceOn(l, d0) : 0, a = liveOn(l, end) ? priceOn(l, end) : 0; if (a == b) return; br[!b ? book(l).start >= day ? 'in' : 'back' : !a ? ended(l, end) ? 'out' : 'hold' : a > b ? 'up' : 'down'].push({ l, d: a - b }); });
    const stay = payers(ALL).map(l => sub(l, to - 1).months), live = ALL.filter(l => liveOn(l, end)), sets = of('set').map(x => x.l).filter((l, i, a) => a.indexOf(l) == i), held = sets.filter(l => l.log.some(x => x.k == 'talk' && x.at > l.log.find(y => y.k == 'set' && inn(y)).at));
    return { money: pays.reduce((s, l) => s + cash(l, from, to), 0), pays, won, came, talked, talkedWon: talked.filter(isWon), offered, offeredWon: offered.filter(isWon), funnel, dials: dials.length, talks: talks.length, offers: talks.filter(x => x.price).length, sets, held, wait: wait.length ? Math.round(wait[wait.length >> 1]) : null, fast: wait.filter(x => x <= 5).length, waits: wait.length,
      days: avg(won.map(l => (l.won.at - l.at) / DAY)), fus: avg(won.map(l => { const t = first(l, T); return l.log.filter(x => x.at > t.at && x.at < l.won.at && ['msg', 'talk', 'noans'].includes(x.k)).length; })), perTalk: talks.length ? Math.round(won.reduce((s, l) => s + (l.pay ? book(l).price[0].sum : 0), 0) / talks.length) : null,
      why: Object.values(why).map(w => ({ t: w.t, L: [...w.L], back: [...w.L].filter(isWon).length })).sort((a, b) => b.L.length - a.L.length), src, hours, att, mv: Object.fromEntries(Object.entries(mv).map(([k, x]) => [k, [...x]])), br, mrr0: mrrOn(ALL, d0), live, mrr: mrrOn(ALL, end), was, gone, goneWas: gone.filter(l => was.includes(l)), lost: Object.entries(lost).sort((a, b) => b[1].length - a[1].length), stay: avg(stay) };
  }
  /* open leads by status, and who of them already heard the price */
  const table = L => ['new', 'na', 'talk', 'long'].map(k => { const a = L.filter(l => open(l) && !l.dnc && grp(stat(l)) == k); return { k, t: GROUP[k], L: a, heard: a.filter(heard) }; });
  /* what the clients he already has should pay in the next days. Nothing is guessed about leads */
  function forecast(L, now, n = 30) {
    const d0 = il(now).day, to = plus(d0, n), rows = []; for (const l of payers(L)) { if (l.pay.end) continue; const r = sub(l, now); if (r.debt) rows.push({ l, day: '', sum: r.debt }); for (let i = cur(l), k = 0; k < 40; i++, k++) { const d = due(l, i); if (d == FAR || d > to) break; if (d > d0 && !settled(l, i)) rows.push({ l, day: d, sum: priceOn(l, d) - got(l, i) }); } }
    return { rows: rows.sort((a, b) => a.day < b.day ? -1 : 1), debt: rows.filter(r => !r.day).reduce((s, r) => s + r.sum, 0), due: rows.filter(r => r.day).reduce((s, r) => s + r.sum, 0) };
  }
  /* ok = nothing is forgotten */
  const ok = l => open(l) ? !!l.next && Number.isFinite(l.next.at) : !l.next;
  const api = { STAT, GROUP, MUTE, stat, grp, setStat, moves, agenda, table, forecast, ST, OPEN, WHY, SRC, RULES, STEPS, stepsOf, ENDW, HOW, HEAT, PER, VIEWS, FAR, il, at, plus, gap, slot, add, tel, twin, noAnswer, meet, sent, result, close, step, left, paid, waive, refund, freeze, thaw, reprice, stop, owes, due, dueOf, book, priceOn, got, cur, settled, sub, subs, cell, monthOn, mrrOn, liveOn, cash, touched, stageAt, inStage, stuck, overdue, heard, fits, span, spans, stats, never, reopen, queue, reminders, numbers, today, month, ok, open };
  if (typeof module != 'undefined') module.exports = api; else root.R = api;
})(this);
