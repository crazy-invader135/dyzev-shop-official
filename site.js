import { API } from './config.js';

const KEY = 'dyzev.session';
/** The saved sign-in, or null once its 7 days are over. */
export function session() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s?.token && s.expires > Date.now()) return s;
  } catch { /* nothing usable saved */ }
  localStorage.removeItem(KEY);
  return null;
}
export const save = (s) => localStorage.setItem(KEY, JSON.stringify({ token: s.token, expires: s.expires, name: s.user.username, owns: s.licences.map((l) => l.product) }));
export const forget = () => localStorage.removeItem(KEY);

/** Asks the accounts server. Throws an Error whose message can be shown, with .code to tell them apart. */
export async function ask(method, path, body) {
  const s = session();
  let r;
  try {
    r = await fetch(API + path, { method, headers: { ...(body && { 'Content-Type': 'application/json' }), ...(s && { Authorization: `Bearer ${s.token}` }) }, body: body && JSON.stringify(body) });
  } catch { throw Object.assign(new Error("Can't reach the shop right now. Check your internet and try again."), { code: 'offline' }); }
  if (r.ok) return r;
  const e = await r.json().catch(() => ({}));
  if (r.status === 401 && e.error !== 'wrong') forget();
  throw Object.assign(new Error(e.message ?? 'Something went wrong. Try again.'), { code: e.error });
}

/** Downloads need the sign-in, so they can't be plain links. */
export async function download(product, name) {
  const blob = await (await ask('GET', `/download/${product}`)).blob(), a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}

const s = session();
if (s) {
  for (const a of document.querySelectorAll('[data-account]')) a.textContent = s.name;
  for (const a of document.querySelectorAll('[data-account-long]')) a.textContent = 'Your account';
}
