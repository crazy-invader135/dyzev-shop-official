// Everything on the site that moves, apart from the crystal. How much is decided in early.js. Nothing here is needed to use a
// page: without it everything is simply there.
const level = document.documentElement.dataset.level;

window.moving = true;
if (level !== 'off') {
  reveal();
  if (level === 'full') for (const card of document.querySelectorAll('[data-tilt]')) tilt(card);
  for (const box of document.querySelectorAll('[data-drift]')) drift(box);
}

const choice = document.querySelector('.motion');
choice.hidden = false;
for (const b of choice.querySelectorAll('button')) {
  b.setAttribute('aria-pressed', b.dataset.motion === level);
  b.onclick = () => { try { localStorage.setItem('dyzev.motion', b.dataset.motion); } catch { /* only for this visit then */ } location.reload(); };
}

/** Things come up into place as they scroll into view, one after the other within a group. */
function reveal() {
  const all = [...document.querySelectorAll('[data-rise]')];
  const seen = new IntersectionObserver((entries) => {
    let n = 0;
    for (const e of entries) if (e.isIntersecting) {
      seen.unobserve(e.target);
      e.target.style.setProperty('--wait', `${n++ * 70}ms`);
      e.target.classList.add('risen');
    }
  }, { rootMargin: '0px 0px -8% 0px' });
  all.forEach((e) => seen.observe(e));
}

/** A card that leans toward the pointer, with a light following it. */
function tilt(card) {
  if (!matchMedia('(hover: hover)').matches) return;
  card.addEventListener('pointermove', (e) => {
    const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    card.style.setProperty('--rx', `${(.5 - y) * 5}deg`);
    card.style.setProperty('--ry', `${(x - .5) * 6}deg`);
    card.style.setProperty('--lx', `${x * 100}%`);
    card.style.setProperty('--ly', `${y * 100}%`);
  });
  card.addEventListener('pointerleave', () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
}

/** Crystals and motes rising over a picture, like the ones Shard adds to the game. */
function drift(box) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), shades = ['180,140,255', '201,174,255', '154,107,255'];
  c.className = 'drift';
  c.setAttribute('aria-hidden', 'true');
  box.prepend(c);
  let w = 0, h = 0, last = 0, on = false, px = 0, bits = [];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const make = (age = 0) => { const crystal = Math.random() < .4; return { crystal, x: rnd(0, w), y: rnd(h * .3, h), v: level === 'calm' ? rnd(5, 12) : rnd(8, 26), size: crystal ? rnd(7, 19) : rnd(1.2, 2.8), lean: rnd(-.3, .3), turn: rnd(0, 6), age, life: rnd(7, 14), shade: shades[Math.floor(rnd(0, 3))], near: rnd(.2, 1) }; };
  const size = () => {
    const d = Math.min(2, devicePixelRatio);
    w = box.clientWidth; h = box.clientHeight; c.width = w * d; c.height = h * d; g.setTransform(d, 0, 0, d, 0, 0);
    const n = Math.min(54, Math.round(w / 24));
    bits = bits.slice(0, n); while (bits.length < n) bits.push(make(rnd(0, 6)));
  };
  if (level === 'full') addEventListener('pointermove', (e) => { px = e.clientX / innerWidth - .5; }, { passive: true });
  new ResizeObserver(size).observe(box);
  new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) { last = performance.now(); requestAnimationFrame(frame); } }).observe(box);
  function frame(t) {
    const dt = Math.min(.05, (t - last) / 1000); last = t;
    g.clearRect(0, 0, w, h);
    bits.forEach((b, i) => {
      b.age += dt; b.turn += dt * (b.crystal ? 1 : 2.4); b.y -= b.v * dt; b.x += Math.sin(b.age * .8 + b.lean * 20) * 7 * dt;
      if (b.age > b.life) { bits[i] = make(); return; }
      const a = Math.min(1, b.age / 1.4, (b.life - b.age) / 2), x = b.x - px * 34 * b.near;
      if (b.crystal) {
        const face = Math.cos(b.turn), wide = b.size * .42 * Math.max(.2, Math.abs(face)), tall = b.size * 1.35;
        g.save(); g.translate(x, b.y); g.rotate(b.lean); g.globalAlpha = a * .9;
        for (const s of [-1, 1]) {
          g.beginPath(); g.moveTo(0, -tall); g.lineTo(s * wide, -tall * .42); g.lineTo(s * wide, tall * .42); g.lineTo(0, tall); g.closePath();
          g.fillStyle = `rgb(${b.shade})`; g.fill();
          g.fillStyle = s > 0 === face > 0 ? `rgba(255,255,255,${.25 + .55 * Math.abs(face) ** 8})` : 'rgba(20,6,50,.36)'; g.fill();
        }
        g.restore();
      } else {
        const r = b.size * 6, l = g.createRadialGradient(x, b.y, 0, x, b.y, r);
        l.addColorStop(0, 'rgba(230,216,255,.55)'); l.addColorStop(1, 'rgba(230,216,255,0)');
        g.globalAlpha = a * (.6 + .4 * Math.sin(b.turn)); g.fillStyle = l; g.fillRect(x - r, b.y - r, r * 2, r * 2);
        g.fillStyle = '#fff'; g.beginPath(); g.arc(x, b.y, b.size / 2, 0, 7); g.fill();
      }
    });
    g.globalAlpha = 1;
    if (on) requestAnimationFrame(frame);
  }
}
