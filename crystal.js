// The crystal on the front page: a cluster of six-sided shards, each face its own piece, so a click can break it apart and
// let it grow back. Plain WebGL, no library.
const canvas = document.getElementById('crystal');
const gl = canvas?.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true });
if (gl) start(); else canvas?.remove();

function start() {
  const level = document.documentElement.dataset.level, still = level === 'off', idle = { full: .28, calm: .13, off: 0 }[level];
  const data = [];
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const sub = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };

  function shard(base, dir, length, width) {
    const up = unit(dir), side = unit(cross(up, Math.abs(up[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), fwd = cross(side, up), turn = rnd() * 6;
    const at = (a, r, h) => base.map((b, i) => b + up[i] * h + (side[i] * Math.cos(a) + fwd[i] * Math.sin(a)) * r);
    const low = [], mid = [], cut = [];
    for (let i = 0; i < 6; i++) {
      const a = turn + (i * Math.PI) / 3 + (rnd() - .5) * .28;
      low.push(at(a, width * .74, 0)); mid.push(at(a, width * (1 + rnd() * .12), length * .3)); cut.push(at(a, width * .86, length * (.7 + rnd() * .1)));
    }
    const tip = at(turn + 1, width * .12, length), foot = at(0, 0, -width * .9);
    for (let i = 0; i < 6; i++) {
      const j = (i + 1) % 6;
      piece([low[i], low[j], mid[j], mid[i]]); piece([mid[i], mid[j], cut[j], cut[i]]); piece([cut[i], cut[j], tip]); piece([low[j], low[i], foot]);
    }
  }
  function piece(p) {
    const n = unit(cross(sub(p[1], p[0]), sub(p[2], p[0]))), c = [0, 1, 2].map((k) => p.reduce((s, v) => s + v[k], 0) / p.length), r = rnd();
    const tri = (a, b, d) => [a, b, d].forEach((v) => data.push(...v, ...n, ...c, r));
    tri(p[0], p[1], p[2]); if (p[3]) tri(p[0], p[2], p[3]);
  }
  shard([0, -1.15, 0], [.06, 1, .04], 2.75, .52);
  [[.5, 1, .2, 1.9, .36], [-.62, 1, .28, 1.75, .34], [.15, .9, .75, 1.35, .3], [-.28, 1, -.7, 1.7, .33], [.9, .7, -.35, 1.25, .27], [-1.05, .6, -.1, 1.1, .24], [.62, .62, .85, .85, .2], [-.5, .5, .95, .8, .2]]
    .forEach(([x, y, z, l, w]) => shard([x * .34, -1.12, z * .34], [x, y, z], l, w));

  const vs = `attribute vec3 p, n, c; attribute float r; uniform mat3 turn; uniform float wide, burst, time, scale; varying vec3 N, P; varying float R;
    mat3 rot(vec3 a, float t) { float s = sin(t), k = cos(t), q = 1. - k; return mat3(k + a.x*a.x*q, a.y*a.x*q + a.z*s, a.z*a.x*q - a.y*s, a.x*a.y*q - a.z*s, k + a.y*a.y*q, a.z*a.y*q + a.x*s, a.x*a.z*q + a.y*s, a.y*a.z*q - a.x*s, k + a.z*a.z*q); }
    void main() { vec3 axis = normalize(vec3(sin(r * 40.), cos(r * 70.), sin(r * 90. + 1.))); mat3 spin = rot(axis, burst * (2. + r * 5.));
      vec3 q = c + spin * (p - c) * (1. - burst * .25) + (normalize(c + vec3(0., .2, 0.)) * (1.1 + r * 1.8) + axis * .4) * burst; N = turn * spin * n; P = turn * q;
      float d = 6.2 - P.z; gl_Position = vec4(P.x * scale / wide, P.y * scale + .02 * d, (d - 6.) * .1 * d, d); R = r; }`;
  const fs = `precision mediump float; varying vec3 N, P; varying float R; uniform float burst, time;
    vec3 sky(vec3 d) { float h = d.y * .5 + .5; vec3 k = mix(vec3(.10, .03, .26), vec3(.46, .27, .95), smoothstep(.1, .85, h)); k = mix(k, vec3(.93, .80, 1.), smoothstep(.80, 1., h));
      k += vec3(.82, 1., .24) * 1.15 * pow(max(dot(d, normalize(vec3(.9, .05, .45))), 0.), 7.); k += vec3(1., .75, .95) * .6 * pow(max(dot(d, normalize(vec3(-.8, .45, .4))), 0.), 20.); return k; }
    void main() { vec3 n = normalize(N), v = normalize(P - vec3(0., 0., 6.2)); if (dot(n, v) > 0.) n = -n; float rim = pow(1. - max(dot(n, -v), 0.), 3.);
      vec3 inside = sky(refract(v, n, .68) + vec3(R - .5, R * .5 - .25, .0) * .9), glass = sky(reflect(v, n)); float band = .5 + .5 * sin(P.y * 9. + R * 20. + dot(n, vec3(4.)));
      vec3 k = inside * (.5 + .55 * band * R) + glass * (.34 + rim * .9); k += pow(max(dot(reflect(v, n), normalize(vec3(.2, .8, .6))), 0.), 60.) * .9; gl_FragColor = vec4(k, 1.); }`;
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(prog, s); }
  gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  [['p', 3, 0], ['n', 3, 12], ['c', 3, 24], ['r', 1, 36]].forEach(([name, size, off]) => { const l = gl.getAttribLocation(prog, name); if (l < 0) return; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, 40, off); });
  const u = (n) => gl.getUniformLocation(prog, n), uTurn = u('turn'), uWide = u('wide'), uBurst = u('burst'), uTime = u('time'), uScale = u('scale');
  gl.enable(gl.DEPTH_TEST);

  let yaw = .5, tilt = .16, spin = idle, burst = 0, push = 0, held = null, moved = 0, last = 0, seen = true, queued = false;
  function frame(t) {
    queued = false;
    const dt = Math.min(.05, (t - last) / 1000); last = t;
    const dpr = Math.min(2, devicePixelRatio), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    if (!held) { yaw += spin * dt; spin += (idle - spin) * Math.min(1, dt * 1.6); tilt += (.16 - tilt) * Math.min(1, dt * 1.2); }
    push -= (burst * 9 + push * 3.2) * dt; burst = Math.max(0, burst + push * dt); if (burst === 0 && push < 0) push = 0;
    const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(tilt), d = Math.sin(tilt);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix3fv(uTurn, false, [a, d * b, -c * b, 0, c, d, b, -d * a, c * a]); gl.uniform1f(uWide, w / h); gl.uniform1f(uScale, Math.min(2.9, (2.9 * w) / h * 1.02)); gl.uniform1f(uBurst, burst); gl.uniform1f(uTime, t / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, data.length / 10);
    if (!still || held || burst > .001) next();
  }
  function next() { if (!queued && seen) { queued = true; requestAnimationFrame(frame); } }
  canvas.addEventListener('pointerdown', (e) => { held = { x: e.clientX, y: e.clientY }; moved = 0; canvas.setPointerCapture(e.pointerId); next(); });
  canvas.addEventListener('pointermove', (e) => { if (!held) return; const dx = e.clientX - held.x, dy = e.clientY - held.y; moved += Math.abs(dx) + Math.abs(dy); yaw += dx * .009; spin = dx * .4; tilt = Math.max(-.7, Math.min(.9, tilt + dy * .005)); held = { x: e.clientX, y: e.clientY }; next(); });
  const drop = (e) => { if (held && moved < 6 && e.type === 'pointerup') { push = 5.4; spin = 2.2; } held = null; next(); };
  canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; last = performance.now(); next(); }).observe(canvas);
  addEventListener('resize', next);
  next();
}
