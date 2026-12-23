/* Notifications on this phone. sw.js shows them, the server decides when. role = 'coach' or the start of the client's link. */
{
const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || /Macintosh/.test(ua) && navigator.maxTouchPoints > 1, home = !!navigator.standalone || matchMedia('(display-mode: standalone)').matches;
const can = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window, bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt());
let reg = 'serviceWorker' in navigator ? navigator.serviceWorker.register('sw.js').catch(() => null) : null;
/* home: an iPhone allows this only from the home screen. app: opened inside another app, where it can never work. */
const state = () => can ? (Notification.permission == 'denied' ? 'denied' : 'ok') : ios ? (home ? 'old' : 'home') : /; wv\)|Instagram|FBAN|FBAV/.test(ua) ? 'app' : 'no';
const same = (a, key) => { if (!a) return true; const b = new Uint8Array(a), k = bytes(key); return b.length == k.length && b.every((x, i) => x == k[i]); };
async function device(key) {
  if (!await reg) throw { code: 'sw' }; const r = await navigator.serviceWorker.ready; let s = await r.pushManager.getSubscription();
  if (s && !same(s.options?.applicationServerKey, key)) { await s.unsubscribe(); s = null; }
  s ||= await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) }); const j = s.toJSON(); return { e: j.endpoint, p: j.keys.p256dh, a: j.keys.auth };
}
const K = role => 'shvil-push-' + role, mine = role => SYNC.store.get(K(role)), on = role => !!mine(role) && can && Notification.permission == 'granted';
const limit = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no({ code: 'slow' }), ms))]);
/* must start from a press: the phone asks for permission here */
async function enable(role, key, send) {
  const p = await Notification.requestPermission(); if (p != 'granted') throw { code: p == 'denied' ? 'denied' : 'closed' };
  const s = await limit(device(key), 25000), r = await send({ sub: s, test: 1 }); SYNC.store.set(K(role), { e: s.e, at: Date.now() }); return r;
}
async function disable(role, send) { const m = mine(role); if (m) await send({ off: m.e }); SYNC.store.del(K(role)); }
/* Phones sometimes change the address quietly. Checked whenever the page opens. */
let healed = 0;
async function heal(role, key, n, send) {
  const m = mine(role); if (!m || !key || healed || !on(role)) return; healed = 1;
  try { const s = await limit(device(key), 25000); if (s.e != m.e || !n || Date.now() - m.at > 5 * 864e5) { await send({ sub: s, ...(s.e != m.e ? { old: m.e } : {}) }); SYNC.store.set(K(role), { e: s.e, at: Date.now() }); } } catch { healed = 0; }
}
globalThis.PUSH = { state, on, enable, disable, heal, mine, forget: role => SYNC.store.del(K(role)), get home() { return home; }, get ios() { return ios; }, listen: f => navigator.serviceWorker?.addEventListener('message', e => e.data?.open != null && f(e.data.open)) };
}
