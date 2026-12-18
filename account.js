import { ask, download, forget, save, session } from './site.js';

const $ = (id) => document.getElementById(id);
const day = (t) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'long' });
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
function say(note, text, kind = '') { note.textContent = text; note.className = `note ${kind}`; }

/** Runs a form's work with its button off, and shows what went wrong. */
function onSubmit(form, note, work) {
  form.onsubmit = async (e) => {
    e.preventDefault();
    const b = form.querySelector('.btn');
    b.disabled = true;
    say(note, 'One moment…');
    try { say(note, (await work()) ?? '', 'good'); }
    catch (x) { say(note, x.message, 'bad'); if (['signed_out', 'expired'].includes(x.code)) showSignIn(x.message); }
    b.disabled = false;
  };
}

// ---- signing in ----
let mode = 'login';
for (const b of document.querySelectorAll('[data-mode]')) b.onclick = () => {
  mode = b.dataset.mode;
  for (const o of document.querySelectorAll('[data-mode]')) o.setAttribute('aria-pressed', o === b);
  $('send').textContent = mode === 'login' ? 'Sign in' : 'Make account';
  $('p').autocomplete = mode === 'login' ? 'current-password' : 'new-password';
  say($('sign-note'), mode === 'login' ? '' : "8 characters or more. Keep it safe: there's no reset by email.");
};
onSubmit($('sign'), $('sign-note'), async () => {
  const username = $('u').value.trim(), password = $('p').value;
  if (!username || !password) throw new Error('Fill in both your username and password.');
  const s = await (await ask('POST', mode === 'login' ? '/login' : '/register', { username, password })).json();
  save(s);
  $('p').value = '';
  show(s);
});
function showSignIn(why = '') {
  $('signed-in').hidden = true;
  $('signed-out').hidden = false;
  say($('sign-note'), why);
  for (const a of document.querySelectorAll('[data-account]')) a.textContent = 'Sign in';
}

// ---- signed in ----
function show(s) {
  $('signed-out').hidden = true;
  $('signed-in').hidden = false;
  $('hello').textContent = `Hi, ${s.user.username}`;
  $('until').textContent = `Signed in until ${day(s.expires)}, then it asks again.`;
  for (const a of document.querySelectorAll('[data-account]')) a.textContent = s.user.username;
  $('pass').querySelector('[name=username]').value = s.user.username;
  licences(s.licences);
  $('owner').hidden = s.user.role !== 'owner';
  if (s.user.role === 'owner') overview().catch(() => {});
  if (location.hash === '#redeem') { $('redeem').scrollIntoView({ block: 'center' }); $('k').focus({ preventScroll: true }); }
}
function licences(list) {
  const box = $('owned');
  box.replaceChildren();
  if (!list.length) {
    box.append(el('p', { className: 'soft', textContent: "Nothing here yet. Have a key? Add it below, or see what's in the shop." }), el('a', { className: 'btn', href: 'shard.html', textContent: 'See Shard Client', style: 'margin-top:18px' }));
    return;
  }
  for (const l of list) {
    const b = el('button', { className: 'btn go', textContent: 'Download' }), note = el('p', { className: 'note' });
    note.setAttribute('role', 'status');
    b.onclick = async () => {
      b.disabled = true;
      say(note, 'Downloading…');
      try { await download(l.product, 'ShardClient.jar'); say(note, 'Done. Open ShardClient.jar and sign in with this account.', 'good'); }
      catch (e) { say(note, e.message, 'bad'); if (['signed_out', 'expired'].includes(e.code)) showSignIn(e.message); }
      b.disabled = false;
    };
    box.append(el('div', { className: 'owned' }, el('img', { src: 'img/dusk.webp', alt: '' }),
      el('div', {}, el('h3', { textContent: l.name }), el('p', { className: 'soft', textContent: `Premium, yours since ${day(l.granted)}${l.version ? `. Version ${l.version}` : ''}` }), note), b));
  }
}
$('out').onclick = async () => { await ask('POST', '/logout').catch(() => {}); forget(); showSignIn("You're signed out."); };
onSubmit($('redeem'), $('redeem').querySelector('.note'), async () => {
  const r = await (await ask('POST', '/redeem', { key: $('k').value })).json(), s = session();
  save({ ...s, ...r });
  licences(r.licences);
  $('k').value = '';
  return 'Added. You can download it above.';
});
onSubmit($('pass'), $('pass').querySelector('.note'), async () => { await ask('POST', '/password', { current: $('c').value, next: $('n').value }); $('c').value = $('n').value = ''; return 'Password changed.'; });

// ---- for the owner ----
async function overview() {
  const o = await (await ask('GET', '/admin')).json();
  $('stats').textContent = `${o.users} ${o.users === 1 ? 'account' : 'accounts'}, ${o.licences} ${o.licences === 1 ? 'licence' : 'licences'}`;
  $('keys').hidden = !o.keys.length;
  $('keys').tBodies[0].replaceChildren(...o.keys.map((k) => el('tr', {}, el('td', { textContent: k.hint }), el('td', { textContent: day(k.created) }), el('td', { textContent: k.used_by ? `${k.used_by}, ${day(k.used_at)}` : 'Not used' }))));
}
onSubmit($('make'), $('owner').querySelector('.note'), async () => {
  const { keys } = await (await ask('POST', '/admin/keys', { product: $('pr').value, count: Number($('ct').value) })).json();
  $('fresh').hidden = false;
  $('fresh').textContent = keys.join('\n');
  overview().catch(() => {});
  return "Copy these now. They're only shown once.";
});

if (session()) ask('GET', '/me').then((r) => r.json()).then((s) => { save({ ...session(), ...s }); show(s); }).catch((e) => showSignIn(e.message)); else showSignIn();
