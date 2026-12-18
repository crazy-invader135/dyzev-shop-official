// Runs before the page shows, so nothing flashes: how much should move. Full, calm (only soft fades and slow drifting) or off.
// Whoever asked their system for less movement starts with calm. The switch in the footer changes it.
(() => {
  const root = document.documentElement;
  let level = null;
  try { level = localStorage.getItem('dyzev.motion'); } catch { /* not allowed to remember */ }
  if (!['full', 'calm', 'off'].includes(level)) level = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'calm' : 'full';
  root.dataset.level = level;
  if (level === 'off') return;
  root.classList.add('moves');
  setTimeout(() => window.moving || root.classList.remove('moves'), 2500); // motion.js never came: show everything
})();
