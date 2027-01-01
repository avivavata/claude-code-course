/* Talks to the server. The screen never waits for it: what was pressed is kept on the phone first, then sent, and sent again if there is no signal.
   Dates travel as 2026-12-23, so a client who is abroad still sees the right weekday. */
{
const J = x => JSON.stringify(x ?? null), copy = x => JSON.parse(JSON.stringify(x)), p2 = n => String(n).padStart(2, 0);
const toDay = t => { const d = new Date(t); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; }, fromDay = s => { const [y, m, d] = s.split('-'); return new Date(y, m - 1, d).getTime(); };
const wk = (k, f) => ({ ...k, start: f(k.start) }), conv = f => c => ({ ...c, weeks: c.weeks.map(k => wk(k, f)), ...(c.draft ? { draft: { ...c.draft, week: wk(c.draft.week, f) } } : {}) });
const inn = conv(s => typeof s == 'string' ? fromDay(s) : s), out = conv(toDay);
const rnd = n => { const a = crypto.getRandomValues(new Uint8Array(n)); return [...a].map(b => (b % 36).toString(36)).join(''); };
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } }, del(k) { try { localStorage.removeItem(k); } catch { } } };

async function call(body) {
  const ac = new AbortController(), t = setTimeout(() => ac.abort(), 30000); let r;
  try { r = await (await fetch(CONFIG.api, { method: 'POST', body: JSON.stringify(body), signal: ac.signal, cache: 'no-store' })).json(); } catch { throw { code: 'net' }; } finally { clearTimeout(t); }
  if (!r.ok) throw { code: r.err }; return r;
}

/* ---- client: a list of reports waiting to be sent ---- */
const REPORT = ['at', 'feel', 'mins', 'km', 'note', 'res', 'seen', 'by'];
/* boss = Aviv in the client's name: he can also correct a report, in any week. The server does exactly the same. */
function applyOp(c, o, boss) {
  let x, last; c.weeks.forEach((k, i) => k.w.forEach(y => { if (y.u == o.u) { x = y; last = i == c.weeks.length - 1; } })); if (!x) return;
  if (o.k == 'undo' || x.st == 'open' || boss || x.by) {
    if (x.st != 'open') { if (x.feel == 'pain' && last) c.paused = false; for (const k of REPORT) delete x[k]; x.st = 'open'; } if (boss && last) c.draft = null; if (o.k == 'undo') return; if (boss) x.by = x.seen = 1;
    Object.assign(x, o.k == 'miss' ? { st: 'miss', at: o.at } : { st: 'done', feel: o.feel, mins: o.mins, km: o.km, note: o.note, ...(o.res && /^test/.test(x.k) ? { res: o.res } : {}), at: o.at }); if (o.feel == 'pain' && (last || !boss)) c.paused = true;
  }
}
function Client(token, changed) {
  const key = 'shvil-me-' + token.slice(0, 12), v = store.get(key) || {}; let me = v.me || null, q = v.q || [], push = v.push || {}, who = v.who || {}, busy = false, timer, state = 'ok', err = '';
  const keep = () => store.set(key, { me, q, push, who }), view = () => { if (!me) return null; const c = inn(copy(me)); q.forEach(o => applyOp(c, o)); c.id = 'me'; return c; };
  async function sync() {
    if (busy) return; busy = true; clearTimeout(timer); const sent = q.slice(0, 30), was = J(me) + J(push) + J(who) + state + err; let again = 0;
    try { const r = sent.length ? await call({ a: 'do', t: token, ops: sent }) : await call({ a: 'me', t: token }); me = r.me; push = r.push || {}; who = r.who || {}; q = q.filter(o => !sent.includes(o)); state = 'ok'; err = r.bad?.length ? 'bad' : ''; if (q.length) again = 50; }
    catch (e) { if (e.code == 'link') { state = 'link'; } else { state = 'off'; again = q.length || !me ? 8000 : 0; } }
    busy = false; keep(); if (again) timer = setTimeout(sync, again); if (sent.length || was != J(me) + J(push) + J(who) + state + err) changed(); err = '';
  }
  return { view, sync, id: token.slice(0, 12), get push() { return push; }, get who() { return who; }, async setPush(b) { const r = await call({ a: 'push', t: token, ...b }); push = r.push; keep(); return r; },
    async setName(name) { const r = await call({ a: 'name', t: token, name }); me = r.me; keep(); }, async setPic(id, img) { const r = await call({ a: 'pic', t: token, img }); me = r.me; keep(); return me.pic; }, async pics() { return (await call({ a: 'mypics', t: token })).pics; }, add(o) { q.push({ id: rnd(16), at: Date.now(), ...o }); keep(); sync(); }, get state() { return state; }, get err() { return err; }, get waiting() { return q.length; } };
}

/* ---- coach: S is what is on the screen, B is what the server has. Only the differences are sent. ---- */
const FIELDS = ['name', 'phone', 'tpl', 'days', 'tw', 'paused', 'mode', 'note', 'draft', 'resumed', 'since', 'prog'];
const ids = c => { [...c.weeks, ...(c.draft ? [c.draft.week] : [])].forEach(k => k.w.forEach(x => x.u ||= 'w' + rnd(12))); return c; };
/* A new copy came from the server while he kept working: keep his newer changes, and every client report. */
function rebase(srv, base, mine) {
  if (!base || !mine || J(mine) == J(base)) return copy(srv); const o = copy(srv);
  for (const k of FIELDS) if (J(mine[k]) != J(base[k])) o[k] = copy(mine[k] ?? null);
  if (J(mine.weeks) != J(base.weeks) && srv.weeks.length == base.weeks.length) o.weeks = copy(mine.weeks).map((k, i) => { const s = srv.weeks[i]; if (!s) return k; const by = Object.fromEntries(s.w.map(x => [x.u, x])); const w = k.w.filter(x => x.st == 'open' || by[x.u]).map(x => { const y = by[x.u]; return y && (y.st != 'open' || x.st != 'open') ? { ...y, ...(x.seen && y.st != 'open' ? { seen: 1 } : {}) } : x; }); s.w.forEach(y => { if (y.st != 'open' && !w.some(x => x.u == y.u)) w.push(copy(y)); }); return { ...k, w }; });
  return o;
}
function Coach(changed, hold) {
  const K = 'shvil-coach'; let v = store.get(K) || {}, s = v.s || null, B = v.B || null, S = v.S || null, push = v.push || {}, who = v.who || {}, ver = v.ver || 3, Q = v.Q || [], busy = false, timer, state = 'ok', late = null;
  /* Q = reports he made for clients and were not sent yet. They are already on both copies, so they never look like a change of the plan. */
  const put = l => { for (const o of l) for (const x of [S, B]) { const c = x?.C.find(c => c.id == o.c); if (c) applyOp(c, o, true); } };
  const keep = () => s ? store.set(K, { s, B, S, push, who, ver, Q }) : store.del(K);
  const patch = () => { const C = []; for (const c of S.C) { const b = B.C.find(x => x.id == c.id); if (!b) continue; ids(c); const f = {}; for (const k of FIELDS) if (J(c[k]) != J(b[k])) f[k] = c[k] ?? null; const w = J(c.weeks) != J(b.weeks), o = out(c); if (f.draft) f.draft = o.draft; if (w || Object.keys(f).length) C.push({ id: c.id, f, ...(w ? { weeks: o.weeks, base: b.weeks.length } : {}) }); } const T = J(S.T) != J(B.T) || J(S.lib) != J(B.lib); return C.length || T ? { C, ...(T ? { T: S.T, lib: S.lib, rev: B.rev } : {}) } : null; };
  const dirty = () => !!(S && B && (Q.length || patch()));
  /* sent = the copy the answer belongs to */
  function take(r, sent) {
    const got = r.C.map(inn);
    for (const c of got) { const m = S.C.find(x => x.id == c.id), b = (sent || B).C.find(x => x.id == c.id), n = (r.clash || []).includes(c.id) ? copy(c) : rebase(c, b, m); const i = S.C.indexOf(m); i < 0 ? S.C.push(n) : S.C[i] = n; const j = B.C.findIndex(x => x.id == c.id); j < 0 ? B.C.push(c) : B.C[j] = c; }
    /* deleted from another device: a change that waited for him here has nowhere to go */
    for (const id of r.clash || []) if (id != 'T' && !got.some(c => c.id == id)) { S.C = S.C.filter(c => c.id != id); B.C = B.C.filter(c => c.id != id); }
    if (!sent) { const has = new Set(got.map(c => c.id)); S.C = S.C.filter(c => has.has(c.id)); B.C = B.C.filter(c => has.has(c.id)); }
    if (r.T) { const b = sent || B, fresh = (r.clash || []).includes('T') || J([S.T, S.lib]) == J([b.T, b.lib]); if (fresh) { S.T = copy(r.T); S.lib = copy(r.lib); } B.T = r.T; B.lib = r.lib; B.rev = r.rev; }
    put(Q);
  }
  const later = f => { if (hold()) late = f; else f(); };
  async function sync(pull) {
    if (!s || busy) return; clearTimeout(timer); /* a report on a week that was only just approved waits until that week is saved */
    const known = (x, o) => x.C.some(c => c.id == o.c && c.weeks.some(k => k.w.some(y => y.u == o.u))); if (S && B && Q.length) Q = Q.filter(o => known(S, o) || known(B, o));
    const can = S && B ? Q.filter(o => known(B, o)) : [], ops = can.length ? can.filter(o => o.c == can[0].c).slice(0, 30) : null, p = !ops && S && B ? patch() : null; if (!p && !ops && !pull) { if (state != 'ok') { state = 'ok'; changed(); } return; }
    busy = true; const sent = S && { C: copy(S.C), T: copy(S.T), lib: copy(S.lib) }; if (p || ops) { state = 'saving'; changed(1); }
    const done = () => { busy = false; keep(); if (dirty()) timer = setTimeout(sync, 400); };
    try {
      const r = ops ? await call({ a: 'cdo', s, id: ops[0].c, ops }).catch(e => { if (e.code == 'nobody' || e.code == 'bad') return { C: [] }; throw e; }) : p ? await call({ a: 'save', s, ...p }) : await call({ a: 'all', s });
      if (!s) { busy = false; return; }
      later(() => {
        if (ops) { Q = Q.filter(o => !ops.includes(o)); take(r, { C: B.C.slice() }); state = 'ok'; done(); changed(0); return; }
        if (r.ver) ver = r.ver; if (r.push) push = r.push; if (r.who) who = r.who; if (!p && !S) { S = { C: [], T: null, lib: null }; B = { C: [], T: null, lib: null, rev: 0 }; }
        take(r, p && sent); if (!S.T) { S.T = DATA.templates(); S.lib = DATA.library(S.T); } state = 'ok'; done(); changed(0, r.clash?.length);
      });
    } catch (e) { busy = false; if (e.code == 'auth') { s = null; state = 'login'; changed(); } else { state = 'off'; keep(); if (p || ops || !S) timer = setTimeout(() => sync(pull), 8000); changed(1); } }
  }
  return {
    get S() { return S; }, id: 'coach', get push() { return push; }, get who() { return who; }, async setPush(b) { const r = await call({ a: 'cpush', s, ...b }); push = { ...push, ...r.push }; keep(); return r; },
    async setName(name) { who = (await call({ a: 'who', s, name })).who; keep(); }, async pics(ids) { return (await call({ a: 'pics', s, ids })).pics; },
    async setPic(id, img) { const { pic } = await call({ a: 'cpic', s, id, img }); if (id == 'coach') who = { ...who, pic }; else [S, B].forEach(o => { const c = o.C.find(c => c.id == id); if (c) c.pic = pic; }); keep(); return pic; }, get state() { return s ? state : 'login'; }, get dirty() { return dirty() || busy && state == 'saving'; }, sync,
    touch() { if (!S) return; S.C.forEach(ids); keep(); if (dirty()) { if (state == 'ok') { state = 'saving'; } clearTimeout(timer); timer = setTimeout(sync, 500); } },
    release() { if (late) { const f = late; late = null; f(); } },
    async login(code) { const r = await call({ a: 'login', code }); s = r.s; state = 'ok'; keep(); await sync(1); },
    get ver() { return ver; }, report(id, o) { const x = { id: rnd(16), c: id, at: Date.now(), ...o }; put([x]); Q.push(x); keep(); sync(); },
    async logout(e) { const t = s; s = S = B = null; Q = []; push = {}; who = {}; clearTimeout(timer); store.del(K); try { await call({ a: 'logout', s: t, e }); } catch { } },
    token: () => rnd(40),
    /* the sales part asks through here, with the same login */
    async ask(b) { if (!s) throw { code: 'auth' }; try { return await call({ ...b, s }); } catch (e) { if (e.code == 'auth') { s = null; state = 'login'; changed(); } throw e; } },
    async create(c) { const r = await call({ a: 'create', s, c: out(ids(c)) }); const n = inn(r.c); if (!B.C.some(x => x.id == n.id)) { B.C.push(copy(n)); S.C.push(n); } keep(); },
    async link(id) { const r = await call({ a: 'link', s, id, token: rnd(40) }), t = r.c.token; [S, B].forEach(o => o.C.find(c => c.id == id).token = t); if (push.on) delete push.on[id]; keep(); },
    async del(id) { await call({ a: 'del', s, id, sure: true }).catch(e => { if (e.code != 'nobody') throw e; }); /* already gone: an answer that was lost, or another device */ [S, B].forEach(o => o.C = o.C.filter(c => c.id != id)); keep(); }
  };
}
const api = { Client, Coach, rebase, inn, out, applyOp, store, rnd };
if (typeof module != 'undefined') module.exports = api; else globalThis.SYNC = api;
}
