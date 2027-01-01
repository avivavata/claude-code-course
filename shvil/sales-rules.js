/* The sales rules: what happens to a lead, when to come back to him, who is next, and the numbers. No screens here. Checked in test-sales.cjs.
   One rule above all: an open lead always has a next step and a time (next). Times are in Israel, because the leads are there and Aviv is not.
   Lead = { id, name, phone, ig, mail, src, block, at, st, next: { k, at }, tries, t0, step, f0, round, a: { answers }, log: [{ at, k, ... }], won, pay, dnc } */
(function (root) {
  const ST = { new: 'חדש', try: 'מנסה להשיג', set: 'נקבעה שיחה', think: 'מתלבט', won: 'סגר', later: 'לא עכשיו', no: 'לא רלוונטי' }, OPEN = ['new', 'try', 'set', 'think', 'later'];
  const WHY = ['מחיר', 'אין זמן', 'צריך להתייעץ', 'רוצה לחשוב', 'בריאות או פציעה', 'מתאמן במקום אחר', 'לא מתאים לליווי', 'אחר'];
  const SRC = ['אינסטגרם', 'דף הנחיתה', 'וואטסאפ', 'פייסבוק', 'המלצה', 'פנייה שלי', 'אחר'];
  /* try = days since the first call, for every call he did not answer. fu = days since the talk, when he is thinking. back = days until "not now" comes back */
  const RULES = { try: [0, 1, 3, 7], fu: [1, 3, 7], back: 30, hour: 16.5, price: 350 };
  const H = 36e5, DAY = 24 * H, TZ = 'Asia/Jerusalem', F = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  function il(t) { const p = Object.fromEntries(F.formatToParts(t).map(x => [x.type, x.value])), day = `${p.year}-${p.month}-${p.day}`; return { day, h: +p.hour + p.minute / 60, hm: `${p.hour}:${p.minute}`, dow: new Date(day + 'T12:00:00Z').getUTCDay(), wall: Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) }; }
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
    const met = l.st == 'set'; log(l, now, met ? 'noshow' : 'noans');
    if (l.st == 'think') return follow(l, now, R);
    if (l.st == 'later' || !l.t0) { l.tries = 0; l.t0 = il(now).day; } l.st = 'try'; l.tries++;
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
  const wait = (l, now, t, R, why) => { l.st = 'later'; l.why = why; l.step = 0; l.next = { k: 'back', at: t || slot(plus(il(now).day, R.back), R.hour) }; delete l.a.med; return log(l, now, 'later', { why }); };
  const close = (l, now, k, why) => { l.st = 'no'; l.why = why; l.next = null; delete l.a.med; return log(l, now, 'no', { why }); };
  /* how a talk ended. o = { price: he heard the price, why, at: a time they agreed on } */
  function result(l, r, now, o = {}, R = RULES) {
    log(l, now, 'talk', { r, price: !!o.price || r == 'won', why: o.why || '' }); l.tries = 0; l.t0 = null;
    if (r == 'later') return wait(l, now, o.at, R, o.why); if (r == 'no') return close(l, now, 'no', o.why);
    if (r == 'think') { l.st = 'think'; l.why = o.why; l.step = 0; l.f0 = il(now).day; l.next = { k: 'fu', at: o.at || ahead(l.f0, R.fu[0], now, R) }; return l; }
    l.st = 'won'; l.next = null; l.why = ''; l.won = { at: now, steps: {} }; return log(l, now, 'won', { sum: R.price });
  }
  const STEPS = ['pay', 'doc', 'hi', 'client'], left = l => l.st == 'won' ? STEPS.filter(s => !l.won.steps[s]) : [];
  function step(l, s, now) { l.won.steps[s] = now; if (s == 'pay' && !l.pay) { l.pay = { start: il(now).day, n: 0 }; paid(l, now); } return l; }
  /* month by month from the day he started. 31 falls back to the last day of a short month */
  const dueOf = l => { const [y, m, d] = l.pay.start.split('-').map(Number), e = new Date(Date.UTC(y, m + l.pay.n, 0)).getUTCDate(); return new Date(Date.UTC(y, m - 1 + l.pay.n, Math.min(d, e), 12)).toISOString().slice(0, 10); };
  function paid(l, now, R = RULES) { l.pay.n++; return log(l, now, 'paid', { sum: R.price }); }
  const stop = (l, now) => { l.pay.end = il(now).day; return log(l, now, 'end'); }, owes = (l, now) => !!l.pay && !l.pay.end && dueOf(l) <= il(now).day;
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
  /* meetings that need a reminder: a day before, and an hour before */
  const reminders = (L, now) => L.filter(l => !l.dnc && l.st == 'set' && l.next.at > now).flatMap(l => { const m = l.next.at, from = Math.max(...l.log.filter(x => x.k == 'set').map(x => x.at)), has = k => l.log.some(x => x.k == 'msg' && x.key == k && x.at >= from); return m - now <= 75 * 6e4 ? (has('hour') ? [] : [{ l, key: 'hour' }]) : gap(il(now).day, il(m).day) == 1 && il(now).h >= 10 ? (has('day') ? [] : [{ l, key: 'day' }]) : []; });

  const pct = (a, b) => b ? Math.round(a / b * 100) : null, avg = a => a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length * 10) / 10 : null;
  /* from = the first moment, to = the first moment after. Rates follow the people, not the events, so they never pass 100% */
  function numbers(L, from, to, R = RULES) {
    const inn = x => x.at >= from && x.at < to, ev = L.flatMap(l => l.log.filter(inn).map(x => ({ ...x, l }))), of = k => ev.filter(x => x.k == k), first = (l, f) => l.log.find(f), ppl = f => L.filter(l => { const x = first(l, f); return x && inn(x); });
    const came = L.filter(inn), talked = ppl(x => x.k == 'talk'), heard = ppl(x => x.k == 'talk' && x.price), isWon = l => !!l.won, won = L.filter(l => l.won && inn(l.won)), no = of('talk').filter(x => x.r != 'won'), why = {};
    no.forEach(x => { if (x.why) why[x.why] = (why[x.why] || 0) + 1; }); const src = SRC.map(s => { const a = came.filter(l => l.src == s); return { s, n: a.length, won: a.filter(isWon).length }; }).filter(x => x.n).sort((a, b) => b.won - a.won || b.n - a.n);
    const quick = came.map(l => first(l, x => ['noans', 'talk', 'msg'].includes(x.k))).map((x, i) => x && (x.at - came[i].at) / 6e4).filter(x => x != null).sort((a, b) => a - b);
    return { leads: came.length, dials: of('noans').length + of('noshow').length + of('talk').length, talks: of('talk').length, offers: of('talk').filter(x => x.price).length, won: won.length, refused: no.filter(x => x.r != 'think').length, thinking: no.filter(x => x.r == 'think').length, noshow: of('noshow').length, set: of('set').length,
      money: of('paid').reduce((s, x) => s + x.sum, 0), why: Object.entries(why).sort((a, b) => b[1] - a[1]), src,
      funnel: [came.length, came.filter(l => first(l, x => x.k == 'talk')).length, came.filter(l => first(l, x => x.k == 'talk' && x.price)).length, came.filter(isWon).length],
      close: pct(talked.filter(isWon).length, talked.length), closeOffer: pct(heard.filter(isWon).length, heard.length), talked: talked.length,
      days: avg(won.map(l => (l.won.at - l.at) / DAY)), fus: avg(won.map(l => { const t = first(l, x => x.k == 'talk'); return l.log.filter(x => x.at > t.at && x.at < l.won.at && ['msg', 'talk', 'noans'].includes(x.k)).length; })), fast: quick.length ? Math.round(quick[quick.length >> 1]) : null };
  }
  const today = now => [at(il(now).day, 0), at(plus(il(now).day, 1), 0)], month = (now, back = 0) => { const [y, m] = il(now).day.split('-').map(Number), f = k => new Date(Date.UTC(y, m - 1 - back + k, 1, 12)).toISOString().slice(0, 10); return [at(f(0), 0), at(f(1), 0)]; };
  /* ok = nothing is forgotten */
  const ok = l => open(l) ? !!l.next && Number.isFinite(l.next.at) : !l.next;
  const api = { ST, OPEN, WHY, SRC, RULES, STEPS, il, at, plus, gap, slot, add, tel, twin, noAnswer, meet, sent, result, step, left, paid, stop, owes, dueOf, never, reopen, queue, reminders, numbers, today, month, ok, open };
  if (typeof module != 'undefined') module.exports = api; else root.R = api;
})(this);
