import { download, session } from './site.js';

const buy = document.querySelector('[data-buy]'), dl = document.querySelector('[data-download]'), dialog = document.getElementById('buy');
if (session()?.owns?.includes('shard')) {
  buy.hidden = true;
  dl.hidden = false;
  dl.classList.add('go');
  dl.nextElementSibling.hidden = true;
}
buy.onclick = () => dialog.showModal();
dialog.querySelector('[data-close]').onclick = () => dialog.close();
dialog.onclick = (e) => { if (e.target === dialog) dialog.close(); };
dl.onclick = async () => {
  dl.disabled = true;
  try { await download('shard', 'ShardClient.jar'); dl.textContent = 'Download again'; }
  catch (e) { if (['signed_out', 'expired'].includes(e.code)) location.href = 'account.html'; else dl.textContent = e.message; }
  dl.disabled = false;
};

const tabs = [...document.querySelectorAll('[role=tab]')], view = document.getElementById('view');
function pick(t, focus) {
  for (const o of tabs) { o.setAttribute('aria-selected', o === t); o.tabIndex = o === t ? 0 : -1; }
  for (const i of view.children) i.classList.toggle('on', i.dataset.view === t.dataset.img);
  view.setAttribute('aria-labelledby', t.id);
  if (focus) t.focus();
}
tabs.forEach((t, i) => {
  t.onclick = () => pick(t);
  t.onkeydown = (e) => {
    const to = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    pick(tabs[(to + tabs.length) % tabs.length], true);
  };
});
