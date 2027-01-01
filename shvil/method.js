/* Aviv's training method: the workout library by level, and the plan builder. Follows "שיטת האימון". No screens here; checked in tracker/test-method.cjs.
   workout = the usual {t s m r} + k kind, l level, g goal in one sentence, n Aviv's own number in his files (none = an addition to them).
   prog = where a client stands: {lvl zero|back|run|pro, cap minutes for a normal workout, max minutes for the long one, base long minutes at the start of the cycle, cyc, wk 0-3 (3 = easy week), q step on the run-walk ladder, hill, goal} */
(function (root) {
  const L = typeof module != 'undefined' ? require('./logic.js') : root.L;
  const LV = { zero: 'מתחיל', back: 'חוזר', run: 'רץ', pro: 'מתקדם' }, LVT = { zero: '0 עד 5 דקות ברצף', back: '5 עד 15 דקות ברצף', run: '15 עד 40 דקות ברצף', pro: '40 דקות ומעלה' };
  const KIND = { walk: 'ריצה והליכה', long: 'ארוך', str: 'חוסן', mix: 'קצב משתנה', hill: 'עליות', tempo: 'טמפו', int: 'אינטרוולים', test: 'טסט' };
  const GOAL = { walk: 'הצעד של השבוע: לרוץ קצת יותר בלי לעצור.', long: 'האימון החשוב של השבוע. בונה סיבולת, ולכן רצים לאט.', str: 'לרוץ בקלות, ואז לחזק את הגוף כדי שיחזיק לאורך זמן.', mix: 'להתרגל להחליף קצב בלי לעצור.', hill: 'לבנות כוח ברגליים ובלב.', tempo: 'להחזיק קצב קשה, אבל בשליטה.', int: 'לשפר מהירות, ואז לנוח באמת.', test: 'לראות כמה התקדמת. אין כאן ציון.', easy: 'לרוץ לאט וליהנות. גם ריצה קלה בונה סיבולת.', rest: 'שבוע קל בכוונה. בזמן המנוחה הגוף מתחזק.' };
  const BY_TYPE = { 'ריצה והליכה': 'walk', 'הליכה מהירה': 'walk', 'ריצה קלה': 'long', 'ריצה ארוכה': 'long', 'ריצה והליכה, ארוך': 'long', 'ריצת נפח': 'long', 'קצב משתנה': 'mix', 'פארטלק': 'mix', 'טמפו': 'tempo', 'אינטרוולים': 'int', 'אימון עליות': 'hill', 'עליות': 'hill', 'כוח': 'str', 'חוסן': 'str', 'טכניקה': 'str', 'יציבה': 'str' };
  const kindOf = x => x.k ? (x.k.startsWith('test') ? 'test' : x.k) : BY_TYPE[x.t] || 'mine', walks = l => l == 'zero' || l == 'back';
  const FAST = ['mix', 'hill', 'tempo', 'int'];

  /* time in words, from minutes */
  const T = m => m == 1 ? 'דקה' : m == 1.5 ? 'דקה וחצי' : m == 1.25 ? '60 עד 90 שניות' : m < 1 ? Math.round(m * 60) + ' שניות' : m + ' דקות', times = (n, t) => n == 1 ? t : `${n} פעמים: ${t}`;
  const warm = n => n + ' דקות הליכה מהירה', jog = n => n + ' דקות ריצה קלה', cool = n => n + ' דקות הליכה רגועה';
  const mk = (k, t, l, n, w, c, s, main, r, g) => ({ t, s: [jog(w), ...s, cool(c)], m: Math.round(w + main + c), r, g: g || GOAL[k], k, l, ...(n ? { n } : {}) });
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
    core: ['שוכבים על הגב, ברכיים כפופות, ומרימים את האגן', 'פלאנק על האמות. קשה? מורידים ברכיים', 'שוכבים על הצד ומרימים רגל ישרה, מחליפים באמצע'],
    bal: ['עמידה על רגל אחת, מחליפים באמצע', 'עומדים על רגל אחת ושולחים את השנייה אחורה והצידה'], tec: ['הרמת ברכיים במקום', 'עקבים לישבן במקום']
  };
  /* ---------- Aviv's frame. Every workout: easy run, moving warm-up, the main part, easy run, strength and stretching. Running is always in it.
     His full times are 20 to 30, 10, 20 to 25, 10, 10. With less time the same frame gets smaller, and the main part shrinks last. ---------- */
  const DR = ['הרמת ברכיים נמוכה', 'עקבים לישבן', 'הנפת רגל קדימה ואחורה', 'צעדי רדיפה הצידה', 'סיבובי ידיים ישרות', 'מכרעיים בהליכה', 'הנפת רגל הצידה', 'סקיפינג נמוך'], FIN = ['מכרעיים בצעד לאחור', 'מרימים אגן בשכיבה על הגב', 'פלאנק על האמות', 'עמידה על רגל אחת', 'סקוואטים', 'שכיבות סמיכה באלכסון'];
  const pick = (a, n, i) => Array.from({ length: Math.min(n, a.length) }, (_, j) => a[(i + j) % a.length]);
  const drills = (m, i, soft) => `תרגילי חימום, ${T(m)}: ${pick(soft ? DR.slice(0, 7) : DR, Math.min(m, 6), i).join(', ')}`, finish = (m, i) => m < 6 ? `מתיחות, ${T(m)}` : `כוח ומתיחות, ${T(m)}: ${pick(FIN, Math.min(4, m - 4), i).join(', ')}, ואז מתיחות`;
  const DRILL = /^תרגילי חימום, /, FINISH = /^(כוח ומתיחות|מתיחות), /;
  /* rest = minutes around the main part. The easy run first takes what it needs, up to `most`; whatever does not fit the client's legs yet is simply not used. */
  function parts(rest, most, ideal) {
    if (rest < 12) return rest < 10 ? [Math.min(most, rest - 3), 0, 3, 0] : [Math.min(most, rest - 5), 2, 3, 0]; /* very little time: run, work, run */
    const t = Math.min(1, (rest - 10) / (ideal + 30)), a = [2, 2, 2].map(v => Math.round(v + (10 - v) * t)), c = Math.min(a[1], Math.max(2, Math.round(most / 2))); return [Math.min(most, ideal, rest - a[0] - c - a[2]), a[0], c, a[2]];
  }
  function frame(main, m, rest, most, ideal, i) { const [w, d, c, f] = parts(rest, most, ideal); return { s: [jog(w), ...(d ? [drills(d, i)] : []), ...main, jog(c), ...(f ? [finish(f, i)] : [])], m: Math.round(w + d + m + c + f) }; }
  /* the main part alone, whatever frame is around it. null = he changed it so much that it is better to leave it as it is */
  const num = s => +(/(\d+) דקות/.exec(s) || [0, /דקה/.test(s) ? 1 : 0])[1];
  function core(x) { const s = [...x.s]; let m = x.m; if (!/^\d+ דקות (ריצה קלה|הליכה מהירה)$/.test(s[0] || '')) return null; m -= num(s.shift()); if (DRILL.test(s[0])) m -= num(s.shift()); if (FINISH.test(s[s.length - 1] || '')) m -= num(s.pop()); if (!/^\d+ דקות (ריצה קלה|הליכה רגועה)$/.test(s[s.length - 1] || '')) return null; m -= num(s.pop()); return s.length && m > 0 ? { s, m } : null; }
  /* how much easy running before the main part, by the long run he already does */
  const before = (p, str) => Math.max(5, Math.round(p.base * (str ? .7 : .4)));
  /* Strength: rounds of exercises with an easy run between them, after a longer easy run. */
  function circuit(i, rounds, n, go, hard) {
    const at = (a, x) => a[x % a.length], ex = [at(EX.leg, i), at(EX.core, i), at(EX.arm, i), at(EX.bal, i), at(EX.leg, i + 2)].slice(0, n);
    return { s: [`${rounds == 1 ? 'סבב אחד' : rounds + ' סבבים'} של ${n} תרגילים. בכל תרגיל ${hard ? '40 שניות עבודה ו-20 שניות מנוחה' : '30 שניות עבודה ו-30 שניות מנוחה'}:`, ...ex, ...(go ? [`אחרי כל סבב: ${T(go)} ריצה קלה`] : [])], m: rounds * (n + go) };
  }
  function strength(p, wk, set) {
    const C = p.cap, [r, n, go] = C < 24 ? [1, 4, 2] : C < 38 ? [2, 4, 1] : C < 53 ? [2, 5, 2] : C < 68 ? [3, 4, 2] : [3, 5, 2], easy = wk == 3, c = circuit(set, easy ? Math.max(1, r - 1) : r, easy && r == 1 ? n - 1 : n, go, p.lvl == 'pro'), rest = C - r * (n + go), most = before({ base: longMin(p, Math.min(wk, 2)) }, 1);
    const f = frame(c.s, c.m, rest, easy ? Math.max(5, Math.round(parts(rest, most, 30)[0] * .75)) : most, 30, set); return { t: 'חוסן', ...f, r: num(f.s[0]), g: easy ? GOAL.rest : GOAL.str, k: 'str', l: p.lvl };
  }

  /* Run-walk, one step a week: [run, walk, minutes of the main part in the key workout, and in the long one]. The long one runs the interval he already knows from the step before, only longer in all. */
  const LADDER = [[1, 1, 16, 20], [1.5, 1, 17.5, 24], [2, 1, 18, 25], [3, 1, 20, 24], [4, 1, 20, 24], [5, 1, 24, 25], [7, 1, 24, 28], [10, 1, 22, 27], [12, 1, 21, 29]], TOP = LADDER.length - 1;
  /* Full rounds, and what is left at the end is run if it is long enough. Never more than `main` minutes. */
  function fill(a, b, main) {
    const n = Math.floor((main + .01) / (a + b)), left = Math.floor(main - n * (a + b) + .01), tail = n && left >= 2 && left <= a ? left : 0, N = n || 1, A = n ? a : Math.floor(main);
    if (n == 1 && !tail) return { s: [T(a) + ' ריצה קלה'], m: a, r: a, run: a }; /* a walk right before the closing walk has no role */
    return { s: [n ? times(n, `${T(a)} ריצה, ${T(b)} הליכה`) : T(A) + ' ריצה קלה', ...(tail ? [T(tail) + ' ריצה'] : [])], m: n ? n * (a + b) + tail : A, r: A, run: N * A + tail };
  }
  const lw = i => i < 3 ? 'zero' : 'back';
  /* What is around a run-walk. It starts with a fast walk, then half of it is run, and from the step of 10 minutes in a row all of it. One step at a time, so that no week jumps. */
  const wu = i => i < 5 ? [warm(4)] : i < 7 ? ['2 דקות הליכה מהירה', '2 דקות ריצה קלה מאוד'] : ['4 דקות ריצה קלה מאוד'], cd = i => i < 7 ? cool(2) : jog(2), soft = i => i ? [] : ['קשה לרוץ דקה? רצים 30 שניות, וזה מצוין'];
  function rw(t, k, i, f, g, l, d, e, set, extra) { const x = extra || { s: [], m: 0 }; return { t, s: [...wu(i), ...(d ? [drills(d, set, 1)] : []), ...f.s, ...soft(i), ...x.s, cd(i), ...(e ? [finish(e, set)] : [])], m: Math.round(6 + d + f.m + x.m + e), r: f.r, g, k, l }; }
  const room = cap => cap < 24 ? [0, 0] : cap < 38 ? [2, 2] : cap < 53 ? [5, 5] : [8, 8];
  const rung = (i, cap = 30, set = 0) => { const [a, b, q] = LADDER[i], [d, e] = room(cap); return rw('ריצה והליכה', 'walk', i, fill(a, b, Math.min(q, cap - 6 - d - e)), GOAL.walk, lw(i), d, e, set); };
  const longWalk = (i, max = 60, rest, more = 0, set = 0) => { const [a, b] = LADDER[Math.max(0, i - 1)], m = LADDER[i][3]; return rw('ריצה והליכה, ארוך', 'long', i, fill(a, b, Math.min(rest ? m * .7 : m + more, max - 9)), rest ? GOAL.rest : GOAL.long, lw(i), 0, 3, set); };
  function strWalk(i, cap, wk, set, same) { const [a, b] = LADDER[same ? i : Math.max(0, i - 1)], [d, e] = room(cap), c = circuit(set, wk == 3 || cap < 38 ? 1 : 2, 4, 0), all = cap < 38 ? 4 : 8, n = Math.min(cap < 38 ? 15 : 17, cap - 6 - d - e - all); return rw('חוסן', 'str', i, fill(a, b, wk == 3 ? n * .75 : n), wk == 3 ? GOAL.rest : GOAL.str, lw(i), d, e, set, c); }

  const TALK = ' דקות ריצה קלה. אתה מסוגל לדבר תוך כדי';
  const run = (n, rest, set = 0) => ({ t: 'ריצה ארוכה', s: [n + TALK + '. את 5 הדקות הראשונות רצים הכי לאט', finish(n < 40 ? 5 : 10, set)], m: n + (n < 40 ? 5 : 10), r: n, g: rest ? GOAL.rest : GOAL.long, k: 'long', l: n < 40 ? 'run' : 'pro' });
  /* The long run grows by about a tenth: 2 minutes while it is short, 3 from 30, 5 from 50, 10 from 90. */
  const stepOf = b => b < 30 ? 2 : b < 50 ? 3 : b < 90 ? 5 : 10, f5 = n => Math.floor(n / 5) * 5;
  const longMin = (p, wk) => { let v = p.base; for (let i = 0; i < (wk < 3 ? wk : 2); i++) v = Math.min(Math.max(p.base, p.max), v + stepOf(v)); return wk < 3 ? v : Math.max(10, Math.round(v * .75)); };
  const stepAt = (p, wk, two) => Math.min(TOP, p.q + (two ? Math.floor(Math.min(wk, 2) / 2) : Math.min(wk, 2)));
  const long = (p, wk, two) => walks(p.lvl) ? longWalk(stepAt(p, wk, two), p.max, wk == 3, two && wk == 1 ? 4 : 0, p.cyc * 3 + wk) : run(longMin(p, wk), wk == 3, p.cyc * 3 + wk);
  /* how long he runs without stopping, how far he gets in the same time, or how long the same distance takes him */
  function test(p) {
    const o = (k, m, ...s) => walks(p.lvl) ? { t: 'טסט', s: [warm(5), ...s, cool(3)], m: m + 8, r: 0, g: GOAL.test, k, l: '' } : { t: 'טסט', ...frame(s, m, Math.min(p.cap - m, 35), before({ base: p.base || 30 }), 20, p.cyc || 0), r: 0, g: GOAL.test, k, l: '' };
    if (walks(p.lvl)) return o('test-min', 12, 'רצים לאט ובלי לעצור, כל עוד אפשר להגיד משפט שלם', 'כבר אי אפשר? עוצרים, ומסתכלים כמה דקות יצא');
    if (p.lvl == 'pro' && p.cap >= 30) { const k = p.cap >= 45 ? 5 : 3; return o('test-time', k * 6, k + ' ק"מ בקצב הכי טוב שאתה מחזיק עד הסוף', 'תרשום כמה דקות זה לקח'); }
    const m = p.cap < 30 ? 12 : 20; return o('test-km', m, m + ' דקות ריצה, תמיד באותו מסלול. אפשר לעבור להליכה אם צריך', 'תרשום כמה קילומטרים יצאו');
  }

  /* ---------- the library. The order inside every kind and level is from easy to hard. ---------- */
  function library() {
    const q = S * 10, h = .5, f = 4 / 6, w = [];
    for (let i = 0; i <= TOP; i++) w.push(rung(i));
    w.push(...LADDER.map((x, i) => longWalk(i)).filter((x, i) => i), ...[0, 2, 4, 6].map(i => strWalk(i, 30, 0, i)), ...[[15, 30], [20, 30], [30, 45], [40, 45], [50, 60], [60, 75]].map(([b, cap], i) => strength({ lvl: b < 40 ? 'run' : 'pro', base: b, max: 90, cap }, 0, i)), ...[15, 20, 25, 30, 35, 40, 50, 60, 75, 90].map(n => run(n)));
    w.push(mix('run', 0, [1, 1, 6]), mix('run', 0, [2, 1, 4]), mix('run', 0, [3, 1, 3]),
      mix('run', 2, [2, 1, 1], [1, 1, 5], [h, h, 5]), mix('run', 9, [2, 2, 5]), mix('run', 3, [2, 2, 3], [1, 1, 3], [h, h, 2], [2 * q, 2 * q, 1], [q, q, 1]),
      mix('pro', 1, [2, 1, 2], [1.5, 1, 2], [1, 1, 2], [5 * q, 5 * q, 1], [f, f, 1], [h, h, 1], [2 * q, 2 * q, 1], [q, q, 1]), mix('pro', 5, [3, 1, 2], [2, 1, 2], [1, 1, 2], [f, f, 2], [h, h, 2], [2 * q, 2 * q, 2]), mix('pro', 6, [3, 2, 2], [2, 2, 2], [1, 1, 2], [h, h, 2]),
      mix('pro', 7, [3, 2, 2], [2, 2, 2], [2, 1, 2], [1, 1, 2]), mix('pro', 8, [3, 2, 2], [2, 1, 2], [1.5, 1, 2], [.75, h, 2]), mix('pro', 8, [4, 1.5, 2], [2, 1, 2], [1, 1, 2]), mix('pro', 10, [3, 2, 5]),
      { ...mix('pro', 11, [2, 1, 9]), s: [jog(5), '28 דקות: 400 מטר מהר (בערך 2 דקות), ואז 200 מטר לאט', cool(3)], m: 36, r: 28 }, { ...mix('pro', 12, [1.5, 1, 3], [1, 1, 3], [h, h, 3], [.25, .25, 3]), s: [jog(5), '3 פעמים: דקה וחצי מהר, דקה לאט', '3 דקות ריצה קלה', '3 פעמים: דקה מהר, דקה לאט', '3 דקות ריצה קלה', '3 פעמים: 30 שניות מהר, 30 שניות לאט', '3 פעמים: 15 שניות מהר, 15 שניות לאט', cool(3)], m: 32, r: 24 },
      mix('', 4, [3, 1, 1], [2, 1, 2], [1, 1, 2], [f, f, 1], [2 * q, 2 * q, 1]));
    w.push(hill('run', 0, 12, `8 פעמים: 30 שניות עלייה במאמץ, דקה ירידה בהליכה`), hill('run', 0, 12, '6 פעמים: 45 שניות עלייה במאמץ, ואז ירידה בהליכה'), hill('run', 0, 12, '6 פעמים: דקה עלייה במאמץ, ואז ירידה בהליכה'), hill('run', 0, 18, '8 פעמים: דקה עלייה במאמץ, ואז ירידה רגועה בהליכה'),
      hill('', 6, 20, 'על מדרגות, 4 דקות: עולים 10 עד 12 מדרגות בקצב קל, יורדים בהליכה', '10 דקות: עולים חצי מהמדרגות בקצב קבוע, יורדים בהליכה', '6 דקות: עולים עד למעלה בקצב רגוע, יורדים לאט'), hill('run', 1, 20, `20 דקות: ${up}. בכל פעם עולים קצת יותר רחוק`), hill('run', 3, 20, '20 דקות: עולים מהר, יורדים לאט'),
      hill('pro', 2, 20, '7 דקות: עלייה ארוכה בקצב קבוע, יורדים בהליכה', '7 דקות: מתחילים לאט ומגבירים מאמצע העלייה', '6 דקות: באמצע העלייה, 10 שניות הכי מהר שלך'), hill('pro', 4, 20, `10 עליות. ${up}. בכל עלייה מגיעים קצת יותר רחוק`, 'ואז שוב 10. ביחד בערך 20 דקות'), hill('pro', 5, 20, '20 דקות מדרגות: עולים בקצב, יורדים בהליכה'));
    w.push(tempo('run', 0, 10, 10, hard(10)), tempo('run', 0, 12, 5, '2 פעמים: 5 דקות בקצב קשה אבל בשליטה, ואז 2 דקות הליכה'.replace(', ואז 2 דקות הליכה', ', עם 2 דקות הליכה ביניהן')), tempo('run', 0, 12, 12, hard(12)),
      tempo('run', 0, 14, 6, '2 פעמים: 6 דקות בקצב קשה אבל בשליטה, עם 2 דקות הליכה ביניהן'), tempo('run', 0, 18, 8, '2 פעמים: 8 דקות בקצב קשה אבל בשליטה, עם 2 דקות הליכה ביניהן'), tempo('pro', 0, 22, 6, '3 פעמים: 6 דקות בקצב קשה אבל בשליטה, עם 2 דקות הליכה ביניהן'), tempo('run', 1, 18, 18, hard(8), '10 דקות: 30 שניות מהר, 30 שניות לאט'),
      tempo('pro', 3, 19, 10, hard(10), '3 דקות הליכה', '6 פעמים: 100 מטר מהר (בערך 30 שניות), ואז 40 שניות מנוחה'), tempo('pro', 5, 20, 10, '2,000 מטר בקצב קשה אבל בשליטה (בערך 10 דקות)', '3 דקות הליכה', '3 פעמים: 300 מטר מהר (בערך דקה וחצי), ואז דקה מנוחה'), tempo('pro', 2, 23, 10, hard(10), '3 דקות הליכה', '10 דקות: 20 שניות מהר, 40 שניות קל'), tempo('pro', 4, 28, 10, '2 פעמים: 10 דקות בקצב קשה אבל בשליטה, ואז 3 דקות הליכה', '2 פעמים: 100 מטר מהר (בערך 30 שניות), ואז 40 שניות מנוחה'));
    const short = (...p) => { const x = int('run', 0, ...p); return { ...x, s: [jog(8), ...x.s.slice(1, -1), cool(3)], m: x.m - 4 }; };
    w.push(short([200, 4, 1]), short([300, 4, 1]), short([400, 3, 1]), int('run', 0, [200, 4, 1.5]), int('run', 0, [300, 4, 1.5]), int('run', 0, [800, 2, 3]), int('run', 0, [400, 4, 2]), int('run', 2, [300, 6, 1]), int('run', 1, [200, 7, 1.25]),
      ...[[3, [300, 4, 1.25], [200, 4, 1.25]], [4, [400, 2, 2], [200, 2, 1.5], [100, 4, 1]], [5, [400, 5, 1]], [6, [400, 2, 1], [300, 2, 1], [200, 2, 1], [100, 2, f]], [7, [400, 3, 1], [200, 5, 1]], [8, [600, 2, 2], [100, 6, f]], [9, [600, 2, 1.5], [400, 2, 1], [200, 2, h]], [10, [600, 1, 3], [300, 2, 1], [200, 3, 1], [100, 4, f]], [11, [600, 2, 2], [300, 4, 1]], [12, [800, 1, 2], [400, 2, 1.5], [100, 4, f]], [13, [800, 2, 3], [100, 6, f]], [14, [800, 2, 3], [400, 2, 2]], [15, [800, 2, 3], [400, 2, 2], [200, 2, 1]], [16, [800, 2, 3], [300, 4, 1]], [17, [1000, 2, 3], [300, 2, 1.5]], [18, [1000, 1, 3], [600, 1, 2], [200, 5, 1]], [19, [1000, 1, 2], [800, 1, 2], [400, 1, 1.5], [100, 2, f]], [20, [1000, 3, 3]], [21, [1000, 3, 3], [100, 4, 1]], [22, [1600, 1, 3], [3, 2, 1.5], [2, 2, 1]], [23, [1600, 1, 3], [1200, 1, 3], [800, 1, 2], [400, 1, 1]], [24, [2000, 1, 3], [100, 5, 1]], [25, [2000, 1, 4], [300, 2, f], [200, 2, f]]].map(([n, ...p]) => int('pro', n, ...p)), int('', 26, [2000, 1, 3], [1000, 5, 3]));
    w.push(test({ lvl: 'zero' }), test({ lvl: 'run', cap: 30 }), test({ lvl: 'pro', cap: 30 }), test({ lvl: 'pro', cap: 45 }));
    /* in the library every quality workout is already inside the frame: 40 to 45 minutes for a runner, a little more for an advanced one */
    return w.map((x, i) => { const c = FAST.includes(x.k) && core(x); return c ? { ...x, ...frame(c.s, c.m, x.l == 'run' ? 22 : 28, x.l == 'run' ? 10 : 15, 20, i) } : x; });
  }

  /* ---------- the builder ---------- */
  const FOCUS = ['mix', 'hill', 'tempo', 'int'];
  const focus = p => walks(p.lvl) ? 'walk' : FOCUS.filter(f => f != 'hill' || p.hill)[p.cyc % (p.hill ? 4 : 3)];
  /* Three weeks of quality, each a little more hard work than the one before. A number = Aviv's own workout with that number, text = how the step begins. Every round of focuses moves to the next row. */
  const ROWS = {
    small: { mix: [['6 פעמים: דקה מהר', '4 פעמים: 2 דקות מהר', '3 פעמים: 3 דקות מהר']], hill: [['8 פעמים: 30', '6 פעמים: 45', '6 פעמים: דקה']], tempo: [['2 פעמים: 5', '10 דקות ריצה בקצב קשה', '12 דקות ריצה בקצב קשה']], int: [['4 פעמים: 200', '4 פעמים: 300', '3 פעמים: 400']] },
    run: { mix: [[['6 פעמים: דקה מהר'], ['4 פעמים: 2 דקות מהר'], 9], [['3 פעמים: 3 דקות מהר'], 2, 3]], hill: [[['8 פעמים: 30'], ['6 פעמים: 45'], ['6 פעמים: דקה']], [['8 פעמים: דקה'], 1, 3]], tempo: [[['2 פעמים: 5'], ['10 דקות ריצה בקצב קשה'], ['2 פעמים: 6']], [['12 דקות ריצה בקצב קשה'], 1, ['2 פעמים: 8']]], int: [[['4 פעמים: 200'], ['4 פעמים: 300'], ['2 פעמים: 800']], [1, ['4 פעמים: 400'], 2]] },
    pro: { mix: [[12, 1, 6], [8, 5, 7], [['2 פעמים: 4 דקות מהר'], 10, 11], [3, 1, ['2 פעמים: 4 דקות מהר']]], hill: [[2, 4, 5], [3, 5, 4]], tempo: [[3, 2, 5], [['2 פעמים: 8'], ['3 פעמים: 6'], 4], [3, 5, ['2 פעמים: 8']]], int: [[4, 3, 7], [6, 12, 9], [13, 14, 16], [10, 11, 15], [18, 17, 20], [19, 24, 25], [21, 22, 23], [['4 פעמים: 400'], 2, 5]] }
  };
  Object.values(ROWS.small).forEach(r => r.forEach(a => a.forEach((x, i) => { a[i] = [x]; })));
  function rowsOf(set, f, all) {
    return ROWS[set][f].map(r => r.map(y => { if (typeof y == 'number') return all.find(x => x.k == f && x.n == y && x.l); const c = all.filter(x => x.k == f && x.s.some(s => s.startsWith(y[0]))), own = c.filter(x => !x.n); return set == 'small' ? own[0] : own[own.length - 1] || c[0]; }));
  }
  function quality(p, wk, lib, two, want) {
    if (walks(p.lvl)) return rung(stepAt(p, wk, two), p.cap, p.cyc * 3 + wk);
    const f = want || focus(p), set = p.cap < 24 || f == 'mix' && p.base < 20 ? 'small' : p.lvl, lim = Math.max(12, p.base), least = p.cap < 24 ? 8 : 10, main = new Map(lib.map(x => [x, x.k == f ? core(x) : null])), ok = x => x.k == f && (main.get(x) ? main.get(x).m + least <= p.cap : x.m <= p.cap) && (f != 'mix' || (x.r || 0) <= lim), all = lib.filter(ok);
    const rows = rowsOf(set, f, all), fit = rows.filter(r => r.every(Boolean)), rnd = Math.floor(p.cyc / (p.hill ? 4 : 3)), i = p.cyc * 3 + wk;
    const l = fit.length ? fit[rnd % fit.length] : all.filter(x => x.l == 'run'); if (!l.length) return { ...run(Math.min(20, p.base, p.cap - 5), 0, i + 1), t: 'ריצה קלה' };
    const x = l[Math.min(l.length - 1, wk)], c = main.get(x); return L.copy(c ? { ...x, ...frame(c.s, c.m, p.cap - c.m, before({ base: longMin(p, wk) }), 20, i) } : x);
  }
  /* The order inside the week: as much rest as possible between the fast one and the long one. If it is equal: the long one last, strength first. */
  function order(days, start) {
    const s = new Date(start).getDay(), d = days.map(x => (x - s + 7) % 7).sort((a, b) => a - b), g = (a, b) => Math.min(Math.abs(d[a] - d[b]), 7 - Math.abs(d[a] - d[b])), W = [['s', 'q', 'l'], ['q', 's', 'l'], ['s', 'l', 'q'], ['q', 'l', 's'], ['l', 's', 'q'], ['l', 'q', 's']], v = w => Math.min(2, g(w.indexOf('q'), w.indexOf('l')));
    return W.reduce((a, b) => v(b) > v(a) ? b : a);
  }
  function workouts(p, days, lib, start) {
    const wk = Math.max(0, p.wk), two = days.length < 3, set = p.cyc * 3 + wk, e = walks(p.lvl) ? strWalk(stepAt(p, wk, two), p.cap, wk, set, two) : strength(p, wk, set);
    if (two) return [wk % 2 ? e : quality(p, wk, lib, true), wk == 3 ? test(p) : long(p, wk, true)];
    const o = { q: wk == 3 ? test(p) : quality(p, wk, lib), s: e, l: long(p, wk) }; return order(days, start).map(k => o[k]);
  }
  /* One workout of the type he chose, right for where the client stands: {t s m r g k l}. `not` = the steps already in this week, so that he does not get the same one twice.
     null = the method has nothing to give here: a name of his own, or fast work for someone who does not run 15 minutes in a row yet. */
  function make(t, p, lib, not = []) {
    const kind = t == 'טסט' ? 'test' : t == 'הליכה מהירה' || t == 'ריצה קלה' ? 'easy' : BY_TYPE[t], w = walks(p.lvl), wk = Math.max(0, p.wk), set = p.cyc * 3 + wk, room = p.cap < 50 ? Math.min(35, p.cap - 5) : p.cap - 10; if (!kind || w && FAST.includes(kind)) return null;
    const one = i => t == 'הליכה מהירה' ? { s: [warm(Math.min(30, room)), finish(5, 0)], m: Math.min(30, room) + 5, r: 0, g: GOAL.easy.replace('לרוץ לאט', 'לזוז').replace('ריצה קלה בונה', 'הליכה בונה'), k: 'walk', l: p.lvl }
      : kind == 'test' ? test(p) : kind == 'str' ? w ? strWalk(stepAt(p, wk), p.cap, wk, set + i) : strength(p, wk, set + i) : kind == 'long' ? long(p, wk)
      : kind == 'easy' ? { ...(w ? rung(Math.max(0, stepAt(p, wk) - 1), p.cap, set) : run(Math.max(10, Math.min(Math.round(longMin(p, wk) * .7), room)), 0, set)), g: GOAL.easy } : kind == 'walk' ? rung(w ? stepAt(p, wk == 3 ? 0 : wk) : TOP, p.cap, set) : quality(p, ((wk == 3 ? 0 : wk) + i) % 3, lib, false, kind);
    let x; for (let i = 0; i < 3; i++) { x = one(i); if (!not.includes(x.s.join())) break; } return { ...L.copy(x), t };
  }
  const week = (p, days, lib, start) => L.makeWeek(workouts(p, days, lib, start), days, start);

  const levelOf = r => r < 5 ? 'zero' : r < 15 ? 'back' : r < 40 ? 'run' : 'pro';
  /* where a new client starts, by how many minutes he runs without stopping today */
  function begin({ run: r, cap, max, hill, goal, lvl = levelOf(r) }) {
    return { lvl, cap, max, base: walks(lvl) ? 0 : Math.min(max, Math.max(15, Math.max(r, lvl == 'pro' ? 40 : 15))), cyc: 0, wk: 0, q: lvl == 'zero' ? (r >= 3 ? 2 : 0) : lvl == 'back' ? (r >= 9 ? 6 : 3) : 0, hill: !!hill, goal: goal || '' };
  }
  /* the next cycle, after an easy week. res = minutes without stopping, from the test */
  function roll(p, res, days) {
    const o = { ...p, wk: 0, cyc: p.cyc + 1 };
    if (walks(p.lvl)) {
      /* a good test lets him skip one step at most: the legs need more time than the lungs */
      const nq = Math.max(p.q + (days.length < 3 ? 2 : 3), Math.min(p.q + 4, res >= 9 ? 6 : res >= 5 ? 3 : 0));
      if (res >= 15 || nq > TOP && !(res && res < 12)) return { ...o, lvl: 'run', q: 0, cyc: 0, base: Math.min(p.max, 25, Math.max(15, res || 15)) };
      o.q = Math.min(nq, days.length < 3 ? 7 : 6); o.lvl = o.q > 2 ? 'back' : 'zero'; return o;
    }
    o.base = Math.max(p.base, longMin(p, 2)); if (p.lvl == 'run' && o.base >= 40 && o.cyc >= 4) { o.lvl = 'pro'; o.cyc %= p.hill ? 4 : 3; } /* the focus goes on from where he was */ return o;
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
    else if (gap >= 28) { o.wk = 0; if (walks(p.lvl)) o.q = p.q > 5 ? 3 : p.q > 2 ? 1 : 0, o.lvl = o.q > 2 ? 'back' : 'zero'; else o.base = Math.max(15, f5(p.base * .7)); why = `${gap} ימים בלי אימון. מוצע לבנות מחדש ובעדינות. כדאי לשאול אותו כמה הוא רץ ברצף היום`; }
    else if (gap >= 14) { o.wk = Math.max(0, p.wk - 1); why = `${gap} ימים בלי אימון. מוצע לחזור שבוע אחורה`; }
    else if (hard > 1) why = 'היה לו קשה מדי פעמיים. מוצע אותו שבוע שוב';
    else if (p.wk == 3 && n > 0) { o = roll(p, res(k), c.days); up = true; why = `${o.lvl != p.lvl && !walks(o.lvl) ? `עלה לרמת "${LV[o.lvl]}"! ` : ''}מתחיל מחזור חדש. הדגש באיכות: ${FN[focus(o)]}`; }
    else if (n > 1) { o.wk = p.wk + 1; up = true; why = o.wk == 3 ? `${did}. עכשיו שבוע פריקה: יורדים בעומס, ועושים טסט` : `${did}. מוצע לעלות לשבוע הבא`; }
    else why = `${did}. מוצע אותו שבוע שוב`;
    return { prog: o, tw: c.tw, up, why, week: week(o, c.days, lib, start) };
  }
  /* the weeks ahead, if all goes well */
  function ahead(p, days, lib, start, n = 4) { const out = []; let o = { ...p, wk: Math.max(0, p.wk) }; for (let i = 0; i < n; i++) { out.push({ p: o, week: week(o, days, lib, L.add(start, 7 * i)) }); o = o.wk == 3 ? roll(o, 0, days) : { ...o, wk: o.wk + 1 }; } return out; }

  /* The three templates, from the same engine. Inside the week: the main one, the long one, strength. */
  const templates = () => { const lib = library(), at = (lvl, x) => ({ lvl, cap: 30, max: 60, base: 0, cyc: 0, wk: 0, q: 0, ...x }), w = (q, i) => { const p = at(lw(q), { q }); return [rung(q, 30, i), longWalk(q, 60, 0, 0, i), strWalk(q, 30, 0, i)]; }, r = p => [quality(p, p.wk, lib, false, 'mix'), long(p, p.wk), strength(p, p.wk, p.cyc + p.wk)];
    return L.copy([{ id: 'zero', next: 'back', name: 'מתחיל מאפס', who: '0 עד 5 דקות ריצה ברצף', weeks: [0, 1, 2, 3].map(i => w(i, i)) }, { id: 'back', next: 'run', name: 'חוזר אחרי הפסקה', who: '5 עד 15 דקות ריצה ברצף', weeks: [3, 4, 5, 6, 7, 8].map(w) }, { id: 'run', name: 'כבר רץ', who: 'יותר מ-15 דקות ריצה ברצף', weeks: [at('run', { base: 16 }), at('run', { base: 16, wk: 1 }), at('run', { base: 16, wk: 2 }), at('run', { base: 22, cyc: 3 })].map(r) }]); };
  /* where someone stands in the week number i of a template */
  const inTpl = (t, i) => { const top = Math.max(0, ...(t.weeks[i] || []).map(x => x.r || 0)), q = { zero: 0, back: 3 }[t.id], o = begin({ run: q == 0 ? 0 : q ? 8 : t.id == 'run' ? 16 + 2 * i : top, cap: 30, max: 60, hill: true }); if (q != null) { o.q = Math.min(TOP, q + i); o.lvl = lw(o.q); } return o; };
  /* What was built in before this version. Only these are replaced in his sheet, and only if he never touched them. */
  const sig = v => { let h = 2166136261; for (const c of JSON.stringify(v)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0).toString(36); }, sigW = x => sig([x.t, x.s, x.m, x.r || 0, x.g || '', x.l || '', x.n || 0]), sigT = t => sig(t.weeks.map(w => w.map(x => [x.t, x.s, x.m, x.r || 0])));
  const OLD = new Set('1dgl2s0 1vwkk8p mo1xwl 196wmur d3ekz0 3hdm5q 1rzn93o 1tyacsi plpsfv 15da1it 10qvkmb p1yo44 14c98mj 71skow 1yg9ohr 1fbuqlo d3iikr 6dljom 1v37het a19ro7 gc44g4 pg4m1a 1ewe0i6 hen5sp 1cswg1y dn48nz 1uts5uf boytg7 mrgl8t h7iovi 97yioi mp3v94 xat0zp 53g5ld sat7wl 1uki5oe 1x3np23 1xk2fs1 1se88tc 54hwqg 1vtv0id 1rqjvvk 1rdszfq f3rig6 15dt3n0 lpzboj w3b9qx 1yfqq9 1885y1p 1ddwljm b689r2 viic1p f9nbwm 1vekq0u 16plxw9 1km2ce2 f1wfgz 1xbiwzm thkje7 1h3kb3k 1wn9upm 1maj0b4 11cp8z 1vmvm3g 10wzgu6 1m9mfn8 1tugm 1i1m6lv 1yt78bv ngxi9z 10g6r 1n8sov5 pbc7rf 1tvyikh 1aaz4ar 3pkm1a pwvkwj pe61k0 14lq5vx q3lufg 197t882 tzdc3r 1p6ja7w 163ula4 g8p5sd 5koym 3nmfnj 9t6nm 1l7xrky 1xrjxvr 1jg99ym 1oq8026 10zwf1b vj37k6 1crne7k 1ub6pnl wx8w2p 136d7b9 17s0mxu tndtds 8pg9 1m0varr 1ooxpn5 1gruzf7 m230fv 1dmhb2i 1rnqfli 14jncao 2pbx90 1v9uzc5'.split(' ')), OLDT = {"zero":"1inh6l3","back":"eh0urp","run":"10dqlpu"};
  function renew(S) {
    if (S.lib.some(x => OLD.has(sigW(x))) || !S.lib.some(x => x.k)) { const m = library(), has = new Set(m.map(x => x.s.join())), kept = S.lib.filter(x => !OLD.has(sigW(x)) && !has.has(x.s.join())), own = x => x.n && kept.some(y => y.k == x.k && y.n == x.n && y.l == x.l); S.lib = [...m.filter(x => !own(x)), ...kept]; }
    if (S.T.some(t => OLDT[t.id] == sigT(t))) { const N = templates(); S.T = S.T.map(t => OLDT[t.id] == sigT(t) ? { ...t, weeks: N.find(x => x.id == t.id).weeks } : t); }
  }

  const api = { make, templates, inTpl, renew, sigW, sigT, OLD, OLDT, LV, LVT, KIND, GOAL, FAST, FN, kindOf, walks, library, begin, roll, propose, ahead, week, focus, place, levelOf, longMin, ROWS, rowsOf, LADDER, longWalk, rung, core, parts };
  if (typeof module != 'undefined') module.exports = api; else root.M = api;
})(this);
