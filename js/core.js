// Shared helpers. Text always goes in as text, never as HTML.
const API = 'https://ntqytqhdqxsqdqdvtgrb.supabase.co', KEY = 'sb_publishable_zEilPAf_iJWSwyBl42kEmA_m8F_8ees';
const $ = id => document.getElementById(id);
function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k in e && !['list', 'form'].includes(k)) e[k] = v; else e.setAttribute(k, v);
  }
  e.append(...kids.flat(Infinity).filter(x => x != null && x !== false)); return e;
}
function mark(n, on) {
  const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), u = document.createElementNS(NS, 'use');
  s.setAttribute('viewBox', '0 0 100 100'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', '#' + (on ? 'm' : 'o') + (n - 1)); s.append(u); return s;
}
// Calls the site's server. Throws an Error with a message people can read.
async function call(body, session) {
  const file = body instanceof FormData, headers = file ? {} : { 'content-type': 'application/json' };
  if (session) headers['x-team-session'] = session;
  let r;
  try { r = await fetch(API + '/functions/v1/forge', { method: 'POST', headers, body: file ? body : JSON.stringify(body) }); }
  catch { throw new Error('We can’t reach the server. Check your connection and try again.'); }
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.error || 'Something went wrong. Please try again.'), { status: r.status });
  return d;
}
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { } } };
const day = (iso, opt = { weekday: 'long', day: 'numeric', month: 'long' }) => new Date(iso + 'T12:00:00').toLocaleDateString('en-GB', opt);
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Beirut' });
const years = y => /^\d+$/.test(y || '') ? 'year ' + y : y;
const web = u => /^https?:\/\//i.test(u || '') ? u : null;
function tell(el, text, bad) { el.textContent = text; el.className = 'msg ' + (bad ? 'bad' : 'good'); }
async function busy(btn, fn) { if (btn.disabled) return; btn.disabled = true; try { return await fn(); } finally { btn.disabled = false; } }
