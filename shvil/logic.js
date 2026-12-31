/* The rules of the tracker: no screens here, so every number can be tested in Node (tracker/test.cjs).
   week = {start, w:[workout]}   workout = {t type, s steps, m minutes, r longest run without stopping, d weekday 0-6, st open|done|miss, feel, mins, km, note, at} */
(function (root) {
  const DAY = 864e5;
  const sod = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const add = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); };
  const diff = (a, b) => Math.round((sod(a) - sod(b)) / DAY);
  const copy = x => JSON.parse(JSON.stringify(x));
  const FEEL = {
    fire: { e: '🔥', t: 'היה אש' }, great: { e: '💪', t: 'אימון מעולה' }, good: { e: '👍', t: 'אימון טוב' },
    tough: { e: '😮‍💨', t: 'קשה, אבל עשיתי' }, hard: { e: '🥵', t: 'קשה מדי' }, pain: { e: '🤕', t: 'כאב לי' }
  };
  /* minutes he ran without stopping in this workout. In a test it is what he reported. */
  const ran = x => !isDone(x) ? 0 : x.k == 'test-min' ? +x.res || 0 : full(x) ? x.r || 0 : 0;
  const isDone = x => x.st == 'done', full = x => isDone(x) && x.mins >= x.m * 0.8;
  const doneIn = k => k.w.filter(isDone).length, won = k => doneIn(k) >= 2;
  const minsIn = k => k.w.reduce((s, x) => s + (isDone(x) ? +x.mins || 0 : 0), 0);
  const kmIn = k => Math.round(k.w.reduce((s, x) => s + (isDone(x) ? +x.km || 0 : 0), 0) * 10) / 10;
  const dateOf = (k, x) => add(k.start, (x.d - new Date(k.start).getDay() + 7) % 7);
  const cur = c => c.weeks[c.weeks.length - 1];
  const all = c => c.weeks.flatMap((k, wi) => k.w.map((x, i) => ({ k, x, wi, i, date: dateOf(k, x) })));
  const reports = c => all(c).filter(o => o.x.at).sort((a, b) => b.x.at - a.x.at);
  /* g did it, y did part, x did not happen, o still ahead */
  const color = (k, x, now) => isDone(x) ? (full(x) ? 'g' : 'y') : x.st == 'miss' || diff(dateOf(k, x), now) < 0 ? 'x' : 'o';

  function stats(c) {
    const list = all(c), d = list.filter(o => isDone(o.x)).sort((a, b) => a.x.at - b.x.at);
    let streak = 0, best = 0;
    c.weeks.forEach((k, i) => { if (won(k)) best = Math.max(best, ++streak); else if (i < c.weeks.length - 1 || !k.w.some(x => x.st == 'open')) streak = 0; });
    const runs = d.map(o => ran(o.x)).filter(Boolean), missed = list.filter(o => o.x.st == 'miss').map(o => o.x.at);
    return {
      n: d.length, m: c.weeks.reduce((s, k) => s + minsIn(k), 0), km: Math.round(c.weeks.reduce((s, k) => s + kmIn(k), 0) * 10) / 10,
      won: c.weeks.filter(won).length, streak, best, longest: Math.max(0, ...d.map(o => +o.x.mins || 0)), bestWeek: Math.max(0, ...c.weeks.map(minsIn)),
      run0: runLine(c).find(Boolean) || 0, run: Math.max(0, ...runs), back: missed.length && d.some(o => o.x.at > Math.min(...missed)) ? 1 : 0
    };
  }
  /* Longest run so far, week by week. It only holds or rises. */
  function runLine(c) { let m = 0; return c.weeks.map(k => m = Math.max(m, ...k.w.map(ran), 0)); }

  const MEDALS = [
    ['w1', 'n', 1, 'האימון הראשון', 'הכי קשה היה להתחיל. התחלת.'], ['k1', 'won', 1, 'השבוע הראשון שניצחת', '2 אימונים בשבוע אחד. זה כל המשחק.'],
    ['m100', 'm', 100, '100 דקות', '100 דקות שבהן בחרת לזוז.'], ['back', 'back', 1, 'לא נעלמת', 'פספסת אימון, וחזרת. זו המדליה הכי חשובה כאן.'],
    ['r5', 'run', 5, '5 דקות ברצף', 'ריצה של 5 דקות בלי לעצור.'], ['w10', 'n', 10, '10 אימונים', 'זה כבר לא ניסיון. זה הרגל שנבנה.'],
    ['k4', 'won', 4, '4 שבועות שניצחת', 'חודש של שבועות טובים.'], ['m500', 'm', 500, '500 דקות', 'יותר מ-8 שעות של תנועה.'],
    ['r10', 'run', 10, '10 דקות ברצף', 'ריצה של 10 דקות בלי לעצור.'], ['w25', 'n', 25, '25 אימונים', '25 פעמים שיצאת מהבית.'],
    ['r20', 'run', 20, '20 דקות ברצף', 'ריצה של 20 דקות בלי לעצור.'], ['m1000', 'm', 1000, '1,000 דקות', 'אלף דקות. אף אחד לא עשה אותן בשבילך.'],
    ['k13', 'won', 13, '13 שבועות שניצחת', 'אתה כבר לא מחפש מוטיבציה. אתה פשוט מתאמן.'], ['w50', 'n', 50, '50 אימונים', '50 אימונים. זה מי שאתה עכשיו.'],
    ['r30', 'run', 30, '30 דקות ברצף', 'חצי שעה של ריצה בלי לעצור.'], ['k26', 'won', 26, '26 שבועות שניצחת', 'חצי שנה של שבועות טובים.'], ['w100', 'n', 100, '100 אימונים', '100 פעמים שיצאת מהבית.'], ['m3000', 'm', 3000, '3,000 דקות', '50 שעות של תנועה.'],
    ['r60', 'run', 60, '60 דקות ברצף', 'שעה שלמה של ריצה בלי לעצור.'], ['k52', 'won', 52, '52 שבועות שניצחת', 'שנה שלמה של שבועות טובים.'], ['w200', 'n', 200, '200 אימונים', '200 פעמים שיצאת מהבית.']
  ].map(([id, key, goal, name, text]) => ({ id, key, goal, name, text }));
  /* Someone who already ran 18 minutes on day one does not get a medal for 5, and someone who trains with him for years does not get one for starting. */
  const FIRST = ['w1', 'k1', 'm100', 'r5'];
  function medals(c) {
    const s = stats(c);
    return MEDALS.filter(m => !(c.since && FIRST.includes(m.id))).filter(m => m.key != 'run' || (s.run0 ? s.run0 < m.goal : !c.since)).map(m => ({ ...m, have: s[m.key], got: s[m.key] >= m.goal }));
  }
  function nextMedal(c) {
    const l = medals(c).filter(m => !m.got && m.key != 'back' && (m.key != 'run' || m.have));
    return l.sort((a, b) => b.have / b.goal - a.have / a.goal || a.goal - b.goal)[0] || null;
  }

  const nextStart = (c, now) => Math.max(sod(now), add(cur(c).start, 7));
  function makeWeek(tplWeek, days, start) {
    const s0 = new Date(start).getDay(), ds = [...days].sort((a, b) => (a - s0 + 7) % 7 - (b - s0 + 7) % 7);
    return { start, w: copy(tplWeek).slice(0, ds.length).map((x, i) => ({ ...x, d: ds[i], st: 'open' })) };
  }
  /* What to offer for next week. The coach always decides. tw = -1: he just moved to a new template, so its first week is next.
     When a template ends well he moves to the one after it, to the first week that is harder, unless that is too big a jump. */
  const top = w => Math.max(0, ...w.map(x => x.r || 0));
  function follow(tpl, T) {
    const nx = T && tpl.next && T.find(t => t.id == tpl.next); if (!nx) return null; const r = top(tpl.weeks[tpl.weeks.length - 1]), i = nx.weeks.findIndex(w => w.length > 1 && top(w) > r); return i >= 0 && top(nx.weeks[i]) <= r * 1.5 ? { nx, i } : null;
  }
  function propose(c, tpl, now, T) {
    const k = cur(c), n = doneIn(k), hard = k.w.filter(x => x.feel == 'hard').length, pain = k.w.some(x => x.feel == 'pain');
    const last = tpl.weeks.length - 1, tw = Math.min(c.tw, last), up = n >= 2 && hard < 2 && !pain, end = up && tw >= last, to = Math.max(0, up ? Math.min(tw + 1, last) : tw), f = end && follow(tpl, T);
    const did = n == 0 ? 'לא עשה אימונים השבוע' : n == 1 ? 'עשה אימון אחד' : `עשה ${n} אימונים`;
    const why = pain ? 'היה לו כאב השבוע. מוצע אותו שבוע שוב, תבדוק לפני שאתה מאשר' : hard > 1 ? 'היה לו קשה מדי פעמיים. מוצע אותו שבוע שוב'
      : end ? 'סיים את כל התבנית. מוצע השבוע האחרון שוב, כדאי לערוך' : up ? `${did}. מוצע לעלות לשבוע הבא` : `${did}. מוצע אותו שבוע שוב`;
    if (f) return { tpl: f.nx.id, tw: f.i, up: true, end: false, why: `סיים את "${tpl.name}". מוצע לעבור ל"${f.nx.name}", שבוע ${f.i + 1}`, week: makeWeek(f.nx.weeks[f.i], c.days, nextStart(c, now)) };
    return { tw: to, up: up && !end, end, did, why, week: makeWeek(tpl.weeks[to], c.days, nextStart(c, now)) };
  }

  const lastTouch = c => Math.max(cur(c).start, c.resumed || 0, ...all(c).map(o => o.x.at || 0));
  const ago = n => n <= 0 ? 'היום' : n == 1 ? 'אתמול' : n == 2 ? 'לפני יומיים' : `לפני ${n} ימים`;
  function status(c, now) {
    const k = cur(c), open = k.w.some(x => x.st == 'open'), late = k.w.some(x => x.st == 'open' && diff(dateOf(k, x), now) < 0);
    const q = diff(now, lastTouch(c)), r = reports(c)[0], last = r ? diff(now, r.x.at) : null, out = (k, label, why) => ({ k, label, why, last });
    if (c.mode == 'end') return out('end', 'סיים', 'סיים את הליווי');
    if (c.mode == 'hold') return out('hold', 'בהפסקה', 'בהפסקה, לא מקבל אימונים');
    if (c.paused) return out('pain', 'כאב', 'דיווח על כאב. האימונים שלו עצורים עד שתחליט');
    if (late && q >= (c.days.length < 3 ? 5 : 4)) return out('gone', 'נעלם', `${last ?? q} ימים בלי דיווח`);
    if (!open || diff(now, k.start) >= 7) return out('wait', 'לאשר', open ? 'השבוע נגמר ונשארו אימונים' : 'סיים את השבוע');
    if (!stats(c).n && c.since) return out('ok', 'פעיל', 'המעקב התחיל. מחכה לדיווח הראשון');
    if (!stats(c).n) return out('new', 'חדש', diff(k.start, now) > 0 ? 'עוד לא התחיל' : 'מחכה לאימון הראשון');
    return out('ok', 'פעיל', `עשה ${doneIn(k)} מתוך ${k.w.length} השבוע`);
  }
  /* Share of workouts done, out of those whose day has passed or that were already reported. */
  function rate(c, now) { const l = all(c).filter(o => o.x.st != 'open' || diff(o.date, now) < 0); return l.length ? Math.round(l.filter(o => isDone(o.x)).length / l.length * 100) : null; }
  /* The weekday he tends to miss. Said only when there is enough to go on. */
  function weakDay(c, now) {
    const by = {}; all(c).forEach(o => { if (o.x.st == 'open' && diff(o.date, now) >= 0) return; const b = by[o.x.d] ||= { d: o.x.d, n: 0, miss: 0 }; b.n++; if (!isDone(o.x)) b.miss++; });
    return Object.values(by).filter(b => b.n >= 3 && b.miss / b.n >= 0.5).sort((a, b) => b.miss / b.n - a.miss / a.n)[0] || null;
  }
  const api = { DAY, sod, add, diff, copy, ran, FEEL, isDone, full, doneIn, won, minsIn, kmIn, dateOf, cur, all, reports, color, stats, runLine, MEDALS, medals, nextMedal, nextStart, makeWeek, propose, follow, ago, status, rate, weakDay };
  if (typeof module != 'undefined') module.exports = api; else root.L = api;
})(this);
