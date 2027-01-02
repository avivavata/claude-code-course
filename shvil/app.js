/* Screens, for both pages. index.html = the client, coach.html = Aviv. Rules are in logic.js, saving and sending in sync.js. */
{
const $ = i => document.getElementById(i), esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';'), now = () => Date.now();
const { FEEL, isDone, cur, stats, status, diff, dateOf, ago } = L;
const DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'], D1 = ['א׳', 'ב׳', 'ג׳', 'ד׳', 'ה׳', 'ו׳', 'ש׳'], ME = MODE == 'client';
const TYPES = ['ריצה והליכה', 'ריצה קלה', 'ריצה ארוכה', 'קצב משתנה', 'עליות', 'טמפו', 'אינטרוולים', 'פארטלק', 'חוסן', 'טסט', 'הליכה מהירה'], MON = ['ינואר', 'פברואר', 'מרץ', 'אפריל', 'מאי', 'יוני', 'יולי', 'אוגוסט', 'ספטמבר', 'אוקטובר', 'נובמבר', 'דצמבר'];
const mins = r => r == 1 ? 'דקה אחת' : r == 1.5 ? 'דקה וחצי' : r + ' דקות', many = (n, one, more) => n == 1 ? one : `${n} ${more}`;
/* S is what is stored. U is where we are on the screen. */
let S = { C: [], T: [], lib: [] }, U = { side: MODE, me: 'me', ctab: 'today', tab: 'today', open: null, dtab: 'plan', tpl: null, lib: false, lk: 'all', ll: 'all', q: '', f: 'all', sort: 'name', pick: null, just: null }, E = null, lit = null, undoS = null, slides = [], toastT, K = null, net = '';
const C = id => S.C.find(c => c.id == id), tplOf = c => S.T.find(t => t.id == c.tpl), offer = c => c.draft || prop(c);
/* the server knows the training method from version 4. Until Aviv updates it, everything works as before. */
const V4 = () => ME || K?.ver > 3;
/* the screens for many clients, in factory.js. Only where the server has the autopilot. */
const FAC = window.FACTORY, big = () => !ME && !!FAC?.on();
/* Next week. By the method it never ends: a client who finished his templates goes on with it. */
function prop(c) {
  if (c.prog) return big() ? FAC.next(c) : M.propose(c, now(), S.lib); const o = L.propose(c, tplOf(c), now(), S.T); if (!o.end || !V4()) return o;
  const p = M.begin({ run: stats(c).run, cap: 30, max: 60 }); return { prog: p, tw: c.tw, up: true, why: `${o.did}, וסיים את התבנית. מכאן ממשיכים לפי השיטה, בלי סוף`, week: M.week(p, c.days, S.lib, L.nextStart(c, now())) };
}
const planOf = c => c.prog ? 'לפי השיטה, ' + M.LV[c.prog.lvl] : tplOf(c)?.name, sinceOf = c => c.since ? `${MON[+c.since.slice(5) - 1]} ${c.since.slice(0, 4)}` : '';
/* once: his library and templates move to the newest version of the method. What he wrote or changed himself stays. */
function grow() { if (!ME && K?.S && K.ver > 3) M.renew(S); }
/* undo brings back one client and the templates, never the other clients, who may have reported meanwhile */
const mark = (c = U.open && C(U.open)) => { undoS = JSON.stringify({ c, T: S.T, lib: S.lib }); };
/* today's report stays undoable, also after the page was closed */
const justOf = c => { const k = cur(c), u = U.just === false ? null : U.just?.u ?? L.reports({ weeks: [k] }).find(o => diff(now(), o.x.at) == 0)?.x.u; return u ? k.w.find(x => x.u == u && x.st != 'open') : null; };
const AV = () => K?.who?.name || 'אביב';
/* ---------- pictures. Kept in a box of their own on the phone, so they never take the room of the reports. ---------- */
const PIC = {}, BOX = 'pics-' + MODE, picKey = (id, v) => './pic/' + id + '/' + v; let picBusy = false;
const TINT = ['#1e3a2f', '#75571a', '#2f6b4d', '#5b5a2c', '#6b4a2b'];
/* the picture, or the first letter of the name until there is one */
function av(id, name, v, big = '') { const p = v && PIC[id]?.v == v ? PIC[id].d : '', n = String(name).trim(); return `<span class="av ${big}" ${p ? '' : `style="background:${TINT[[...n].reduce((a, c) => a + c.codePointAt(), 0) % TINT.length]}"`} aria-hidden="true">${p ? `<img src="${esc(p)}" alt="">` : esc([...n][0] || '?')}</span>`; }
const box = async f => { try { return await f(await caches.open(BOX)); } catch { } };
const readPics = () => box(async b => { for (const q of await b.keys()) { const [id, v] = q.url.split('/').slice(-2); PIC[id] ||= { v, d: await (await b.match(q)).text() }; } });
async function pics() {
  if (picBusy || !K?.who?.name) return; const c = ME && C('me'), want = ME ? { me: c?.pic, coach: K.who.pic } : { coach: K.who.pic, ...Object.fromEntries(S.C.map(c => [c.id, c.pic])) };
  for (const id in PIC) if (PIC[id].v != want[id]) { const v = PIC[id].v; delete PIC[id]; box(b => b.delete(picKey(id, v))); }
  const need = Object.keys(want).filter(id => want[id] && !PIC[id]); if (!need.length) return; picBusy = true;
  try { for (let i = 0; i < need.length; i += 12) { for (const p of await K.pics(need.slice(i, i + 12))) keepPic(p.id, p.v, p.img); if (!D.open && !typing()) render(); } } catch { } picBusy = false;
}
function keepPic(id, v, d) { const old = PIC[id]; if (old) box(b => b.delete(picKey(id, old.v))); delete PIC[id]; if (v && /^data:image\/jpeg;base64,/.test(d)) { PIC[id] = { v, d }; box(b => b.put(picKey(id, v), new Response(d))); } }
/* choosing a picture: drag it, make it bigger, save. Only the small round part leaves the phone, without the place it was taken. */
let crop = null; const PF = document.createElement('input'); PF.type = 'file'; PF.accept = 'image/*'; PF.hidden = true; document.body.append(PF);
PF.addEventListener('change', () => { const f = PF.files[0]; PF.value = ''; if (!f) return; const img = new Image(), u = URL.createObjectURL(f), id = PF.dataset.id;
  img.onload = () => { URL.revokeObjectURL(u); if (!img.naturalWidth) return img.onerror(); crop = { id, img, z: 1, x: .5, y: img.naturalHeight > img.naturalWidth ? .38 : .5 }; show(`<h2>ככה זה ייראה</h2><canvas id="cv" class="crop" width="480" height="480" role="img" aria-label="התמונה שנבחרה"></canvas><p class="soft" style="text-align:center">אפשר לגרור את התמונה עם האצבע.</p><label>להגדיל<input id="cz" type="range" min="1" max="4" step="0.01" value="1"></label>${err}<button class="go" data-a="picSave">לשמור</button>${X}`); paint($('cv')); };
  img.onerror = () => { URL.revokeObjectURL(u); show(`<h2>התמונה לא נפתחה</h2><p>תנסה תמונה אחרת, או צילום מסך של התמונה הזאת.</p>${X}`); }; img.src = u; });
function paint(cv) { const { img, z } = crop, side = Math.min(img.naturalWidth, img.naturalHeight) / z, h = side / 2, W = img.naturalWidth, H = img.naturalHeight; crop.x = Math.max(h / W, Math.min(1 - h / W, crop.x)); crop.y = Math.max(h / H, Math.min(1 - h / H, crop.y)); const g = cv.getContext('2d'); g.fillStyle = '#fffdf7'; g.fillRect(0, 0, cv.width, cv.height); g.imageSmoothingQuality = 'high'; g.drawImage(img, crop.x * W - h, crop.y * H - h, side, side, 0, 0, cv.width, cv.height); }
function shrink() { const cv = document.createElement('canvas'); cv.width = cv.height = 240; paint(cv); for (const q of [.85, .7, .5, .3]) { const d = cv.toDataURL('image/jpeg', q); if (d.length < 30000) return d; } return cv.toDataURL('image/jpeg', .1); }
async function savePic(id, d) { const v = await K.setPic(id, d); keepPic(id, v, d); if (ME) redo(); }

function toast(t, undo) { clearTimeout(toastT); $('toast').innerHTML = `<div><span>${esc(t)}</span>${undo ? '<button data-a="undoAll">לבטל</button>' : ''}</div>`; toastT = setTimeout(() => $('toast').innerHTML = '', 7000); }

/* ---------- pieces ---------- */
const steps = x => `<ol class="st">${x.s.map((t, i) => `<li><i>${i + 1}</i><span>${esc(t)}</span></li>`).join('')}</ol>`;
const colorName = { g: 'עשה', y: 'עשה חלק', x: 'לא יצא', o: 'עוד לפניו' };
const dot = (k, x) => { const c = L.color(k, x, now()); return `<span class="dot ${c}" role="img" aria-label="${colorName[c]}"></span>`; };
const dots = k => `<span class="dots">${k.w.map(x => dot(k, x)).join('')}</span>`;
const key = `<p class="key"><span><i class="dot g"></i>בוצע</span><span><i class="dot y"></i>בוצע חלק</span><span><i class="dot x"></i>לא יצא</span><span><i class="dot"></i>עוד לפנינו</span></p>`;
function when(k, x) { const n = diff(dateOf(k, x), now()), d = DAYS[x.d]; return n == 0 ? 'מתוכנן להיום' : n == 1 ? 'מתוכנן למחר' : n < 0 ? `היה מתוכנן ליום ${d}. אפשר לעשות אותו עכשיו` : `מתוכנן ליום ${d}${n > 6 ? ', ' + new Date(dateOf(k, x)).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' }) : ''}`; }
function strip(k, act) {
  return `<div class="week">${[0, 1, 2, 3, 4, 5, 6].map(i => {
    const date = L.add(k.start, i), d = new Date(date).getDay(), wi = k.w.findIndex(x => x.d == d), x = k.w[wi], today = diff(date, now()) == 0 ? ' now' : '', name = D1[d];
    const body = `<span>${name}</span>${x ? dot(k, x) : '<span class="dot none"></span>'}${today ? '<span>היום</span>' : ''}`;
    return x?.st == 'open' && act ? `<button class="day${today}" data-a="${act}" data-i="${wi}" aria-label="יום ${DAYS[d]}: ${esc(x.t)}">${body}</button>` : `<div class="day${today}">${body}</div>`;
  }).join('')}</div>`;
}
const HILL = 'M384 200C310 196 246 188 262 166S352 152 332 132 208 130 194 112 246 92 214 78 132 80 112 63 98 48 84 40';
const hill = c => `<svg class="hill" viewBox="0 0 400 214" role="img" aria-label="אתה בשבוע ${c.weeks.length}"><circle cx="86" cy="42" r="34" fill="#dcc284" opacity=".2"/><path d="M0 214V120C60 96 120 108 190 96S330 60 400 78C520 108 700 150 1400 160V214Z" fill="#2f5a47"/><path d="M-1000 214V170C-500 165 -140 200 0 88C30 64 58 38 84 38S150 54 214 66 330 100 400 122C500 154 700 190 1400 196V214Z" fill="#1e3a2f"/><path d="${HILL}" fill="none" stroke="#f7f1e3" stroke-opacity=".55" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="0 9"/><path id="tp" d="${HILL}" fill="none" stroke="#dcc284" stroke-width="5" stroke-linecap="round"/><path d="M84 40V12" stroke="#f7f1e3" stroke-width="2.5"/><path d="M84 12L62 19 84 26Z" fill="#dcc284"/><g id="me"></g></svg>`;
function placeOnHill(c) {
  const p = $('tp'); if (!p) return; const n = p.getTotalLength(), k = cur(c), b = (c.weeks.length - 1) % 13, f = Math.max(.012, Math.min(1, (b + k.w.filter(x => x.st != 'open').length / Math.max(1, k.w.length)) / 13)), at = p.getPointAtLength(n * f);
  p.setAttribute('stroke-dasharray', `${n * f} ${n}`); const tx = Math.max(46, Math.min(354, at.x)), up = at.y > 60;
  $('me').innerHTML = `<circle class="new" cx="${at.x}" cy="${at.y}" r="10" fill="#dcc284" stroke="#fffdf7" stroke-width="3.5"/><rect x="${tx - 38}" y="${up ? at.y - 43 : at.y + 16}" width="76" height="26" rx="13" fill="#fffdf7"/><text x="${tx}" y="${up ? at.y - 25 : at.y + 34}" font-size="15" font-weight="800" fill="#1e3a2f">שבוע ${c.weeks.length}</text>`;
}
function trail(c) {
  const n = c.weeks.length, b = Math.floor((n - 1) / 13) * 13, H = 46, cols = Math.max(3, ...c.weeks.slice(b).map(k => k.w.length)), gap = 255 / cols, cx = j => 268 - gap * (j + .5), X = i => 303 + 16 * Math.sin(i * 1.05), Y = i => 50 + i * H; let p = `M${X(0)} ${Y(0)}`, s = '';
  for (let i = 1; i < 13; i++) p += `C${X(i - 1)} ${Y(i - 1) + 22} ${X(i)} ${Y(i) - 22} ${X(i)} ${Y(i)}`;
  for (let i = 0; i < 13; i++) {
    const k = c.weeks[b + i], here = b + i == n - 1, y = Y(i);
    if (here) s += `<rect x="4" y="${y - 22}" width="332" height="44" rx="22" fill="#ece1c8"/>`;
    s += `<circle cx="${X(i)}" cy="${y}" r="14" fill="${here ? '#dcc284' : k ? '#1e3a2f' : '#e9dfc7'}"/><text x="${X(i)}" y="${y + 5}" font-size="14" font-weight="800" fill="${here ? '#152a23' : k ? '#f7f1e3' : '#5a6156'}">${b + i + 1}</text>`;
    for (let j = 0; j < (k ? k.w.length : c.days.length); j++) s += k && isDone(k.w[j]) ? `<g ${lit == `${b + i}-${j}` ? 'class="new"' : ''}><circle cx="${cx(j)}" cy="${y}" r="16" fill="#1e3a2f"/><path d="M${cx(j) - 7} ${y}l5 6 9-11" fill="none" stroke="#dcc284" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></g>`
      : `<circle cx="${cx(j)}" cy="${y}" r="15" fill="${here ? '#fffdf7' : 'none'}" stroke="${here ? '#1e3a2f' : '#b9ad8c'}" stroke-width="2"/>`;
  }
  return `<svg viewBox="0 0 340 ${50 + 13 * H - 18}" role="img" aria-label="שבוע ${n}, ${stats(c).n} אימונים"><text x="303" y="18" font-size="14" font-weight="700" fill="#75571a">שבוע</text>${Array.from({ length: cols }, (_, j) => `<text x="${cx(j)}" y="18" font-size="14" font-weight="700" fill="#75571a">אימון ${j + 1}</text>`).join('')}<path d="${p}" fill="none" stroke="#c9a35a" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="0 10"/>${s}</svg>`;
}
/* Charts run left to right, so that progress looks like a climb. */
function bars(v, first, unit) {
  const W = 340, H = 172, top = Math.max(1, ...v), n = v.length, bw = W / Math.max(n, 4), x = i => bw * (i + .5);
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${unit} לפי שבוע: ${v.map((a, i) => `שבוע ${first + i}, ${a}`).join('. ')}"><path d="M0 142H${W}" stroke="#c8bc9c"/>${v.map((a, i) => { const h = a / top * 112, w = Math.min(38, bw - 8); return `<rect x="${x(i) - w / 2}" y="${142 - h}" width="${w}" height="${h}" rx="5" fill="${i == n - 1 ? '#c9a13f' : '#1e3a2f'}"/>${a ? `<text x="${x(i)}" y="${135 - h}" font-size="15" font-weight="800" fill="#26302b">${a}</text>` : ''}<text x="${x(i)}" y="162" font-size="14" fill="#5a6156">${first + i}</text>`; }).join('')}</svg>`;
}
function climb(v) {
  const W = 340, H = 168, n = v.length, top = Math.max(...v), x = i => 30 + i * (W - 60) / Math.max(1, n - 1), y = a => 136 - a / top * 102, pts = v.map((a, i) => `${x(i)} ${y(a)}`).join('L');
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="ריצה ברצף לפי שבוע: ${v.map((a, i) => `שבוע ${i + 1}, ${a} דקות`).join('. ')}"><path d="M${x(0)} 142L${pts}L${x(n - 1)} 142Z" fill="#dcc284" opacity=".45"/><path d="M8 142H${W - 8}" stroke="#c8bc9c"/><path d="M${pts}" fill="none" stroke="#1e3a2f" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>${v.map((a, i) => { const l = i == n - 1, f = i == 0; return `<circle cx="${x(i)}" cy="${y(a)}" r="${l ? 8 : n > 26 ? 0 : 4}" fill="${l ? '#dcc284' : '#1e3a2f'}" stroke="#1e3a2f" stroke-width="${l ? 3 : 0}"/>${l || f ? `<text x="${x(i)}" y="${y(a) - 15}" font-size="17" font-weight="800" fill="#26302b">${a}</text><text x="${x(i)}" y="162" font-size="14" fill="#5a6156">שבוע ${i + 1}</text>` : ''}`; }).join('')}</svg>`;
}
function medal(m, got = m.got) {
  const a = got ? '#dcc284' : '#e6dcc3', b = got ? '#1e3a2f' : '#f7f1e3', t = got ? '#dcc284' : '#7c7763', pts = Array.from({ length: 32 }, (_, i) => { const r = i % 2 ? 44 : 49, g = i * Math.PI / 16; return `${60 + r * Math.sin(g)},${54 - r * Math.cos(g)}`; }).join(' ');
  const big = m.id == 'back' ? `<path d="M44 60a17 17 0 1 0 5-18M49 30v13h13" fill="none" stroke="${t}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>` : `<text x="60" y="${m.key == 'm' || m.key == 'run' || m.key == 'won' ? 60 : 66}" font-size="${m.goal > 99 ? 27 : 35}" font-weight="900" fill="${t}">${m.goal}</text>${({ m: 'דקות', run: 'ברצף', won: m.goal == 1 ? 'שבוע' : 'שבועות' })[m.key] ? `<text x="60" y="77" font-size="13" font-weight="700" fill="${t}">${({ m: 'דקות', run: 'ברצף', won: m.goal == 1 ? 'שבוע' : 'שבועות' })[m.key]}</text>` : ''}`;
  return `<svg class="medal" viewBox="0 0 120 134" aria-hidden="true"><path d="M38 88L28 130 46 120 58 132 64 96ZM82 88L92 130 74 120 62 132 56 96Z" fill="${got ? '#a63a2b' : '#ddd2b6'}"/><polygon points="${pts}" fill="${a}"/><circle cx="60" cy="54" r="37" fill="${b}"/><circle cx="60" cy="54" r="33" fill="none" stroke="${a}" stroke-width="1.5"/>${big}</svg>`;
}
const left = m => { const n = m.goal - m.have; return m.key == 'n' ? `עוד ${many(n, 'אימון אחד', 'אימונים')}` : m.key == 'm' ? `עוד ${many(n, 'דקה אחת', 'דקות')}` : m.key == 'won' ? `עוד ${many(n, 'שבוע אחד', 'שבועות')}` : `היום אתה על ${mins(m.have)}`; };

/* tests: the same test again, next to the one before it */
const TEST = { 'test-min': [1, 'דקות בלי לעצור', 'כמה דקות רצת בלי לעצור?', 'כמה דקות רץ בלי לעצור?'], 'test-km': [1, 'ק"מ', 'כמה קילומטרים יצאו בטסט?', 'כמה קילומטרים יצאו לו בטסט?'], 'test-time': [-1, 'דקות', 'כמה דקות לקח לך הטסט?', 'כמה דקות לקח לו הטסט?'] };
function tests(c, me) {
  const by = {}; L.all(c).filter(o => TEST[o.x.k] && o.x.res).forEach(o => (by[o.x.k + o.x.m] ||= []).push(o));
  return Object.values(by).reverse().map(l => { const [dir, unit] = TEST[l[0].x.k], a = l[0].x.res, z = l.at(-1).x.res, up = (z - a) * dir > 0; return `<section class="col"><h2>${l.length > 1 && up ? `בטסט הראשון ${a} ${unit}. היום ${z}.` : `הטסט האחרון: ${z} ${unit}.`}</h2><p class="soft">${esc(l[0].x.k == 'test-min' ? 'ריצה רצופה, כל עוד אפשר לדבר.' : l[0].x.s.find(s => /ק"מ|מסלול/.test(s)) || l[0].x.s[1])}</p><div class="list">${l.slice(-6).reverse().map(o => `<div class="item"><span>שבוע ${o.wi + 1}</span><b>${o.x.res} ${unit}</b></div>`).join('')}</div></section>`; }).join('');
}
/* the same charts for him and for the client; only the wording changes */
function charts(c, me) {
  const s = stats(c), k = cur(c), p = c.weeks.at(-2), a = L.minsIn(k), b = p ? L.minsIn(p) : 0, v = c.weeks.slice(-8), first = c.weeks.length - v.length + 1, line = L.runLine(c), f = L.reports(c).filter(o => isDone(o.x)).slice(0, 14), nice = f.filter(o => ['fire', 'great', 'good'].includes(o.x.feel)).length;
  const zaz = me ? 'זזת' : 'הוא זז';
  return `${s.run ? `<section class="col"><h2>${s.run > s.run0 ? (me ? `התחלת מ${s.run0 < 2 ? '' : '-'}${mins(s.run0)}. היום אתה רץ ${mins(s.run)} בלי לעצור.` : `התחיל מ${s.run0 < 2 ? '' : '-'}${mins(s.run0)}. היום רץ ${mins(s.run)} בלי לעצור.`) : (me ? `אתה רץ ${mins(s.run)} בלי לעצור.` : `רץ ${mins(s.run)} בלי לעצור.`)}</h2>${line.length > 1 ? climb(line) : `<p class="soft">מהשבוע השני ${me ? 'תראה' : 'יופיע'} כאן גרף שעולה.</p>`}</section>` : ''}
  ${tests(c, me)}<section class="col"><h2>${a > b && b ? `השבוע ${zaz} ${a} דקות, ${a - b} יותר מהשבוע שעבר.` : `עד היום ${zaz} ${s.m} דקות.`}</h2>${bars(v.map(L.minsIn), first, 'דקות')}<p class="soft">למטה כתוב מספר השבוע. הזהב הוא השבוע הנוכחי.</p></section>
  ${s.km ? `<section class="col"><h2>${s.km} ק"מ עד היום.</h2>${bars(v.map(L.kmIn), first, 'קילומטרים')}</section>` : ''}
  <section class="col"><h2>${nice * 2 >= f.length ? `ב-${nice} מתוך ${f.length} האימונים האחרונים היה ${me ? 'לך' : 'לו'} טוב ומעלה.` : `ככה ${me ? 'הרגשת' : 'הוא הרגיש'} באימונים האחרונים.`}</h2><p class="feels">${[...f].reverse().map(o => `<span role="img" aria-label="${FEEL[o.x.feel].t}">${FEEL[o.x.feel].e}</span>`).join('')}</p><p class="soft">מימין לשמאל, מהישן לחדש.</p></section>
  <section class="col"><h2>${me ? 'השיאים שלך' : 'השיאים שלו'}</h2><div class="recs"><div><b>${s.longest}</b>דקות באימון הכי ארוך</div><div><b>${s.bestWeek}</b>דקות בשבוע הכי חזק</div><div><b>${s.best}</b>${s.best == 1 ? 'שבוע' : 'שבועות'} ברצף עם 2 אימונים ומעלה</div></div></section>`;
}

/* ---------- notifications: the card that offers them, and the settings ---------- */
const HRS = { client: [[6, '6:00'], [12, '12:00'], [17, '17:00'], [20, '20:00']], coach: [[7, '7:00'], [8, '8:00'], [9, '9:00'], [20, '20:00']] };
const bellOn = () => PUSH.on(K.id) && K.push.n > 0, later = () => SYNC.store.get('shvil-later-' + K.id) || { n: 0, at: 0 }, hour = () => HRS[MODE].find(h => h[0] == K.push.h)?.[1];
/* where: 'card' = an offer near the top, until he answers. 'row' = one quiet line at the bottom, always. */
function bell(where) {
  if (!K?.push?.key || U.side != MODE) return ''; const on = bellOn(), l = later(), hide = l.n > 1 || now() - l.at < 7 * L.DAY, card = !on && !hide && !['no', 'old'].includes(PUSH.state());
  if (where == 'card') return card ? `<section class="card bell"><div class="col tight"><h2>${ME ? 'רוצה שאזכיר לך?' : 'לדעת מיד כשלקוח מדווח?'}</h2><p>${ME ? 'תזכורת ביום אימון, והודעה כשהשבוע הבא מוכן. לא יותר מאחת ביום.' : 'התראה לטלפון על כל דיווח, וסיכום קצר בבוקר.'}</p></div><button class="dk" data-a="bell">${ME ? 'כן, תזכיר לי' : 'להפעיל התראות'}</button><button class="txt" data-a="bellNo">לא עכשיו</button></section>` : '';
  return card ? '' : `<div class="item bellrow"><span><b>${on ? 'התראות דולקות' : 'התראות כבויות'}</b><small>${on ? (ME ? (K.push.h ? `תזכורת ביום אימון ב-${hour() || K.push.h + ':00'}` : 'רק כשהשבוע הבא מוכן') : (K.push.all ? 'על כל דיווח' : 'רק על מה שחשוב') + (K.push.h ? `, וסיכום ב-${hour() || K.push.h + ':00'}` : '')) : ME ? 'תזכורת ביום אימון, לא יותר מאחת ביום' : 'לדעת מיד כשלקוח מדווח'}</small></span><button data-a="${on ? 'bellSet' : 'bell'}">${on ? 'לשנות' : 'להפעיל'}</button></div>`;
}
const SHARE = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 9H5v12h14V9h-3M12 15V3M8 7l4-4 4 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>', PLUS = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const APP = ME ? 'השביל שלי' : 'הלקוחות שלי', ol = l => `<ol class="st">${l.map((t, i) => `<li><i>${i + 1}</i><span>${t}</span></li>`).join('')}</ol>`;
const HELP = {
  icon: () => `<h2>להוסיף למסך הבית</h2>${ol(PUSH.ios ? [`לחץ על כפתור השיתוף ${SHARE}<br><small>לא רואה אותו? לחץ קודם על שלוש הנקודות ••• ליד הכתובת.</small>`, `תגלול ותבחר <b>הוספה למסך הבית</b> ${PLUS}`, 'לחץ <b>הוסף</b>.'] : ['לחץ על שלוש הנקודות של הדפדפן.', 'תבחר <b>הוספה למסך הבית</b> או <b>התקנת האפליקציה</b>.', 'תאשר.'])}`,
  home: () => `<h2>באייפון זה עובד מהמסך הבית</h2><p>עושים את זה פעם אחת, חצי דקה.</p>${ol([`לחץ על כפתור השיתוף ${SHARE}<br><small>לא רואה אותו? לחץ קודם על שלוש הנקודות ••• ליד הכתובת.</small>`, `תגלול ותבחר <b>הוספה למסך הבית</b> ${PLUS}`, 'לחץ <b>הוסף</b>.<br><small>אם מופיע מתג "פתיחה כאפליקציה", תשאיר אותו דולק.</small>', `תצא מהדפדפן, תפתח את האייקון החדש <b>"${APP}"</b>, ${ME ? 'ולחץ שם שוב על <b>כן, תזכיר לי</b>.' : 'תיכנס עם הקוד שלך, ולחץ שם שוב על <b>להפעיל התראות</b>.'}`])}`,
  app: () => `<h2>צריך לפתוח בדפדפן</h2><p>העמוד נפתח עכשיו בתוך אפליקציה אחרת, ושם אי אפשר לקבל התראות.</p>${ol(['לחץ על שלוש הנקודות למעלה.', 'תבחר <b>פתיחה בדפדפן</b> או <b>פתיחה ב-Chrome</b>.', 'לחץ שם שוב על הכפתור של ההתראות.'])}`,
  denied: () => `<h2>ההתראות חסומות בטלפון</h2><p>פעם לחצת "לא לאשר", אז רק אתה יכול לפתוח את זה.</p>${ol(PUSH.ios ? ['תפתח את <b>הגדרות</b> של האייפון.', 'לחץ <b>עדכונים</b> (Notifications).', `תבחר <b>"${APP}"</b>, ותדליק.`, 'תחזור לכאן ולחץ שוב.'] : ['לחץ על הסמל שליד הכתובת למעלה.', 'לחץ <b>הרשאות</b>, ואז <b>התראות</b>.', 'תבחר <b>אישור</b>, תחזור לכאן ולחץ שוב.'])}`,
  old: () => '<h2>האייפון צריך עדכון</h2><p>התראות עובדות מגרסה 16.4 ומעלה. בהגדרות של האייפון: כללי, ואז עדכון תוכנה.</p>',
  no: () => '<h2>הדפדפן הזה לא תומך בהתראות</h2><p>תפתח את העמוד בטלפון, ב-Chrome או ב-Safari.</p>'
};
function bellDialog(first) {
  const p = K.push, h = `<div class="col" style="gap:8px"><p><b>${ME ? 'מתי להזכיר לך ביום אימון?' : 'מתי לשלוח סיכום יומי?'}</b></p><div class="hrs">${[...HRS[MODE], [0, ME ? 'בלי תזכורות' : 'בלי סיכום']].map(([v, t]) => `<button data-a="bellH" data-v="${v}" aria-pressed="${p.h == v}">${t}</button>`).join('')}</div></div>`;
  show(`<h2>${first ? 'שלחתי לך התראה לניסיון' : 'ההתראות שלך'}</h2>${first ? '<p>היא אמורה לקפוץ עכשיו.</p>' : ''}${ME ? '' : `<div class="col" style="gap:8px"><p><b>על מה להודיע?</b></p><div class="hrs two2"><button data-a="bellAll" data-v="1" aria-pressed="${p.all}">כל דיווח</button><button data-a="bellAll" data-v="" aria-pressed="${!p.all}">רק מה שחשוב</button></div><p class="soft">חשוב = לקוח שצריך אותך, או שסיים את השבוע.</p></div>`}${h}${err}<button class="go" data-a="x">${first ? 'קיבלתי' : 'סיימתי'}</button><button class="txt" data-a="bellTest">לא קפץ כלום? לנסות שוב</button>${first ? '' : '<button class="txt bad" data-a="bellOff">לכבות התראות במכשיר הזה</button>'}`);
}
const bellFail = e => ({ denied: 'לא אישרת התראות. אפשר לשנות את זה בהגדרות הטלפון.', closed: 'סגרת את השאלה בלי לענות. לחץ שוב, ותבחר "אישור".', net: 'אין חיבור כרגע. תנסה שוב עוד רגע.', slow: 'הטלפון לא ענה. תנסה שוב עוד רגע.' })[e?.code] || 'לא הצליח הפעם. תנסה שוב עוד רגע.';

/* ---------- settings ---------- */
const GEAR = '<button class="gear" data-a="gear" aria-label="הגדרות"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.3 2.5h3.4l.5 2.6 1.8.8 2.2-1.5 2.4 2.4-1.5 2.2.8 1.8 2.6.5v3.4l-2.6.5-.8 1.8 1.5 2.2-2.4 2.4-2.2-1.5-1.8.8-.5 2.6h-3.4l-.5-2.6-1.8-.8-2.2 1.5-2.4-2.4 1.5-2.2-.8-1.8-2.6-.5v-3.4l2.6-.5.8-1.8-1.5-2.2 2.4-2.4 2.2 1.5 1.8-.8Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.2" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></button>';
let install = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); install = e; }); addEventListener('appinstalled', () => { install = null; });
const picRow = (id, name, v) => `<div class="picrow">${av(id, name, v, 'big')}<div class="col" style="gap:4px"><button data-a="picAsk" data-id="${id}">${v ? 'להחליף תמונה' : 'לבחור תמונה'}</button>${v ? `<button class="txt bad" data-a="picDel" data-id="${id}">להסיר תמונה</button>` : ''}</div></div>`;
function settings() {
  const c = ME && C('me'), name = ME ? c.name : AV(), b = c?.mode == 'end' ? '' : bell('row') || bell('card'), ready = !!K.who?.name;
  return `<header class="head"><div class="wrap"><button class="end" data-a="back">חזרה</button><h1>הגדרות</h1></div></header><div class="wrap">
  ${ready ? `<section class="col"><h2>${ME ? 'הפרופיל שלי' : 'ככה הלקוחות רואים אותך'}</h2>${picRow(ME ? 'me' : 'coach', name, ME ? c.pic : K.who.pic)}<label>שם<input id="sn" maxlength="40" value="${esc(name)}" autocomplete="off"></label>${err}<button class="dk" data-a="saveName">לשמור את השם</button>${ME ? `<p class="soft">את התמונה והשם רואים רק אתה ו${AV()}.</p>` : '<p class="soft">בלי תמונה, לקוח חדש רואה את התמונה מדף הנחיתה.</p>'}</section>` : ''}
  ${b ? `<section class="col"><h2>התראות</h2>${b}</section>` : ''}
  ${PUSH.home ? '' : `<section class="col"><h2>אייקון במסך הבית</h2><p>ככה נכנסים בלחיצה אחת, בלי לחפש את הקישור.</p><button data-a="icon">להוסיף למסך הבית</button></section>`}
  ${ME ? `<section class="col"><h2>משהו לא נכון?</h2><p>את הטלפון, הימים והאימונים רק ${AV()} משנה.</p><button data-a="ask">לכתוב ל${AV()}</button></section><p class="soft">העמוד הזה אישי, אל תעביר את הקישור. <a href="../privacy.html">מדיניות הפרטיות</a></p>`
    : `<section class="col"><h2>קוד הכניסה</h2><p>מחליפים אותו בגיליון: שביל ההתמדה, ואז להגדיר קוד כניסה. זה גם מנתק את כל המכשירים.</p></section><section class="col"><h2>עוד</h2><button data-a="export">להעתיק את כל התבניות כטקסט</button><button class="txt bad end" data-a="logout">לצאת מהמערכת במכשיר הזה</button></section>`}</div>`;
}

/* ---------- client ---------- */
function client() { const c = C(U.me); return U.ctab == 'prog' ? progress(c) : today(c); }
function progress(c) {
  const s = stats(c), m = L.medals(c), got = m.filter(x => x.got), nx = L.nextMedal(c);
  const wall = `<section class="col"><h2>${got.length ? `${many(got.length, 'מדליה אחת', 'מדליות')} כבר שלך` : 'המדליות שמחכות לך'}</h2>${nx ? `<div class="col" style="gap:6px"><p><b>${left(nx)}</b>${nx.key == 'run' ? ', והמדליה הבאה היא' : ' למדליה'} "${nx.name}"</p><div class="bar"><i style="width:${Math.max(4, nx.have / nx.goal * 100)}%"></i></div></div>` : ''}<div class="medals">${[...got, ...m.filter(x => !x.got)].map(x => `<button data-a="medal" data-id="${x.id}" class="${x.got ? '' : 'no'}">${medal(x)}<span>${x.name}</span></button>`).join('')}</div></section>`;
  return `<header class="head"><div class="wrap"><h1>ההתקדמות שלי</h1>${s.n ? '' : '<p>אחרי האימון הראשון יתחילו להופיע כאן המספרים שלך.</p>'}</div></header><div class="wrap">${s.n ? charts(c, 1) + wall : wall}</div>`;
}
function today(c) {
  const s = stats(c), k = cur(c), J = justOf(c), opens = k.w.map((x, i) => i).filter(i => k.w[i].st == 'open').sort((a, b) => dateOf(k, k.w[a]) - dateOf(k, k.w[b])), i = opens.includes(U.pick) ? U.pick : opens[0], x = k.w[i], nx = L.nextMedal(c), undo = J ? '<button class="txt" data-a="undo">טעיתי, לבטל את הדיווח</button>' : '';
  const hero = s.n ? `<header class="hero"><div class="in ${PIC[c.id] ? 'withav' : ''}">${PIC[c.id] ? av(c.id, c.name, c.pic, 'mid') : ''}<h1>היי ${esc(c.name)}, תראה כמה עלית</h1></div>${hill(c)}</header><div class="nums"><div><div><b>${s.n}</b>${s.n == 1 ? 'אימון' : 'אימונים'}</div><div><b>${s.m}</b>דקות</div>${s.won ? `<div><b>${s.won}</b>${s.won == 1 ? 'שבוע שניצחת' : 'שבועות שניצחת'}</div>` : ''}</div></div>`
    : `<header class="hero"><div class="in first"><div><h1>היי ${esc(c.name)}, ${c.since ? 'ממשיכים בשביל' : 'השביל שלך מתחיל כאן'}</h1><p style="margin-top:10px">${c.since ? `אנחנו מתאמנים ביחד מאז ${sinceOf(c)}. מהיום כל אימון שלך גם נרשם כאן.` : 'אני לא מצפה שלא תפספס אף אימון. אני כן מצפה שלא תיעלם.'}</p><p style="margin-top:6px"><b>${AV()}</b></p></div>${PIC.coach ? `<img class="round" src="${esc(PIC.coach.d)}" alt="${AV()}">` : `<img src="../assets/aviv.png" alt="${AV()}">`}</div></header>`;
  let card;
  if (c.mode == 'end') card = `<section class="card"><h2>סיימת את הדרך איתי</h2><p>כל מה שבנית נשאר שלך. תמשיך לזוז.</p><button class="go" data-a="nav" data-v="prog">לראות את כל הדרך</button></section>`;
  else if (c.mode == 'hold') card = `<section class="card"><h2>אתה בהפסקה</h2><p>הכל שמור ומחכה לך. כשתרצה לחזור, תכתוב לי.</p><button class="go" data-a="say" data-v="hold">לכתוב ל${AV()} שחזרתי</button></section>`;
  else if (c.paused) card = `<div class="stop"><h2>עוצרים רגע</h2><p>אמרת שכאב לך. לא רצים עד ש${AV()} חוזר אליך.</p><p><b>כאב בחזה, סחרחורת או קוצר נשימה חריג?</b> פונים מיד לעזרה רפואית (מד"א 101). לא מחכים לתשובה מ${AV()}.</p></div><button class="go" data-a="say" data-v="pain">לכתוב ל${AV()} איפה כואב</button>${undo}`;
  else card = (J ? (isDone(J) ? `<div class="say">זה אימון מספר ${s.n} שלך. נשאר רק לספר ל${AV()}.</div><button class="go" data-a="say" data-v="done">לשלוח ל${AV()} בוואטסאפ</button>${undo}` : `<div class="say">בסדר גמור. אימון אחד לא הורס תהליך. ממשיכים לאימון הבא.</div><button data-a="say" data-v="miss">לכתוב ל${AV()} מה קרה</button>${undo}`) : '') +
    (x ? `<section class="card"><div class="col tight"><h2>${J ? 'האימון הבא' : 'האימון שלך'}: ${esc(x.t)}</h2><p class="soft">${when(k, x)}. ${x.m} דקות בסך הכל.</p>${x.g ? `<p class="goal"><b>המטרה:</b> ${esc(x.g)}</p>` : ''}</div>${steps(x)}${x.r && ['walk', 'long'].includes(M.kindOf(x)) ? '<p class="soft">מבחן הדיבור: תגיד משפט שלם בקול. לא יצא? תאט.</p>' : ''}<button class="go" data-a="done" data-i="${i}">סיימתי</button><button class="txt" data-a="miss" data-i="${i}">לא יצא לי הפעם</button></section>`
      : `<section class="card"><h2>סיימת את השבוע</h2><p>${AV()} עובר על הדיווחים שלך ומכין את השבוע הבא. הוא יופיע כאן.</p></section>`);
  return `${hero}<div class="wrap">${!c.mode && !c.paused && ME && PUSH.home ? bell('card') : ''}<div class="col">${card}</div>${!c.mode && !c.paused && !(ME && PUSH.home) ? bell('card') : ''}
  ${!c.mode && !c.paused ? `<section class="col"><h2>השבוע שלך</h2>${strip(k, 'pick')}${key}${opens.length > 1 ? '<p class="soft">רוצה להחליף סדר? תלחץ על אימון אחר.</p>' : ''}</section>` : ''}
  ${nx && !c.mode && !c.paused ? `<section class="item" style="border:0;padding:0;grid-template-columns:70px minmax(0,1fr)">${medal(nx)}<div class="col" style="gap:7px"><p><b>${left(nx)}</b>${nx.key == 'run' ? ', והמדליה הבאה היא' : ' למדליה'} "${nx.name}"</p><div class="bar"><i style="width:${Math.max(4, nx.have / nx.goal * 100)}%"></i></div></div></section>` : ''}
  <section class="col"><h2>השביל שלך</h2><p class="soft">2 אימונים בשבוע? ניצחת. פספסת? העיגול נשאר ריק וממשיכים.</p>${trail(c)}</section><p class="say">אנחנו לא מחפשים להיות מושלמים. אנחנו מחפשים להיות ברצף!</p>
  <p class="soft">${c.weeks.length < 2 && !(ME && PUSH.home) ? 'טיפ: תשמור את העמוד במסך הבית של הטלפון, וככה הוא תמיד אצלך. ' : ''}העמוד הזה אישי, אל תעביר את הקישור. מה שאתה מדווח נשמר בגוגל, ורק אתה ו${AV()} רואים. <a href="../privacy.html">פרטיות</a></p></div>`;
}

/* ---------- coach ---------- */
const pill = s => `<span class="pill ${s.k}">${s.label}</span>`, alive = s => !['hold', 'end'].includes(s.k);
const rows = () => S.C.map(c => ({ c, s: status(c, now()) }));
const inSales = () => !ME && U.side == 'coach' && U.tab == 'sales' && !!SELL?.on(), SELL = window.SALES;
function coach() { return U.open && C(U.open) ? detail(C(U.open)) : inSales() ? SELL.view() : big() && ['today', 'table', 'rules'].includes(U.tab) ? FAC.view(U.tab) : U.tab == 'table' ? table() : U.tab == 'tpl' ? (U.lib ? libView() : U.tpl ? tplEdit(S.T.find(t => t.id == U.tpl)) : tplList()) : home(); }
function home() {
  const R = rows(), red = R.filter(r => r.s.k == 'pain' || r.s.k == 'gone'), wait = R.filter(r => r.s.k == 'wait'), act = R.filter(r => alive(r.s)), week = act.filter(r => L.reports(r.c).some(o => isDone(o.x) && diff(now(), o.x.at) < 7)), n = red.length + wait.length;
  const news = act.filter(r => r.s.k != 'pain').flatMap(r => L.reports(r.c).filter(o => !o.x.seen && diff(now(), o.x.at) < 2).map(o => ({ ...o, c: r.c }))).sort((a, b) => b.x.at - a.x.at);
  const sec = (t, col, l, btn) => l.length ? `<section class="col"><div class="sec"><i style="background:${col}"></i><h2>${t} (${l.length})</h2></div><div class="list">${l.map(btn).join('')}</div></section>` : '', nm = (c, t) => `<button class="name pic" data-a="open" data-id="${c.id}">${av(c.id, c.name, c.pic)}<b>${esc(c.name)}<span>${esc(t)}</span></b></button>`;
  return `<header class="head"><div class="wrap"><h1>${n ? `${many(n, 'לקוח אחד מחכה', 'לקוחות מחכים')} לך` : 'הכל מטופל. אף אחד לא מחכה לך'}</h1><div class="kpi"><button data-a="filter" data-v="all"><b>${act.length}</b>פעילים</button><button data-a="filter" data-v="all"><b>${week.length}</b>התאמנו ב-7 ימים</button><button data-a="filter" data-v="gone"><b>${R.filter(r => r.s.k == 'gone').length}</b>נעלמו</button></div></div></header><div class="wrap wide">${SELL?.on() && SELL.count() ? `<button class="tosell" data-a="nav" data-v="sales"><b>${many(SELL.count(), 'ליד אחד מחכה', 'לידים מחכים')} לך</b><span>למכירות</span></button>` : ''}${bell('card')}<div class="two"><div class="col" style="gap:28px">
  ${sec('צריכים אותך עכשיו', '#a63a2b', red, ({ c, s }) => `<div class="item">${nm(c, s.why)}<button data-a="wa" data-id="${c.id}">הודעה</button></div>`)}
  ${sec('לאשר שבוע הבא', '#d9a02b', wait, ({ c }) => `<div class="item">${nm(c, offer(c).why)}<button class="dk" data-a="ok" data-id="${c.id}">לאשר</button></div>`)}</div>
  ${sec('דיווחים חדשים', '#2f7d54', news.slice(0, 10), o => `<div class="item">${nm(o.c, isDone(o.x) ? `${FEEL[o.x.feel].e} ${FEEL[o.x.feel].t}, ${o.x.mins} דקות. ${ago(diff(now(), o.x.at))}${o.x.note ? `. "${o.x.note}"` : ''}` : `לא יצא לו האימון. ${ago(diff(now(), o.x.at))}`)}<button data-a="cheer" data-id="${o.c.id}" data-w="${o.wi}" data-i="${o.i}">${isDone(o.x) ? 'לפרגן' : 'הודעה'}</button></div>`) || '<p class="soft">אין דיווחים חדשים.</p>'}</div></div>`;
}
const FS = [['all', 'הכל'], ['pain', 'כאב'], ['gone', 'נעלם'], ['wait', 'לאשר'], ['new', 'חדש'], ['ok', 'פעיל'], ['hold', 'בהפסקה'], ['end', 'סיים']];
const seniority = c => c.since ? new Date(+c.since.slice(0, 4), +c.since.slice(5) - 1).getTime() : c.weeks[0].start;
function body() {
  const q = U.q.trim(), rank = Object.fromEntries(FS.map((f, i) => [f[0], i])), lastN = s => s.last ?? 999;
  const l = rows().filter(r => (U.f == 'all' ? q || r.s.k != 'end' : r.s.k == U.f) && r.c.name.includes(q)).sort((a, b) => (U.sort == 'state' ? rank[a.s.k] - rank[b.s.k] : U.sort == 'last' ? lastN(b.s) - lastN(a.s) : U.sort == 'week' ? seniority(a.c) - seniority(b.c) : 0) || a.c.name.localeCompare(b.c.name, 'he'));
  return l.length ? l.map(({ c, s }) => { const r = L.rate(c, now()); return `<tr data-a="open" data-id="${c.id}"><td><button class="name pic" data-a="open" data-id="${c.id}">${av(c.id, c.name, c.pic)}<b>${esc(c.name)}</b></button></td><td>${pill(s)}</td><td>${c.weeks.length}</td><td>${dots(cur(c))}</td><td>${s.last == null ? 'עוד לא' : s.last == 0 ? 'היום' : s.last == 1 ? 'אתמול' : s.last + ' ימים'}</td><td class="more">${r == null ? '' : r + '%'}</td><td class="more">${esc(planOf(c))}</td></tr>`; }).join('') : `<tr><td colspan="7">${q ? `אין לקוח בשם "${esc(q)}".` : 'אין לקוחות במצב הזה.'}</td></tr>`;
}
function table() {
  const R = rows(), n = k => k == 'all' ? R.filter(r => r.s.k != 'end').length : R.filter(r => r.s.k == k).length;
  return `<header class="head"><div class="wrap wide"><h1>הלקוחות שלי</h1></div></header><div class="wrap wide" style="gap:16px"><button class="go" data-a="add">לקוח חדש</button><div class="tools"><input id="q" type="search" placeholder="חיפוש לפי שם" aria-label="חיפוש לפי שם" value="${esc(U.q)}" autocomplete="off"><div class="chips">${FS.filter(f => n(f[0]) || f[0] == U.f).map(([k, t]) => `<button data-a="filter" data-v="${k}" aria-pressed="${U.f == k}">${t} ${n(k)}</button>`).join('')}</div><select id="sort" aria-label="סדר">${[['name', 'לפי א-ב'], ['state', 'לפי מצב, הדחופים למעלה'], ['last', 'מי לא דיווח הכי הרבה זמן'], ['week', 'הוותיקים למעלה']].map(([k, t]) => `<option value="${k}" ${U.sort == k ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
  <table><thead><tr><th>שם</th><th>סטטוס</th><th>שבוע</th><th>השבוע</th><th>דיווח</th><th class="more">ביצוע</th><th class="more">תוכנית</th></tr></thead><tbody id="tb">${body()}</tbody></table>${key}</div>`;
}
/* report for him, or correct what he reported */
const repBtn = (wi, i, x) => V4() ? `<button data-a="rep" data-w="${wi}" data-i="${i}">${x.st == 'open' ? 'לדווח' : 'לתקן'}</button>` : '';
/* where he is in the method, and what comes after this week if all goes well */
function road(c) {
  if (!V4() || c.mode == 'end') return ''; const p = c.prog; if (!p) return `<section class="item" style="border:0;padding:0"><span><b>מתאמן לפי תבנית</b><small>${esc(tplOf(c)?.name)}. אפשר לבנות לו תוכנית אישית לפי השיטה שלך.</small></span><button data-a="prog">לבנות</button></section>`;
  const w = p.wk < 0 ? M.ahead(p, c.days, S.lib, L.add(cur(c).start, 7), 4) : M.ahead(p, c.days, S.lib, cur(c).start, 5).slice(1), n = c.weeks.length;
  return `<section class="card"><div class="col tight"><h2>${p.wk < 0 ? 'עובר לשיטה מהשבוע הבא' : M.place(p)}</h2><p>רמה: <b>${M.LV[p.lvl]}</b>. הדגש במחזור הזה: ${M.FN[M.focus(p)]}.</p><p class="soft">אימון רגיל עד ${p.cap} דקות, הארוך עד ${p.max}.${p.goal ? ` המטרה שלו: ${esc(p.goal)}.` : ''}</p></div><details><summary>מה מחכה לו בהמשך</summary><div class="list">${w.map(({ p, week }, i) => `<div class="ahead"><b>שבוע ${n + i + 1}${p.wk == 3 ? ', פריקה וטסט' : p.wk == 0 && i ? ', מחזור חדש' : ''}</b><span>${week.w.map(x => `${esc(x.t)} ${x.m}\u00a0דק׳`).join('<br>')}</span></div>`).join('')}</div><p class="soft">ככה זה ייראה אם הכל הולך טוב. כל שבוע אתה מאשר.</p></details><button data-a="prog">לשנות את התוכנית</button></section>`;
}
const line = (x, i, btn, extra = '') => `<div class="item"><span><b>${i + 1}. ${esc(x.t)}, ${x.m} דקות</b><small>${extra}${esc(x.s.length > 7 ? x.s.slice(0, 3).join(' ← ') + ` ← ועוד ${x.s.length - 3} שורות` : x.s.join(' ← '))}</small></span>${btn}</div>`;
function detail(c) {
  const s = status(c, now()), k = cur(c), t = tplOf(c), p = s.k == 'wait' ? offer(c) : null, st = stats(c), r = L.rate(c, now()), wd = L.weakDay(c, now()), B = (v, l) => `<button data-a="dtab" data-v="${v}" aria-pressed="${U.dtab == v}">${l}</button>`;
  const byDay = w => w.map((x, i) => ({ x, i })), plan = () => `${p ? `<section class="col"><h2>הצעה לשבוע ${c.weeks.length + 1}</h2><p>${esc(p.why)}.</p><div class="list">${byDay(p.week.w).map(({ x, i }) => line(x, i, `<button data-a="edit" data-w="draft" data-i="${i}">לשנות</button>`, `יום ${DAYS[x.d]}. `)).join('')}</div><button class="txt end" data-a="addTo" data-w="draft">להוסיף אימון</button><button class="go" data-a="ok" data-id="${c.id}">לאשר ולהציג לו</button></section>` : ''}
   <section class="col"><h2>שבוע ${c.weeks.length}</h2>${strip(k, 'editDay')}${key}<div class="list">${byDay(k.w).map(({ x, i }) => line(x, i, x.st == 'open' && c.mode != 'end' ? `<span class="btns">${repBtn(c.weeks.length - 1, i, x)}<button data-a="edit" data-w="cur" data-i="${i}">לשנות</button></span>` : `<span class="btns"><span class="soft">${x.st == 'open' ? '' : colorName[L.color(k, x, now())]}</span>${repBtn(c.weeks.length - 1, i, x)}</span>`, `יום ${DAYS[x.d]}. `)).join('')}</div>${s.k != 'wait' && c.mode != 'end' ? '<button class="txt end" data-a="addTo" data-w="cur">להוסיף אימון</button>' : ''}</section>
   ${road(c)}
   <section class="col"><h2>כל הדרך</h2>${V4() ? '<p class="soft">לחיצה על שבוע פותחת אותו: אפשר לדווח ולתקן.</p>' : ''}<div class="grid">${c.weeks.map((w, i) => V4() ? `<button data-a="wk" data-w="${i}"><b>שבוע ${i + 1}</b>${dots(w)}<span class="soft">${L.minsIn(w)} דקות</span></button>` : `<div><b>שבוע ${i + 1}</b>${dots(w)}<span class="soft">${L.minsIn(w)} דקות</span></div>`).reverse().join('')}</div></section>`;
  const data = () => st.n ? `<div class="two"><section class="col"><h2>עשה ${r}% מהאימונים שלו</h2><div class="bar"><i style="width:${r}%"></i></div><p>${wd ? `נוטה לפספס ביום ${DAYS[wd.d]}: ${wd.miss} מתוך ${wd.n}. אולי כדאי להחליף יום.` : 'אין יום קבוע שהוא מפספס בו.'}</p><p>${L.medals(c).filter(m => m.got).length} מדליות עד היום.</p></section>${charts(c, 0)}</div>` : '<p>עוד אין נתונים. הם יופיעו אחרי האימון הראשון שלו.</p>';
  const log = () => { const l = L.reports(c); return `<label>הערות פרטיות <small>רק אתה רואה. נשמר לבד.</small><textarea id="note" rows="3">${esc(c.note)}</textarea></label><section class="col"><h2>דיווחים (${l.length})</h2>${l.length ? `<div class="list">${l.slice(0, 30).map(({ x, wi, i }) => `<div class="item"><span><b>${isDone(x) ? `${FEEL[x.feel].e} ${FEEL[x.feel].t}, ${x.mins} דקות${x.km ? `, ${x.km} ק"מ` : ''}` : 'לא יצא לו'}</b><small>שבוע ${wi + 1}, אימון ${i + 1}${x.note ? `. "${esc(x.note)}"` : ''}</small></span><span class="btns"><span class="soft">${ago(diff(now(), x.at))}</span>${repBtn(wi, i, x)}</span></div>`).join('')}</div>` : '<p class="soft">עוד אין דיווחים.</p>'}</section>`; };
  return `<header class="head"><div class="wrap wide"><button class="end" data-a="back">חזרה</button><div class="row who">${av(c.id, c.name, c.pic, 'mid')}<h1>${esc(c.name)}</h1>${pill(s)}</div><p>${esc(planOf(c))}. ימים: ${c.days.map(d => DAYS[d]).join(', ')}.${K.push.key ? ` התראות: ${K.push.on?.[c.id] ? 'דולקות אצלו' : 'עוד לא הפעיל'}.` : ''}${c.since ? `<br>מתאמן איתך מאז ${sinceOf(c)}.` : ''}<br>עד היום ${many(st.n, 'אימון אחד', 'אימונים')} ו-${st.m} דקות.</p></div></header><div class="wrap wide">
  ${(s.k == 'pain' || s.k == 'gone') && !(big() && U.dtab == 'look') ? `<div class="stop"><h2>${s.k == 'gone' ? 'שקט מדי' : 'כאב'}</h2><p>${s.why}.${s.k == 'pain' && L.reports(c)[0]?.x.note ? ` הוא כתב: "${esc(L.reports(c)[0].x.note)}"` : ''}</p></div>` : ''}
  <div class="col"><button class="go" data-a="wa" data-id="${c.id}">הודעה בוואטסאפ</button><div class="row eq">${!c.paused || big() && U.dtab == 'look' ? '' : big() ? `<button class="dk" data-a="fFreeQ" data-id="${c.id}">לשחרר</button>` : '<button class="dk" data-a="resume">אפשר לו להמשיך</button>'}<button data-a="see">מה הוא רואה</button><button data-a="more">פרטים וסטטוס</button></div></div>
  <div class="seg lite">${big() ? B('look', 'מבט') : ''}${B('plan', 'תוכנית')}${B('data', 'נתונים')}${B('log', 'דיווחים')}</div>${U.dtab == 'look' && big() ? FAC.look(c) : U.dtab == 'data' ? data() : U.dtab == 'log' ? log() : plan()}<button class="txt bad end" data-a="out">להסיר את הלקוח</button></div>`;
}
/* ---------- templates and library ---------- */
function tplList() {
  return `<header class="head"><div class="wrap"><h1>התבניות שלי</h1><p>שינוי כאן משפיע על לקוחות חדשים ועל השבועות הבאים. שבוע שלקוח כבר קיבל לא משתנה.</p></div></header><div class="wrap"><div class="col">${S.T.map(t => { const n = S.C.filter(c => c.tpl == t.id).length; return `<section class="card"><div class="col tight"><h2>${esc(t.name)}</h2><p class="soft">${esc(t.who)}</p><p>${many(t.weeks.length, 'שבוע אחד', 'שבועות')}, ${n ? many(n, 'לקוח אחד', 'לקוחות') : 'אין עליה לקוחות'}</p></div><div class="row eq"><button class="dk" data-a="tpl" data-id="${t.id}">לערוך</button><button data-a="tplCopy" data-id="${t.id}">לשכפל</button></div></section>`; }).join('')}<button class="go" data-a="tplNew">תבנית חדשה</button></div>
  <section class="col"><h2>ספריית האימונים</h2><p>${S.lib.length} אימונים, מסודרים לפי סוג ורמה. ${V4() ? 'מהם נבנות התוכניות לפי השיטה, ואפשר להוסיף אימון לכל לקוח בלחיצה.' : 'אימון שבנית פעם אחת, ומוסיפים אותו לכל לקוח בלחיצה.'}</p><button data-a="lib">לפתוח את הספרייה</button></section>
</div>`;
}
function tplEdit(t) {
  return `<header class="head"><div class="wrap"><button class="end" data-a="back">חזרה לתבניות</button><h1>${esc(t.name)}</h1></div></header><div class="wrap"><div class="col"><label>שם התבנית<input id="tn" maxlength="40" value="${esc(t.name)}"></label><label>למי היא מתאימה<input id="tw" maxlength="80" value="${esc(t.who)}"></label><label>מה בא אחריה <small>כשמסיימים אותה, זה מה שיוצע לך</small><select id="tx"><option value="">${V4() ? 'להמשיך לפי השיטה, בלי סוף' : 'לחזור על השבוע האחרון'}</option>${S.T.filter(o => o != t).map(o => `<option value="${o.id}" ${o.id == t.next ? 'selected' : ''}>${esc(o.name)}</option>`).join('')}</select></label>${t.next && S.T.some(o => o.id == t.next) && t.weeks.at(-1).length && !L.follow(t, S.T) ? '<p class="soft">אין בה שבוע שמתאים כצעד הבא (קצת יותר קשה, לא קפיצה), אז ' + (V4() ? 'הוא ימשיך לפי השיטה' : 'יוצע לך לחזור על השבוע האחרון') + '.</p>' : ''}</div>
  ${t.weeks.map((w, wi) => `<section class="card"><h2>שבוע ${wi + 1}</h2>${w.length ? `<div class="list">${w.map((x, i) => line(x, i, `<button data-a="tEdit" data-w="${wi}" data-i="${i}">לשנות</button>`)).join('')}</div>` : '<p class="soft">אין עדיין אימונים בשבוע הזה.</p>'}<button data-a="tAdd" data-w="${wi}">להוסיף אימון</button><div class="row"><button class="txt" data-a="wCopy" data-w="${wi}">לשכפל שבוע</button>${t.weeks.length > 1 ? `<button class="txt bad" data-a="wDel" data-w="${wi}">למחוק שבוע</button>` : ''}</div></section>`).join('')}
  <button class="go" data-a="wNew">להוסיף שבוע ${t.weeks.length + 1}</button><p class="soft">מי שמתאמן פעמיים בשבוע מקבל רק את אימונים 1 ו-2.</p><button class="txt bad" data-a="tplDel">למחוק את התבנית</button></div>`;
}
const libView = () => `<header class="head"><div class="wrap"><button class="end" data-a="back">חזרה לתבניות</button><h1>ספריית האימונים</h1></div></header><div class="wrap"><button class="go" data-a="libNew">אימון חדש</button>${shelf('libEdit', 'לשנות')}</div>`;
/* the library, by kind and by level. The same list in its own screen and when choosing a workout for a client. */
function shelf(act, label) {
  const kinds = { ...M.KIND, mine: 'אחרים' }, lv = x => U.ll == 'all' || !x.l || x.l == U.ll, n = k => S.lib.filter(x => lv(x) && (k == 'all' || M.kindOf(x) == k)).length, l = S.lib.map((x, i) => ({ x, i })).filter(({ x }) => lv(x) && (U.lk == 'all' || M.kindOf(x) == U.lk));
  return `<div class="tools"><label>רמה<select id="ll"><option value="all">כל הרמות</option>${Object.entries(M.LV).map(([k, t]) => `<option value="${k}" ${U.ll == k ? 'selected' : ''}>${t}, ${M.LVT[k]}</option>`).join('')}</select></label><div class="chips">${[['all', 'הכל'], ...Object.entries(kinds)].filter(([k]) => n(k) || k == U.lk).map(([k, t]) => `<button data-a="lk" data-v="${k}" aria-pressed="${U.lk == k}">${t} ${n(k)}</button>`).join('')}</div></div>
  <div class="list">${l.map(({ x, i }) => `<div class="item"><span><b>${esc(x.t)}${x.n ? ' ' + x.n : ''}, ${x.m} דקות</b><small>${x.l ? M.LV[x.l] + '. ' : ''}${esc(x.s.join(' ← '))}</small></span><button data-a="${act}" data-i="${i}">${label}</button></div>`).join('') || '<p style="padding:14px 0">אין כאן אימונים. תנסה רמה או סוג אחר.</p>'}</div>`;
}

/* ---------- dialogs ---------- */
const D = $('dlg'), X = '<button class="txt" data-a="x">לסגור</button>', err = '<p class="err" id="er" role="alert"></p>', er = () => (D.open ? D : document).querySelector('#er'), fail = t => { const e = er(); if (e) { e.textContent = t; e.scrollIntoView({ block: 'nearest' }); } else toast(t); return 1; };
function show(h, party) { D.className = party ? 'party' : ''; D.innerHTML = `<div class="col" style="gap:16px">${h}</div>`; if (!D.open) D.showModal(); hold(); D.scrollTop = 0; D.querySelector('h2')?.setAttribute('tabindex', -1); D.querySelector('h2')?.focus(); }
const intl = p => { let d = String(p).replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2); return d[0] == '0' ? '972' + d.slice(1) : d; }, waUrl = (p, m) => `https://wa.me/${p}?text=${encodeURIComponent(m)}`;
const go = u => { if (!window.open(u, '_blank')) location.href = u; };
/* The client goes straight to WhatsApp. Aviv first sees the text and can change it; the button waits until the change is saved, so the client never opens an old page. */
const toAviv = m => go(waUrl(CONFIG.phone, m));
const msg = (m, c, tip = '') => { E = null; show(`<h2>הודעה ל${esc(c.name)}</h2>${tip && `<p class="soft">${tip}</p>`}<textarea class="msg" id="msg" rows="${Math.min(12, Math.max(4, m.split('\n').length + 2))}" aria-label="נוסח ההודעה">${esc(m)}</textarea>${err}<button class="go" data-a="send" data-id="${c.id}">לפתוח בוואטסאפ</button><button data-a="copy">להעתיק</button>${X}`); sendable(); };
const sendable = () => { const b = D.querySelector('[data-a=send]'); if (b) { b.disabled = K.dirty; b.textContent = !K.dirty ? 'לפתוח בוואטסאפ' : K.state == 'off' ? 'אין חיבור. מנסה שוב' : 'שומר...'; } };
const LINK = c => new URL('./#' + c.token, location.href).href;
const hiVet = c => `היי ${c.name},\nהעברתי את האימונים שלך לעמוד אישי. כאן תראה כל אימון, תדווח בלחיצה, ותראה כמה אתה מתקדם:\n${LINK(c)}\n\nשום דבר לא מתחיל מאפס, ממשיכים בדיוק מאיפה שאנחנו.\n\n💪 ${AV()}`;
const welcome = c => c.since ? hiVet(c) : `היי ${c.name},\nעברתי על השאלון שלך ובניתי לך את תוכנית העבודה לשבוע הראשון. *יצאנו לדרך!* 🏃‍♂️\n\n📊 *תוכנית האימונים והמעקב האישי שלך:*\n${LINK(c)}\n\n🎯 *שני כללי ברזל לעבודה ביחד:*\n\n1. לא מעניין אותי שתהיה מושלם - מעניין אותי שתתמיד. פספסת אימון? כתוב לי וממשיכים.\n\n2. אחרי כל אימון: אתה שולח לי לכאן צילום מסך מהאפליקציה/שעון + משפט אחד על איך היה. אין לך שעון או אפליקציה? כתוב לי כמה דקות יצאת. משם אני לוקח את ההגה ומכוון אותך.\n\nבוא נשבור את הלופ הזה. תפתח את התוכנית, ותכתוב לי באיזה יום ושעה האימון הראשון שלך!\n\n💪 ${AV()}`;
function coachMsg(c) { const k = status(c, now()).k; return k == 'pain' ? `היי ${c.name}, ראיתי שכאב לך באימון. איפה כואב, ומתי זה התחיל? לא רצים עד שנדבר.` : k == 'gone' ? `היי ${c.name}, לא שמעתי ממך כמה ימים. הכל טוב? פספסת? לא קרה כלום, פשוט ממשיכים לאימון הבא.` : k == 'hold' ? `היי ${c.name}, מה שלומך? מתי חוזרים לשביל?` : k == 'end' ? `היי ${c.name}, מה קורה? ממשיך לזוז?` : !stats(c).n ? welcome(c) : `היי ${c.name}, האימונים לשבוע ${c.weeks.length} מחכים לך בעמוד שלך:\n${LINK(c)}`; }
const cheer = (c, x) => `היי ${c.name}, ` + (x.st == 'miss' ? 'ראיתי שהאימון לא יצא. לא קרה כלום. מה עצר אותך? ממשיכים לאימון הבא.' : ({ fire: 'ראיתי שהיה אש! 🔥 ככה ממשיכים.', great: 'אימון מעולה! 💪 תזכור את ההרגשה הזאת.', good: 'ראיתי את האימון. עבודה טובה, ממשיכים! 👍', tough: 'ראיתי שהיה קשה ועשית אותו בכל זאת. זה בדיוק זה. 💪', hard: 'ראיתי שהיה קשה מדי. בסדר גמור, אני אתאים לך. מה היה הכי קשה, הנשימה או הרגליים?', pain: 'ראיתי שכאב לך. איפה כואב, ומתי זה התחיל?' })[x.feel]);
const dayPick = on => `<div class="days">${D1.map((d, i) => `<button type="button" data-a="day" data-i="${i}" aria-pressed="${on.includes(i)}" aria-label="יום ${DAYS[i]}">${d}</button>`).join('')}</div>`;
const picked = () => [...D.querySelectorAll('.days [aria-pressed=true]')].map(b => +b.dataset.i);

/* one editor for every workout: in a client's week, in a template, in the library */
function editor(o) {
  E = { ...o, was: null, wrote: null, now: null }; const x = o.x;
  show(`<h2>${o.title}</h2>${o.lib ? '' : '<button data-a="fromLib">לבחור מהספרייה</button>'}<label>סוג אימון<select id="et">${x.t ? '' : '<option value="">לבחור סוג</option>'}${[...new Set([...(x.t ? [x.t] : []), ...TYPES])].map(t => `<option ${t == x.t ? 'selected' : ''}>${esc(t)}</option>`).join('')}<option value="+">שם אחר</option></select></label><label id="ew" hidden>איך קוראים לאימון<input id="ex" maxlength="40" autocomplete="off"></label><div class="swap" id="sw" role="status" hidden></div>${o.day ? `<label>יום<select id="ed">${DAYS.map((d, i) => `<option value="${i}" ${x.d == i ? 'selected' : ''}>${d}</option>`).join('')}</select></label>` : ''}<label>מה עושים <small>כל שורה היא שלב</small><textarea id="es" rows="5">${esc(x.s.join('\n'))}</textarea></label>${V4() ? `<label>המטרה <small>משפט אחד, הלקוח רואה</small><input id="eg" maxlength="160" value="${esc(x.g)}" autocomplete="off"></label>` : ''}${o.lib && V4() ? `<label>לאיזו רמה<select id="eo"><option value="">לכולם</option>${Object.entries(M.LV).map(([k, t]) => `<option value="${k}" ${x.l == k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>` : ''}<div class="pair"><label>דקות בסך הכל<input id="em" type="number" inputmode="numeric" min="1" max="600" value="${x.m || ''}"></label><label>דקות ריצה בלי לעצור<input id="eq" type="number" inputmode="decimal" min="0" max="600" step="0.5" value="${x.r || 0}"></label></div><p class="soft">המספר השני בונה ללקוח את הגרף שעולה. הליכה בלבד? תכתוב 0.</p>${o.lib ? '' : '<label class="ck"><input id="el" type="checkbox"><span>לשמור גם בספרייה</span></label>'}${err}<button class="go" data-a="eSave">לשמור</button>${o.del ? '<button class="txt bad" data-a="eDel">למחוק את האימון</button>' : ''}${X}`);
}
const blank = () => ({ t: '', s: [], m: 0, r: 0 });
/* Where the client, the template or the library item stands, so that a new type gets the right content. */
function levelNow() {
  if (E.lib) { const l = $('eo')?.value || 'run'; return M.begin({ run: { zero: 0, back: 8, run: 25, pro: 50 }[l], cap: { run: 45, pro: 60 }[l] || 30, max: 90, hill: true }); }
  if (!E.day) return M.inTpl(T(), E.wi); const c = C(U.open), d = E.w == 'draft' ? c.draft : null; return (d ? d.prog : c.prog) || M.inTpl(S.T.find(t => t.id == (d?.tpl || c.tpl)) || S.T[0], d ? d.tw : c.tw);
}
const fields = () => ['es', 'eg', 'em', 'eq'].map(i => $(i)?.value), fillE = v => ['es', 'eg', 'em', 'eq'].forEach((id, i) => { if ($(id)) $(id).value = v[i] ?? ''; });
/* another type: what to do, the minutes and the goal change together. One tap brings back what was there. */
function swapType() {
  const t = $('et').value, box = $('sw'), say = (h, back) => { box.innerHTML = `<p>${h}</p>${back ? '<button type="button" data-a="swapBack">להחזיר</button>' : ''}`; box.hidden = !h; }; $('ew').hidden = t != '+'; if (t == '+') { $('ex').focus(); return say(E.was ? 'התוכן נשאר כמו שהוא.' : '', E.was); } if (!t) return;
  const p = levelNow(), x = M.make(t, p, S.lib, (E.wk || []).map(y => y.s.join())), now = JSON.stringify(fields());
  if (!x) return say(M.walks(p.lvl) && M.FAST.includes(M.kindOf({ t })) ? `ברמת "${M.LV[p.lvl]}" השיטה עוד לא נותנת ${esc(t)}, כדי לשמור על הגוף. התוכן לא השתנה. אפשר לכתוב לבד או לבחור מהספרייה.` : 'התוכן לא השתנה.', E.was);
  if (!E.was || now != E.wrote) E.was = { v: fields(), x: E.x, t: E.now ?? E.x.t }; E.now = t; E.x = { ...x, d: E.x.d }; fillE([x.s.join('\n'), x.g, x.m, x.r]); E.wrote = JSON.stringify(fields()); $('es').rows = 9;
  say(`התוכן, הדקות והמטרה התחלפו. מתאים לרמת "${M.LV[p.lvl]}".`, E.was.v[0]); 
}
function readE() { const o = { t: ($('et').value == '+' ? $('ex').value : $('et').value).trim(), s: $('es').value.split('\n').map(t => t.trim()).filter(Boolean), m: Math.round(+$('em').value), r: Math.max(0, +$('eq').value || 0) }; if ($('ed')) o.d = +$('ed').value; const x = E.x, same = o.t == x.t; o.g = $('eg')?.value.trim() || undefined; o.k = same ? x.k : undefined; o.n = same ? x.n : undefined; o.l = $('eo') ? $('eo').value || undefined : x.l; return o; }
const weekOf = w => { const c = C(U.open); if (w == 'draft') return (c.draft ||= prop(c)).week; return cur(c); };
const clash = (k, d, but) => k.w.some((x, i) => i != but && x.d == d);
const PRAISE = () => ({ fire: ['אש!', 'ככה זה נראה כשזה מתחבר.'], great: ['מעולה!', 'תזכור את ההרגשה הזאת לפעם הבאה שאין כוח.'], good: ['אימון טוב!', 'עוד צעד על השביל.'], tough: ['כל הכבוד!', 'היה קשה, ויצאת בכל זאת. אלה האימונים שהכי שווים.'], hard: ['עשית את זה', 'גם זה נספר. ' + AV() + ' יראה שהיה קשה מדי ויתאים לך.'] });
const spark = () => `<div class="spark" aria-hidden="true">${Array.from({ length: 22 }, (_, i) => `<i style="right:${(i * 37 + 9) % 100}%;animation-delay:${(i % 7) * .14}s;${i % 3 ? '' : 'background:#f7f1e3'}"></i>`).join('')}</div>`;
/* how it was. The same questions for the client and for Aviv in his name. */
function howForm(x, boss) {
  const t = TEST[x.k], km = x.k == 'test-km'; return `<div class="feel">${Object.entries(FEEL).map(([k, f]) => `<button data-a="feel" data-v="${k}" aria-pressed="${x.feel == k}"><span>${f.e}</span>${f.t}</button>`).join('')}</div>${t ? `<label>${t[boss ? 3 : 2]}<input id="rs" type="number" inputmode="decimal" min="0" max="600" step="0.01" value="${x.res || ''}"></label>` : ''}<div class="${km ? 'col' : 'pair'}"><label>${boss ? 'כמה דקות יצא?' : 'כמה דקות יצאת?'}<input id="mi" type="number" inputmode="numeric" min="1" max="600" value="${x.mins || x.m}"></label>${km ? '' : `<label>ק"מ (לא חובה)<input id="km" type="number" inputmode="decimal" min="0" max="100" step="0.1" value="${x.km || ''}"></label>`}</div><label>${boss ? 'הערה (לא חובה). הוא רואה אותה' : `משפט אחד ל${AV()} (לא חובה)`}<input id="nt" maxlength="200" value="${esc(x.note)}" autocomplete="off"></label>${err}`;
}
function readHow(x) {
  const m = Math.round(+$('mi').value), rs = $('rs') ? +$('rs').value : 0, km = $('km') ? +$('km').value : rs; if (!E.f) return fail('תבחר איך היה.'); if (!(m > 0 && m <= 600)) return fail('תכתוב כמה דקות יצאת.'.replace('יצאת', E.c ? 'יצא' : 'יצאת')); if (!(km >= 0 && km <= 100)) return fail('הקילומטרים לא נראים נכון.'); if (!(rs >= 0 && rs <= 600)) return fail('התוצאה של הטסט לא נראית נכון.');
  return { u: E.u, k: 'done', feel: E.f, mins: m, km: km ? Math.round(km * 10) / 10 : 0, note: $('nt').value.trim(), ...(rs ? { res: Math.round(rs * 100) / 100 } : {}) };
}
/* the questions that build a plan */
const pick = (id, l, v, u) => `<select id="${id}">${(l.includes(v) ? l : [...l, v].sort((a, b) => a - b)).map(n => `<option value="${n}" ${n == v ? 'selected' : ''}>${n} ${u}</option>`).join('')}</select>`;
const runQ = v => `<label>כמה דקות הוא רץ היום בלי לעצור? <small>לא רץ בכלל? 0. ותיק? הריצה הכי ארוכה שלו בחודש האחרון</small><input id="pr" type="number" inputmode="numeric" min="0" max="300" value="${v ?? ''}"></label>`;
const planQ = p => `<div class="pair"><label>זמן לאימון רגיל${pick('pc', [20, 25, 30, 45, 60, 75], p?.cap || 30, 'דקות')}</label><label>הארוך עולה עד${pick('pm', [45, 60, 75, 90, 120], p?.max || 60, 'דקות')}</label></div><label class="ck"><input id="ph" type="checkbox" ${p?.hill ? 'checked' : ''}><span>יש לידו עלייה או מדרגות</span></label><label>המטרה שלו (לא חובה)<input id="pg" maxlength="80" value="${esc(p?.goal)}" autocomplete="off" placeholder="למשל 5 ק&quot;מ בלי לעצור"></label>`;
const readPlan = () => ({ cap: +$('pc').value, max: +$('pm').value, hill: $('ph').checked, goal: $('pg').value.trim() });
const readRun = () => { const v = $('pr').value.trim(), n = +v; return v === '' || !(n >= 0 && n <= 300) ? null : n; };
const sinceQ = v => { const y = new Date(now()).getFullYear(), a = v ? +v.slice(0, 4) : 0, m = v ? +v.slice(5) : new Date(now()).getMonth() + 1, ys = Array.from({ length: 16 }, (_, i) => y - i); if (a && !ys.includes(a)) ys.push(a); return `<div class="col" style="gap:5px"><p><b>מתאמן איתי מאז</b> <span class="soft">המעקב עצמו מתחיל מהיום</span></p><div class="pair"><select id="sy" aria-label="שנה"><option value="">לקוח חדש</option>${ys.map(n => `<option ${n == a ? 'selected' : ''}>${n}</option>`).join('')}</select><select id="sm" aria-label="חודש" ${a ? '' : 'disabled'}>${MON.map((t, i) => `<option value="${i + 1}" ${i + 1 == m ? 'selected' : ''}>${t}</option>`).join('')}</select></div></div>`; };
const readSince = () => $('sy')?.value ? $('sy').value + '-' + String($('sm').value).padStart(2, 0) : '';
function nextSlide() { const h = slides.shift(); if (!h) { D.close(); return; } const last = !slides.length; show(`${h}<button class="go" data-a="${last ? 'say' : 'slide'}" data-v="done">${last ? 'לשלוח ל' + AV() + ' בוואטסאפ' : 'הלאה'}</button>${last ? X : ''}`, 1); }
const medalSlide = m => `${spark()}<div class="new">${medal(m, true)}</div><h2>${m.name}</h2><p style="font-size:20px">${m.text}</p>`;
function party(c, i, before) {
  const s = stats(c), k = cur(c), x = k.w[i], p = PRAISE()[x.feel], got = L.medals(c).filter(m => m.got && !before.includes(m.id)), done = L.doneIn(k), prev = c.weeks.at(-2), up = prev ? L.minsIn(k) - L.minsIn(prev) : 0, lineR = L.runLine(c), grew = lineR.length > 1 && lineR.at(-1) > lineR.at(-2);
  slides = [`<p class="face new">${FEEL[x.feel].e}</p><h2>${p[0]}</h2><p style="font-size:20px">${p[1]}</p><p class="huge">${s.n}</p><p>${s.n == 1 ? c.since ? 'האימון הראשון שנרשם כאן' : 'אימון ראשון על השביל' : 'אימונים על השביל'}</p>`, ...got.map(medalSlide)];
  if (!k.w.some(y => y.st == 'open')) slides.push(`<h2>שבוע ${c.weeks.length} מאחוריך</h2><p class="huge">${L.minsIn(k)}</p><p>דקות ב${done == 1 ? 'אימון אחד' : '-' + done + ' אימונים'}</p><p style="font-size:20px">${grew ? `השבוע רצת הכי הרבה זמן בלי לעצור עד היום: ${mins(lineR.at(-1))}.` : up > 0 && L.minsIn(prev) ? `${up} דקות יותר מהשבוע שעבר.` : done > 1 ? 'ניצחת את השבוע. שמרת על הרצף.' : 'יצאת, וזה מה שחשוב. ממשיכים לשבוע הבא.'}</p>`);
  nextSlide();
}

/* ---------- actions. return 1 = the page behind does not need redrawing ---------- */
const top0 = () => scrollTo(0, 0), T = () => S.T.find(t => t.id == U.tpl), uid = p => p + now().toString(36) + SYNC.rnd(4), okPhone = p => /^\d{11,14}$/.test(intl(p));
let LEAD = null; /* the closed lead this page is for */
let NEW = null; /* a new client whose answer was lost keeps the same id, so pressing again does not make two */
const shelfDialog = () => show(`<h2>לבחור מהספרייה</h2>${shelf('take', 'לבחור')}${X}`), report4 = (o, t) => { K.report(E.c, o); undoS = null; E = null; D.close(); toast(t); };
const A = {
  unsee() { U.side = 'coach'; U.me = null; top0(); }, nav(b) { U.set = false; if (U.side == 'client') U.ctab = b.dataset.v; else { U.tab = b.dataset.v; U.open = U.tpl = null; U.lib = false; SELL?.home(); } top0(); },
  x() { D.close(); }, slide() { nextSlide(); return 1; }, undoAll() { if (undoS) { const o = JSON.parse(undoS), i = o.c ? S.C.findIndex(c => c.id == o.c.id) : -1; if (i >= 0) S.C[i] = o.c; S.T = o.T; S.lib = o.lib; undoS = null; $('toast').innerHTML = ''; if (U.open && !C(U.open)) U.open = null; if (U.tpl && !T()) U.tpl = null; } },
  pick(b) { U.pick = +b.dataset.i; U.just = false; $('app').querySelector('.card')?.scrollIntoView({ block: 'center' }); },
  done(b) { const x = cur(C(U.me)).w[b.dataset.i]; E = { u: x.u }; show(`<h2>איך היה?</h2>${howForm(x)}<button class="go" data-a="report">לשמור</button>${X}`); return 1; },
  feel(b) { E.f = b.dataset.v; er().textContent = ''; D.querySelectorAll('.feel button').forEach(e => e.setAttribute('aria-pressed', e == b)); return 1; },
  report() {
    const o = readHow(); if (o === 1) return 1; const c0 = C(U.me), before = L.medals(c0).filter(x => x.got).map(x => x.id), f = E.f, u = E.u; U.just = { u }; U.pick = null; top0();
    K.add(o); redo(); const c = C(U.me), i = cur(c).w.findIndex(x => x.u == u); lit = `${c.weeks.length - 1}-${i}`; if (f == 'pain' || i < 0) D.close(); else party(c, i, before);
  },
  miss(b) { const u = cur(C(U.me)).w[b.dataset.i].u; U.just = { u }; U.pick = null; K.add({ u, k: 'miss' }); redo(); top0(); },
  undo() { const x = justOf(C(U.me)); if (x) K.add({ u: x.u, k: 'undo' }); U.just = null; redo(); },
  say(b) { const c = C(U.me), x = justOf(c), v = b.dataset.v; toAviv(v == 'done' && x ? `היי ${AV()}, סיימתי את אימון ${cur(c).w.indexOf(x) + 1} של שבוע ${c.weeks.length}. ${FEEL[x.feel].t} ${FEEL[x.feel].e}, ${x.mins} דקות${x.km ? `, ${x.km} ק"מ` : ''}.${x.note ? '\n' + x.note : ''}` : v == 'pain' ? 'היי ' + AV() + ', כאב לי באימון. כואב לי ב' : v == 'hold' ? 'היי ' + AV() + ', אני מוכן לחזור לשביל!' : 'היי ' + AV() + ', האימון לא יצא לי הפעם. מה שקרה: '); return 1; },
  medal(b) { const m = L.medals(C(U.me)).find(x => x.id == b.dataset.id); m.got ? show(`${medal(m)}<h2>${m.name}</h2><p>${m.text}</p><button class="go" data-a="brag" data-id="${m.id}">לשתף עם ${AV()}</button>${X}`, 1) : show(`<div style="width:130px;margin:auto">${medal(m)}</div><h2>${m.name}</h2><p>${m.key == 'back' ? 'את המדליה הזאת מקבלים כשחוזרים אחרי אימון שהתפספס.' : m.key == 'run' && !m.have ? m.text + ' זה עוד יגיע.' : left(m) + (m.key == 'run' ? '. נגיע לשם לאט.' : ' והיא שלך.')}</p>${X}`); return 1; },
  brag(b) { const m = L.MEDALS.find(x => x.id == b.dataset.id); toAviv(`היי ${AV()}, תראה מה קיבלתי: "${m.name}" 🏅`); return 1; },
  /* Aviv in the client's name */
  rep(b) {
    const c = C(U.open), wi = +b.dataset.w, k = c.weeks[wi], x = k.w[b.dataset.i], open = x.st == 'open'; E = { u: x.u, f: x.feel, c: c.id, at: x.at || Math.min(now(), dateOf(k, x) + 432e5) };
    show(`<h2>${esc(x.t)}, יום ${DAYS[x.d]}</h2><p class="soft">שבוע ${wi + 1}. ${open ? 'אתה מדווח בשם הלקוח, וזה יופיע גם אצלו.' : x.st == 'miss' ? 'רשום שהאימון לא יצא. אפשר לתקן.' : 'זה מה שרשום. אפשר לתקן.'}</p>${howForm(x, 1)}<button class="go" data-a="repSave">${open ? 'לשמור דיווח' : 'לשמור תיקון'}</button><div class="row eq">${x.st == 'miss' ? '' : '<button data-a="repMiss">לא יצא לו</button>'}${open ? '' : '<button data-a="repUndo">לבטל את הדיווח</button>'}</div>${X}`); return 1;
  },
  repSave() { const o = readHow(); if (o === 1) return 1; report4({ ...o, at: E.at }, 'נשמר. זה מופיע גם אצלו'); }, repMiss() { report4({ u: E.u, k: 'miss', at: E.at }, 'נרשם שהאימון לא יצא'); }, repUndo() { report4({ u: E.u, k: 'undo' }, 'הדיווח בוטל. האימון שוב פתוח אצלו'); },
  wk(b) { const c = C(U.open), wi = +b.dataset.w, k = c.weeks[wi]; show(`<h2>שבוע ${wi + 1}</h2><p class="soft">${new Date(k.start).toLocaleDateString('he-IL')}. ${L.doneIn(k)} מתוך ${k.w.length} אימונים, ${L.minsIn(k)} דקות.</p><div class="list">${k.w.map((x, i) => line(x, i, repBtn(wi, i, x), `יום ${DAYS[x.d]}. ${isDone(x) ? `${FEEL[x.feel].t}, ${x.mins} דקות. ` : x.st == 'miss' ? 'לא יצא. ' : ''}`)).join('')}</div>${X}`); return 1; },
  /* the plan by the method */
  prog() {
    const c = C(U.open), p = c.prog, fresh = cur(c).w.every(x => x.st == 'open'), r = stats(c).run; show(`<h2>התוכנית של ${esc(c.name)}</h2>${p ? `<label>מאיפה ממשיכים?<select id="pk"><option value="">מאיפה שהוא היום (${M.LV[p.lvl]})</option><option value="new">לקבוע מחדש כמה הוא רץ</option></select></label><div id="prw" hidden>${runQ()}</div>` : `<p>חוסן, איכות ואימון ארוך. שלושה שבועות עולים, ובשבוע הרביעי פריקה וטסט. נמשך כמה שצריך.</p>${runQ(r || '')}`}${planQ(p)}${fresh ? `<label class="ck"><input id="pn" type="checkbox"><span>להחליף גם את השבוע הנוכחי. בלי סימון, זה מתחיל מהשבוע הבא.</span></label>` : '<p class="soft">זה מתחיל מהשבוע הבא. השבוע הנוכחי לא משתנה.</p>'}${err}<button class="go" data-a="progSave">לשמור</button>${p ? '<button class="txt" data-a="toTpl">לעבור לתבנית קבועה</button>' : ''}${X}`); return 1;
  },
  progSave() {
    const c = C(U.open), p = c.prog, keep = p && !$('pk').value, a = readPlan(), run = keep ? 0 : readRun(), swap = $('pn')?.checked; if (run == null) return fail('תכתוב כמה דקות הוא רץ בלי לעצור. לא רץ? 0.');
    mark(); c.prog = keep ? { ...p, ...a, base: Math.min(p.base, a.max) } : { ...M.begin({ run, ...a }), wk: swap ? 0 : -1 }; c.draft = null;
    if (swap) { const k = cur(c); c.weeks[c.weeks.length - 1] = M.week(c.prog, c.days, S.lib, k.start); } D.close(); toast('התוכנית נשמרה', 1);
  },
  toTpl() { show(`<h2>לעבור לתבנית</h2><p>מהשבוע הבא הוא יקבל את האימונים של התבנית שתבחר.</p><label>תבנית<select id="nk">${S.T.map(t => `<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select></label><button class="go" data-a="toTpl2">להעביר</button>${X}`); return 1; },
  toTpl2() { const c = C(U.open); mark(); Object.assign(c, { prog: null, tpl: $('nk').value, tw: -1, draft: null }); D.close(); toast('נשמר', 1); },
  lk(b) { U.lk = b.dataset.v; if (D.open) { shelfDialog(); return 1; } },
  open(b) { U.open = b.dataset.id; U.dtab = 'plan'; top0(); }, back() { if (U.set) U.set = false; else if (inSales() && !U.open) SELL.back(); else { if (!U.open && U.tab == 'rules') U.tab = 'today'; U.open = U.tpl = null; U.lib = false; FAC?.back(); } top0(); }, dtab(b) { U.dtab = b.dataset.v; }, see() { U.me = U.open; U.side = 'client'; U.ctab = 'today'; U.just = U.pick = null; top0(); },
  filter(b) { U.f = b.dataset.v; if (U.tab != 'table') { U.tab = 'table'; U.q = ''; top0(); } },
  wa(b) { const c = C(b.dataset.id); msg(coachMsg(c), c); return 1; }, cheer(b) { const c = C(b.dataset.id), x = c.weeks[b.dataset.w].w[b.dataset.i]; x.seen = 1; msg(cheer(c, x), c); },
  ok(b) { const c = C(b.dataset.id), p = offer(c); if (c.draft) p.week.start = L.nextStart(c, now()); /* a draft may be from yesterday */ if (!p.week.w.length) { toast('השבוע הבא ריק. תוסיף לו אימון.'); return; } mark(c); c.tw = p.tw; if (p.tpl) c.tpl = p.tpl; if (p.prog) c.prog = p.prog; p.week.w.sort((a, z) => dateOf(p.week, a) - dateOf(p.week, z)); c.weeks.push(p.week); c.draft = null; if (big()) FAC.sent(c); toast(`שבוע ${c.weeks.length} אושר ל${c.name}`, 1); msg(coachMsg(c), c, K.push.on?.[c.id] ? 'הוא יקבל התראה לטלפון בעוד כמה דקות. אפשר גם לכתוב לו, ואפשר פשוט לסגור.' : ''); },
  resume() { mark(); const c = C(U.open); c.paused = false; c.resumed = now(); toast(`${c.name} יכול להמשיך`, 1); },
  more() { const c = C(U.open); show(`<h2>${esc(c.name)}</h2>${K.who?.name ? picRow(c.id, c.name, c.pic) : ''}<label>שם<input id="nn" maxlength="40" value="${esc(c.name)}" autocomplete="off"></label><label>טלפון<input id="np" type="tel" dir="ltr" maxlength="20" value="${esc(c.phone)}" autocomplete="off"></label>${c.prog ? '' : `<label>תבנית<select id="nk">${S.T.map(t => `<option value="${t.id}" ${t.id == c.tpl ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>`}${V4() ? sinceQ(c.since) : ''}<div class="col" style="gap:5px"><p><b>ימי אימון</b> <span class="soft">מהשבוע הבא</span></p>${dayPick(c.days)}</div>${err}<button class="go" data-a="saveMore">לשמור</button><div class="row eq">${c.mode ? '<button class="dk" data-a="mode" data-v="">להחזיר לפעיל</button>' : '<button data-a="mode" data-v="hold">להעביר להפסקה</button><button data-a="more2">הקישור שלו</button>'}</div>${X}`); return 1; },
  day(b) { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') != 'true'); return 1; },
  saveMore() { const c = C(U.open), n = $('nn').value.trim(), d = picked(); if (!n) return fail('חסר שם.'); if (!okPhone($('np').value)) return fail('הטלפון לא נראה מלא.'); if (d.length < 2 || d.length > 3) return fail('תבחר 2 או 3 ימים.'); mark(); if (V4()) c.since = readSince(); if ($('nk') && $('nk').value != c.tpl) { c.tpl = $('nk').value; c.tw = -1; } Object.assign(c, { name: n, phone: $('np').value.trim(), days: d, ...(String(d) != String(c.days) || c.tw < 0 ? { draft: null } : {}) }); D.close(); toast('נשמר', 1); },
  mode(b) { const c = C(U.open); mark(); if (c.mode && !b.dataset.v) { c.resumed = now(); cur(c).start = cur(c).w.some(x => x.st != 'open') ? cur(c).start : L.sod(now()); } c.mode = b.dataset.v; if (c.mode == 'end') { U.open = null; top0(); } D.close(); toast(`${c.name}: ${status(c, now()).label}`, 1); },
  add(b, p = {}) { const d = new Date(), iso = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, 0)).join('-'), ok = S.T.filter(t => t.weeks.every(w => w.length > 1)); LEAD = p.id ? p : null; show(`<h2>${p.id ? `עמוד אימונים ל${esc(p.name)}` : 'לקוח חדש'}</h2>${p.note ? `<details><summary>מה הוא סיפר בשיחה</summary><p class="soft" style="white-space:pre-line">${esc(p.note)}</p></details>` : ''}<label>שם<input id="nn" maxlength="40" value="${esc(p.name || '')}" autocomplete="off"></label><label>טלפון<input id="np" type="tel" dir="ltr" maxlength="20" value="${esc(p.phone || '')}" autocomplete="off"></label>${V4() ? sinceQ('') : ''}<label>איך לבנות לו?<select id="nk">${V4() ? '<option value="">תוכנית אישית, לפי השיטה שלך</option>' : ''}${ok.map(t => `<option value="${t.id}">${V4() ? 'תבנית: ' : ''}${esc(t.name)}</option>`).join('')}</select></label>${V4() ? `<div id="pf" class="col" style="gap:16px">${runQ()}${planQ()}</div>` : ''}<div class="col" style="gap:5px"><p><b>באילו ימים הוא מתאמן?</b> <span class="soft">2 או 3 ימים</span></p>${dayPick([])}</div><label>מתחיל בתאריך<input id="nd" type="date" value="${iso}"></label><label class="ck"><input id="nc" type="checkbox"><span>בדקתי בשאלון שאין פציעה או מגבלה רפואית שצריך לברר קודם</span></label>${err}<button class="go" data-a="create">ליצור עמוד</button>${X}`); return 1; },
  async create(b) {
    const name = $('nn').value.trim(), phone = $('np').value.trim(), days = picked(); if (!name) return fail('חסר שם.'); if (!okPhone(phone)) return fail('חסר טלפון מלא.'); if (days.length < 2 || days.length > 3) return fail('תבחר 2 או 3 ימים.'); if (!$('nd').value) return fail('חסר תאריך התחלה.'); if (!$('nc').checked) return fail('קודם תבדוק בשאלון שאין פציעה או מגבלה.');
    const by = $('nk').value, run = by ? 0 : readRun(); if (run == null) return fail('תכתוב כמה דקות הוא רץ בלי לעצור. לא רץ? 0.'); const t = S.T.find(x => x.id == by) || S.T[0], prog = by ? null : M.begin({ run, ...readPlan() }), start = new Date($('nd').value + 'T00:00').getTime(), c = { id: uid('n'), name, phone, tpl: t.id, days, tw: 0, weeks: [prog ? M.week(prog, days, S.lib, start) : L.makeWeek(t.weeks[0], days, start)], since: readSince(), prog, paused: false, mode: '', note: LEAD?.note || '', token: K.token() }, from = LEAD;
    if (b.disabled) return 1; b.disabled = true; b.textContent = 'יוצר...'; NEW = NEW?.name == name && NEW.phone == phone ? { ...c, id: NEW.id, token: NEW.token } : c;
    try { if (big()) FAC.born(NEW, run); await K.create(NEW); } catch (e) { b.disabled = false; b.textContent = 'ליצור עמוד'; if (e.code == 'auth') { D.close(); K.sync(1); } else fail('לא נוצר. תבדוק אינטרנט ותלחץ שוב.'); return 1; }
    const n = C(NEW.id); NEW = LEAD = null; if (from) SELL.made(from.id, n.id); U.open = n.id; U.dtab = 'plan'; top0(); render(); msg(welcome(n), n);
  },
  editDay(b) { return A.edit({ dataset: { w: 'cur', i: b.dataset.i } }); },
  edit(b) { const k = weekOf(b.dataset.w), i = +b.dataset.i; editor({ title: 'לשנות אימון', x: k.w[i], day: 1, w: b.dataset.w, wk: k.w, save: n => clash(k, n.d, i) ? 'כבר יש אימון ביום הזה.' : void Object.assign(k.w[i], n), del: k.w.length > 1 && (() => k.w.splice(i, 1)) }); return 1; },
  addTo(b) { const k = weekOf(b.dataset.w); if (k.w.length > 4) { toast('5 אימונים בשבוע זה המקסימום.'); return; } const s0 = new Date(k.start).getDay(), d = [0, 1, 2, 3, 4, 5, 6].map(i => (s0 + i) % 7).filter(d => !clash(k, d)), later = d.find(v => b.dataset.w == 'draft' || diff(dateOf(k, { d: v }), now()) >= 0); editor({ title: 'להוסיף אימון', x: { ...blank(), d: later ?? d[0] }, day: 1, w: b.dataset.w, wk: k.w, save: n => clash(k, n.d, -1) ? 'כבר יש אימון ביום הזה.' : void k.w.push({ ...n, st: 'open' }) }); return 1; },
  fromLib() { const d = $('ed') && +$('ed').value; if (d != null) E.x = { ...E.x, d }; U.lk = 'all'; U.ll = E.day && C(U.open)?.prog?.lvl || 'all'; shelfDialog(); return 1; },
  swapBack() { const w = E.was; if (!w) return 1; E.x = w.x; E.was = E.wrote = null; E.now = w.t; $('et').value = w.t; $('ew').hidden = true; fillE(w.v); $('sw').innerHTML = '<p>חזר למה שהיה.</p>'; $('et').focus(); return 1; },
  take(b) { editor({ ...E, x: { ...L.copy(S.lib[b.dataset.i]), d: E.x.d } }); return 1; },
  eSave() { const n = readE(); if (!n.t) return fail('חסר סוג אימון.'); if (!n.s.length) return fail('תכתוב לפחות שלב אחד.'); if (!(n.m > 0 && n.m <= 600)) return fail('כמה דקות האימון בסך הכל?'); if (n.r > n.m) return fail('דקות הריצה גדולות מהאימון כולו.'); mark(); const bad = E.save(n); if (bad) return fail(bad); if ($('el')?.checked) { const { d, ...x } = n; delete x.n; S.lib.push(x); } D.close(); toast('נשמר', 1); },
  eDel() { mark(); E.del(); D.close(); toast('האימון נמחק', 1); },
  tpl(b) { U.tpl = b.dataset.id; top0(); }, lib() { U.lib = true; U.lk = U.ll = 'all'; top0(); },
  tplCopy(b) { mark(); const t = L.copy(S.T.find(t => t.id == b.dataset.id)); t.id = uid('t'); t.name = (t.name + ' (עותק)').slice(0, 40); S.T.push(t); U.tpl = t.id; top0(); toast('נוצר עותק. תשנה לו שם', 1); },
  tplNew() { mark(); const t = { id: uid('t'), name: 'תבנית חדשה', who: '', weeks: [[]] }; S.T.push(t); U.tpl = t.id; top0(); },
  tplDel() { const n = S.C.filter(c => c.tpl == U.tpl).length; if (n) { toast(`יש עליה ${many(n, 'לקוח אחד', 'לקוחות')}. קודם תעביר אותם לתבנית אחרת.`); return; } if (S.T.length < 2) { toast('צריך להישאר לפחות עם תבנית אחת.'); return; } mark(); S.T = S.T.filter(t => t.id != U.tpl); U.tpl = null; top0(); toast('התבנית נמחקה', 1); },
  tEdit(b) { const w = T().weeks[b.dataset.w], i = +b.dataset.i; editor({ title: 'לשנות אימון', x: w[i], wi: +b.dataset.w, wk: w, save: n => void (w[i] = n), del: () => w.splice(i, 1) }); return 1; },
  tAdd(b) { const w = T().weeks[b.dataset.w]; if (w.length > 4) { toast('5 אימונים בשבוע זה המקסימום.'); return; } editor({ title: 'להוסיף אימון', x: blank(), wi: +b.dataset.w, wk: w, save: n => void w.push(n) }); return 1; },
  wCopy(b) { mark(); const w = T().weeks, i = +b.dataset.w; w.splice(i + 1, 0, L.copy(w[i])); toast(`שבוע ${i + 1} שוכפל`, 1); }, wDel(b) { mark(); T().weeks.splice(+b.dataset.w, 1); toast('השבוע נמחק', 1); }, wNew() { mark(); const w = T().weeks; w.push(L.copy(w.at(-1))); toast('נוסף שבוע, העתק של הקודם. עכשיו תשנה אותו', 1); },
  libNew() { editor({ title: 'אימון חדש', lib: 1, x: blank(), save: n => { S.lib.push(n); U.lk = M.kindOf(n); U.ll = 'all'; } }); return 1; }, libEdit(b) { const i = +b.dataset.i; editor({ title: 'לשנות אימון', lib: 1, x: S.lib[i], save: n => void (S.lib[i] = n), del: () => S.lib.splice(i, 1) }); return 1; },
  export() { show(`<h2>התבניות שלך</h2><div class="msg" id="msg">${esc(S.T.map(t => `## ${t.name}\n${t.who}\n` + t.weeks.map((w, i) => `שבוע ${i + 1}\n` + w.map((x, j) => `  אימון ${j + 1}: ${x.t}, ${x.m} דקות, ${x.r} ברצף. ${x.s.join(' | ')}`).join('\n')).join('\n')).join('\n\n'))}</div><button class="go" data-a="copy">להעתיק</button>${X}`); return 1; },
  send(b) { const t = $('msg').value.trim(); if (t) { go(waUrl(intl(C(b.dataset.id).phone), t)); if (big()) { FAC.wrote(C(b.dataset.id)); K.touch(); } } return 1; },
  async logout() { if (K.dirty || SELL?.dirty) { toast('רגע, עוד שומר. תנסה שוב בעוד כמה שניות.'); return; } { const e = PUSH.mine('coach')?.e; PUSH.forget('coach'); await K.logout(e); SELL?.clear(); FAC?.clear(); } for (const id in PIC) delete PIC[id]; try { await caches.delete(BOX); } catch { } S = { C: [], T: [], lib: [] }; Object.assign(U, { side: 'coach', tab: 'today', open: null, tpl: null, lib: false, set: false }); render(); },
  async login(b) { if (b.disabled) return; const c = $('code').value; if (!c) { $('er').textContent = 'תכתוב את הקוד.'; return; } b.disabled = true; b.textContent = 'נכנס...'; /* while he is in a field the screen is not redrawn */ $('code').blur(); try { await K.login(c); } catch (e) { $('er').textContent = ({ code: 'הקוד לא נכון.', wait: 'יותר מדי ניסיונות. תחכה 15 דקות ותנסה שוב.', setup: 'עוד לא הוגדר קוד. בגיליון: שביל ההתמדה, להגדיר קוד כניסה.' })[e.code] || 'אין חיבור לשרת. תבדוק אינטרנט ותנסה שוב.'; b.disabled = false; b.textContent = 'להיכנס'; } },
  retry() { K.sync(1); return 1; },
  gear() { U.set = true; top0(); }, ask() { toAviv('היי ' + AV() + ', '); return 1; },
  icon() { if (install) { const i = install; install = null; i.prompt(); } else show(HELP.icon() + X); return 1; },
  async saveName(b) { const n = $('sn').value.trim(); if (!n) return fail('חסר שם.'); if (b.disabled) return; b.disabled = true; try { await K.setName(n); if (ME) redo(); $('sn')?.blur(); render(); toast('השם נשמר'); } catch { b.disabled = false; fail('לא נשמר. תבדוק אינטרנט ותנסה שוב.'); } },
  picAsk(b) { PF.dataset.id = b.dataset.id; PF.click(); return 1; },
  async picSave(b) { if (b.disabled) return; b.disabled = true; b.textContent = 'שומר...'; try { await savePic(crop.id, shrink()); crop = null; D.close(); render(); toast('התמונה נשמרה'); } catch { b.disabled = false; b.textContent = 'לשמור'; fail('לא נשמר. תבדוק אינטרנט ותנסה שוב.'); } },
  async picDel(b) { if (b.disabled) return; b.disabled = true; try { await savePic(b.dataset.id, null); D.close(); render(); toast('התמונה הוסרה'); } catch { b.disabled = false; toast('לא הוסר. תבדוק אינטרנט ותנסה שוב.'); } },
  out() { const c = C(U.open); if (c.mode == 'end') return A.kill(); show(`<h2>להסיר את ${esc(c.name)}?</h2><section class="card"><p><b>סיים את הליווי</b></p><p>הוא יורד מהרשימה, וכל ההיסטוריה נשמרת. מוצאים אותו תחת "סיים", ואפשר להחזיר.</p><button class="dk" data-a="mode" data-v="end">להעביר ל"סיים"</button></section><section class="card"><p><b>למחוק לתמיד</b></p><p>מתאים ללקוח ניסיון או למי שביקש למחוק הכל.</p><button class="bad" data-a="kill">למחוק</button></section>${X}`); return 1; },
  bell(b) {
    const s = PUSH.state(); if (s != 'ok') { show(HELP[s]() + X); return 1; } if (b.disabled) return 1; const t = b.textContent; b.disabled = true; b.textContent = 'רגע...';
    PUSH.enable(K.id, K.push.key, K.setPush).then(r => { render(); bellDialog(1); if (r.sent >= 300 || r.sent == 1) fail('ההתראה לא יצאה (' + r.sent + '). תשלח ל' + AV() + ' צילום מסך.'); }, e => { b.disabled = false; b.textContent = t; if (e.code == 'denied') show(HELP.denied() + X); else show(`<h2>עוד לא הופעל</h2><p>${bellFail(e)}</p>${X}`); }); return 1;
  },
  bellNo() { const l = later(); SYNC.store.set('shvil-later-' + K.id, { n: l.n + 1, at: now() }); toast('בסדר. אפשר להפעיל בכל רגע בהגדרות, בגלגל השיניים.'); },
  bellSet() { bellDialog(); return 1; }, bellH(b) { return bellSave(b, { h: +b.dataset.v }); }, bellAll(b) { return bellSave(b, { all: !!b.dataset.v }); },
  bellTest(b) { b.disabled = true; PUSH.enable(K.id, K.push.key, K.setPush).then(r => { b.disabled = false; b.textContent = r.sent == 201 || r.sent == 200 ? 'נשלחה עוד אחת. אם לא קפצה, תבדוק שהטלפון לא על שקט' : 'לא יצאה (' + r.sent + '). לנסות שוב'; }, e => { b.disabled = false; fail(bellFail(e)); }); return 1; },
  bellOff(b) { b.disabled = true; PUSH.disable(K.id, K.setPush).then(() => { SYNC.store.set('shvil-later-' + K.id, { n: 9, at: now() }); D.close(); render(); toast('ההתראות כבויות במכשיר הזה.'); }, e => { b.disabled = false; fail(bellFail(e)); }); return 1; },
  relink() { const m = /#([\w-]{30,80})\s*$/.exec($('rl').value.trim()); if (!m) { $('er').textContent = 'זה לא נראה כמו הקישור המלא. תעתיק אותו שוב מהוואטסאפ.'; return 1; } const dead = location.hash.slice(1); if (dead && dead != m[1]) SYNC.store.set('shvil-moved', { from: dead, to: m[1] }); SYNC.store.set('shvil-token', m[1]); history.replaceState(null, '', '#' + m[1]); location.reload(); return 1; },
  more2() { const c = C(U.open); show(`<h2>הקישור של ${esc(c.name)}</h2><div class="msg" id="msg">${esc(LINK(c))}</div><button class="go" data-a="copy">להעתיק</button><p class="soft">הקישור הגיע למישהו אחר? תחליף אותו. הישן יפסיק לעבוד, ותצטרך לשלוח לו את החדש.</p>${err}<button class="txt bad" data-a="newLink">להחליף קישור</button>${X}`); return 1; },
  async newLink(b) { b.disabled = true; try { const c = C(U.open); await K.link(c.id); msg(`היי ${c.name}, זה הקישור החדש לעמוד שלך. הישן כבר לא עובד:\n${LINK(C(c.id))}`, C(c.id)); } catch { b.disabled = false; fail('לא הצליח. תבדוק אינטרנט ותנסה שוב.'); } },
  kill() { const c = C(U.open); show(`<h2>למחוק את ${esc(c.name)} לגמרי?</h2><p>האימונים, הדיווחים, התמונה וההערות יימחקו מהמערכת ומהגיליון, והקישור יפסיק לעבוד. אי אפשר לבטל.</p>${err}<button class="bad" data-a="kill2">כן, למחוק לגמרי</button>${X}`); return 1; },
  async kill2(b) { if (b.disabled) return; b.disabled = true; b.textContent = 'מוחק...'; for (let i = 0; K.dirty && i < 40; i++) await new Promise(r => setTimeout(r, 250)); try { if (K.dirty) throw 0; await K.del(U.open); U.open = null; undoS = null; D.close(); top0(); pics(); toast('נמחק'); render(); } catch { b.disabled = false; b.textContent = 'כן, למחוק לגמרי'; fail('לא נמחק. תבדוק אינטרנט ותנסה שוב.'); } },
  async copy(b) { const m = $('msg'), t = m.value ?? m.textContent; try { await navigator.clipboard.writeText(t); b.textContent = 'הועתק'; } catch { m.select ? m.select() : getSelection().selectAllChildren(m); b.textContent = 'הטקסט מסומן. תעתיק אותו'; } return 1; }
};
/* the choice shows at once, and goes back if it was not saved */
function bellSave(b, o) { const l = [...b.parentNode.children], was = l.find(e => e.getAttribute('aria-pressed') == 'true'), set = x => l.forEach(e => e.setAttribute('aria-pressed', e == x)); er().textContent = ''; set(b); K.setPush(o).then(() => render(), e => { set(was); fail(bellFail(e)); }); return 1; }
const NAV = { client: [['today', 'היום'], ['prog', 'ההתקדמות שלי']], coach: [['today', 'היום'], ['sales', 'מכירות'], ['table', 'לקוחות'], ['tpl', 'תבניות']] };
const plain = (h, p, b = '') => `<header class="hero"><div class="in" style="padding-bottom:26px"><h1>${h}</h1><p>${p}</p></div></header><div class="wrap">${b}</div>`;
/* the icon on the home screen keeps the link it was made with, so there is a way to give it a new one */
const relink = () => `<label>יש לך קישור מ${AV()}? תדביק אותו כאן<input id="rl" dir="ltr" autocomplete="off"></label>${err}<button class="go" data-a="relink">לפתוח</button>`;
const loginView = () => `<header class="head"><div class="wrap"><h1>היי אביב</h1><p>תכתוב את הקוד שלך. המכשיר יזכור אותך ל-90 יום.</p></div></header><form class="wrap" id="lf"><input name="username" value="aviv" autocomplete="username" hidden><label>קוד כניסה<input id="code" type="password" autocomplete="current-password" dir="ltr"></label>${err}<button class="go" data-a="login" type="submit">להיכנס</button></form>`;
/* the thin line on top: only when there is something to say */
function topBar() {
  const t = ME ? (K?.waiting && K.state == 'off' ? 'הדיווח שמור בטלפון. הוא יישלח לבד כשיהיה אינטרנט.' : '') : U.side == 'client' ? '' : K.state == 'off' || SELL?.on() && SELL.off ? (K.dirty || SELL?.dirty ? 'אין חיבור. השינוי שמור במכשיר ויישלח לבד.' : 'אין חיבור. זה המידע מהפעם האחרונה.') : '';
  $('top').innerHTML = !ME && U.side == 'client' ? `<div class="demo"><div class="row" style="display:flex;justify-content:space-between"><b>ככה ${esc(C(U.me)?.name)} רואה. לצפייה בלבד</b><button data-a="unsee">חזרה</button></div></div>` : t ? `<div class="net" role="status">${t}</div>` : '';
}
function render() {
  if (!ME && K?.S) grow();
  const me = U.side == 'client'; let h, nav = true; const c = me && C(U.me);
  if (ME && !K) { h = plain('חסר חלק מהקישור', 'תפתח שוב את הקישור ש' + AV() + ' שלח לך בוואטסאפ, ותוודא שהעתקת את כולו.', relink()); nav = false; }
  else if (ME && K.state == 'link') { h = plain('הקישור הזה לא פעיל', 'אולי ' + AV() + ' שלח לך קישור חדש. תבדוק בוואטסאפ, או תכתוב לו.', relink() + '<button data-a="hello">לכתוב ל' + AV() + '</button>'); nav = false; }
  else if (!ME && K.state == 'login') { h = loginView(); nav = false; }
  else if (ME ? !c : !K.S) { h = plain(K.state == 'off' ? 'אין חיבור כרגע' : ME ? 'פותח את השביל שלך...' : 'טוען את הלקוחות...', K.state == 'off' ? 'מנסה שוב לבד. כדאי לבדוק אינטרנט.' : 'זה לוקח כמה שניות.'); nav = false; }
  else if (U.set && (ME || !me)) h = settings();
  else h = me ? client() : S.C.length || U.tab != 'today' ? coach() : plain('המערכת מוכנה', 'עכשיו מוסיפים את הלקוח הראשון.', '<button class="go" data-a="add">לקוח חדש</button><button data-a="nav" data-v="tpl">קודם לעבור על התבניות</button>');
  const g = nav && !U.set && (ME || !me && !(U.open && C(U.open)) && !(U.tab == 'tpl' && (U.tpl || U.lib)) && !inSales()), calling = nav && inSales() && SELL.inCall && !U.open && !U.set; document.body.classList.toggle('incall', !!calling); document.body.classList.toggle('selling', !!inSales()); $('app').className = g ? 'g' : '';
  $('app').innerHTML = (g ? GEAR : '') + h; $('nav').hidden = !nav || calling; $('nav').innerHTML = nav ? NAV[U.side].filter(([v]) => v != 'sales' || SELL?.on()).map(([v, t]) => `<button data-a="nav" data-v="${v}" ${!U.set && (me ? U.ctab : U.tab) == v ? 'aria-current="page"' : ''}>${t}${v == 'sales' && SELL.count() ? ` <i class="n">${SELL.count()}</i>` : ''}</button>`).join('') : '';
  if (!ME) FAC?.fill(); if (me && c && nav) placeOnHill(c); lit = null; topBar(); if (!ME) K.touch(); sendable(); hold();
}
/* The phone's own back button: closes what is open, one step at a time, and leaves only from a main screen. */
let held = false; const deep = () => D.open || U.set || !ME && !!(U.side == 'client' || U.open || U.tpl || U.lib || U.tab == 'rules' || inSales() && SELL.deep);
function hold() { if (!held && deep()) { held = true; try { history.pushState({ in: 1 }, '', location.href); } catch { held = false; } } }
addEventListener('popstate', () => { if (!held) return; held = false; if (!deep()) { history.back(); return; } if (D.open) D.close(); else { U.side == 'client' && !ME ? A.unsee() : A.back(); render(); } hold(); });
A.hello = () => { toAviv('היי ' + AV() + ', הקישור לעמוד האימונים שלי לא נפתח.'); return 1; };
const redo = () => { const c = K.view(); S.C = c ? [c] : []; };
const LOOK = ['done', 'miss', 'undo', 'say', 'brag', 'report'], typing = () => /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) && $('app').contains(document.activeElement);
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-a]'); if (!b || b.getAttribute('type') == 'submit') return; const a = b.dataset.a; if (!ME && U.side == 'client' && LOOK.includes(a)) { toast('זו רק תצוגה. הלקוח לוחץ אצלו.'); return; }
  if (['see', 'report', 'miss', 'undo', 'cheer', 'nav'].includes(a)) { undoS = null; $('toast').innerHTML = ''; } /* undo never reaches back over a later change */
  const r = A[a](b); if (r instanceof Promise || r) return; render();
});
document.addEventListener('submit', e => { e.preventDefault(); A.login(e.target.querySelector('[data-a=login]')); });
/* moving the picture under the round frame */
let drag = null; D.addEventListener('pointerdown', e => { if (e.target.id == 'cv') { drag = { x: e.clientX, y: e.clientY }; e.target.setPointerCapture(e.pointerId); } });
D.addEventListener('pointermove', e => { if (!drag || e.target.id != 'cv' || !crop) return; const { img, z } = crop, k = Math.min(img.naturalWidth, img.naturalHeight) / z / e.target.clientWidth; crop.x -= (e.clientX - drag.x) * k / img.naturalWidth; crop.y -= (e.clientY - drag.y) * k / img.naturalHeight; drag = { x: e.clientX, y: e.clientY }; paint(e.target); });
for (const n of ['pointerup', 'pointercancel']) D.addEventListener(n, () => drag = null);
document.addEventListener('input', e => { const i = e.target.id; if (i == 'cz' && crop) { crop.z = +e.target.value; paint($('cv')); } if (i == 'q') { U.q = e.target.value; $('tb').innerHTML = body(); } if (['note', 'tn', 'tw'].includes(i)) { undoS = null; $('toast').innerHTML = ''; } if (i == 'note') { C(U.open).note = e.target.value; K.touch(); } if (i == 'tn' || i == 'tw') { T()[i == 'tn' ? 'name' : 'who'] = e.target.value; K.touch(); } });
document.addEventListener('change', e => { const i = e.target.id; if (i == 'sort') { U.sort = e.target.value; $('tb').innerHTML = body(); } if (i == 'll') { U.ll = e.target.value; e.target.blur(); D.open ? shelfDialog() : render(); } if (i == 'et') swapType(); if (i == 'eo' && E?.wrote && E.wrote == JSON.stringify(fields())) swapType(); if (i == 'sy') $('sm').disabled = !e.target.value; if (i == 'pk') $('prw').hidden = !e.target.value; if (i == 'nk' && $('pf')) $('pf').hidden = !!e.target.value; if (i == 'tx') { mark(); T().next = e.target.value; e.target.blur(); render(); } });
D.addEventListener('click', e => { if (e.target == D && !D.querySelector('input,textarea')) D.close(); });
D.addEventListener('close', () => { E = null; if (!ME) K.release(); });

/* a pressed notification: straight to that client. If something is open for editing, it waits until that is closed. */
let target = null, auto = null, pulled = 0;
const tabFor = c => ['wait', 'pain'].includes(status(c, now()).k) ? 'plan' : 'log';
/* he lands at once on the copy that is on the phone; when the fresh one arrives the right tab may be another one */
function land() { if (auto && !target) { const c = C(auto.id); if (c && U.open == auto.id && U.dtab == auto.tab && !D.open && tabFor(c) != auto.tab) { U.dtab = tabFor(c); render(); } auto = null; } if (!target || ME || !K?.S || D.open) return; const c = C(target.id); if (!c) { if (target.n++ > 1) target = null; return; } target = null; auto = { id: c.id, tab: tabFor(c) }; Object.assign(U, { side: 'coach', me: null, tab: 'today', tpl: null, lib: false, set: false, open: c.id, dtab: auto.tab }); top0(); render(); }
function openFrom(h) { if (ME) { if (!D.open) { U.ctab = 'today'; U.set = false; render(); top0(); } } else { const m = /^c=(\w+)$/.exec(h || ''); if (m) { target = { id: m[1], n: 0 }; if (location.hash) history.replaceState(null, '', location.pathname); land(); } else if (SELL && /^l=\w*$/.test(h || '')) { const id = h.slice(2), to = () => { if (D.open || !SELL.on()) return; Object.assign(U, { side: 'coach', me: null, tab: 'sales', open: null, tpl: null, lib: false, set: false }); SELL.land(id); render(); top0(); }; if (location.hash) history.replaceState(null, '', location.pathname); to(); if (id && !SELL.has(id)) SELL.sync(1).then(to); } } K?.sync(1); }
D.addEventListener('close', () => setTimeout(land, 0));
if (ME) {
  const old = SYNC.store.get('shvil-token'), h = location.hash.slice(1), mv = SYNC.store.get('shvil-moved'), t = mv && mv.from == h ? mv.to : /^[\w-]{30,80}$/.test(h) ? h : old;
  if (t) { SYNC.store.set('shvil-token', t); if (h != t) history.replaceState(null, '', '#' + t); K = SYNC.Client(t, () => { redo(); if (!typing()) render(); PUSH.heal(K.id, K.push.key, K.push.n, K.setPush); pics(); if (K.err == 'bad') toast(AV() + ' שינה את האימון הזה בינתיים. תבדוק את התוכנית.'); }); redo(); }
  addEventListener('hashchange', () => { if (location.hash.slice(1) != t) location.reload(); });
} else {
  K = SYNC.Coach((small, clash) => { S = K.S || S; if (!small) grow(); if (U.open && !C(U.open)) U.open = null; if (U.side == 'client' && !C(U.me)) U.side = 'coach'; if (small || typing()) { topBar(); sendable(); } else render(); if (SELL) { if (K.state == 'login') SELL.clear(); else if (!small && SELL.on() && now() - pulled > 240000) { pulled = now(); SELL.sync(1); } } if (clash) toast('זה השתנה ממכשיר אחר. מוצגת הגרסה העדכנית.'); if (!small) { land(); PUSH.heal('coach', K.push.key, K.push.n, K.setPush); pics(); } }, () => D.open && !!E?.save); S = K.S || S;
  FAC?.init({ S: () => S, K: () => K, U, D, av, show, msg, toast, render, top: () => `${SELL?.on() && SELL.count() ? `<button class="tosell" data-a="nav" data-v="sales"><b>${many(SELL.count(), 'ליד אחד מחכה', 'לידים מחכים')} לך</b><span>למכירות</span></button>` : ''}${bell('card')}` }, A);
  if (SELL?.init({ show, hold, go, waUrl, intl, render, toast, bar: topBar, K: () => K, C, tab: () => U.tab, newClient: p => A.add(null, p), openClient: id => { U.open = id; U.dtab = 'plan'; top0(); render(); } })) U.tab = 'sales';
}
PUSH.listen(openFrom); if (!ME) { if (location.hash) openFrom(location.hash.slice(1)); addEventListener('hashchange', () => { if (location.hash) openFrom(location.hash.slice(1)); }); }
render(); readPics().then(() => { if (Object.keys(PIC).length && !D.open && !typing()) render(); pics(); }); let day = L.sod(now());
if (K) {
  K.sync(1); const wake = e => { if (document.hidden) return; if (e) pulled = 0; /* he came back to the page: the leads are checked too */ if (day != L.sod(now())) { day = L.sod(now()); if (!D.open && !typing()) render(); } K.sync(1); };
  document.addEventListener('visibilitychange', wake); addEventListener('online', wake); setInterval(wake, ME ? 180000 : 60000);
  addEventListener('beforeunload', e => { if (!ME && (K.dirty || SELL?.dirty) && K.state != 'off') e.preventDefault(); });
}
}
