/* The autopilot: decides for every client, every night, whether his next week goes out alone. Plain rules, no guessing. No screens here; checked in tracker/factory/test-pilot.cjs.
   g = all is well, y = Aviv looks and taps once, r = stopped, only Aviv lets go, n = not training now (break, holiday, finished).
   Client = the usual one of the app, plus: auto (pilot on for him), fresh (first week not approved yet), back (first week after a stop), plan (what Aviv asked for the next week: ease, swap), rest (on holiday until), ok (when Aviv last cleared a stop), run0, log. */
(function (root) {
  const node = typeof module != 'undefined', L = node ? require('./logic.js') : root.L, M = node ? require('./method.js') : root.M;
  const RULES = { quiet: 4, stop: 14, hard: 2, min: 2, jump: 20 };
  /* words that always stop, whatever face he chose */
  const WORDS = /חזה|סחרחורת|התעלפ|עילפון|קוצר נשימה|דפיקות לב|לחץ בלב|נפיחות|נקע|שבר/, NOT = /(בלי|אין|ללא|לא הי[הו]) (לי )?(שום )?(כאב ב|כאבים ב)?(חזה|סחרחורת|קוצר נשימה|דפיקות לב|נפיחות)/;
  const danger = t => !!t && WORDS.test(t.replace(NOT, ''));
  const { diff, isDone } = L, days = n => n == 1 ? 'יום אחד' : n == 2 ? 'יומיים' : n + ' ימים', last = (c, NOW) => Math.max(L.cur(c).start, c.resumed || 0, c.ok || 0, c.rest && c.rest <= NOW ? c.rest : 0, ...L.all(c).slice(-9).map(o => o.x.at || 0));
  const over = (c, now) => !L.cur(c).w.some(x => x.st == 'open') || diff(now, L.cur(c).start) >= 7;
  const longOf = k => { const x = k.w.find(x => x.k == 'long'); return x ? x.r || 0 : 0; };
  /* the longest run he really did in the last 30 days */
  const best30 = (c, now) => Math.max(c.weeks.length < 5 ? c.run0 || 0 : 0, ...c.weeks.slice(-6).flatMap(k => k.w).filter(x => x.at && diff(now, x.at) <= 30).map(L.ran));
  const easier = p => M.walks(p.lvl) ? { ...p, q: Math.max(0, p.q - 1), wk: Math.min(2, Math.max(0, p.wk)), lvl: p.q - 1 < 3 ? 'zero' : 'back' } : { ...p, base: Math.max(15, Math.round(p.base * .8)), wk: 0 };
  /* swap: every workout of one kind becomes another type, where his level allows it */
  function swap(week, sw, p, lib) { let n = 0; week.w = week.w.map(x => { const k = M.kindOf(x); if (!(sw.from == 'hard' ? M.FAST.includes(k) : k == sw.from)) return x; const y = M.make(sw.to, p, lib, week.w.map(z => z.s.join())); if (!y) return x; n++; return { ...y, d: x.d, st: 'open' }; }); return n; }
  /* next week, with what Aviv asked for */
  function next(c, now, lib, ease) {
    const o = M.propose(c, now, lib), plan = c.plan || {}, start = c.rest ? Math.max(L.nextStart(c, now), c.rest) : o.week.start; let prog = o.prog, week = o.week, why = o.why;
    if (ease || plan.ease) { prog = !o.up ? prog : c.prog.wk == 3 ? { ...prog, wk: -1 } : c.prog; week = M.week(easier(prog), c.days, lib, start); /* only this week is lighter. His place in the plan is kept */ why = 'שבוע קל יותר, לפי הבקשה שלך'; }
    else if (start != week.start) week = M.week(prog, c.days, lib, start);
    if (plan.swap && swap(week, plan.swap, prog, lib)) why += `. ${plan.swap.to} במקום האימון הקבוע`;
    return { prog, week, why, up: o.up };
  }
  function decide(c, now, lib, R = RULES) {
    const out = (col, key, why, act, more) => ({ col, key, why, act, ...more }), k = L.cur(c), q = diff(now, last(c, now)), end = over(c, now);
    if (c.mode == 'end') return out('n', 'end', 'סיים את הליווי'); if (c.mode == 'hold') return out('n', 'hold', 'בהפסקה');
    if (c.paused) return out('r', 'pain', 'דיווח על כאב. האימונים עצורים', 'free');
    const bad = L.all(c).slice(-6).find(o => o.x.at > (c.ok || 0) && danger(o.x.note)); if (bad) return out('r', 'word', `כתב: "${bad.x.note}"`, 'free');
    if (c.fresh) return out('y', 'fresh', 'לקוח חדש. את השבוע הראשון אתה מאשר', 'first');
    if (c.rest && end && diff(c.rest, now) > 0) return out('n', 'rest', `בחופש עוד ${days(diff(c.rest, now))}`);
    const late = k.w.some(x => x.st == 'open' && diff(L.dateOf(k, x), now) < 0), silent = late && q >= R.quiet;
    /* two good workouts and no new week = he waits for Aviv, he did not disappear */
    if (late && q >= R.stop && L.doneIn(k) < Math.min(R.min, k.w.length)) return out('r', 'long', `${days(q)} בלי סימן חיים`, 'free');
    if (!end) return silent ? out('y', 'quiet', `${days(q)} בלי דיווח`, 'msg') : out('g', 'run', `עשה ${L.doneIn(k)} מתוך ${k.w.length} השבוע`);
    if (c.draft) return out('y', 'draft', 'התחלת לשנות לו את השבוע הבא', 'open'); if (!c.prog) return out('y', 'tpl', 'מתאמן לפי תבנית. הטייס עובד רק עם השיטה', 'open');
    const o = next(c, now, lib), n = L.doneIn(k), hard = k.w.filter(x => x.feel == 'hard').length, r = longOf(o.week), b = best30(c, now), y = (key, why) => out('y', key, why, 'ok', { o });
    if (silent && !n) return y('quiet', `לא עשה כלום השבוע, ו-${days(q)} בלי דיווח`);
    if (c.back) return y('back', 'השבוע הראשון אחרי עצירה');
    if (hard >= R.hard) return y('hard', `היה לו קשה מדי ${hard == 2 ? 'פעמיים' : hard + ' פעמים'} השבוע`);
    if (n < Math.min(R.min, k.w.length)) return y('few', n ? `עשה רק אימון אחד מתוך ${k.w.length}` : 'לא עשה אף אימון השבוע');
    if (!M.walks(o.prog.lvl) && o.prog.lvl != c.prog.lvl) return y('level', `מוכן לעלות לרמת "${M.LV[o.prog.lvl]}"`);
    if (!M.walks(o.prog.lvl) && b && r > b * (1 + R.jump / 100) && r - b > 3) return y('jump', `הריצה הארוכה הבאה ${r} דקות. בחודש האחרון הגיע רק ל-${b}`);
    if (!c.auto || R.off) return y('off', R.off ? 'הטייס כבוי לכולם' : 'הטייס כבוי אצלו');
    return out('g', 'send', o.why, 'send', { o });
  }
  const note = (c, now, by, why) => { (c.log ||= []).push({ at: now, by, why }); if (c.log.length > 40) c.log.shift(); };
  /* the next week goes out. by = auto or coach */
  function send(c, o, now, by, why) { c.prog = o.prog; c.weeks.push(o.week); c.plan = null; c.back = false; c.rest = null; note(c, now, by, why || o.why.replace('מוצע לעלות לשבוע הבא', 'עלה לשבוע הבא').replace('מוצע אותו שבוע שוב', 'אותו שבוע שוב')); }
  /* Aviv lets a stopped client go. how: soft = an easier week from today, same = the plan as it is. What is left of the old week is dropped. */
  function free(c, how, now, lib) {
    c.paused = false; c.ok = now; c.resumed = now; L.cur(c).w.forEach(x => { if (x.st == 'open') x.st = 'miss'; }); const o = next(c, now, lib, how == 'soft'); if (o.week.start > now) o.week = M.week(o.prog, c.days, lib, L.sod(now));
    send(c, o, now, 'coach', how == 'soft' ? 'שחררת אותו, עם שבוע קל' : 'שחררת אותו, ממשיכים כרגיל'); c.back = true;
  }
  /* one night */
  function night(C, now, lib, R) { const sent = []; C.forEach(c => { const d = decide(c, now, lib, R); if (d.act == 'send') { send(c, d.o, now, 'auto'); sent.push(c.id); } }); return sent; }

  /* ---------- numbers of one client ---------- */
  const rateIn = (c, now, a, b) => { const l = c.weeks.slice(a, b).flatMap(k => k.w.map(x => ({ x, d: L.dateOf(k, x) }))).filter(o => o.x.st != 'open' || diff(o.d, now) < 0); return l.length ? Math.round(l.filter(o => isDone(o.x)).length / l.length * 100) : null; };
  function numbers(c, now) {
    const r4 = rateIn(c, now, -4), before = c.weeks.length > 5 ? rateIn(c, now, -8, -4) : null, rep = L.reports(c), q = diff(now, last(c, now)), training = !c.mode && !c.fresh && !(c.rest && c.rest > now && over(c, now)), six = rep.slice(0, 6), sig = [];
    const past = L.all(c).filter(o => o.x.st != 'open' || diff(o.date, now) < 0), two = past.slice(-2); let p = 0; const add = (n, t) => { p += n; sig.push(t); };
    if (training) {
      if (q >= 7) add(3, `${days(q)} בלי דיווח`); else if (q >= 4 && past.slice(-1).some(o => o.x.st == 'open')) add(2, `${days(q)} בלי דיווח`);
      if (r4 != null && past.length > 3 && r4 < 50) add(2, `עשה ${r4}% מהאימונים בחודש האחרון`); if (before != null && before - r4 >= 25) add(2, `ירד מ-${before}% ל-${r4}% בחודש`);
      if (two.length == 2 && two.every(o => !isDone(o.x))) add(1, 'פספס שני אימונים ברצף'); if (six.filter(o => o.x.feel == 'hard').length >= 3) add(1, 'קשה לו מדי בהרבה אימונים');
    }
    return { r4, before, q, sig, risk: p >= 3 ? 2 : p == 2 ? 1 : 0, mins: c.weeks.map(L.minsIn), plan: c.weeks.map(k => k.w.reduce((a, x) => a + x.m, 0)), line: L.runLine(c), long: Math.max(0, ...L.runLine(c)), feel: six.filter(o => o.x.feel).map(o => o.x.feel), tests: L.all(c).filter(o => /^test/.test(o.x.k || '') && o.x.res).map(o => ({ k: o.x.k, v: o.x.res, wi: o.wi })) };
  }
  const api = { RULES, danger, decide, next, send, free, night, numbers, over, best30, easier, swap, note, days };
  if (node) module.exports = api; else root.P = api;
})(this);
