/* Aviv's training method: the workout library by level, and the plan builder. Follows "שיטת האימון". No screens here; checked in tracker/test-method.cjs.
   workout = the usual {t s m r} + k kind, l level, g goal in one sentence, n Aviv's own number in his files (none = an addition to them).
   prog = where a client stands: {lvl zero|back|run|pro, cap minutes for a normal workout, max minutes for the long one, base long minutes at the start of the cycle, cyc, wk 0-3 (3 = easy week), q step on the run-walk ladder, hill, goal} */
(function (root) {
  const L = typeof module != 'undefined' ? require('./logic.js') : root.L;
  const LV = { zero: 'מתחיל', back: 'חוזר', run: 'רץ', pro: 'מתקדם' }, LVT = { zero: '0 עד 5 דקות ברצף', back: '5 עד 15 דקות ברצף', run: '15 עד 40 דקות ברצף', pro: '40 דקות ומעלה' };
  const KIND = { walk: 'ריצה והליכה', long: 'ארוך', str: 'חוסן', mix: 'קצב משתנה', hill: 'עליות', tempo: 'טמפו', int: 'אינטרוולים', test: 'טסט' };
  const GOAL = { walk: 'לרוץ קצת יותר בלי לעצור, צעד אחרי צעד.', long: 'לבנות סיבולת וביטחון. לאט זה טוב.', str: 'לחזק את הגוף, כדי לא להישבר.', mix: 'להתרגל להחליף קצב בלי לעצור.', hill: 'לבנות כוח ברגליים ובלב.', tempo: 'להחזיק קצב קשה, אבל בשליטה.', int: 'לשפר מהירות, ואז לנוח באמת.', test: 'לראות כמה התקדמת. אין כאן ציון.', easy: 'שבוע קל בכוונה. ככה הגוף מתחזק.' };
  const BY_TYPE = { 'ריצה והליכה': 'walk', 'הליכה מהירה': 'walk', 'ריצה קלה': 'long', 'ריצת נפח': 'long', 'קצב משתנה': 'mix', 'פארטלק': 'mix', 'טמפו': 'tempo', 'אינטרוולים': 'int', 'אימון עליות': 'hill', 'עליות': 'hill', 'כוח': 'str', 'חוסן': 'str', 'טכניקה': 'str', 'יציבה': 'str' };
  const kindOf = x => x.k ? (x.k.startsWith('test') ? 'test' : x.k) : BY_TYPE[x.t] || 'mine', walks = l => l == 'zero' || l == 'back';
  const FAST = ['mix', 'hill', 'tempo', 'int'];

  /* time in words, from minutes */
  const T = m => m == 1 ? 'דקה' : m == 1.5 ? 'דקה וחצי' : m == 1.25 ? '60 עד 90 שניות' : m < 1 ? Math.round(m * 60) + ' שניות' : m + ' דקות', times = (n, t) => n == 1 ? t : `${n} פעמים: ${t}`;
  const warm = n => n + (n >= 8 ? ' דקות ריצה קלה' : ' דקות הליכה מהירה'), cool = n => n + ' דקות הליכה רגועה';
  const mk = (k, t, l, n, w, c, s, main, r, g) => ({ t, s: [warm(w), ...s, cool(c)], m: Math.round(w + main + c), r, g: g || GOAL[k], k, l, ...(n ? { n } : {}) });
  /* alternating speeds: [fast, slow, times] in minutes. He keeps running all through it. */
  const mix = (l, n, ...p) => { const m = p.reduce((a, [f, s, x]) => a + (f + s) * x, 0); return mk('mix', 'קצב משתנה', l, n, 5, 3, p.map(([f, s, x]) => times(x, `${T(f)} מהר, ${T(s)} לאט`)), m, Math.round(m)); };
  /* intervals: [distance or minutes, times, rest in minutes, rest before the next part]. Distance also says about how long, for whoever has no watch. */
  const D = { 100: .5, 200: 1, 300: 1.5, 400: 2, 600: 3, 800: 4, 1000: 5, 1200: 6, 1600: 8, 2000: 10 };
  const int = (l, n, ...p) => { let m = 0, r = 0; const s = p.map(([d, x, rest], i) => { const t = D[d] || d, last = i == p.length - 1; m += t * x + rest * (last ? x - 1 : x); r = Math.max(r, t); return times(x, `${D[d] ? `${d.toLocaleString('en')} מטר מהר (בערך ${T(t)})` : T(t) + ' מהר'}${x == 1 && last ? '' : `, ואז ${T(rest)} מנוחה בהליכה`}`); }); return mk('int', 'אינטרוולים', l, n, 10, 5, s, m, r); };
  const tempo = (l, n, main, r, ...s) => mk('tempo', 'טמפו', l, n, 5, 3, s, main, r), hill = (l, n, main, ...s) => mk('hill', 'עליות', l, n, 5, 3, s, main, 1), hard = m => `${m} דקות ריצה בקצב קשה, אבל בשליטה`;
  const S = 1 / 60, up = 'עולים במאמץ, יורדים בהליכה';

  /* Strength that works alone at home, from his own list */
  const EX = {
    leg: ['סקוואטים: יורדים כאילו מתיישבים על כיסא', 'מכרעיים בצעד לאחור, פעם כל רגל', 'עליית מדרגה, פעם כל רגל', 'ישיבת סקוואט צמוד לקיר: נשארים למטה'],
    arm: ['שכיבות סמיכה באלכסון: ידיים על ספסל או שולחן יציב', 'ידיים מאחור על מדרגה: יורדים ועולים', 'מנח שכיבות סמיכה, ונוגעים יד בכתף'],
    bal: ['עמידה על רגל אחת, מחליפים באמצע', 'עומדים על רגל אחת ושולחים את השנייה אחורה והצידה'], tec: ['הרמת ברכיים במקום', 'עקבים לישבן במקום']
  };
  function strength(wk, set, small) {
    const [n, sec, sets] = [[6, 20, 2], [6, 30, 2], [small ? 6 : 8, 30, 2], [6, 20, 1]][wk], at = (a, i) => a[(set + i) % a.length];
    const ex = [at(EX.leg, 0), at(EX.arm, 0), at(EX.leg, 1), at(EX.bal, 0), at(EX.arm, 1), at(EX.tec, 0), at(EX.leg, 2), at(EX.bal, 1)].slice(0, n);
    return { t: 'חוסן', s: [warm(5).replace('מהירה', 'מהירה, או הליכה במקום'), `${n} תרגילים. בכל אחד ${sec} שניות עבודה ו-30 שניות מנוחה:`, ...ex, sets > 1 ? 'עושים את כל הסבב פעמיים' : 'סבב אחד מספיק השבוע', '3 דקות מתיחות'], m: Math.round(8 + n * sets * (sec + 30) / 60), r: 0, g: wk == 3 ? GOAL.easy : GOAL.str, k: 'str', l: '' };
  }

  /* run-walk: [minutes running, minutes walking, times] */
  const LADDER = [[1, 2, 6], [1.5, 2, 6], [2, 2, 5], [3, 2, 4], [4, 1, 4], [6, 1, 3], [9, 1, 2]];
  function rung(i) {
    if (i < LADDER.length) { const [a, b, x] = LADDER[i]; return { t: 'ריצה והליכה', s: [warm(5), times(x, `${T(a)} ריצה, ${T(b)} הליכה`), cool(3)], m: 8 + x * (a + b), r: a, g: GOAL.walk, k: 'walk', l: i < 3 ? 'zero' : 'back' }; }
    if (i == 7) return { t: 'ריצה והליכה', s: [warm(5), '12 דקות ריצה', '2 דקות הליכה', '8 דקות ריצה', cool(3)], m: 30, r: 12, g: GOAL.walk, k: 'walk', l: 'back' };
    return { t: 'ריצה קלה', s: [warm(5), '15 דקות ריצה קלה. באמצע, 4 פעמים: 20 שניות קצת יותר מהר', cool(3)], m: 23, r: 15, g: GOAL.walk, k: 'walk', l: 'back' };
  }
  const LONGW = q => q < 2 ? [1, 3, 7] : q < 3 ? [1, 2, 12] : q < 5 ? [2, 2, 8] : q < 6 ? [2, 2, 10] : [4, 1, 7];
  const run = (n, easy, kind = 'long') => ({ t: 'ריצה ארוכה', s: [warm(5), n + ' דקות ריצה קלה. אתה מסוגל לדבר תוך כדי', cool(3)], m: n + 8, r: n, g: easy ? GOAL.easy : GOAL.long, k: kind, l: n < 40 ? 'run' : 'pro' });
  const f5 = n => Math.floor(n / 5) * 5, stepOf = b => b >= 90 ? 10 : 5;
  const longMin = (p, wk) => { const up = w => Math.min(Math.max(p.base, p.max), p.base + w * stepOf(p.base)); return wk < 3 ? up(wk) : Math.max(10, f5(up(2) * .75)); };
  function long(p, wk) {
    if (!walks(p.lvl)) return run(longMin(p, wk), wk == 3);
    const [a, b, n] = LONGW(p.q), top = Math.max(n, Math.floor((p.max - 8) / (a + b))), at = w => Math.min(top, n + w), x = wk < 3 ? at(wk) : Math.round(at(2) * .78), wu = b < 3 && !(a == 1);
    return { t: 'ריצה והליכה, ארוך', s: [...(wu ? [warm(5)] : []), `${x} פעמים: ${wu ? `${T(a)} ריצה, ${T(b)} הליכה` : `${T(b)} הליכה, ${T(a)} ריצה`}`, ...(wu ? [cool(3)] : [])], m: x * (a + b) + (wu ? 8 : 0), r: a, g: wk == 3 ? GOAL.easy : GOAL.long, k: 'long', l: p.lvl };
  }
  /* how long he runs without stopping, how far he gets in the same time, or how long the same distance takes him */
  function test(p) {
    const o = (k, m, ...s) => ({ t: 'טסט', s: [warm(5), ...s, cool(3)], m, r: 0, g: GOAL.test, k, l: '' });
    if (walks(p.lvl)) return o('test-min', 20, 'רצים לאט ובלי לעצור, כל עוד אפשר להגיד משפט שלם', 'כבר אי אפשר? עוצרים, ומסתכלים כמה דקות יצא');
    if (p.lvl == 'pro' && p.cap >= 30) { const k = p.cap >= 45 ? 5 : 3; return o('test-time', k * 6 + 8, k + ' ק"מ בקצב הכי טוב שאתה מחזיק עד הסוף', 'תרשום כמה דקות זה לקח'); }
    const m = p.cap < 30 ? 12 : 20; return o('test-km', m + 8, m + ' דקות ריצה, תמיד באותו מסלול. אפשר לעבור להליכה אם צריך', 'תרשום כמה קילומטרים יצאו');
  }

  /* ---------- the library. The order inside every kind and level is from easy to hard. ---------- */
  function library() {
    const q = S * 10, h = .5, f = 4 / 6, w = [];
    for (let i = 0; i < 9; i++) w.push(rung(i));
    w.push(long({ lvl: 'zero', q: 0, max: 60 }, 0), long({ lvl: 'zero', q: 2, max: 60 }, 0), long({ lvl: 'back', q: 3, max: 60 }, 0), long({ lvl: 'back', q: 6, max: 60 }, 0), ...[20, 30, 40, 50, 60, 75, 90].map(n => run(n)));
    w.push(...[0, 1, 2, 3].map(i => strength(i == 3 ? 2 : i, i)));
    w.push(mix('run', 0, [1, 1, 6]), mix('run', 0, [2, 1, 4]), mix('run', 0, [3, 1, 3]),
      mix('run', 2, [2, 1, 1], [1, 1, 5], [h, h, 5]), mix('run', 9, [2, 2, 5]), mix('run', 3, [2, 2, 3], [1, 1, 3], [h, h, 2], [2 * q, 2 * q, 1], [q, q, 1]),
      mix('pro', 1, [2, 1, 2], [1.5, 1, 2], [1, 1, 2], [5 * q, 5 * q, 1], [f, f, 1], [h, h, 1], [2 * q, 2 * q, 1], [q, q, 1]), mix('pro', 5, [3, 1, 2], [2, 1, 2], [1, 1, 2], [f, f, 2], [h, h, 2], [2 * q, 2 * q, 2]), mix('pro', 6, [3, 2, 2], [2, 2, 2], [1, 1, 2], [h, h, 2]),
      mix('pro', 7, [3, 2, 2], [2, 2, 2], [2, 1, 2], [1, 1, 2]), mix('pro', 8, [3, 2, 2], [2, 1, 2], [1.5, 1, 2], [.75, h, 2]), mix('pro', 8, [4, 1.5, 2], [2, 1, 2], [1, 1, 2]), mix('pro', 10, [3, 2, 5]),
      { ...mix('pro', 11, [2, 1, 9]), s: [warm(5), '28 דקות: 400 מטר מהר (בערך 2 דקות), ואז 200 מטר לאט', cool(3)], m: 36, r: 28 }, { ...mix('pro', 12, [1.5, 1, 3], [1, 1, 3], [h, h, 3], [.25, .25, 3]), s: [warm(5), '3 פעמים: דקה וחצי מהר, דקה לאט', '3 דקות ריצה קלה', '3 פעמים: דקה מהר, דקה לאט', '3 דקות ריצה קלה', '3 פעמים: 30 שניות מהר, 30 שניות לאט', '3 פעמים: 15 שניות מהר, 15 שניות לאט', cool(3)], m: 32, r: 24 },
      mix('', 4, [3, 1, 1], [2, 1, 2], [1, 1, 2], [f, f, 1], [2 * q, 2 * q, 1]));
    w.push(hill('run', 0, 12, `8 פעמים: 30 שניות עלייה במאמץ, דקה ירידה בהליכה`), hill('run', 0, 12, '6 פעמים: 45 שניות עלייה במאמץ, ואז ירידה בהליכה'), hill('run', 0, 12, '6 פעמים: דקה עלייה במאמץ, ואז ירידה בהליכה'),
      hill('', 6, 20, 'על מדרגות, 4 דקות: עולים 10 עד 12 מדרגות בקצב קל, יורדים בהליכה', '10 דקות: עולים חצי מהמדרגות בקצב קבוע, יורדים בהליכה', '6 דקות: עולים עד למעלה בקצב רגוע, יורדים לאט'), hill('run', 1, 20, `20 דקות: ${up}. בכל פעם עולים קצת יותר רחוק`), hill('run', 3, 20, '20 דקות: עולים מהר, יורדים לאט'),
      hill('pro', 2, 20, '7 דקות: עלייה ארוכה בקצב קבוע, יורדים בהליכה', '7 דקות: מתחילים לאט ומגבירים מאמצע העלייה', '6 דקות: באמצע העלייה, 10 שניות הכי מהר שלך'), hill('pro', 4, 20, `10 עליות. ${up}. בכל עלייה מגיעים קצת יותר רחוק`, 'ואז שוב 10. ביחד בערך 20 דקות'), hill('pro', 5, 20, '20 דקות מדרגות: עולים בקצב, יורדים בהליכה'));
    w.push(tempo('run', 0, 10, 10, hard(10)), tempo('run', 0, 12, 5, '2 פעמים: 5 דקות בקצב קשה אבל בשליטה, ואז 2 דקות הליכה'.replace(', ואז 2 דקות הליכה', ', עם 2 דקות הליכה ביניהן')), tempo('run', 0, 12, 12, hard(12)),
      tempo('run', 0, 14, 6, '2 פעמים: 6 דקות בקצב קשה אבל בשליטה, עם 2 דקות הליכה ביניהן'), tempo('run', 0, 18, 8, '2 פעמים: 8 דקות בקצב קשה אבל בשליטה, עם 2 דקות הליכה ביניהן'), tempo('run', 1, 18, 18, hard(8), '10 דקות: 30 שניות מהר, 30 שניות לאט'),
      tempo('pro', 3, 19, 10, hard(10), '3 דקות הליכה', '6 פעמים: 100 מטר מהר (בערך 30 שניות), ואז 40 שניות מנוחה'), tempo('pro', 5, 20, 10, '2,000 מטר בקצב קשה אבל בשליטה (בערך 10 דקות)', '3 דקות הליכה', '3 פעמים: 300 מטר מהר (בערך דקה וחצי), ואז דקה מנוחה'), tempo('pro', 2, 23, 10, hard(10), '3 דקות הליכה', '10 דקות: 20 שניות מהר, 40 שניות קל'), tempo('pro', 4, 28, 10, '2 פעמים: 10 דקות בקצב קשה אבל בשליטה, ואז 3 דקות הליכה', '2 פעמים: 100 מטר מהר (בערך 30 שניות), ואז 40 שניות מנוחה'));
    const short = (...p) => { const x = int('run', 0, ...p); return { ...x, s: [warm(8), ...x.s.slice(1, -1), cool(3)], m: x.m - 4 }; };
    w.push(short([200, 4, 1]), short([300, 4, 1]), short([400, 3, 1]), int('run', 0, [200, 4, 1.5]), int('run', 0, [300, 4, 1.5]), int('run', 0, [800, 2, 3]), int('run', 2, [300, 6, 1]), int('run', 1, [200, 7, 1.25]),
      ...[[3, [300, 4, 1.25], [200, 4, 1.25]], [4, [400, 2, 2], [200, 2, 1.5], [100, 4, 1]], [5, [400, 5, 1]], [6, [400, 2, 1], [300, 2, 1], [200, 2, 1], [100, 2, f]], [7, [400, 3, 1], [200, 5, 1]], [8, [600, 2, 2], [100, 6, f]], [9, [600, 2, 1.5], [400, 2, 1], [200, 2, h]], [10, [600, 1, 3], [300, 2, 1], [200, 3, 1], [100, 4, f]], [11, [600, 2, 2], [300, 4, 1]], [12, [800, 1, 2], [400, 2, 1.5], [100, 4, f]], [13, [800, 2, 3], [100, 6, f]], [14, [800, 2, 3], [400, 2, 2]], [15, [800, 2, 3], [400, 2, 2], [200, 2, 1]], [16, [800, 2, 3], [300, 4, 1]], [17, [1000, 2, 3], [300, 2, 1.5]], [18, [1000, 1, 3], [600, 1, 2], [200, 5, 1]], [19, [1000, 1, 2], [800, 1, 2], [400, 1, 1.5], [100, 2, f]], [20, [1000, 3, 3]], [21, [1000, 3, 3], [100, 4, 1]], [22, [1600, 1, 3], [3, 2, 1.5], [2, 2, 1]], [23, [1600, 1, 3], [1200, 1, 3], [800, 1, 2], [400, 1, 1]], [24, [2000, 1, 3], [100, 5, 1]], [25, [2000, 1, 4], [300, 2, f], [200, 2, f]]].map(([n, ...p]) => int('pro', n, ...p)), int('', 26, [2000, 1, 3], [1000, 5, 3]));
    w.push(test({ lvl: 'zero' }), test({ lvl: 'run', cap: 30 }), test({ lvl: 'pro', cap: 30 }), test({ lvl: 'pro', cap: 45 }));
    return w;
  }

  /* ---------- the builder ---------- */
  const FOCUS = ['mix', 'hill', 'tempo', 'int'];
  const focus = p => walks(p.lvl) ? 'walk' : FOCUS.filter(f => f != 'hill' || p.hill)[p.cyc % (p.hill ? 4 : 3)];
  /* A quality workout from the library: right kind, right level, inside his time, and never a run longer than the one he already does. */
  function quality(p, wk, lib, two) {
    if (walks(p.lvl)) return L.copy(rung(Math.min(8, p.q + (two ? wk / 2 : wk))));
    const f = focus(p), fit = l => lib.filter(x => x.k == f && x.l == l && x.m <= p.cap && (x.r || 0) <= Math.max(12, p.base)), sm = x => x.m <= 20, all = fit('run'), big = all.filter(x => !sm(x)), pro = p.lvl == 'pro' ? fit('pro') : [];
    const l = pro.length > 1 ? pro : big.length > 1 && p.base >= 20 ? big : all.filter(sm).length ? all.filter(sm) : all; if (!l.length) return run(Math.min(20, p.base, p.cap - 8), 0, 'mix');
    const rnd = Math.floor(p.cyc / (p.hill ? 4 : 3)), from = l.length > 3 ? rnd * 3 % l.length : 0, x = L.copy(l[Math.min(l.length - 1, from + wk)]);
    if (p.cap - x.m >= 7 && /^5 דקות הליכה מהירה/.test(x.s[0])) { x.s[0] = warm(10); x.s[x.s.length - 1] = cool(5); x.m += 7; } return x;
  }
  /* The order inside the week: as much rest as possible between the fast one and the long one. If it is equal: the long one last, strength first. */
  function order(days, start) {
    const s = new Date(start).getDay(), d = days.map(x => (x - s + 7) % 7).sort((a, b) => a - b), g = (a, b) => Math.min(Math.abs(d[a] - d[b]), 7 - Math.abs(d[a] - d[b])), W = [['s', 'q', 'l'], ['q', 's', 'l'], ['s', 'l', 'q'], ['q', 'l', 's'], ['l', 's', 'q'], ['l', 'q', 's']], v = w => Math.min(2, g(w.indexOf('q'), w.indexOf('l')));
    return W.reduce((a, b) => v(b) > v(a) ? b : a);
  }
  function workouts(p, days, lib, start) {
    const wk = Math.max(0, p.wk), set = p.cyc, str = strength(wk, set, p.cap < 24);
    if (days.length < 3) return [wk % 2 ? str : quality(p, wk, lib, true), wk == 3 ? test(p) : long(p, wk)];
    const Q = wk == 3 ? test(p) : quality(p, wk, lib); const o = { q: Q, s: str, l: long(p, wk) }; return order(days, start).map(k => o[k]);
  }
  const week = (p, days, lib, start) => L.makeWeek(workouts(p, days, lib, start), days, start);

  const levelOf = r => r < 5 ? 'zero' : r < 15 ? 'back' : r < 40 ? 'run' : 'pro';
  /* where a new client starts, by how many minutes he runs without stopping today */
  function begin({ run: r, cap, max, hill, goal, lvl = levelOf(r) }) {
    return { lvl, cap, max, base: walks(lvl) ? 0 : Math.min(max, Math.max(15, f5(Math.max(r, lvl == 'pro' ? 40 : 15)))), cyc: 0, wk: 0, q: lvl == 'zero' ? (r >= 3 ? 2 : 0) : lvl == 'back' ? (r >= 9 ? 6 : 3) : 0, hill: !!hill, goal: goal || '' };
  }
  /* the next cycle, after an easy week. res = minutes without stopping, from the test */
  function roll(p, res, days) {
    const o = { ...p, wk: 0, cyc: p.cyc + 1 };
    if (walks(p.lvl)) {
      const two = days.length < 3, nq = Math.max(two ? p.q + 2 : p.q ? p.q + 3 : 2, res >= 9 ? 6 : res >= 5 ? 3 : 0);
      if (res >= 15 || nq > 7 && !(res && res < 12)) return { ...o, lvl: 'run', q: 0, cyc: 0, base: Math.min(p.max, 30, Math.max(15, f5(res || 15))) };
      o.q = Math.min(nq, 6); o.lvl = o.q > 2 ? 'back' : 'zero'; return o;
    }
    o.base = Math.max(p.base, longMin(p, 2)); if (p.lvl == 'run' && o.base >= 40 && o.cyc >= 4) { o.lvl = 'pro'; o.cyc = 0; } return o;
  }
  const res = k => +(k.w.find(x => x.k == 'test-min' && x.res) || {}).res || 0;
  const place = (p, two) => `מחזור ${p.cyc + 1}, שבוע ${Math.max(0, p.wk) + 1} מתוך 4`, FN = { walk: 'ריצה והליכה', mix: 'קצב משתנה', hill: 'עליות', tempo: 'טמפו', int: 'אינטרוולים' };
  /* What to offer next. The same rules as with the templates; Aviv always decides. */
  function propose(c, now, lib) {
    const p = c.prog, k = L.cur(c), n = L.doneIn(k), hard = k.w.filter(x => x.feel == 'hard').length, pain = k.w.some(x => x.feel == 'pain'), last = Math.max(0, ...L.all(c).filter(o => L.isDone(o.x)).map(o => o.x.at)), gap = last ? L.diff(now, last) : 0, start = L.nextStart(c, now);
    const did = n == 0 ? 'לא עשה אימונים השבוע' : n == 1 ? 'עשה אימון אחד' : `עשה ${n} אימונים`; let o = { ...p }, why, up = false;
    if (p.wk < 0) o.wk = 0;
    if (pain) why = 'היה לו כאב השבוע. מוצע אותו שבוע שוב, תבדוק לפני שאתה מאשר';
    else if (p.wk < 0) why = 'השבוע הראשון לפי השיטה';
    else if (gap >= 28) { o.wk = 0; if (walks(p.lvl)) o.q = p.q > 5 ? 3 : p.q > 2 ? 2 : 0, o.lvl = o.q > 2 ? 'back' : 'zero'; else o.base = Math.max(15, f5(p.base * .7)); why = `${gap} ימים בלי אימון. מוצע לבנות מחדש ובעדינות. כדאי לשאול אותו כמה הוא רץ ברצף היום`; }
    else if (gap >= 14) { o.wk = Math.max(0, p.wk - 1); why = `${gap} ימים בלי אימון. מוצע לחזור שבוע אחורה`; }
    else if (hard > 1) why = 'היה לו קשה מדי פעמיים. מוצע אותו שבוע שוב';
    else if (p.wk == 3 && n > 0) { o = roll(p, res(k), c.days); up = true; why = `${o.lvl != p.lvl && !walks(o.lvl) ? `עלה לרמת "${LV[o.lvl]}"! ` : ''}מתחיל מחזור חדש. הדגש באיכות: ${FN[focus(o)]}`; }
    else if (n > 1) { o.wk = p.wk + 1; up = true; why = o.wk == 3 ? `${did}. עכשיו שבוע פריקה: יורדים בעומס, ועושים טסט` : `${did}. מוצע לעלות לשבוע הבא`; }
    else why = `${did}. מוצע אותו שבוע שוב`;
    return { prog: o, tw: c.tw, up, why, week: week(o, c.days, lib, start) };
  }
  /* the weeks ahead, if all goes well */
  function ahead(p, days, lib, start, n = 4) { const out = []; let o = { ...p, wk: Math.max(0, p.wk) }; for (let i = 0; i < n; i++) { out.push({ p: o, week: week(o, days, lib, L.add(start, 7 * i)) }); o = o.wk == 3 ? roll(o, 0, days) : { ...o, wk: o.wk + 1 }; } return out; }

  const api = { LV, LVT, KIND, GOAL, FAST, FN, kindOf, walks, library, begin, roll, propose, ahead, week, focus, place, levelOf, longMin };
  if (typeof module != 'undefined') module.exports = api; else root.M = api;
})(this);
