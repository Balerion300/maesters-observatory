// The last human scale before the sky. The northern camp is muddy and
// active. On the way to Standfast the same wheel ruts run through dry grass.
// World units are metres, north +y. Local planting streams are deterministic.
'use strict';
const { floor, sin, cos, min, max, hypot, sqrt, PI, abs, pow, atan2, exp } = Math,
  turn = PI * 2;
const sides = [-1, 1];
module.exports = function journey(t, dry) {
  const { F, link, drum, box, point, local, rgb, tint, rnd } = t;
  const soil = dry ? rgb(0x41332c) : rgb(0x23252b),
    dark = dry ? rgb(0x211c23) : rgb(0x12171c);
  const grass = dry ? rgb(0x51402f) : rgb(0x283733);
  const trunk = rgb(0x261e1e),
    foliage = dry ? rgb(0x20292c) : rgb(0x192527);
  const clay = dry ? rgb(0x5a4434) : rgb(0x3e3737);
  const id = (x, y, z) => [x, y, z];
  const angle = dry ? 0.12 : -0.91;
  const axis = local(0, 0, angle),
    width = dry ? 2.99 : 4.04;
  const offset = (d) =>
    1.15 * sin(0.078 * d) + 0.81 * sin(0.127 * d) + min(1, abs(d) / 31) * 1.32 * sin(d * 0.139);
  const edge = (d) => width * (0.49 + 0.043 * sin(d * 1.29) + 0.012 * cos(d * 7.61) + 0.006 * sin(d * 11.74));
  const { bend } = require('./standfast-road.cjs');
  const trail = (d, x, z) => (dry && d >= 0 ? [bend(min(d, 24)) + x, d, z] : axis(offset(d) + x, d, z));
  const trailDist = (x, y) => {
    if (dry && y >= 0) return x - bend(min(y, 24));
    const d = y * cos(angle) - x * sin(angle);
    return x * cos(angle) + y * sin(angle) - offset(d);
  };
  // Closed swept branches and ironwork. The tapered end follows the
  // previous section's frame continuously even when a branch is vertical.
  function stem(a, b, r, s, c = trunk, m = 'wood', sides = 6) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2];
    const l = hypot(dx, dy),
      k = hypot(l, dz);
    if (k < 0.00001) return;
    const g = l > 0 ? dy / l : 1,
      h = l > 0 ? -dx / l : 0;
    const at = (p, d, phi) => {
      const u = d * cos(phi),
        v = (d * sin(phi)) / k;
      return [p[0] + u * g - v * dz * h, p[1] + u * h + v * dz * g, p[2] + v * (h * dx - g * dy)];
    };
    let p = at(a, r, 0),
      q = at(b, s, 0);
    const cap = [];
    for (let i = 1; i <= sides; i++) {
      const u = (i * turn) / sides,
        A = at(a, r, u),
        B = at(b, s, u);
      F([p, q, B, A], c, m);
      p = A;
      q = B;
      cap.push(q);
    }
    if (s > 0.024) F(cap, c, m);
  }
  function loop(p, u, v, r, k, c = trunk, m = 'wood', segments = 32) {
    let A;
    for (let i = 0; i <= segments; i++) {
      const a = (turn * i) / segments;
      const B = p(u + r * cos(a), v + r * sin(a));
      if (i) link(A, B, k, c, m);
      A = B;
    }
  }
  function flint(x, y, z, w, h, d, c, mat = 'ash', n = 6) {
    const a = rnd(0, turn),
      shift = rnd(-0.19, 0.17);
    let last = null;
    for (const [rise, scale] of [
      [-0.86, 0.62],
      [-0.18, 1],
      [0.41, 0.84],
      [0.86, 0.52],
    ]) {
      const shape = Array.from({ length: n }, (_, i) => {
        const u = ((i + rnd(-0.13, 0.13)) * turn) / n + a;
        const r = scale * rnd(0.81, 1.14);
        return [x + w * (cos(u) * r + shift * rise), y + d * sin(u) * r, z + h * (rise + rnd(-0.15, 0.15))];
      });
      if (last)
        for (let i = 0; i < n; i++) {
          const k = (i + 1) % n;
          F([last[i], last[k], shape[k], shape[i]], c, mat);
        }
      last = shape;
    }
    F(last, c, mat);
  }
  function tuft(x, y, z, h, c, thick = false) {
    const total = thick ? 9 : 5;
    for (let j = 0; j < total; j++) {
      const a = j * 2.39 + rnd(0, 1.73),
        d = h * rnd(0.01, 0.36),
        k = h * rnd(0.25, 1.21);
      const leaf = tint(c, rnd(0.67, 1.31));
      const q = local(x + d * cos(a), y + d * sin(a), a);
      const w = k * rnd(0.031, 0.091);
      const l = rnd(0.16, 0.67) * k;
      const A = q(0, -w, z),
        B = q(0, w, z),
        C = q(l, -w * 0.49, z + 0.69 * k),
        D = q(l, w * 0.49, z + 0.69 * k),
        E = q(2.31 * l, 0, z + k);
      E[0] += h * 0.29;
      F([A, B, D, C], leaf, 'leaf');
      F([C, D, E], leaf, 'leaf', 1.23);
      if (thick && j % 3 === 0) {
        const f = 0.17 * h;
        F(
          [
            [E[0] - w, E[1], E[2] - f],
            [E[0] + h * 0.083, E[1], E[2] + f],
            [E[0] + w, E[1], E[2] - f],
          ],
          tint(leaf, 1.7),
          'leaf',
        );
      }
    }
  }
  function ground() {
    t.plane(0, soil, dry ? 'earth' : 'land');
    const height = (x, y) => {
      const dist = hypot(x, y);
      const rise = 0.113 * (0.99 + 0.46 * sin(x * 1.39 + y * 0.42) + 0.45 * sin(y * 1.15 - x * 0.51));
      return (
        0.007 +
        rise * min(1, max(0, (abs(trailDist(x, y)) - width * 0.38) / 1.2)) * min(1, max(0, (dist - 14) / 15))
      );
    };
    const grid = (i, j) => {
      const p = (u) => 0.78 * u * (1 + abs(u) * 0.035);
      const x = p(i),
        y = p(j);
      return [x, y, height(x, y)];
    };
    const range = dry ? 82 : 68;
    for (let i = -range; i < range; i++)
      for (let j = -range; j < range; j++) {
        const a = grid(i, j),
          b = grid(i + 1, j),
          c = grid(i + 1, j + 1),
          d = grid(i, j + 1);
        const k = 0.97 + 0.06 * sin(0.43 * i - 0.61 * j) + 0.034 * sin(i);
        F([a, b, c, d], soil, dry ? 'earth' : 'land', k);
      }
    const strip = (d, j) => {
      const half = edge(d);
      const u = j / 12;
      const r = abs(u) - 0.45;
      const cut = exp(-92 * r * r),
        z = 0.096 - 0.052 * cut + 0.018 * sin(3.43 * d + 17 * u);
      return trail(d, half * u, z);
    };
    let pre;
    for (let i = -555; i <= 555; i++) {
      const d = i * (0.082 + 0.00064 * abs(i));
      if (dry && d > 23.1) break;
      const row = Array.from({ length: 25 }, (_, j) => strip(d, j - 12));
      if (pre)
        for (let j = 0; j < 24; j++) {
          const u = (j - 11.5) / 12;
          const k = 1 - 0.31 * exp(-136 * (abs(u) - 0.475) ** 2) - 0.19 * abs(u) ** 3 + 0.06 * sin(d * 0.17);
          F([pre[j], row[j], row[j + 1], pre[j + 1]], clay, 'earth', k);
        }
      pre = row;
    }
    for (let j = 0; j < 1400; j++) {
      const d = rnd(-1, 1) ** 3 * 67,
        x = rnd(-1.22, 1.22),
        r = rnd(0.011, 0.089);
      const [a, b, z] = trail(d, x * edge(d), 0.064 + 0.019 * sin(3.43 * d + 17 * x));
      const shade = tint(clay, rnd(0.64, 1.26));
      if (!dry || d < 22) flint(a, b, z, r, 0.61 * r, r * 0.83, shade);
    }
    for (const s of sides)
      for (let i = 0; i < 2000; i++) {
        const d = rnd(-57, 57),
          x = s * (edge(d) + rnd(-0.21, 2.4));
        const [a, b] = trail(d, x, 0);
        if (dry && d > 23) continue;
        tuft(a, b, height(a, b) - 0.02, rnd(0.039, 0.44), grass, abs(d) < 16);
      }
    for (let j = 0; j < 6700; j++) {
      const d = rnd(1.33, 46),
        a = j * 2.4,
        x = d * cos(a),
        y = d * sin(a);
      if (abs(trailDist(x, y)) < width * 0.53 || (!dry && hypot(x + 2, y - 6) < 3.1)) continue;
      tuft(x, y, height(x, y) - 0.01, rnd(0.061, dry ? 0.46 : 0.49), grass, d < 9);
    }
  }
  // A late-summer grove. A few long sweeping limbs carry sprays of leaves;
  // the twigs and leaf clusters have independent contours in the moonlight.
  function tree(x, y, z, h, close = false, bare = false, col = foliage) {
    const a = rnd(0, turn);
    const p = (u, v, k) => [x + h * u, y + h * v, z + h * k];
    function branch(q, d, length, k, angle) {
      const end = [q[0] + cos(angle) * length, q[1] + sin(angle) * length, q[2] + length * rnd(0.36, 0.86)];
      const bend = [
        (q[0] + end[0]) * 0.5 + 0.12 * length * cos(angle + 0.47),
        (q[1] + end[1]) * 0.5 + 0.16 * length * sin(angle + 0.47),
        (q[2] + end[2]) * 0.5 - 0.098 * length,
      ];
      stem(q, bend, k, k * 0.61, trunk, 'wood', d >= 2 ? 7 : 4);
      stem(bend, end, k * 0.64, k * 0.42, trunk, 'wood', d >= 2 ? 6 : 4);
      if (d) {
        for (let l = 0; l < 3; l++)
          branch(end, d - 1, length * rnd(0.46, 0.79), k * 0.54, angle + (l - 1) * 1.37 + rnd(-0.53, 0.61));
      } else {
        const L = length;
        if (bare) {
          for (const s of sides)
            stem(
              end,
              [end[0] + L * cos(angle + s), end[1] + L * sin(angle + s), end[2] + L * rnd(0.17, 1.16)],
              0.016,
              0.002,
              trunk,
              'wood',
              4,
            );
          return;
        }
        const c = tint(col, rnd(0.67, 1.18));
        for (let l = 0; l < (close ? 5 : 3); l++) {
          const v = l * 2.39 + angle,
            rad = rnd(0.54, 1.39) * L;
          const m = [end[0] + rad * cos(v), end[1] + rad * sin(v), end[2] + L * rnd(-0.62, 1.07)];
          if (close) stem(end, m, 0.019, 0.003, trunk, 'wood', 4);
          // Asymmetric sprays out from a small interior volume.
          // The staggered edges read as leaves even on skyline silhouettes.
          flint(...m, L * 0.833, L * 0.683, L * 0.861, c, 'bough', 5);
          const sprays = close ? 47 : 23;
          for (let j = 0; j < sprays; j++) {
            const turn = j * 2.399 + v,
              r = rnd(0.42, 1.24) * L;
            const z = m[2] + rnd(-0.98, 0.97) * L;
            const X = m[0] + r * cos(turn),
              Y = m[1] + r * sin(turn);
            const K = L * rnd(0.154, 0.419);
            const face = local(X, Y, turn);
            const h = K * rnd(-0.31, 0.89);
            const tail = face(-K * 0.67, 0, z),
              tip = face(K * 1.173, 0, z + h);
            const g = rnd(0.67, 1.54);
            for (const s of sides)
              F([tail, tip, face(0.113 * K, s * 0.865 * K, z + K * rnd(-0.694, 0.371))], c, 'leaf', g);
          }
        }
      }
    }
    const base = p(0, 0, 0),
      fork = p(0.041 * cos(a), 0.038 * sin(a), 0.28);
    stem(base, fork, 0.041 * h, 0.026 * h, trunk, 'wood', 10);
    for (let j = 0; j < 7; j++) {
      const u = j * 0.86;
      const shoot = p(0.084 * cos(u), 0.097 * sin(u), rnd(0.45, 0.84));
      const dest = p(0.082 * cos(u - 1.6), 0.077 * sin(u - 1.6), 0);
      stem(fork, shoot, 0.026 * h, 0.012 * h, trunk, 'wood', 6);
      stem(dest, p(0.02 * cos(u), 0.03 * sin(u), 0.127), 0.004 * h, 0.024 * h, trunk, 'wood', 6);
      branch(shoot, close ? 2 : 1, h * rnd(0.08, 0.183), h * 0.014, a + j * 2.41);
    }
  }
  return { ground, stem, loop, flint, tuft, trail, trailDist, tree, angle, axis, dark, soil, foliage, grass };
};
