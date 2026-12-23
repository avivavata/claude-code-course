/* The templates the system starts with, once. After that they live in Aviv's sheet and he edits them on the templates screen. */
(function (root) {
  const L = typeof module != 'undefined' ? require('./logic.js') : root.L;
  const w = (t, m, r, ...s) => ({ t, m, r, s });
  const rw = (m, r, x, warm = '5 דקות הליכה מהירה', cool = '3 דקות הליכה רגועה') => w('ריצה והליכה', m, r, warm, x, cool);
  const run = (r, x) => w(x ? 'קצב משתנה' : 'ריצה קלה', r + 6, r, '3 דקות הליכה מהירה', r + ' דקות ריצה קלה. אתה מסוגל לדבר תוך כדי' + (x ? '. באמצע, 4 פעמים: 20 שניות קצת יותר מהר, ואז חוזרים לקצב הקל' : ''), '3 דקות הליכה רגועה');
  const walk = w('הליכה מהירה', 20, 0, '20 דקות הליכה מהירה. בלי ריצה בכלל');
  const easy = rw(20, 3, '3 פעמים: 3 דקות ריצה, 2 דקות הליכה', '3 דקות הליכה מהירה', '2 דקות הליכה רגועה');
  const mid = w('ריצה והליכה', 30, 12, '5 דקות הליכה מהירה', '12 דקות ריצה', '2 דקות הליכה', '8 דקות ריצה', '3 דקות הליכה רגועה');
  const templates = () => L.copy([
    { id: 'zero', next: 'back', name: 'מתחיל מאפס', who: '0 עד 5 דקות ריצה ברצף', weeks: [rw(26, 1, '6 פעמים: דקה ריצה, 2 דקות הליכה'), rw(29, 1.5, '6 פעמים: דקה וחצי ריצה, 2 דקות הליכה'), rw(28, 2, '5 פעמים: 2 דקות ריצה, 2 דקות הליכה'), rw(28, 3, '4 פעמים: 3 דקות ריצה, 2 דקות הליכה')].map(x => [x, x, walk]) },
    { id: 'back', next: 'run', name: 'חוזר אחרי הפסקה', who: '5 עד 15 דקות ריצה ברצף', weeks: [rw(28, 3, '4 פעמים: 3 דקות ריצה, 2 דקות הליכה'), rw(28, 4, '4 פעמים: 4 דקות ריצה, דקה הליכה'), rw(29, 6, '3 פעמים: 6 דקות ריצה, דקה הליכה'), rw(28, 9, '2 פעמים: 9 דקות ריצה, דקה הליכה')].map(x => [x, x, easy]).concat([[mid, mid, easy], [run(15), run(15), easy]]) },
    { id: 'run', name: 'כבר רץ', who: 'יותר מ-15 דקות ריצה ברצף', weeks: [[run(18), run(18), run(15)], [run(20), run(20), run(15)], [run(22), run(18, 1), run(15)], [run(24), run(18, 1), run(15)]] }
  ]);
  function library(T) { const seen = new Set(), out = []; T.forEach(t => t.weeks.flat().forEach(x => { const k = JSON.stringify(x); if (!seen.has(k)) { seen.add(k); out.push(L.copy(x)); } })); return out; }

  const api = { templates, library };
  if (typeof module != 'undefined') module.exports = api; else root.DATA = api;
})(this);
