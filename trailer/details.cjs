// Close-camera dressing. Run after the shared panorama model so its seeded
// construction sequence stays identical on the two sides of the export.
'use strict';
const { sin, cos } = Math;

function needles(t, x, y, z, height, col) {
  let n = 0x9e3779b9 ^ Math.round(x * 881 + y * 679);
  function rand() {
    n ^= n << 13;
    n ^= n >>> 17;
    n ^= n << 5;
    return (n >>> 0) / 4294967296;
  }
  const lean = (rand() - 0.5) * height * 0.115;
  const w = (0.1 + 0.07 * rand()) * height;
  const P = (u, a, d, h = 0) => [x + lean * u + cos(a) * d, y + sin(a) * d, z + u * height + h];
  t.link([x, y, z], P(0.977, 0, 0), height * 0.009, [21, 20, 22]);
  const m = height > 22 ? 77 : 48;
  for (let j = 0; j < m; j++) {
    const u = 0.985 - (0.85 * j) / m,
      a = 2.398 * j + rand() * 0.65;
    const d = w * (0.04 + Math.pow(1 - u, 0.74)) * (0.64 + 0.5 * rand());
    const top = P(u, a, 0),
      low = P(u, a, d * 0.94, -d * 0.32);
    t.F([top, P(u, a + 0.45, d * 0.28, -d * 0.77), low, P(u, a - 0.39, d * 0.39, -d * 0.63)], col, 'leaf');
    for (let k = 0; k < 4; k++) {
      const v = 0.07 + 0.185 * k;
      for (const side of [-1, 1]) {
        const b = a + side * (0.14 + 0.27 * rand()),
          drop = -d * (0.38 + 0.43 * rand());
        const ink = t.tint(col, 0.78 + rand() * 0.4);
        const mid = P(u, a, d * (v + 0.34), -d * 0.28 * v);
        t.F([P(u, a, d * v, -d * 0.29 * v), P(u, b, d * (v + 0.23), drop), mid], ink, 'leaf');
        t.F([mid, P(u, a, d * v, -d * 0.22 * v + 0.042), P(u, b, d * (v + 0.39), -0.53 * d)], ink, 'leaf');
      }
    }
  }
}
module.exports = { needles };
